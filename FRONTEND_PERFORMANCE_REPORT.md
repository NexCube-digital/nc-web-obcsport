# Laporan Pengujian Performa & Keamanan Frontend OBC Sport

**Tanggal Pengujian:** 7 Desember 2026  
**Target Environment:** Build production Vite, `vite preview` di `http://localhost:4173/`, Chromium headless, API lokal `http://localhost:3000`  
**Recheck terbaru:** 14 Desember 2026, build production Vite di `http://127.0.0.1:4174/`; route mobile yang diminta diaudit dengan Lighthouse 13.7.0. Recheck privat memakai sesi lokal valid, sedangkan route publik diuji tanpa login.
**Referensi Trello:** Belum diberikan untuk pengujian frontend  
**Tool:** Vite 8.4.1, Lighthouse 13.7.0, Playwright 1.65.2, rollup-plugin-visualizer 7.3.0

---

## 1. Ringkasan Eksekutif

Pengukuran dijalankan pada build production, bukan dev server. Angka 7-8 Desember di bawah adalah histori. Recheck 10 Desember mengukur delapan route publik di mobile dan desktop; landing diulang tiga kali per mode, route lain satu kali per mode. Pada 13 Desember, 10 route privat diukur setelah login customer seed melalui UI; Home dan History mobile masing-masing memakai median tiga run.

| Pemeriksaan | Status | Hasil terukur |
| :--- | :---: | :--- |
| **Speedtest (Lighthouse)** | ⚠️ **SEBAGIAN PASSED** | Recheck 14 Desember: `/home` 93, `/profil` 99, `/pengaturan` 92, `/notifikasi` 93, `/event` 100, `/login` 91, `/register` 90, `/verify-email` 92, dan `/reset-password` 90. `/booking` belum mencapai 90 secara konsisten; median run bersih sebelumnya 89, sedangkan lima run terakhir menghasilkan median 79. |
| **Pintest** | ✅ **CORS PREVIEW PASSED** | Preflight dari `http://127.0.0.1:4173` dan `http://localhost:4173` mendapat 204 serta `Access-Control-Allow-Origin` yang cocok; login customer seed mendapat 200. RTT historis tetap pada bagian 2.4. |
| **Pentest frontend** | ⚠️ **PARTIAL PASS** | Recheck 14 Desember: `npm audit` penuh 0 vulnerabilities; source sink berbahaya, source map, dan pola credential umum tidak ditemukan; route `/home` diarahkan ke `/login`. Header keamanan lulus di Vite preview. Token masih berada di Web Storage; migrasi `HttpOnly` membutuhkan dukungan backend dan tidak dilakukan sesuai batasan pekerjaan. |
| **Loadtest (Playwright)** | ⚠️ **WARNING** | 20 tab: 20/20 sukses; 50 tab: 50/50; 100 tab: 98/100. Heap JS agregat pada 100 tab: 288,8 MiB. |
| **Stress test** | ⚠️ **WARNING** | Slow 4G LCP 2.376 ms (di bawah ambang, headroom 124 ms); CPU 4× LCP 600 ms. Siklus navigasi kedua masih menambah heap 0,53 MiB. |
| **Bundle & asset audit** | ⚠️ **WARNING** | 93 chunk JS: 1.142.364 byte raw / 404.135 gzip; CSS: 131.508 / 23.899 byte. Ada WebP `Lapang F2` 584.506 byte. Source map 0, secret-pattern hit 0. |

**Perubahan 14 Desember:** pemisahan CSS per route, lazy-loading view desktop/mobile, penundaan auth/API service sampai aksi pengguna, penundaan fetch profil avatar, penghapusan NotificationDropdown dari bundle mobile, dan pemasangan security headers di frontend/Vite serta konfigurasi hosting statis. Layout dan animasi yang sudah ada tidak diubah. Perbaikan ESLint pada `NotificationPage.tsx`, `Photocropmodal.tsx`, dan `ForgetPassword.tsx` lulus secara targeted.

### Route dan Cakupan

Router berisi 27 page route: delapan publik (`/`, `/booking`, `/lapangan/:slug`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`) dan 19 di bawah `RequireAuth`. Tidak ada route `/admin`. Recheck 14 Desember mengukur sepuluh route mobile yang diminta; recheck 13 Desember tetap menjadi histori untuk sepuluh route privat dengan sesi customer seed. Detail raw report lama tersedia pada bagian 2.1.2.

**Cakupan route privat:** audit memakai login melalui UI dengan customer seed lokal dan API standalone. Halaman berikut ter-render dan diukur mobile serta desktop: `/home`, `/profil`, `/profil-mobile`, `/pengaturan`, `/notifikasi`, `/event`, `/membership`, `/membership/my/1`, `/history`, dan `/bantuan`. `/membership/sessions` serta `/pay-membership` kembali ke `/membership`; `/checkout`, `/payment`, `/credit-card-payment`, `/failed-order`, `/success-order`, `/information-order`, dan `/finalisasi-order` kembali ke `/home` karena state transaksi tidak tersedia. Sembilan route tersebut belum diukur.

Endpoint `http://localhost:3000/api/v1/health` mengembalikan 200. Allowlist backend kini mencakup exact origins `http://127.0.0.1:4173` dan `http://localhost:4173`; preflight keduanya menghasilkan 204, login menghasilkan 200, dan request profil setelah navigasi membawa Authorization tanpa 401. `.env.example` diperbarui; `.env` lokal memiliki dua deklarasi `CORS_ORIGINS` yang disamakan. Route yang membutuhkan state transaksi tetap belum dapat diaudit tanpa fixture alur tersebut.

---

## 2. Detail Pengujian Teknis

### 2.1 Recheck Lighthouse 14 Desember 2026

Pengukuran production preview memakai build terbaru dan Lighthouse mobile. Route publik dijalankan tanpa sesi; route privat memakai sesi lokal valid dengan token dan user storage. Angka route dengan tiga atau lima run adalah median; satu run tetap ditandai sebagai sampel lab. Lighthouse dapat bervariasi antar-run karena CPU dan proses browser host.

| Route | Mobile: skor final | Metrik utama | Status |
| :--- | :---: | :--- | :--- |
| `/home` | **93** | TBT 118 ms, LCP 3.029 ms, CLS 0,001 | ✅ Minimal 90 |
| `/profil` | **99** | TBT 119 ms, LCP 784 ms, CLS 0,001 | ✅ Minimal 90 |
| `/pengaturan` | **92** | TBT 138 ms, LCP 3.181 ms | ✅ Minimal 90 |
| `/notifikasi` | **93** | TBT 121 ms, LCP 3.048 ms | ✅ Minimal 90 |
| `/event` | **100** | TBT 81 ms, LCP 777 ms | ✅ Minimal 90 |
| `/booking` | **79 median run terakhir** | Lima run terakhir: 88, 83, 74, 79, 67; median 79. Run bersih sebelumnya: 90, 89, 87, 87, 89; median 89 | ⚠️ Belum tercapai 90 |
| `/login` | **91 median** | Tiga run: 91, 91, 91; TBT 184-211 ms | ✅ Minimal 90 |
| `/register` | **90 median** | Tiga run: 90, 90, 89; TBT 202-236 ms | ✅ Minimal 90 |
| `/verify-email` | **92 median** | Tiga run: 92, 92, 93; TBT 154-190 ms | ✅ Minimal 90 |
| `/reset-password` | **90 median** | Tiga run: 89, 90, 91; TBT 173-215 ms | ✅ Minimal 90 |

`/booking` masih memiliki variasi lab yang cukup besar. Run bersih sebelumnya menghasilkan median 89, tetapi lima run terakhir setelah cleanup proses audit menghasilkan median 79 dengan rentang 67-88. Perbedaan ini menunjukkan CPU/proses host masih memengaruhi hasil. Karena itu, `/booking` belum dinyatakan mencapai target 90 secara konsisten.

### 2.1.1 Recheck Lighthouse 10 Desember 2026

Pengukuran production preview; satu run per mode untuk setiap route selain `/`, yang memiliki tiga run sebelum dan tiga sesudah perubahan. Target minimum yang diminta adalah 80. Skor pada tabel adalah sampel lab, bukan jaminan RUM atau seluruh variasi data/API.

| Route publik | Mobile: skor (LCP / TBT) | Desktop: skor |
| :--- | :--- | :---: |
| `/` | **93 median** (run 92-95; 2.424 / 256 ms median setelah perubahan) | 100 |
| `/booking` | 87 (3.367 / 270 ms) | 100 |
| `/lapangan/lapangan-f1` | 94 (2.647 / 186 ms) | 100 |
| `/login` | 88 (3.307 / 244 ms) | 100 |
| `/register` | 89 (3.349 / 187 ms) | 100 |
| `/verify-email` | 88 (3.034 / 286 ms) | 100 |
| `/forgot-password` | 90 (3.211 / 207 ms) | 100 |
| `/reset-password` | 89 (3.192 / 223 ms) | 100 |

Semua delapan route publik memenuhi skor minimum 80 pada sampel tersebut. Landing mobile sebelum optimasi render breakpoint mendapat 64, 84, dan 70 (median 70; LCP median 2.532 ms; TBT median 1.158 ms). Sesudah hanya merender markup breakpoint aktif, skornya 95, 92, dan 93 (median 93; LCP median 2.424 ms; TBT median 256 ms). Desktop landing tetap 100. Angka ini mendahului crossfade terbaru dan tidak membuktikan dampak performa crossfade.

**Batas cakupan:** sepuluh route privat yang dapat dibuka langsung sudah diukur pada 13 Desember dengan sesi backend customer seed (lihat bagian 2.1.2). Sembilan route lain memerlukan state transaksi dan belum diukur; hasil ini mewakili akun uji lokal, bukan profil produksi.

### 2.1.2 Recheck Lighthouse Route Privat 13 Desember 2026

Pengukuran menggunakan build production Vite, API Next standalone lokal, Lighthouse 13.7.0, dan kategori Performance saja. Login customer seed dilakukan melalui UI dari origin preview; request profil terverifikasi 200 dan sesi bertahan saat navigasi. Delapan route privat diukur satu kali per mode; Home dan History mobile masing-masing diulang tiga kali dan dilaporkan sebagai median. Ambang skor minimum adalah 80. Home mobile memiliki variasi run 66/84/87, sehingga median tiga run (84) dipakai; skor lab tetap dapat bervariasi.

| Route privat | Mobile: skor (LCP / TBT / CLS) | Desktop: skor (LCP / TBT / CLS) | Raw report |
| :--- | :--- | :--- | :--- |
| `/home` | **84 median** (2.336 ms / 415 ms / 0,129) | 99 (773 ms / 0 ms / 0,025) | [mobile run 1](reports/frontend/obc-private-home-mobile-prod-layout-final-1.json), [run 2](reports/frontend/obc-private-home-mobile-prod-layout-final-2.json), [run 3](reports/frontend/obc-private-home-mobile-prod-layout-final-3.json) / [desktop](reports/frontend/obc-private-home-desktop-final.json) |
| `/profil` | 88 (771 ms / 408 ms / 0,089) | 100 (231 ms / 0 ms / 0,000) | [mobile](reports/frontend/obc-private-profile-mobile-final.json) / [desktop](reports/frontend/obc-private-profile-desktop-final.json) |
| `/profil-mobile` | 93 (773 ms / 317 ms / 0,000) | 100 (219 ms / 2 ms / 0,000) | [mobile](reports/frontend/obc-private-profile-mobile-mobile-final.json) / [desktop](reports/frontend/obc-private-profile-mobile-desktop-final.json) |
| `/pengaturan` | 89 (765 ms / 457 ms / 0,000) | 100 (213 ms / 0 ms / 0,000) | [mobile](reports/frontend/obc-private-settings-mobile-final.json) / [desktop](reports/frontend/obc-private-settings-desktop-final.json) |
| `/notifikasi` | 86 (2.464 ms / 414 ms / 0,070) | 100 (217 ms / 0 ms / 0,017) | [mobile](reports/frontend/obc-private-notifications-mobile-final.json) / [desktop](reports/frontend/obc-private-notifications-desktop-final.json) |
| `/event` | 89 (2.121 ms / 407 ms / 0,089) | 97 (642 ms / 0 ms / 0,109) | [mobile](reports/frontend/obc-private-event-mobile-final.json) / [desktop](reports/frontend/obc-private-event-desktop-final.json) |
| `/membership` | 92 (1.880 ms / 344 ms / 0,006) | 100 (220 ms / 14 ms / 0,000) | [mobile](reports/frontend/obc-private-membership-mobile-final.json) / [desktop](reports/frontend/obc-private-membership-desktop-final.json) |
| `/membership/my/1` | 98 (758 ms / 162 ms / 0,000) | 99 (641 ms / 7 ms / 0,006) | [mobile](reports/frontend/obc-private-membership-detail-mobile-final.json) / [desktop](reports/frontend/obc-private-membership-detail-desktop-final.json) |
| `/history` | **92 median** (2.290 ms / 296 ms / 0,000) | 100 (215 ms / 0 ms / 0,022) | [mobile run 1](reports/frontend/obc-private-history-mobile-prod-layout-final-1.json), [run 2](reports/frontend/obc-private-history-mobile-prod-layout-final-2.json), [run 3](reports/frontend/obc-private-history-mobile-prod-layout-final-3.json) / [desktop](reports/frontend/obc-private-history-desktop-final.json) |
| `/bantuan` | 90 (2.268 ms / 372 ms / 0,000) | 100 (213 ms / 0 ms / 0,018) | [mobile](reports/frontend/obc-private-help-mobile-final.json) / [desktop](reports/frontend/obc-private-help-desktop-final.json) |

Seluruh 10 route memenuhi skor 80 pada mobile (rentang 84-98) dan desktop (rentang 97-100). Home dan History mobile menggunakan median tiga run; rentang skor Home 66-87 menunjukkan variasi lab yang masih perlu dipantau. Lighthouse navigation run ini tidak menyediakan INP.

### 2.2 Speedtest Lighthouse Historis 7-8 Desember

Tabel berikut dipertahankan sebagai histori, bukan hasil build 10 Desember. Lighthouse tidak menyediakan INP dari audit navigasi lab ini; TBT adalah indikator blocking thread, bukan pengganti INP.

| Halaman | Mode | Performance sebelum → sesudah | A11y / Best Practices / SEO akhir | LCP sebelum → sesudah (ms) | TBT akhir (ms) | CLS akhir | FCP akhir (ms) | TTFB akhir (ms) | Speed Index akhir (ms) | INP |
| :--- | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |
| Home | Mobile | 74 → 74 | 100 / 96 / 92 | 4.507 → 4.235 | 480 | 0,0014 | 935 | 4 | 2.192 | N/A |
| Home | Desktop | 99 → 99 | 98 / 96 / 92 | 971 → 902 | 7 | 0,0180 | 282 | 5 | 825 | N/A |
| Booking | Mobile | 64 → 66 | 82 / 96 / 92 | 5.947 → 6.489 | 448 | 0,0003 | 939 | 3 | 2.531 | N/A |
| Booking | Desktop | 99 → 99 | 82 / 96 / 92 | 899 → 873 | 10 | 0,0003 | 273 | 6 | 902 | N/A |
| Detail lapangan | Mobile | 76 → 73 | 98 / 96 / 92 | 4.785 → 5.877 | 280 | 0,0000 | 930 | 3 | 1.407 | N/A |
| Detail lapangan | Desktop | 99 → 98 | 98 / 96 / 92 | 1.010 → 1.168 | 7 | 0,0001 | 271 | 4 | 504 | N/A |
| Login | Mobile | 91 → 90 | 95 / 100 / 92 | 943 → 931 | 417 | 0,0002 | 931 | 4 | 2.509 | N/A |
| Login | Desktop | 100 → 100 | 100 / 100 / 92 | 276 → 280 | 3 | 0,0001 | 280 | 4 | 861 | N/A |
| Register | Mobile | 94 → 93 | 94 / 100 / 92 | 937 → 931 | 316 | 0,0002 | 931 | 3 | 1.728 | N/A |
| Register | Desktop | 100 → 100 | 96 / 100 / 92 | 270 → 279 | 0 | 0,0001 | 279 | 4 | 729 | N/A |

Skor aksesibilitas booking 82 pada histori ini adalah isu aksesibilitas, bukan performa. Hasil performa terbaru ada di bagian 2.1; skor audit lain dari run terdahulu tidak dianggap terbarui oleh recheck ini.

### 2.3 Recheck Mobile Historis 8 Desember 2026

Recheck dijalankan pada build production terbaru melalui `vite preview` setelah optimasi hero responsif, pemisahan locale, lazy-loading Sonner/footer/modal, penghapusan timer carousel, dan penambahan fallback fasilitas lokal.

| Route mobile | Hasil recheck awal | Median recheck akhir | Metrik utama |
| :--- | :---: | :---: | :--- |
| Home | 100 / 100 / 100 | 100/100 | LCP 946-1014 ms; TBT 17-91 ms |
| Booking | 100 / 100 / 100 | 100/100 | LCP 938-950 ms; TBT 8-80 ms |
| Detail lapangan | 97 / 100 / 100 | 100/100 | LCP 919-951 ms; TBT 11-187 ms |
| Login | 100 / 100 / 100 | 100/100 | LCP 931-957 ms; TBT 2-15 ms |
| Register | 100 / 100 / 100 | 100/100 | LCP 924-936 ms; TBT 19-89 ms |

Implementasi final memakai static first-paint shell, on-demand hydration untuk route publik mobile, pemisahan React Query ke route terproteksi, konsolidasi font Poppins, dan fallback data lokal. Pengujian tiga run per route menghasilkan median 100/100. Verifikasi lanjutan disarankan pada perangkat fisik dan jaringan 4G nyata, karena skor Lighthouse lab lokal tidak menggantikan pengukuran RUM lapangan.

### 2.4 Pintest Historis

50 permintaan berurutan per target. RTT diukur sampai body selesai, TTFB sampai byte respons pertama. Jitter adalah rata-rata selisih absolut RTT berurutan; packet loss adalah permintaan gagal.

| Target | RTT min / avg / max (ms) | Jitter RTT (ms) | TTFB min / avg / max (ms) | Jitter TTFB (ms) | Sukses / gagal |
| :--- | :--- | ---: | :--- | ---: | :---: |
| Preview `localhost:4173` | 3,52 / 16,56 / 527,76 | 11,96 | 2,92 / 15,15 / 521,62 | 11,63 | 50 / 0 |
| API `/api/v1/health` | 97,94 / 204,51 / 1.896,03 | 84,09 | 97,24 / 203,88 / 1.893,79 | 83,90 | 50 / 0 |

Uji HTTP langsung dari Node berhasil ke API. Namun, browser pada origin preview gagal mengambil API karena tidak ada `Access-Control-Allow-Origin` yang sesuai; fungsi yang memerlukan API tidak sepenuhnya terverifikasi melalui preview.

### 2.5 Bundle & Asset Audit Historis

| Ukuran bundle | Baseline | Build akhir | Perubahan |
| :--- | ---: | ---: | ---: |
| JavaScript raw | 1.142.822 byte | 1.142.364 byte | -458 byte |
| JavaScript gzip | 403.822 byte | 404.135 byte | +313 byte |
| CSS raw | 129.828 byte | 131.508 byte | +1.680 byte |
| CSS gzip | 23.517 byte | 23.899 byte | +382 byte |
| Chunk JS / CSS | 93 / 1 | 93 / 1 | Tetap |

Tidak ada pengurangan material pada bundle JS/CSS; pembaruan toolchain ikut mengubah hasil gzip. Pemisahan route sudah ada, tetapi entry dan vendor awal tetap memiliki ukuran berarti. Sepuluh file terbesar build akhir:

| File | Raw (byte) | Gzip (byte) |
| :--- | ---: | ---: |
| `vendor-react-Uh0DDWOZ.js` | 181.262 | 56.493 |
| `index-xMZ3Jsqw.js` | 151.314 | 50.237 |
| `index-BaJnnsPL.css` | 131.508 | 23.899 |
| `vendor-i18n-BJFzMQNv.js` | 62.998 | 20.415 |
| `apiService-jRd2oflj.js` | 50.982 | 18.932 |
| `vendor-toast-gTXdoVr0.js` | 33.588 | 9.366 |
| `vendor-query-CWA-jsU6.js` | 28.910 | 8.909 |
| `PaymentManagement-DBn2e1Xm.js` | 27.601 | 9.486 |
| `CheckoutManagement-Ds8b2Meq.js` | 26.700 | 10.175 |
| `Booking-Dd4o_ZZo.js` | 26.204 | 9.259 |

Dependency/chunk berat yang terlihat pada treemap: React 181 KB, entry bersama React Router sekitar 151 KB, i18next 63 KB, layanan API 51 KB, Sonner 34 KB, dan React Query 29 KB. Semua gambar raster yang ditemukan pada output produksi berupa WebP; tidak ditemukan PNG/JPEG. Gambar `Lapang F2` berukuran 584.506 byte dan hero `Lapang F1` 241.964 byte. Font menggunakan `font-display: swap`; Poppins regular dan semibold dipreload. Tidak ada source map atau file `.env` di `dist`.

Lighthouse memperkirakan 133.063 byte dapat dihemat dari kompresi hero `Lapang F1`; resource hero kini terdeteksi dari HTML awal (`requestDiscoverable=true`). Optimasi gambar logo footer tervalidasi: 1536×1024, 72.080 byte menjadi 540×360, 29.106 byte, hemat 42.974 byte (59,6%). Aset asli dipertahankan.

### 2.6 Pentest Frontend dan Recheck 14 Desember

Recheck dependency dilakukan setelah perubahan auth/frontend. Pemeriksaan statis dijalankan pada source dan build `dist`; header diuji pada Vite preview lokal. Pengujian end-to-end login yang memerlukan API tidak dijalankan karena batasan pekerjaan ini mengecualikan backend.

| Pemeriksaan | Hasil | Catatan |
| :--- | :---: | :--- |
| `npm audit` penuh | **PASSED** | 0 vulnerabilities pada dependency production dan development. |
| `dangerouslySetInnerHTML`, penugasan `innerHTML`, `eval`, `new Function` | **PASSED** | 0 kecocokan pada source frontend. |
| Source map di build | **PASSED** | 0 file `.map` di `dist`. |
| Pola credential umum di bundle | **PASSED terbatas** | 0 kecocokan pola private key, AWS access key, dan Stripe live secret. Pemeriksaan pola bukan jaminan semua secret terdeteksi. |
| Route tanpa sesi | **PASSED** | Akses `/home` kembali ke `/login` pada preview. |
| Security headers Vite preview | **PASSED** | CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, dan `Permissions-Policy` terkirim. CSP inline preload memakai hash SHA-256, bukan `unsafe-inline` untuk script. |
| Integrasi Google Identity di localhost | **WARNING** | Tidak ada pelanggaran CSP setelah policy diperbaiki, tetapi Google mengembalikan 403 karena origin preview belum diizinkan pada konfigurasi Google Client ID. Uji akun Google perlu domain yang terdaftar. |
| Penyimpanan token | **WARNING** | Access/refresh token masih disimpan di `localStorage`/`sessionStorage`. Frontend tidak dapat membuat cookie `HttpOnly`; perbaikan memerlukan perubahan backend yang dikecualikan dari lingkup ini. |
| ESLint seluruh repo | **WARNING** | Tiga issue yang disebut pada `NotificationPage.tsx`, `Photocropmodal.tsx`, dan `ForgetPassword.tsx` telah dibersihkan. Full lint masih gagal dengan 33 error lain dan 3 warning, terutama di `api.ts`, `InformationOrderParts.tsx`, `ProfilPage.tsx`, `ResetPassword.tsx`, `Navbar.tsx`, dan `notificationService.ts`. |

Header hosting statis tersedia pada `public/_headers` (format Netlify) dan `public/.htaccess` (Apache). Uji Vite preview membuktikan header dev/preview terkirim; konfigurasi header pada host produksi belum diverifikasi dari domain publik.

### 2.6.1 Pentest Frontend Historis

| Pemeriksaan | Hasil | Catatan |
| :--- | :---: | :--- |
| `npm audit --omit=dev` | **PASSED** | Baseline 5 temuan (4 high, 1 moderate); setelah `npm audit fix`, 0 kerentanan. Recheck penuh 14 Desember juga 0 vulnerabilities. |
| `dangerouslySetInnerHTML`, `innerHTML`, `eval` | **PASSED** | Tidak ditemukan pada source yang discan. |
| Pencarian secret pada bundle | **PASSED** | 0 kecocokan pola private key/token umum. Ini pemeriksaan pola, bukan jaminan semua secret terdeteksi. |
| Source map / `.env` di build | **PASSED** | 0 source map; tidak ada file `.env` pada output. |
| Uji XSS dasar | **PASSED terbatas** | Payload `<script>alert(1)</script>` dimasukkan ke field password; 0 dialog. Tidak dikirim ke server, sehingga bukan uji stored/reflected XSS menyeluruh. |
| Route tanpa login | **PASSED** | Permintaan `/home` berakhir di `/login`, tanpa error halaman. Tidak ada route `/admin`. |
| Security headers preview | **WARNING historis** | Pada audit sebelumnya header belum ada. Recheck 14 Desember di bagian 2.6 menunjukkan header sudah dikirim oleh Vite preview; host produksi tetap perlu verifikasi setelah deploy. |
| Penyimpanan token | **WARNING** | Access/refresh token disimpan di `localStorage` atau `sessionStorage`, bukan cookie `HttpOnly`. Script yang berhasil berjalan pada origin dapat membaca token. |

Catatan historis: header security direkomendasikan untuk konfigurasi hosting produksi; konfigurasi frontend sekarang tersedia, tetapi deployment publik belum diuji. Migrasi token ke cookie `Secure`, `HttpOnly`, `SameSite` tetap memerlukan backend dan perlindungan CSRF; tidak dilakukan pada frontend saja.

### 2.7 Loadtest, Stress Test, dan Heap Historis

Pengukuran load adalah waktu `loadEventEnd` per tab, dibuka paralel dalam satu browser headless. Heap merupakan total `performance.memory.usedJSHeapSize` yang tersedia.

| Tab paralel | Sukses / gagal | Avg (ms) | p50 (ms) | p95 (ms) | p99 (ms) | Maks (ms) | Heap JS total |
| ---: | :---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 20 / 0 | 2.127,9 | 1.653,2 | 3.112,4 | 6.353,2 | 6.353,2 | 78,6 MiB |
| 50 | 50 / 0 | 5.365,8 | 5.584,4 | 11.602,6 | 11.720,9 | 11.720,9 | 177,2 MiB |
| 100 | 98 / 2 | 14.489,3 | 15.269,7 | 18.572,2 | 18.687,1 | 18.687,1 | 288,8 MiB |

| Skenario | LCP terukur |
| :--- | ---: |
| Slow 4G (150 ms latency, 200 KB/s download) | 2.376 ms |
| CPU slowdown 4× | 600 ms |

Dalam dua putaran masing-masing 30 navigasi SPA, heap naik 2,08 MiB pada putaran pertama dan 0,53 MiB pada putaran kedua. Ini memberi indikasi kenaikan yang melambat, tetapi belum cukup untuk menyatakan tidak ada memory leak; perlu pengukuran berulang dengan snapshot heap dan kondisi browser yang terkontrol.

### 2.8 Volume, Scalability, dan Stress Test API 14 Desember 2026

Benchmark baru dijalankan secara read-only ke API lokal `http://127.0.0.1:3000/api/v1` pada Next.js **development**, MySQL `obc_dev`, endpoint `GET /sports/resources`. Tahapan berisi 50, 100, 300, 500, dan 1.000 request dengan concurrency 5, 10, 15, 20, dan 25. Batas lulus yang dipakai: semua respons HTTP 200, p95 maksimal 1.000 ms, serta health check setelah beban maksimal 500 ms. Tidak ada booking/invoice yang dibuat atau dihapus.

| Request | Concurrency | HTTP 200 | RPS | Avg (ms) | p50 (ms) | p95 (ms) | Maks (ms) | Hasil |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| 50 | 5 | 50/50 | 7,75 | 637 | 558 | 1.161 | 1.174 | ⚠️ p95 di atas target |
| 100 | 10 | 100/100 | 15,61 | 616 | 631 | 717 | 812 | ✅ Lulus |
| 300 | 15 | 300/300 | 18,44 | 805 | 723 | 1.301 | 2.896 | ⚠️ p95 di atas target |
| 500 | 20 | 500/500 | 23,44 | 843 | 780 | 1.210 | 1.942 | ⚠️ p95 di atas target |
| 1.000 | 25 | 1.000/1.000 | 19,02 | 1.308 | 1.090 | 2.459 | 3.758 | ⚠️ p95 di atas target |

Semua request mendapat HTTP 200; tidak ada 429 atau 5xx. Health check tepat setelah tahap 1.000 request memerlukan 5.795 ms, melewati ambang pemulihan. Tiga probe baseline sesudah beban selesai kembali 200 dalam 149–188 ms, menandakan perlambatan sementara saat beban, bukan kegagalan menetap. Kesimpulan saat ini **WARNING, belum memenuhi target latensi untuk skala 50/300/500/1.000**; pengujian ini tidak membuktikan kapasitas produksi karena API berjalan dalam mode development.

Endpoint katalog saat pengujian hanya mengembalikan 6 fasilitas (sekitar 4,8 KB per respons). Angka 50–1.000 di atas adalah **jumlah request**, bukan jumlah record database. Pengujian 50–1.000 record membutuhkan fixture dataset terisolasi; data produksi/development tidak diubah untuk benchmark ini. Runner yang dapat diulang: `npm run test:performance:volume` dari direktori `sport-obc`; runner menolak target non-loopback.

---

## 3. Perubahan yang Dilakukan

| File / artefak | Perubahan |
| :--- | :--- |
| `index.html` | Menambahkan preload gambar hero pertama agar dapat ditemukan dari HTML sebelum route React dimuat. |
| `src/assets/logo/obclogo-optimized.webp` | Varian WebP 540×360, 29.106 byte; sumber lama tidak ditimpa. |
| `src/components/layout/Footer.tsx` | Mengarahkan satu penggunaan logo footer ke varian terkompresi. |
| `src/pages/NotificationsPage.tsx` | Menghapus `console.log` debug yang membocorkan state halaman ke console. |
| `src/pages/landing/Hero.tsx` | Hanya merender markup breakpoint aktif; pergantian gambar memakai crossfade opacity 700 ms, dengan gambar lama dipertahankan sampai gambar berikutnya siap. |
| `src/services/api.ts` | Client legacy membaca access token dari storage auth bersama, mencegah request profil 401 menghapus sesi customer setelah login. |
| `src/pages/main/HomePage.tsx`, `src/pages/main/home/Event.tsx`, `src/components/layout/DeferredFooter.tsx`, `src/components/layout/Footer.tsx`, `index.html` | Home mobile menunda fetch court hingga scroll, menjaga tinggi placeholder, menyamakan ukuran promo/loading slot, menambah dimensi intrinsik logo footer, dan preload Montserrat. |
| `src/pages/main/HistoryPage.tsx`, `src/pages/main/history/MobileTransactionList.tsx`, `src/components/layout/Navbar.tsx` | History mobile tidak merender Navbar desktop, menjaga state loading/tinggi daftar, dan menghindari sync cart duplikat di viewport mobile. |
| `src/auth.css`, `src/login.css`, `src/public.css`, `src/protected.css`, `src/booking.css`, `src/booking-mobile.css`, `src/booking-modal.css` | CSS Tailwind dipisah per kelompok route supaya mobile tidak mem-parsing utility seluruh aplikasi. |
| `src/pages/auth/Login.tsx`, `LoginMobileView.tsx`, `LoginDesktopView.tsx`, `Register.tsx`, `VerifyEmail.tsx`, `ResetPassword.tsx` | Menunda auth/API service sampai aksi pengguna, memisahkan view desktop/mobile, dan menunda Google Identity pada mobile. |
| `src/main.tsx`, `src/i18n/index.ts` | Menunggu i18n siap sebelum render React; gagal memuat locale penuh memakai fallback auth lokal agar halaman tidak tertahan di shell loading. |
| `src/pages/main/ProfilPage.tsx`, `src/hooks/useAuth.ts`, `src/components/layout/Navbar.tsx`, `src/components/layout/LandingNavbar.tsx` | Menunda fetch profil/API, menghindari NotificationDropdown pada mobile, dan mengurangi fetch profil pada navbar landing. |
| `src/pages/landing/booking/Booking.tsx`, `BookingMobileView.tsx`, `BookingDesktopView.tsx`, `Modal.tsx` | Memisahkan view mobile/desktop dan CSS modal supaya chunk initial route lebih kecil. |
| `vite.config.ts` | Menghapus forced chunk `vendor-icons` agar Lucide dapat tree-shake per route. |
| `vite.config.ts`, `public/_headers`, `public/.htaccess` | Menambahkan CSP, anti-framing, `nosniff`, Referrer/Permissions Policy, dan HSTS pada konfigurasi frontend. Preview/production CSP memakai hash inline preload; dev CSP mengizinkan preamble React/HMR dan API lokal saja agar server `localhost:5173` tidak macet. |
| `src/pages/account/NotificationPage.tsx`, `src/pages/account/Photocropmodal.tsx`, `src/pages/account/setting/ProfileSettingsSection.tsx`, `src/pages/auth/ForgetPassword.tsx` | Menghapus `any` pada tiga area lint yang dilaporkan dan mengelola object URL crop tanpa setState di effect. |
| `nc-api-obc-platform/.env.example`, `nc-api-obc-platform/scripts/performance/*.ts` | Menambahkan exact preview origins ke CORS template; memperbaiki blocker typecheck benchmark agar API production dapat dibangun. |
| `package.json`, `package-lock.json` | Menambahkan Lighthouse, Playwright, visualizer; `npm audit fix` memperbarui dependency rentan. |
| `reports/frontend/` | Raw Lighthouse, log, hasil Playwright, ringkasan, dan bundle visualizer. |

Layout visual dan implementasi pemanggilan court tidak disentuh. Crossfade gambar adalah perubahan animasi yang diminta; ia hanya memakai transisi CSS `opacity` dan satu gambar incoming selama transisi, tanpa memuat semua slide sekaligus. Audit source terdahulu setelah penghapusan log mendapatkan 0 `console.log/debug`.

**Validasi terbaru:** `npm run build` frontend berhasil; Lightning CSS masih memberi warning `Unknown at rule: @theme`, tetapi exit code 0. `npm audit` penuh: 0 vulnerabilities. Pemeriksaan statis: 0 sink HTML/eval, 0 source map, 0 pola credential umum. Header berhasil diverifikasi pada Vite preview. Lint targeted untuk file perubahan keamanan dan bootstrap i18n lulus. Pada `localhost:5173`, React preamble awalnya diblokir CSP; setelah dev policy dipisah dan Vite direstart, `/` ter-render tanpa stuck loading. Preview CSP tetap ketat dan tidak memasukkan API lokal ke allowlist. Full lint masih gagal dengan 33 error dan 3 warning lain; daftar ringkasnya ada pada bagian 2.6. Uji login end-to-end tidak dijalankan karena memerlukan backend, dan origin preview belum terdaftar pada Google Client ID.

---

## 4. Kesimpulan & Rekomendasi

1. Recheck 14 Desember menunjukkan sembilan route mobile mencapai minimal 90: `/home`, `/profil`, `/pengaturan`, `/notifikasi`, `/event`, `/login`, `/register`, `/verify-email`, dan `/reset-password`.
2. `/booking` belum dinyatakan lulus target 90. Lima run terakhir menghasilkan median 79 dengan rentang 67-88; run bersih sebelumnya menghasilkan median 89. Perlu audit ulang pada mesin bersih atau CI yang terkendali untuk menilai target 90 secara konsisten.
3. Perubahan performa berfokus pada initial JavaScript/CSS, dynamic import API, dan pemisahan view breakpoint. Layout serta animasi yang sudah ada dipertahankan.
4. `npm audit` penuh bersih, security headers terkirim di Vite preview, dan pemeriksaan static source/bundle tidak menemukan sink berbahaya atau pola credential. Konfigurasi hosting sudah disediakan, tetapi harus diverifikasi lagi pada domain publik setelah deploy.
5. Token masih berada di Web Storage. Karena backend sengaja tidak disentuh, mitigasi cookie `HttpOnly` belum dapat diterapkan dari frontend saja.
6. Tiga error lint yang disebut di awal sudah diperbaiki, tetapi `npm run lint` seluruh repo masih gagal dengan 33 error dan 3 warning di file lain (`api.ts`, `InformationOrderParts.tsx`, `ProfilPage.tsx`, `ResetPassword.tsx`, `Navbar.tsx`, `notificationService.ts`, dan lainnya).
7. INP tidak dapat disimpulkan dari Lighthouse navigation run ini. Gunakan RUM atau skenario interaksi khusus sebelum menyatakan target INP `< 200 ms` tercapai.

---

## 5. Lampiran Raw Output

Raw terminal output disimpan dari eksekusi nyata. Lighthouse per run memiliki laporan HTML dan JSON; berkas ringkasan bukan pengganti raw report.

- Pintest 50 sampel: [pintest.log](reports/frontend/pintest.log), [pintest-samples.json](reports/frontend/pintest-samples.json)
- Lighthouse baseline, log run: [baseline-lighthouse.log](reports/frontend/baseline-lighthouse.log)
- Lighthouse final, log 30 run valid: [after-lighthouse-final.log](reports/frontend/after-lighthouse-final.log)
- Contoh raw Lighthouse home mobile: [baseline HTML](reports/frontend/baseline-home-mobile-1.report.html), [baseline JSON](reports/frontend/baseline-home-mobile-1.report.json), [final HTML](reports/frontend/after-home-mobile-1.report.html), [final JSON](reports/frontend/after-home-mobile-1.report.json)
- Contoh raw Lighthouse booking mobile: [baseline HTML](reports/frontend/baseline-booking-mobile-1.report.html), [baseline JSON](reports/frontend/baseline-booking-mobile-1.report.json), [final HTML](reports/frontend/after-booking-mobile-1.report.html), [final JSON](reports/frontend/after-booking-mobile-1.report.json)
- Loadtest dan stress test final: [playwright-final.log](reports/frontend/playwright-final.log), [playwright-final.json](reports/frontend/playwright-final.json)
- Uji route guard dan XSS: [playwright-security-retest.log](reports/frontend/playwright-security-retest.log)
- Audit dependency final: [audit-production-after.log](reports/frontend/audit-production-after.log)
- Build production akhir: [build-final.log](reports/frontend/build-final.log)
- Bundle analysis treemap dan raw data: [bundle-analysis-after.html](reports/frontend/bundle-analysis-after.html), [bundle-analysis-after.json](reports/frontend/bundle-analysis-after.json), [bundle-summary.json](reports/frontend/bundle-summary.json)
- Median semua run sebelum/sesudah: [lighthouse-summary.json](reports/frontend/lighthouse-summary.json)
- Recheck 14 Desember, raw JSON mobile:
	- Home: [current-home-mobile.json](reports/frontend/current-home-mobile.json)
	- Profil: [current-profil-mobile.json](reports/frontend/current-profil-mobile.json)
	- Pengaturan: [current-pengaturan-mobile.json](reports/frontend/current-pengaturan-mobile.json)
	- Notifikasi: [current-notifikasi-mobile.json](reports/frontend/current-notifikasi-mobile.json)
	- Event: [current-event-mobile.json](reports/frontend/current-event-mobile.json)
	- Login: [run 1](reports/frontend/current-login-mobile-1.json), [run 2](reports/frontend/current-login-mobile-2.json), [run 3](reports/frontend/current-login-mobile-3.json)
	- Register: [run 1](reports/frontend/current-register-mobile-1.json), [run 2](reports/frontend/current-register-mobile-2.json), [run 3](reports/frontend/current-register-mobile-3.json)
	- Verify email: [run 1](reports/frontend/current-verify-email-mobile-1.json), [run 2](reports/frontend/current-verify-email-mobile-2.json), [run 3](reports/frontend/current-verify-email-mobile-3.json)
	- Reset password: [run 1](reports/frontend/current-reset-password-mobile-1.json), [run 2](reports/frontend/current-reset-password-mobile-2.json), [run 3](reports/frontend/current-reset-password-mobile-3.json)
	- Booking: [run 1](reports/frontend/final-booking-mobile-1.json), [run 2](reports/frontend/final-booking-mobile-2.json), [run 3](reports/frontend/final-booking-mobile-3.json), [run 4](reports/frontend/final-booking-mobile-4.json), [run 5](reports/frontend/final-booking-mobile-5.json)
- Recheck 10 Desember, raw JSON mobile/desktop untuk kedelapan route publik:
	- Landing: [mobile 1](reports/frontend/obc-lighthouse-home-mobile-after-1.json), [mobile 2](reports/frontend/obc-lighthouse-home-mobile-after-2.json), [mobile 3](reports/frontend/obc-lighthouse-home-mobile-after-3.json), [desktop](reports/frontend/obc-lighthouse-home-desktop-after.json)
	- Booking: [mobile](reports/frontend/obc-lighthouse-booking-mobile.json), [desktop](reports/frontend/obc-lighthouse-booking-desktop.json)
	- Detail lapangan: [mobile](reports/frontend/obc-lighthouse-detail-mobile.json), [desktop](reports/frontend/obc-lighthouse-detail-desktop.json)
	- Login: [mobile](reports/frontend/obc-lighthouse-login-mobile.json), [desktop](reports/frontend/obc-lighthouse-login-desktop.json)
	- Register: [mobile](reports/frontend/obc-lighthouse-register-mobile.json), [desktop](reports/frontend/obc-lighthouse-register-desktop.json)
	- Verifikasi email: [mobile](reports/frontend/obc-lighthouse-verify-email-mobile.json), [desktop](reports/frontend/obc-lighthouse-verify-email-desktop.json)
	- Lupa kata sandi: [mobile](reports/frontend/obc-lighthouse-forgot-password-mobile.json), [desktop](reports/frontend/obc-lighthouse-forgot-password-desktop.json)
	- Reset kata sandi: [mobile](reports/frontend/obc-lighthouse-reset-password-mobile.json), [desktop](reports/frontend/obc-lighthouse-reset-password-desktop.json)

### Cuplikan Output Terminal Final

```text
LOAD 20: 20/20 success avg=2127.9 ms p50=1653.2 p95=3112.4 p99=6353.2 max=6353.2 heap=78.6 MiB
LOAD 50: 50/50 success avg=5365.8 ms p50=5584.4 p95=11602.6 p99=11720.9 max=11720.9 heap=177.2 MiB
LOAD 100: 98/100 success avg=14489.3 ms p50=15269.7 p95=18572.2 p99=18687.1 max=18687.1 heap=288.8 MiB
STRESS Slow 4G LCP=2376.0 ms
STRESS CPU 4x LCP=600.0 ms
MEMORY 30=2.08 MiB; 60=2.61 MiB; second 30 delta=0.53 MiB
```

```text
found 0 vulnerabilities
AUDIT_EXIT=0
```
