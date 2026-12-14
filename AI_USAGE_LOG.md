# AI Usage Log - Proyek Pemrograman Web

Log transparan ini mencatat penggunaan asisten AI dalam membantu proses pengembangan proyek **PASTIKAN — Portal Warisan & Aset Pusaka Keluarga (*Notaris-Client Portal*)** hingga tahap pengujian, audit kualitas, dan *deployment* (Modul 14).

## 📝 Catatan Penggunaan AI
- **Peran Mahasiswa (Pengembang Utama):**
  - Merancang alur bisnis dan antarmuka portal untuk tiga peran (*Admin/Notaris*, *Kepala Keluarga*, dan *Ahli Waris*), menemukan celah serta *bug* saat pengujian langsung (seperti sinkronisasi data beranda, pembatasan fitur per peran, alur *logout*, dan penyimpanan status/nilai aset), serta mengelola konfigurasi basis data dan *deployment* ke server InfinityFree.
- **Fungsi Bantuan AI:**
  1. Berdiskusi dalam merancang skema relasi basis data (MySQL) serta alur persetujuan berjenjang (*Kepala Keluarga* dan *Notaris*).
  2. Membantu mendiagnosis penyebab error teknis (seperti blokir CORS, `ReferenceError`, dan perbedaan *case-sensitivity* file di server Linux) serta menyusun draf perbaikan kode PHP (PDO *prepared statement*) dan JavaScript.
  3. Membantu menyusun skenario *negative test* tambahan (`TC-13` CSRF & `TC-14` RBAC) pada `TEST_PLAN.md`, tabel *before–after* audit kualitas, serta format penulisan refleksi mahasiswa.
- **Metode Verifikasi:**
  - Seluruh kueri dan perubahan struktur basis data diverifikasi langsung melalui MySQL Workbench dan phpMyAdmin.
  - Seluruh perubahan kode diuji terlebih dahulu di Laragon (`localhost`) dengan memeriksa Console DevTools agar bebas error.
  - Endpoint API dan skenario *negative test* (CSRF dan RBAC) diuji secara fungsional melalui **Thunder Client** dengan hasil `403 Forbidden` sesuai ekspektasi.
  - Aplikasi yang telah diunggah ke URL *production* (`https://pastikan-warisan.infinityfreeapp.com`) diverifikasi ulang menggunakan **Lighthouse** (Accessibility 100, Best Practices 96, SEO 100), pengecekan `display_errors = Off`, serta *regression test* lintas peran.