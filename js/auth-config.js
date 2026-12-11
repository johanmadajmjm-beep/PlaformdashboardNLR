/* Konfigurasi login UJI COBA (frontend saja, belum mengamankan data).
   Tiap akun: u = nama pengguna (huruf kecil), n = nama tampilan,
   h = SHA-256 hex dari teks "nama_pengguna:kata_sandi". Kata sandi tidak disimpan di sini. */
window.AUTH_TTL_HOURS = 12;
window.AUTH_USERS = [
  { u: 'admin', n: 'Administrator', h: 'd2722281f0b13a97ebc4321d6a489e6821c209fb5cb5d12c88c416683978051b' }
];
