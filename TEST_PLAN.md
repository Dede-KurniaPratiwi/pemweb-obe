| ID | Area / Fitur | Skenario Pengujian | Expected Result | Actual Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| TC-01 | Authentication | Login admin dengan email dan password benar (`POST /api/login.php`) | 200, `status` success, `role` admin. Badge "Peran: Admin" tampil di halaman | 200 OK, status succes, roel admin | Lulus |
| TC-02 | Authentication | Login dengan password salah | 401, pesan generik "Email atau password salah" (tidak menyebut mana yang keliru) | 401 Unauthorized, pesan generik "Email atau Password salah" | Lulus |
| TC-03 | Authentication | Logout, lalu `GET /api/alat.php` tanpa sesi | 401, `{"status":"error","error":"Silakan login"}` | Logout dengan token CSRF 200; GET alat.php setelah logout 401 "Silakan login" | Lulus |
| TC-04 | Role | Login sebagai viewer (role `user`), lalu `DELETE /api/alat.php?id=<id>` | 403, "Akses ditolak". Data tidak terhapus | 403 Forbidden, " akses ditolak"; data tetap ada | Lulus |
| TC-05 | Alur laporan (mode demo) | Halaman Laporan: Anggota Keluarga mengajukan laporan, Kepala Keluarga memberi izin, Admin (Notaris) menyetujui | Status berubah berurutan: Menunggu Izin Kepala Keluarga, Menunggu Persetujuan Notaris, Disetujui Notaris. Admin tidak bisa memutuskan sebelum ada izin | Status laporan berubah berurutan: Menunggu Izin Kepala Keluarga, Menunggu Persetujuan Notaris, Disetujui Notaris. Laporan tanpa izin tidak dapat diputuskan Admin | Lulus |
| TC-06 | CRUD (Create) | Tambah aset valid (`POST /api/alat.php` atau form) | 201, ada `data.id`. Baris baru muncul di tabel `aset` | 201 Created, data.id <isi ID>; baris "Data Uji QA" muncul di tabel aset | Lulus |
| TC-07 | CRUD (Read & Filter) | `GET /api/alat.php` lalu `GET /api/alat.php?search=<kata>` | 200, ada `count` dan `total`. Pencarian hanya mengembalikan data yang cocok | GET daftar 200 (count <N>, total <N>); search=uji 200, hanya "Data Uji QA" | Lulus |
| TC-08 | CRUD (Update) | `PUT /api/alat.php?id=<id>` dengan jumlah yang berbeda | 200. Nilai baru tersimpan dan terlihat di database | PUT 200, jumlah berubah dari 1 menjadi 5. Percobaan pertama dengan header X-CSRF-Token ditolak 403; setelah token dikirim pada body JSON (field csrf), request berhasil. Nilai terverifikasi di database | Lulus |
| TC-09 | CRUD (Delete) | `DELETE /api/alat.php?id=<id>` sebagai admin | 200, "Aset pusaka berhasil dihapus." Baris hilang dari tabel | DELETE 200, "Aset pusaka berhasil dihapus."; baris Data Uji QA hilang dari tabel aset | Lulus |
| TC-10 | Validation | Kirim `jumlah` negatif (`-5`) atau `nama` kosong | 400, "Data aset tidak valid atau tidak lengkap." Tidak ada data tersimpan | POST nama kosong dan POST jumlah -5 sama-sama 400, "Data aset tidak valid atau tidak lengkap."; tidak ada baris baru di tabel aset | Lulus |
| TC-11 | API Error | Ubah sementara kredensial database, lalu `GET /api/alat.php` | 500, pesan generik "Terjadi kesalahan pada server basis data." Tanpa path, nama user, atau stack trace | Dengan kredensial database sengaja salah: GET alat.php 500, "Terjadi kesalahan pada server basis data."; tidak ada path, nama user, atau stack trace pada respons. Setelah kredensial dipulihkan, GET 200 | Lulus |
| TC-12 | Responsive Flow | Buka halaman Data Aset pada lebar 320 px (DevTools, mode perangkat) | Tidak ada horizontal scroll. Konten dan tombol tetap terbaca dan bisa ditekan | Pada lebar 320 px halaman Beranda, Data Aset, dan Laporan tidak memiliki scroll horizontal (scrollWidth sama dengan innerWidth). Tombol dan teks tetap terbaca. | Lulus |
| TC-13 | Security (CSRF) | Login sebagai admin, lalu kirim `POST /api/alat.php` tanpa menyertakan token CSRF (atau memakai token palsu) | 403 Forbidden, `{"status":"error","error":"Permintaan tidak valid (CSRF token tidak cocok)."}`. Data tidak tersimpan | 403 Forbidden, pesan error CSRF muncul dan tidak ada baris baru di tabel `aset` | Lulus |
| TC-14 | Role / RBAC | Login sebagai `Kepala Keluarga` atau `Ahli Waris`, lalu kirim `POST /api/alat.php` untuk menambah aset | 403 Forbidden, `"Akses ditolak"`. Non-admin tidak dapat menambah aset ke database | 403 Forbidden, `"Akses ditolak"`; data aset di database tetap tidak berubah | Lulus |


Catatan:
- TC-05 berjalan pada mode demo: pilihan peran dan data laporan hanya berlaku di browser (localStorage), bukan ditegakkan server.
- TC-04 memakai akun viewer khusus uji dengan role `user`.
- Hasil aktual yang berbeda dari expected dicatat apa adanya, lalu diperbaiki dan diuji ulang (retest).
- Semua request yang mengubah data (POST, PUT, PATCH, DELETE, dan logout) wajib membawa token CSRF dari respons login. Token dikirim pada header `X-CSRF-Token` atau pada body JSON sebagai field `csrf`. Request tanpa token yang cocok ditolak 403.





## Perlindungan CSRF

Request yang mengubah data (`POST`, `PUT`, `PATCH`, `DELETE` pada `alat.php`) dan `logout.php` wajib membawa token CSRF.

- Token diperoleh dari respons `login.php` (field `csrf`) dan berlaku untuk sesi tersebut. Setiap login menghasilkan token baru.
- Token dikirim melalui salah satu: header `X-CSRF-Token`, field `csrf` pada body JSON, atau field form `csrf`.
- Token yang hilang atau tidak cocok dibalas `403`:

{ "status": "error", "error": "Permintaan tidak valid (CSRF token tidak cocok)." }

Request `GET` tidak memerlukan token.