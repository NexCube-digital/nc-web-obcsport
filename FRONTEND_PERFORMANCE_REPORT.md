# Laporan Pengujian Performa & Keamanan Frontend OBC Sport

**Tanggal Pengujian:** 7 Desember 2026  
**Target Environment:** Build production Vite, `vite preview` di `http://localhost:4173/`, Chromium headless, API lokal `http://localhost:3000`  
**Recheck terbaru:** 10 Desember 2026, build production Vite di `http://127.0.0.1:4173/`; health API langsung 200, tetapi origin preview diblokir CORS.  
**Referensi Trello:** Belum diberikan untuk pengujian frontend  
**Tool:** Vite 8.4.1, Lighthouse 13.7.0, Playwright 1.65.2, rollup-plugin-visualizer 7.3.0

---

## 1. Ringkasan Eksekutif

Pengukuran dijalankan pada build production, bukan dev server. Angka 7-8 Desember di bawah adalah histori. Recheck 10 Desember mengukur delapan route publik di mobile dan desktop; landing diulang tiga kali per mode, route lain satu kali per mode. Semua 19 route privat juga diinventarisasi dan diuji smoke dengan token sintetis, tetapi bukan diukur Lighthouse dalam sesi akun/API yang nyata.

| Pemeriksaan | Status | Hasil terukur |
| :--- | :---: | :--- |
| **Speedtest (Lighthouse)** | ✅ **PASSED untuk route publik** | Recheck 10 Desember: delapan route publik memperoleh 87-94 mobile dan 100 desktop. Landing mobile median 93 setelah optimasi. Route privat belum memiliki skor Lighthouse terautentikasi. |
| **Pintest** | ⚠️ **PARTIAL** | Hasil 7-8 Desember: preview dan API masing-masing 50/50. Pada recheck, API/DB sehat saat diminta langsung, tetapi request browser dari preview ditolak CORS (500, tanpa `Access-Control-Allow-Origin`). |
| **Pentest frontend** | ⚠️ **WARNING** | `npm audit --omit=dev`: 5 temuan sebelum perbaikan (4 high, 1 moderate), 0 sesudah. Tidak ditemukan sink HTML/eval atau pola secret pada bundle; guard `/home` mengarah ke `/login`. Header keamanan tidak tersedia dan token berada di Web Storage. |
| **Loadtest (Playwright)** | ⚠️ **WARNING** | 20 tab: 20/20 sukses; 50 tab: 50/50; 100 tab: 98/100. Heap JS agregat pada 100 tab: 288,8 MiB. |
| **Stress test** | ⚠️ **WARNING** | Slow 4G LCP 2.376 ms (di bawah ambang, headroom 124 ms); CPU 4× LCP 600 ms. Siklus navigasi kedua masih menambah heap 0,53 MiB. |
| **Bundle & asset audit** | ⚠️ **WARNING** | 93 chunk JS: 1.142.364 byte raw / 404.135 gzip; CSS: 131.508 / 23.899 byte. Ada WebP `Lapang F2` 584.506 byte. Source map 0, secret-pattern hit 0. |

**Perubahan terdahulu:** preload hero, optimasi gambar, pemisahan provider/locale, dan route lazy-loading. **Perubahan 10 Desember:** Hero hanya merender markup breakpoint aktif dan memakai crossfade opacity 700 ms saat gambar berganti. Layout, interval carousel, dan animasi progress dipertahankan. Skor mobile median 93 berasal dari pengukuran setelah optimasi render breakpoint tetapi sebelum crossfade terbaru; pengukuran ulang crossfade belum dijalankan.

### Route dan Cakupan

Router berisi 27 page route: delapan publik (`/`, `/booking`, `/lapangan/:slug`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`) dan 19 di bawah `RequireAuth`. Tidak ada route `/admin`. Semua route publik diukur dengan Lighthouse pada recheck 10 Desember; daftar hasil lengkap tersedia pada bagian 2.1.

**Cakupan route privat:** smoke test browser menggunakan user/token sintetis untuk melewati guard sisi klien. Halaman berikut ter-render: `/home`, `/profil`, `/profil-mobile`, `/pengaturan`, `/notifikasi`, `/event`, `/membership`, `/membership/my/:membershipId`, `/history`, dan `/bantuan`. `/membership/sessions` serta `/pay-membership` kembali ke `/membership`; `/checkout`, `/payment`, `/credit-card-payment`, `/failed-order`, `/success-order`, `/information-order`, dan `/finalisasi-order` kembali ke `/home` karena state transaksi tidak tersedia. Ini bukan autentikasi backend atau pengukuran performa.

Endpoint `http://localhost:3000/api/v1/health` mengembalikan 200 dari terminal dan melaporkan DB `obc_dev` sehat. Namun, request yang membawa origin `http://127.0.0.1:4173` atau `http://localhost:4173` ditolak CORS oleh API; browser gagal memuatnya. Karena itu login dan data riwayat/pesanan, pembayaran, serta membership belum bisa diuji end-to-end dari production preview. `/home` menampilkan fallback fasilitas lokal pada smoke test, bukan hasil API. Route guard tanpa login sebelumnya terbukti mengalihkan `/home` ke `/login`.

---

## 2. Detail Pengujian Teknis

### 2.1 Recheck Lighthouse 10 Desember 2026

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

**Batas cakupan:** skor untuk route privat belum tersedia. Smoke test dengan token sintetis hanya membuktikan beberapa UI dapat ter-mount tanpa backend; route yang butuh state transaksi tidak bisa dicapai lewat URL langsung. Jalankan ulang dengan API tersedia dan akun uji sah sebelum menyatakan seluruh 27 route memenuhi target.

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

### 2.6 Pentest Frontend Historis

| Pemeriksaan | Hasil | Catatan |
| :--- | :---: | :--- |
| `npm audit --omit=dev` | **PASSED** | Baseline 5 temuan (4 high, 1 moderate); setelah `npm audit fix`, 0 kerentanan. |
| `dangerouslySetInnerHTML`, `innerHTML`, `eval` | **PASSED** | Tidak ditemukan pada source yang discan. |
| Pencarian secret pada bundle | **PASSED** | 0 kecocokan pola private key/token umum. Ini pemeriksaan pola, bukan jaminan semua secret terdeteksi. |
| Source map / `.env` di build | **PASSED** | 0 source map; tidak ada file `.env` pada output. |
| Uji XSS dasar | **PASSED terbatas** | Payload `<script>alert(1)</script>` dimasukkan ke field password; 0 dialog. Tidak dikirim ke server, sehingga bukan uji stored/reflected XSS menyeluruh. |
| Route tanpa login | **PASSED** | Permintaan `/home` berakhir di `/login`, tanpa error halaman. Tidak ada route `/admin`. |
| Security headers preview | **WARNING** | `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, dan `Referrer-Policy` semuanya tidak ada pada respons Vite preview. |
| Penyimpanan token | **WARNING** | Access/refresh token disimpan di `localStorage` atau `sessionStorage`, bukan cookie `HttpOnly`. Script yang berhasil berjalan pada origin dapat membaca token. |

Header yang disarankan untuk konfigurasi hosting produksi: CSP dengan allowlist yang sesuai integrasi Google Identity/Midtrans, `frame-ancestors` atau `X-Frame-Options`, `X-Content-Type-Options: nosniff`, dan `Referrer-Policy: strict-origin-when-cross-origin`. Migrasi token ke cookie `Secure`, `HttpOnly`, `SameSite` memerlukan dukungan backend dan perlindungan CSRF; tidak dilakukan pada frontend saja.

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

---

## 3. Perubahan yang Dilakukan

| File / artefak | Perubahan |
| :--- | :--- |
| `index.html` | Menambahkan preload gambar hero pertama agar dapat ditemukan dari HTML sebelum route React dimuat. |
| `src/assets/logo/obclogo-optimized.webp` | Varian WebP 540×360, 29.106 byte; sumber lama tidak ditimpa. |
| `src/components/layout/Footer.tsx` | Mengarahkan satu penggunaan logo footer ke varian terkompresi. |
| `src/pages/NotificationsPage.tsx` | Menghapus `console.log` debug yang membocorkan state halaman ke console. |
| `src/pages/landing/Hero.tsx` | Hanya merender markup breakpoint aktif; pergantian gambar memakai crossfade opacity 700 ms, dengan gambar lama dipertahankan sampai gambar berikutnya siap. Layout, interval carousel, progress animation, dan perilaku court tidak diubah. |
| `package.json`, `package-lock.json` | Menambahkan Lighthouse, Playwright, visualizer; `npm audit fix` memperbarui dependency rentan. |
| `reports/frontend/` | Raw Lighthouse, log, hasil Playwright, ringkasan, dan bundle visualizer. |

Layout visual dan implementasi pemanggilan court tidak disentuh. Crossfade gambar adalah perubahan animasi yang diminta; ia hanya memakai transisi CSS `opacity` dan satu gambar incoming selama transisi, tanpa memuat semua slide sekaligus. Audit source terdahulu setelah penghapusan log mendapatkan 0 `console.log/debug`.

**Validasi kode:** build dan Lighthouse sebelumnya lulus setelah optimasi breakpoint, tetapi dijalankan sebelum crossfade terbaru. Editor diagnostics setelah crossfade tidak melaporkan error state/effect atau CSS; build dan pengukuran performa crossfade belum dijalankan. Full `npm run lint` sebelumnya gagal pada error di file lain, termasuk `Navbar.tsx`, `Login.tsx`, `api.ts`, dan beberapa halaman account/order.

---

## 4. Kesimpulan & Rekomendasi

1. Pada recheck 10 Desember sebelum crossfade, delapan route publik mencapai skor Lighthouse minimum 87 mobile dan 100 desktop. Landing mobile naik dari median 70 ke 93 dalam tiga run sesudah optimasi render breakpoint. Recheck diperlukan untuk memastikan crossfade tidak menurunkan skor.
2. Target ini belum dapat dinyatakan lulus untuk seluruh 27 route: 19 route privat belum diukur Lighthouse dalam sesi API/akun nyata. Sepuluh UI privat ter-render dengan token sintetis; sembilan lainnya memerlukan state alur yang belum tersedia.
3. API dan DB lokal sehat, tetapi CORS memblokir origin preview; data akun, transaksi, pesanan, membership, dan pembayaran belum diverifikasi end-to-end. Ulangi audit private dengan origin preview yang diizinkan, akun uji sah, serta fixture untuk route yang memerlukan state.
4. Crossfade terbaru menjaga layout dan pemanggilan court, serta hanya menampilkan layer gambar kedua saat gambar berganti. Dampak Lighthouse-nya belum diverifikasi karena build/test setelah perubahan dilewati.
5. Hasil load/stress test, pentest, bundle, dan aksesibilitas pada bagian historis belum diulang pada build 10 Desember. Temuan lama tetap perlu dibaca sebagai histori, bukan verifikasi ulang.
6. INP tidak dapat disimpulkan dari Lighthouse navigation run ini. Gunakan RUM atau skenario interaksi khusus sebelum menyatakan target INP `< 200 ms` tercapai.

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
