# Kebijakan Branching & Pipeline CI/CD (`nc-web-obcsport`)

Dokumen ini menjadi panduan resmi alur pengembangan, rilis, dan deployment otomatis untuk **OBC Sport Web (`nc-web-obcsport`)** ke server cPanel menggunakan GitHub Actions + FTPS.

---

## 1. Struktur & Aturan Branch

| Branch | Fungsi | Trigger CI/CD | Catatan |
|---|---|---|---|
| `dev` | Pengembangan fitur harian | Tidak ada auto-deploy | Pull Request / merge ke `staging` setelah fitur selesai |
| `staging` | Uji coba integrasi & QA di server staging | Auto lint, build (`VITE_API_BASE_URL` staging), deploy FTPS ke cPanel staging | **Jika deploy staging sukses**, CI otomatis melakukan merge `staging` → `main` |
| `main` | **Pre-Release** (kode yang sudah tervalidasi di staging) | Tidak auto-deploy ke server | Diperbarui otomatis dari `staging`; siap di-PR/merge ke `production` |
| `production` | **Production Live** | Auto lint, build (`VITE_API_BASE_URL` production), deploy FTPS ke cPanel production | Hanya menerima merge dari `main` (atau hotfix yang disetujui) |

> [!IMPORTANT]
> **Jangan commit langsung ke `main` atau `production`.** Seluruh perubahan harus masuk melalui `dev` → `staging` → (auto-merge) `main` → `production`.

---

## 2. Diagram Alur Branch & CI/CD

```mermaid
flowchart TD
    DEV["Branch dev (Development)"] -->|"PR / Merge ke staging"| STG["Branch staging"]
    STG -->|"Trigger: push ke staging"| CI_STG["CI: npm ci, lint, build (VITE_API_BASE_URL staging)"]
    CI_STG -->|"Lint / Build Gagal"| FAIL_STG["Deploy Staging Dibatalkan (Cek Actions Log)"]
    CI_STG -->|"Build Sukses"| FTP_STG["FTPS Upload dist/ ke cPanel Staging"]
    FTP_STG -->|"Deploy Staging Sukses"| AUTOMERGE["Auto-Merge: staging -> main (Pre-Release)"]
    AUTOMERGE --> MAIN["Branch main (Pre-Release Ready)"]
    MAIN -->|"PR / Merge Manual saat Siap Rilis"| PROD["Branch production"]
    PROD -->|"Trigger: push ke production"| CI_PROD["CI: npm ci, lint, build (VITE_API_BASE_URL production)"]
    CI_PROD -->|"Lint / Build Gagal"| FAIL_PROD["Deploy Production Dibatalkan"]
    CI_PROD -->|"Build Sukses"| FTP_PROD["FTPS Upload dist/ ke cPanel Production"]
    FTP_PROD --> LIVE["Live di cPanel Production"]
```

---

## 3. Arsitektur Posisi Repo, Akun FTP & Struktur Direktori cPanel

> [!IMPORTANT]
> **Apakah semua aplikasi harus di dalam `public_html/`? TIDAK.**  
> Hanya domain utama **`obcgroup.co.id` (production)** yang berada di `/home/<user>/public_html/`. Subdomain **`sport`**, backend **`api`**, dan seluruh **`staging`** wajib ditempatkan **di luar `public_html/`** agar:
> 1. File `.env` dan bundle backend tidak pernah terekspos langsung sebagai static file di web root `public_html/`.
> 2. Sinkronisasi FTPS milik `nc-web-obccompro` di `public_html/` tidak akan pernah menghapus folder milik `sport`, `api`, atau `staging`.

```mermaid
flowchart LR
    subgraph GH["GitHub Repositories (CI/CD)"]
        R1["nc-web-obccompro"]
        R2["nc-web-obcsport"]
        R3["nc-api-obc-platform"]
    end

    subgraph FTP["2 Akun FTP cPanel (Pola 2)"]
        FS["FTP deploy-staging (Root: /home/user/staging/)"]
        FP["FTP deploy-prod (Root: /home/user/)"]
    end

    subgraph CP["Direktori cPanel & Domain Aktif"]
        DS1["/home/user/staging/compro/ -> staging.obcgroup.co.id"]
        DS2["/home/user/staging/sport/ -> staging-sport.obcgroup.co.id"]
        DS3["/home/user/staging/api/ -> api-staging.obcgroup.co.id"]
        DP1["/home/user/public_html/ -> obcgroup.co.id & www"]
        DP2["/home/user/production/sport/ -> sport.obcgroup.co.id"]
        DP3["/home/user/production/api/ -> api.obcgroup.co.id"]
    end

    R1 -->|"staging: /compro/"| FS
    R2 -->|"staging: /sport/"| FS
    R3 -->|"staging: /api/"| FS

    R1 -->|"prod: /public_html/"| FP
    R2 -->|"prod: /production/sport/"| FP
    R3 -->|"prod: /production/api/"| FP

    FS --> DS1
    FS --> DS2
    FS --> DS3

    FP --> DP1
    FP --> DP2
    FP --> DP3
```

Struktur folder di server cPanel:

```text
/home/<user>/
├── public_html/                 <-- nc-web-obccompro (PRODUCTION: obcgroup.co.id & www)
├── production/                  <-- Di luar public_html/ (aman & terisolasi)
│   ├── sport/                   <-- nc-web-obcsport (PRODUCTION: sport.obcgroup.co.id)
│   └── api/                     <-- nc-api-obc-platform (PRODUCTION: api.obcgroup.co.id, berisi .env)
└── staging/                     <-- Root akun FTP deploy-staging (terpisah total dari prod)
    ├── compro/                  <-- nc-web-obccompro (STAGING: staging.obcgroup.co.id)
    ├── sport/                   <-- nc-web-obcsport (STAGING: staging-sport.obcgroup.co.id)
    └── api/                     <-- nc-api-obc-platform (STAGING: api-staging.obcgroup.co.id, berisi .env)
```

---

## 4. Konfigurasi GitHub Repository & Environments

Buka repository GitHub **Settings → Environments**, lalu buat 2 environment: **`staging`** dan **`production`** (disarankan aktifkan *Required reviewers* pada `production`).

### Secrets (di masing-masing Environment)

Arsitektur yang digunakan adalah **Pola 2 (2 Akun FTP per Environment)**: cukup buat 2 akun FTP di cPanel (`deploy-staging` dan `deploy-prod`) yang masing-masing dipakai bersama oleh ketiga repo (`nc-web-obccompro`, `nc-web-obcsport`, `nc-api-obc-platform`).

> [!TIP]
> Karena `FTP_SERVER`, `FTP_USERNAME`, dan `FTP_PASSWORD` sama untuk seluruh repo dalam satu environment, Anda bisa menyimpannya sebagai **Organization Secrets** di `NexCube-digital` atau menyalin nilai yang sama ke Environment Secrets tiap repo, lalu membedakan direktori target melalui `FTP_SERVER_DIR`.

| Nama Secret | Contoh / Keterangan |
|---|---|
| `FTP_SERVER` | Host FTP/FTPS cPanel, mis. `ftp.obcsport.com` atau IP server |
| `FTP_USERNAME` | `deploy-staging@<domain>` (env `staging`) / `deploy-prod@<domain>` (env `production`) |
| `FTP_PASSWORD` | Password akun FTP environment terkait |

### Variables (di masing-masing Environment)

| Nama Variable | Contoh Nilai (`staging`) | Contoh Nilai (`production`) | Keterangan |
|---|---|---|---|
| `FTP_SERVER_DIR` | `/sport/` | `/production/sport/` | Relatif terhadap root akun FTP (`deploy-staging` di `/staging/`, `deploy-prod` di `/home/<user>/`). **Wajib diakhiri `/`** dan **JANGAN isi `/`** di production! |
| `FTP_PROTOCOL` | `ftps` | `ftps` | Gunakan `ftps` (default) atau `ftp` jika server belum support TLS |
| `VITE_API_BASE_URL` | `https://api-staging.obcgroup.co.id/api/v1` | `https://api.obcgroup.co.id/api/v1` | Disiapkan untuk integrasi API (`import.meta.env.VITE_API_BASE_URL`) |

### Izin Auto-Merge (`staging` → `main`)

1. Buka **Settings → Actions → General → Workflow permissions**.
2. Pilih **Read and write permissions**.
3. Jika branch `main` menggunakan **Branch protection rules** yang melarang push dari `GITHUB_TOKEN`, izinkan bypass untuk workflow atau nonaktifkan pembatasan push pada branch `main`.

---

## 5. Konfigurasi cPanel (Sekali Setup)

Project ini adalah **Static SPA (React + Vite)**, sehingga **tidak memerlukan** *Setup Node.js App* di cPanel.

1. **Buat Domain / Subdomain & Arahkan Document Root**:
   - Staging (mis. `staging-sport.obcgroup.co.id`): arahkan Document Root ke `/home/<user>/staging/sport` (di luar `public_html/`).
   - Production (`sport.obcgroup.co.id`): arahkan Document Root ke `/home/<user>/production/sport` (di luar `public_html/`).
2. **Buat 2 Akun FTP di cPanel (Pola 2 — Dipakai Bersama 3 Repo)**:
   - Di **cPanel → FTP Accounts**, buat akun `deploy-staging` dengan home directory `/home/<user>/staging/` dan akun `deploy-prod` dengan home directory `/home/<user>/`.
   - Di workflow repo ini, `FTP_SERVER_DIR` diisi `/sport/` untuk `staging` dan `/production/sport/` untuk `production` sehingga tidak berisiko menimpa `public_html/` maupun repo lain.
3. **Aktifkan SSL (AutoSSL)**:
   - Di **cPanel → SSL/TLS Status**, jalankan **Run AutoSSL** untuk domain staging dan production. Workflow mengecualikan `.well-known/**` agar verifikasi SSL tidak terhapus.
4. **Routing SPA (`.htaccess`)**:
   - File [public/.htaccess](file:///public/.htaccess) otomatis ikut ter-copy ke `dist/.htaccess` saat build agar refresh halaman pada route React Router (`/login`, `/home`, `/checkout`, dll.) tidak menghasilkan error 404.

---

## 6. Catatan & Troubleshooting

- **Sync state FTP**: `SamKirkland/FTP-Deploy-Action` membuat `.ftp-deploy-sync-state.json` di server untuk melacak perubahan file sehingga asset gambar besar (`src/assets/`) tidak di-upload ulang jika tidak berubah.
- **File `.env`**: Pastikan `.env` tidak di-commit kembali ke Git (sudah di-untrack dari repository dan masuk `.gitignore`).
- **Node.js CI**: Wajib menggunakan **Node 22+** (`@rolldown/plugin-babel` mensyaratkan `>=22.12.0`).
- **Deploy manual**: Workflow mendukung `workflow_dispatch` di tab **Actions** untuk deploy manual ke `staging` atau `production` (catatan: `workflow_dispatch` tidak memicu `auto-merge-to-main`).
