// ====== PENGATURAN — isi sesuai panduan di README.md ======
window.ALERTFOREST = {
  SUPABASE_URL: 'https://gdkdsjasrynmmsiskuyc.supabase.co',        // contoh: 'https://abcdxyz.supabase.co'
  SUPABASE_ANON_KEY: 'sb_publishable_S2M6eX2QKjPoYyrKuY8rKA_4ZxhJDL5',   // anon public key dari Project Settings > API
  BUCKET: 'photos',        // nama bucket (public) di Supabase Storage
  VIEWER_URL: '',          // opsional: alamat halaman view.html jika di-hosting (kosong = QR langsung ke foto)
  AUTO_FULLSCREEN: true,   // klik pertama otomatis masuk layar penuh (tekan F atau tombol di pojok untuk keluar/masuk)
  EVENT_NAME: 'InnoFest 2026',
  COUNTDOWN_SECONDS: 5,
  QR_SECONDS: 60,          // QR otomatis kembali ke layar awal setelah ... detik
  THANKS_SECONDS: 10
};
