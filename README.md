# PASTIKAN — Portal Warisan & Aset Pusaka Keluarga

**PASTIKAN** adalah aplikasi web manajemen inventaris aset pusaka keluarga, simulasi pembagian warisan (berbasis KUHPerdata dan Kompilasi Hukum Islam/KHI), serta pengawasan administrasi dokumen dan pencairan secara transparan.

🌐 **Live Deployment:** (https://pastikan-warisan.infinityfreeapp.com)

---

## 1. Nama dan Tujuan Aplikasi
- **Nama Aplikasi:** PASTIKAN (*Portal Warisan & Aset Pusaka Keluarga*)
- **Tujuan:** Menyediakan platform terpusat yang aman dan terstruktur bagi keluarga dan notaris untuk mencatat aset pusaka beserta nilai estimasinya, memantau riwayat distribusi, mengajukan sanggahan/pencairan, serta mengelola dokumen resmi warisan secara digital.

## 2. Masalah & Pengguna Sasaran
**Masalah yang Diselesaikan:**
- Pencatatan aset keluarga yang masih tersebar/manual rawan hilang, tidak terpantau kondisinya, dan memicu kesalahpahaman antarkeluarga.
- Belum adanya transparansi alur pengajuan pencairan dan status verifikasi dokumen ahli waris.

**Pengguna Sasaran (Multi-Role RBAC):**
1. **Notaris / Admin:** Pengawasan penuh portal, manajemen CRUD data aset & valuasi, verifikasi pendaftaran anggota baru, pengelolaan porsi waris, serta penerbitan dokumen resmi.
2. **Kepala Keluarga:** Pemantauan aset, persetujuan pengajuan pencairan/perubahan ahli waris, serta pengawasan riwayat pengelolaan.
3. **Anggota Keluarga / Ahli Waris:** Memantau daftar aset & hak waris pribadi, mengajukan sanggahan atau pencairan dana, serta mengunduh dokumen resmi siap terbit.

## 3. Fitur Utama
- **Autentikasi & Role-Based Access Control (RBAC):** Gerbang pilih peran (*Role Gate*), login terverifikasi sesi server, dan pendaftaran akun anggota baru dengan antrean verifikasi.
- **Manajemen Data Aset & Valuasi Live:** CRUD aset pusaka lengkap dengan kondisi (`Baik`, `Perlu Cek`, `Rusak`), nilai estimasi Rupiah, serta konversi kurs USD otomatis (*live* via `open.er-api.com`).
- **Pembagian Warisan & Dasar Hukum:** Referensi KUHPerdata & KHI, daftar ahli waris terdata, simulasi porsi pembagian otomatis, dan *tooltip* `(i)` referensi bukti pendukung.
- **Pengajuan Pencairan & Kotak Sanggahan:** Formulir pencairan dengan pemisahan input *Aset* dan *Rekening Bank Tujuan*, serta alur persetujuan berjenjang (Notaris → Kepala Keluarga).
- **Dashboard Dokumen Resmi:** Pemantauan status dokumen dan modal **Dokumen Siap Terbit** untuk unduh dokumen terverifikasi.
- **Tema Adaptif:** Mendukung *Light Mode* dan *Dark Mode* dengan gaya antarmuka *Liquid Glass*.

## 4. Arsitektur & Tech Stack
- **Frontend:** HTML5, CSS3 (`styles.css` — *Liquid Glass UI*), Vanilla JavaScript (`js/app.js`, `js/tampilan.js`, `js/utils.js`).
- **Backend:** PHP 8.4 (Native REST-style JSON API di folder `api/`).
- **Basis Data:** MySQL / MariaDB menggunakan **PDO** (*Prepared Statements*).
- **Keamanan:** Session cookies (`HttpOnly`, `SameSite=Lax`), CSRF Token (`X-CSRF-Token`), `password_hash()`/`password_verify()`, dan validasi peran sisi server (`api/auth.php`).
- **Hosting & CI:** InfinityFree (Production), Laragon 5 (Lokal), GitHub Actions (`.github/workflows/php-lint.yml`).

## 5. Persyaratan & Instalasi Lokal (Laragon 5 + PHP 8.4)
**Prasyarat:**
- Nyalakan **Apache** dan **MySQL** di Laragon 5 (**Start All**).
- Git & Browser modernBuka **MySQL Workbench** (hubungkan ke koneksi lokal `127.0.0.1:3306`) atau **phpMyAdmin** (`http://localhost/phpmyadmin`), buat database bernama `pemweb_obe`, lalu jalankan/impor berkas `SQL.sql`.

**Langkah Instalasi:**
1. *Clone repository* ke folder web Laragon:
   ```bash
   cd C:\laragon\www
   git clone (https://github.com/Dede-KurniaPratiwi/pemweb-obe.git)