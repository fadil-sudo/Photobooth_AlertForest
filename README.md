# AlertForest Photobooth — InnoFest 2026
Know the Risk. Prepare Early. · Maskot: **Alfo**

Web app photobooth untuk laptop. Kamera **tidak di-mirror**, countdown **5 detik**, 4 pilihan frame
(Landscape, Polaroid, Poster, Photo Strip 3 foto), hasil di-upload ke **Supabase (gratis)** dan QR langsung muncul.

## 1. Siapkan Supabase (±5 menit, gratis, tanpa kartu kredit)
1. Daftar di https://supabase.com → **New project** (nama bebas, pilih region Singapore).
2. Buka **SQL Editor → New query**, tempel isi file `supabase/setup.sql`, klik **Run**.
   (Membuat bucket publik `photos` dan mengizinkan photobooth mengunggah foto.)
3. Buka **Project Settings → API**. Salin **Project URL** dan **anon public key**.
4. Isi keduanya di `public/config.js` (`SUPABASE_URL` dan `SUPABASE_ANON_KEY`).
   Anon key memang boleh ada di sisi browser; kebijakan di SQL hanya mengizinkan *upload* foto baru, bukan hapus/ubah.

## 2. Jalankan di laptop
Kamera hanya jalan di `localhost` atau `https`, jadi **jangan buka file index.html langsung**.
- Punya Node.js: `npm start` lalu buka http://localhost:8080 di Chrome/Edge, atau
- Punya Python: `python3 -m http.server 8080 -d public` lalu buka http://localhost:8080

Layar penuh: **klik pertama** (mis. tombol *Mulai Foto*) otomatis masuk layar penuh. Tombol di pojok kanan bawah atau tombol **F** untuk keluar/masuk lagi (Esc juga keluar). Matikan otomatisnya lewat `AUTO_FULLSCREEN: false` di config.js. Saat pertama kali, klik **Izinkan** pada permintaan kamera.
Layar otomatis menyesuaikan ukuran jendela (desain dasar 1440×900). Spasi/Enter = ambil foto.

## 3. Cara kerja QR (real time)
Setelah "Pakai Foto Ini", QR **langsung tampil** dan foto diunggah di belakang layar (±1–3 detik).
Status di bawah QR berubah jadi **"✓ Foto siap, silakan scan!"**. QR berisi link foto di Supabase,
jadi begitu di-scan, foto langsung terbuka di HP. Jika upload gagal muncul tombol **Coba unggah lagi**.
Syarat: laptop dan HP pengunjung terhubung internet.

### Halaman hasil scan (view.html) — disarankan
Tanpa langkah ini, QR langsung membuka file foto polos. Dengan halaman hasil, pengunjung melihat halaman bermerek
(logo, maskot Alfo, tombol **Simpan Foto** dan **Bagikan**, tips karhutla, logo InnoFest). Halaman ini otomatis menunggu
foto selesai diunggah, jadi aman walau QR di-scan sangat cepat.
1. Hosting folder `public` ke layanan statis gratis. Paling mudah: **Netlify Drop** (https://app.netlify.com/drop, seret folder `public`, tanpa kartu kredit).
   Alternatif: Cloudflare Pages atau GitHub Pages.
2. Salin alamat situs, mis. `https://alertforest-booth.netlify.app`.
3. Isi `VIEWER_URL: 'https://alertforest-booth.netlify.app/view.html'` di `config.js` (di folder yang di-hosting **dan** yang dipakai laptop).
Uji dulu dengan memotret satu foto dan scan QR-nya pakai HP.

## 4. Batas paket gratis Supabase
1 GB penyimpanan (±1.000+ foto), 5 GB bandwidth, dan proyek **dijeda jika tak aktif 1 minggu**:
buka dashboard dan uji coba beberapa hari sebelum 19 Desember 2026. Untuk menghapus foto sesudah acara: Storage → photos.

## 5. Mengubah isi
- `public/config.js`: durasi countdown, detik QR, dsb.
- Frame: PNG di `public/assets/frames/` (lubang foto transparan; posisi di `frames.json`). Bisa dibuat ulang dengan
  `npm i` lalu `npm run frames` (dengan internet agar font Baloo 2/Caveat dimuat; sumber di `tools/frame-src`).
- Maskot: `public/assets/mascot/`. Logo InnoFest: `public/assets/innofest.png`.
- `npm test` menjalankan uji otomatis dengan kamera palsu (Supabase ditiru).

## Catatan
Frame PNG di paket ini dirender tanpa font Google (sandbox offline), jadi huruf tampil dengan font cadangan.
Jalankan `npm run frames` di laptop yang online sekali agar tampil persis desain.
