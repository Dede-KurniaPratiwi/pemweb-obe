# Dokumentasi API - Portal Warisan & Aset Pusaka Keluarga (PASTIKAN)#

Dokumen ini menjelaskan endpoint REST API sesuai implementasi aktual pada folder `api/`.

- **Base URL:** `http://localhost/pemweb-obe/api`
- **Format:** JSON (`Content-Type: application/json`)
- **Autentikasi:** sesi PHP (cookie `PHPSESSID`), dibuat melalui `login.php`
- **Server lokal:** Laragon 5 (Apache, PHP, MySQL)

## 1. Struktur Tabel `aset`

| Kolom | Tipe | Null | Default | Dipakai API |
|---|---|---|---|---|
| `id` | bigint unsigned, auto_increment, PK | Tidak | - | Ya |
| `nama` | varchar(120) | Tidak | - | Ya |
| `kategori` | varchar(80) | Tidak | - | Ya |
| `jumlah` | int unsigned | Tidak | 0 | Ya |
| `kondisi` | enum('Baik','Perlu Cek','Rusak') | Tidak | Baik | Belum |
| `lokasi` | varchar(150) | Tidak | Brankas Utama Notaris | Belum |
| `tanggal_perolehan` | date | Ya | NULL | Belum |
| `created_at` | timestamp | Ya | CURRENT_TIMESTAMP | Belum |
| `updated_at` | timestamp | Ya | CURRENT_TIMESTAMP (on update) | Belum |

Endpoint `alat.php` saat ini hanya membaca dan menulis kolom `id`, `nama`, `kategori`, dan `jumlah`. Kolom lain terisi nilai bawaan database (lihat bagian Keterbatasan).

## 2. Ringkasan Endpoint

| Method | Path | Tujuan | Parameter / Body | Sukses | Gagal |
|---|---|---|---|---|---|
| POST | `/login.php` | Login dan membuat sesi | body: `email`, `password` | 200 | 400, 401, 405 |
| POST | `/logout.php` | Mengakhiri sesi | - | 200 | 405 |
| GET | `/me.php` | Profil pengguna yang login | - | 200 | 401, 404 |
| GET | `/alat.php` | Daftar aset (search, filter, pagination) | query opsional: `search`, `kategori`, `page`, `limit` | 200 | 400, 401, 500 |
| GET | `/alat.php?id={id}` | Detail satu aset | query: `id` (integer) | 200 | 400, 401, 404, 500 |
| POST | `/alat.php` | Menambah aset | body: `nama`, `kategori`, `jumlah` | 201 | 400, 401, 500 |
| PUT / PATCH | `/alat.php?id={id}` | Mengubah aset | query: `id`; body: `nama`, `kategori`, `jumlah` | 200 | 400, 401, 404, 500 |
| DELETE | `/alat.php?id={id}` | Menghapus aset (khusus admin) | query: `id` (integer) | 200 | 400, 401, 403, 404, 500 |

Semua method pada `alat.php` wajib login (`requireLogin()`). Method DELETE hanya untuk role `admin` (`requireRole(['admin'])`). Method selain GET, POST, PUT, PATCH, dan DELETE dibalas 405.

## 3. Aturan Validasi (POST dan PUT/PATCH)

| Field | Aturan |
|---|---|
| `nama` | Wajib, string, tidak kosong setelah `trim()` |
| `kategori` | Wajib, string, tidak kosong setelah `trim()` |
| `jumlah` | Wajib, bilangan bulat, minimal 0 |
| `id` (query) | Bilangan bulat valid |
| `page` (query) | Bilangan bulat, minimal 1 |
| `limit` (query) | Bilangan bulat, 1 sampai 100 |

Seluruh kueri database memakai PDO prepared statement. Nilai `page` dan `limit` divalidasi sebagai integer sebelum dipakai pada klausa `LIMIT` dan `OFFSET`.

## 4. Detail Endpoint

### 4.1 GET `/alat.php` - Daftar aset

Parameter query (semuanya opsional):

| Parameter | Fungsi |
|---|---|
| `search` | Mencari pada kolom `nama` (`LIKE %kata%`) |
| `kategori` | Menyaring kategori, pencocokan persis |
| `page` | Nomor halaman (mengaktifkan pagination) |
| `limit` | Jumlah data per halaman, default 10 bila `page` dikirim |

Pagination hanya aktif bila `page` atau `limit` dikirim. Tanpa keduanya, seluruh data dikembalikan. Data diurutkan menurut `id` naik.

Contoh: `GET /alat.php`

Respons 200:

```json
{
  "status": "success",
  "count": 2,
  "total": 2,
  "data": [
    { "id": 1, "nama": "Pusaka Leluhur Sakti", "kategori": "Keris Pusaka", "jumlah": 2 },
    { "id": 2, "nama": "Keris Pusaka", "kategori": "Pusaka", "jumlah": 7 }
  ]
}
```

Contoh dengan pencarian: `GET /alat.php?search=keris` mengembalikan `count` 1 dan hanya aset berid 2.

Contoh dengan pagination: `GET /alat.php?page=1&limit=1`

Respons 200:

```json
{
  "status": "success",
  "count": 1,
  "total": 2,
  "data": [
    { "id": 1, "nama": "Pusaka Leluhur Sakti", "kategori": "Keris Pusaka", "jumlah": 2 }
  ],
  "pagination": { "page": 1, "limit": 1, "total_pages": 2 }
}
```

Keterangan: `count` adalah jumlah data pada respons ini, `total` adalah jumlah seluruh data yang cocok dengan filter sebelum dibatasi `LIMIT`.

Respons 400 (contoh `?limit=0`):

```json
{ "status": "error", "error": "Parameter page harus bilangan bulat >= 1 dan limit harus 1 sampai 100." }
```

### 4.2 GET `/alat.php?id={id}` - Detail aset

Respons 200:

```json
{
  "status": "success",
  "data": { "id": 2, "nama": "Keris Pusaka", "kategori": "Pusaka", "jumlah": 7 }
}
```

Respons 400 (contoh `?id=abc`):

```json
{ "status": "error", "error": "ID aset tidak valid." }
```

Respons 404 (contoh `?id=99999`):

```json
{ "status": "error", "error": "Aset dengan ID tersebut tidak ditemukan." }
```

### 4.3 POST `/alat.php` - Tambah aset

Body:

```json
{ "nama": "Bukti CRUD", "kategori": "Barang Pusaka", "jumlah": 1 }
```

Respons 201:

```json
{
  "status": "success",
  "message": "Aset pusaka berhasil ditambahkan.",
  "data": { "id": 8, "nama": "Bukti CRUD", "kategori": "Barang Pusaka", "jumlah": 1 }
}
```

Respons 400 (nama kosong, jumlah negatif, jumlah bukan angka, atau JSON rusak):

```json
{ "status": "error", "error": "Data aset tidak valid atau tidak lengkap." }
```

### 4.4 PUT / PATCH `/alat.php?id={id}` - Ubah aset

Body sama seperti POST (semua field wajib).

Respons 200:

```json
{
  "status": "success",
  "message": "Aset pusaka berhasil diperbarui.",
  "data": { "id": 8, "nama": "Bukti CRUD", "kategori": "Barang Pusaka", "jumlah": 3 }
}
```

Respons 400:

- ID tidak valid: `{ "status": "error", "error": "ID aset tidak valid atau tidak disertakan." }`
- Data tidak valid: `{ "status": "error", "error": "Data pembaruan aset tidak valid atau tidak lengkap." }`

Respons 404:

```json
{ "status": "error", "error": "Aset dengan ID tersebut tidak ditemukan atau data tidak mengalami perubahan." }
```

### 4.5 DELETE `/alat.php?id={id}` - Hapus aset (admin)

Respons 200:

```json
{ "status": "success", "message": "Aset pusaka berhasil dihapus." }
```

Respons 400: `{ "status": "error", "error": "ID aset tidak valid atau tidak disertakan." }`

Respons 404: `{ "status": "error", "error": "Aset dengan ID tersebut tidak ditemukan." }`

## 5. Autentikasi

### 5.1 POST `/login.php`

Body: `{ "email": "...", "password": "..." }`

Respons 200:

```json
{ "status": "success", "message": "Login berhasil", "role": "admin", "nama": "Dr. Notaris Utama, S.H., M.Kn." }
```

Respons 400: `{ "status": "error", "error": "Email dan password wajib diisi" }`

Respons 401: `{ "status": "error", "error": "Email atau password salah" }`

Respons 405 (bukan POST): `{ "status": "error", "error": "Metode HTTP tidak diizinkan." }`

Pesan 401 sengaja tidak membedakan email salah dan password salah. Password dibandingkan dengan hash melalui `password_verify`.

### 5.2 POST `/logout.php`

Respons 200: `{ "status": "success", "message": "Logout berhasil, sesi telah selesai." }`

Respons 405 (bukan POST): `{ "status": "error", "error": "Metode request tidak diizinkan. Gunakan POST." }`

### 5.3 GET `/me.php`

Respons 200: `{ "status": "success", "data": { "id": 1, "nama": "...", "email": "...", "role": "admin" } }`

Respons 404: `{ "status": "error", "error": "User tidak ditemukan." }`

## 6. Format dan Daftar Respons Error

Semua error memakai format seragam: field `status` bernilai `error` dan field `error` berisi pesan.

| Status | Kondisi | Body |
|---|---|---|
| 400 | Parameter atau body tidak valid | `{ "status": "error", "error": "<pesan>" }` |
| 401 | Belum login | `{ "status": "error", "error": "Silakan login" }` |
| 403 | Login tetapi bukan admin (DELETE) | `{ "status": "error", "error": "Akses ditolak" }` |
| 404 | Data tidak ditemukan | `{ "status": "error", "error": "<pesan>" }` |
| 405 | Method HTTP tidak didukung | `{ "status": "error", "error": "Metode HTTP tidak diizinkan." }` |
| 500 | Kesalahan database (`PDOException`) | `{ "status": "error", "error": "Terjadi kesalahan pada server basis data." }` |
| 500 | Kesalahan internal lain (`Throwable`) | `{ "status": "error", "error": "Terjadi kesalahan internal pada server." }` |

Respons 500 sengaja generik agar detail internal (nama database, host, path file, isi kueri) tidak bocor ke klien. Detail kesalahan dicatat di log server melalui `error_log()`.

## 7. Keterbatasan yang Diketahui

1. **Kolom `kondisi`, `lokasi`, dan `tanggal_perolehan` belum dipakai API.** Endpoint hanya membaca dan menulis `id`, `nama`, `kategori`, dan `jumlah`. Akibatnya data baru mendapat nilai bawaan database (`kondisi` Baik, `lokasi` Brankas Utama Notaris), dan isian Kondisi serta Tanggal pada form diabaikan server. Antarmuka menampilkan "undefined" untuk kondisi dan lokasi karena kedua field itu tidak ada pada respons.
2. **PUT dengan data identik dibalas 404.** Keberhasilan ditentukan oleh `rowCount() > 0`, sedangkan MySQL melaporkan 0 baris terpengaruh bila nilai baru sama dengan nilai lama. Perbaikan yang dapat diterapkan: opsi PDO `PDO::MYSQL_ATTR_FOUND_ROWS => true`.
3. **DELETE sukses dibalas 200 beserta pesan**, bukan 204. Frontend memeriksa `response.ok` dan `status` pada isi respons.
4. **Cakupan pencarian berbeda.** Parameter `search` pada API hanya mencari kolom `nama`, sedangkan kolom pencarian pada antarmuka menyaring nama dan kategori di sisi klien.
5. **Tombol filter "Baik" dan "Perlu Cek" pada antarmuka** memanggil `?kategori=...`, padahal keduanya adalah nilai kondisi, bukan kategori, sehingga hasilnya kosong sampai kolom `kondisi` didukung API.