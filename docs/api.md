# Dokumentasi API — PASTIKAN (Portal Warisan & Aset Pusaka Keluarga)

- **Base URL Lokal:** `http://localhost/pemweb-obe/api`
- **Base URL Produksi:** `https://pastikan-warisan.infinityfreeapp.com/api`
- **Format:** JSON (`Content-Type: application/json; charset=utf-8`)
- **Autentikasi & Keamanan:** Sesi PHP (`PHPSESSID` dengan flag `HttpOnly` & `SameSite=Lax`), Validasi Peran (RBAC) di sisi server, serta header `X-CSRF-Token` untuk permintaan mutasi (`POST`, `PUT`, `PATCH`, `DELETE`).

## Ringkasan Endpoint API

| Method | Endpoint | Tujuan | Auth / Role | Request (Body / Query) | Response (Ringkas) | Status Code |
|---|---|---|---|---|---|---|
| `GET` | `/health.php` | Cek status kesehatan server/API | Publik | `-` | `{"status":"ok"}` | `200` |
| `POST` | `/login.php` | Autentikasi pengguna & membuat sesi + token CSRF | Publik | JSON: `email`, `password` | Data profil user, `role`, `csrf_token` | `200`, `400`, `401`, `405` |
| `POST` | `/logout.php` | Mengakhiri sesi login aktif | Login | `-` | `{"status":"success"}` | `200`, `405` |
| `GET` | `/me.php` | Mengambil profil & token CSRF sesi aktif | Login | `-` | `id`, `nama`, `email`, `role`, `csrf_token` | `200`, `401`, `404` |
| `POST` | `/register.php` | Pendaftaran calon anggota keluarga baru | Publik | JSON: `nama`, `jenis_kelamin`, `email`, `password` | Konfirmasi masuk antrean verifikasi | `201`, `400`, `409` |
| `GET` | `/register.php` | Melihat/memproses antrean pendaftaran | `Admin` / `Kepala Keluarga` | Query/Body persetujuan peran | Daftar `pending_users` / status update | `200`, `401`, `403` |
| `GET` | `/alat.php` | Daftar aset pusaka (search, filter, pagination) | Login (Semua Role) | Query: `search`, `kategori`, `page`, `limit` | Array `data` aset (`id`, `nama`, `kategori`, `jumlah`, `kondisi`, `nilai_estimasi`) | `200`, `400`, `401`, `500` |
| `POST` | `/alat.php` | Menambah aset pusaka baru | `Admin / Notaris` + CSRF | JSON: `nama`, `kategori`, `jumlah`, `kondisi`, `nilai_estimasi` | Data aset baru + `id` | `201`, `400`, `401`, `403`, `500` |
| `PUT / PATCH` | `/alat.php?id={id}` | Mengubah data/kondisi/nilai aset | `Admin / Notaris` + CSRF | Query: `id`; JSON: `nama`, `kategori`, `jumlah`, `kondisi`, `nilai_estimasi` | Data aset terbarui | `200`, `400`, `401`, `403`, `404`, `500` |
| `DELETE` | `/alat.php?id={id}` | Menghapus aset pusaka | `Admin / Notaris` + CSRF | Query: `id` | Konfirmasi penghapusan | `200`, `400`, `401`, `403`, `404`, `500` |
| `GET` | `/warisan.php` | Mengambil ringkasan valuasi, daftar ahli waris, & riwayat | Login (Data sensitif disaring per role) | `-` | `ringkasan`, `ahli_waris`, `persetujuan`, `riwayat` | `200`, `401`, `500` |
| `POST / PUT` | `/warisan.php` | Mengatur porsi waris / ajukan perubahan ahli waris | Login + CSRF (Sesuai Role) | JSON data ahli waris / persetujuan | Status pembaruan warisan | `200`, `201`, `400`, `403`, `500` |
| `GET` | `/dokumen.php` | Daftar pengajuan pencairan & dokumen resmi | Login (Disaring per role) | `-` | `pencairan`, `dokumen_resmi` | `200`, `401`, `500` |
| `POST / PUT` | `/dokumen.php` | Ajukan pencairan / verifikasi & terbitkan dokumen | Login + CSRF (Sesuai Role) | JSON: aset, rekening tujuan, keterangan / status | Status pengajuan / dokumen | `200`, `201`, `400`, `403`, `500` |

## Catatan Pengujian Negatif
- Permintaan mutasi tanpa header `X-CSRF-Token` yang valid ditolak dengan status **`403 Forbidden`**.
- Permintaan tambah/ubah/hapus aset oleh peran non-admin (seperti `Kepala Keluarga` atau `Ahli Waris`) ditolak di server dengan status **`403 Forbidden`**.