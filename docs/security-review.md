# Laporan Security Review — Portal Warisan Keluarga (PASTIKAN)

Dokumen ini merangkum hasil audit dan perbaikan keamanan pada branch `security-review` sesuai **Modul Praktikum Pemrograman Web - OBE 2026 (Langkah 1–8)**.

---

## 1. Ringkasan Pelaksanaan Langkah 1–7

1. **Branch `security-review`:** Pekerjaan dilakukan pada branch `security-review` (terpisah dari `main`).
2. **SQL Injection (Prepared Statement):** Seluruh kueri pada `api/login.php`, `api/me.php`, dan `api/alat.php` telah menggunakan **PDO Prepared Statements** (`prepare()` + `execute()`), tanpa konkatenasi input pengguna ke string SQL.
3. **XSS (Output Escaping / `textContent`):** Ditemukan penggunaan `detailContainer.innerHTML` di `js/app.js` yang menyisipkan `item.lokasi`, `item.kondisi`, dan `item.jumlah` secara langsung. Telah diperbaiki menggunakan `document.createElement()` dan text node / `textContent`. Seluruh elemen lain di `js/app.js` dan `js/tampilan.js` telah menggunakan `textContent`.
4. **Access Control (Otorisasi Endpoint Modifikasi):** Sebelumnya di `api/alat.php`, hanya `DELETE` yang memeriksa `requireRole(['admin'])`, sedangkan `POST`, `PUT`, dan `PATCH` hanya memeriksa `requireLogin()` sehingga user non-admin (mis. `viewer` / `Ahli Waris`) masih dapat menambah atau mengubah data aset. Telah diperketat menjadi `requireRole(['admin', 'Notaris'])` pada `POST`, `PUT`, `PATCH`, dan `DELETE`, serta tombol Edit/Hapus di `js/app.js` hanya dirender untuk peran `admin` / `notaris`.
5. **CSRF Protection (`hash_equals()`):** Telah ditambahkan generator dan validator CSRF token berbasis `$_SESSION['csrf']` di `api/auth.php` (`ensureCsrfToken()`, `requireCsrfToken()` dengan `hash_equals()`). Token digenerate saat login (`api/login.php`), diekspos melalui `api/login.php` dan `api/me.php`, disisipkan ke `<input type="hidden" name="csrf" id="csrf-token">` pada `#form-alat` di `index.html`, dikirim oleh `js/app.js` dan `js/tampilan.js`, serta diverifikasi di `api/alat.php` (`POST`, `PUT`, `PATCH`, `DELETE`) dan `api/logout.php` (`POST`).
6. **Pemeriksaan Secret & Config Sensitif:** `config/database.php` telah ditambahkan ke `.gitignore` dan disediakan template aman `config/database.example.php`. Catatan: `config/database.php` masih tersimpan pada riwayat commit Git terdahulu sebelum commit `aaaff74`.
7. **Audit Dependensi (`composer audit`):** Proyek hanya memiliki `composer.json` (`"php": ">=8.4"`) tanpa dependensi pihak ketiga maupun `composer.lock` / `package.json`. Jalankan `composer audit` di terminal Laragon untuk mendokumentasikan status resmi (tidak ada dependensi pihak ketiga yang terpasang).

---

## 2. Tabel Temuan (Langkah 8)

| ID | Risiko | Bukti | Severity | Perbaikan | Retest Status |
|---|---|---|---|---|---|
| **SEC-01** | **Stored / DOM XSS** pada kartu detail aset | `js/app.js` sebelumnya menggunakan `detailContainer.innerHTML = "... ${item.lokasi} ... ${item.kondisi} ..."` tanpa escaping HTML. | **High** | Mengganti `innerHTML` menjadi `document.createElement()` dan teks aman (`textContent` / text node) di `js/app.js`. | **Perlu retest lokal** *(perbaikan kode selesai; uji payload `<img src=x onerror=alert(1)>` di browser)* |
| **SEC-02** | **Broken Access Control** pada endpoint modifikasi aset | `api/alat.php` method `POST`, `PUT`, dan `PATCH` hanya memanggil `requireLogin()`, tidak memanggil `requireRole(...)`. Role `viewer` / `Ahli Waris` dapat menambah/mengubah aset. Selain itu `js/app.js` menampilkan tombol Edit untuk semua peran login. | **High** | Menambahkan `requireRole(['admin', 'Notaris'])` pada `POST`, `PUT`, `PATCH`, dan `DELETE` di `api/alat.php` (case-insensitive di `api/auth.php`), serta membatasi tampilan tombol Edit/Hapus di `js/app.js`. | **Perlu retest lokal** *(uji `POST`/`PUT`/`DELETE` sebagai `viewer` via Postman, pastikan HTTP `403`)* |
| **SEC-03** | **Cross-Site Request Forgery (CSRF)** pada aksi pengubah state | `api/alat.php` (`POST`, `PUT`, `PATCH`, `DELETE`) dan `api/logout.php` (`POST`) sebelumnya tidak memverifikasi token CSRF berbasis session. | **Medium** | Menambahkan `ensureCsrfToken()` & `requireCsrfToken()` dengan `hash_equals()` di `api/auth.php`, menyertakan hidden input `csrf` pada `#form-alat` (`index.html`), mengirim token via `js/app.js` & `js/tampilan.js`, serta mewajibkan verifikasi di `api/alat.php` & `api/logout.php`. | **Perlu retest lokal** *(uji `POST`/`PUT`/`DELETE` tanpa token `csrf` -> harus `403`, dengan token valid -> `200`/`201`)* |
| **SEC-04** | **Konfigurasi Sensitif di Git & Hardcoded Credentials** | `config/database.php` sempat ter-commit pada riwayat Git sebelum `aaaff74`, dan belum ada template konfigurasi contoh. | **Medium** | Menambahkan `config/database.php` ke `.gitignore` dan membuat `config/database.example.php` berbasis environment variable. Jika repositori bersifat publik/memakai password produksi, rotasi kredensial dan bersihkan riwayat Git (`git filter-repo`). | **Mitigasi sebagian** *(`.gitignore` & template selesai; riwayat commit lama tercatat sebagai risiko)* |
| **SEC-05** | **SQL Injection** (Pemeriksaan kueri database) | Seluruh kueri di `api/login.php`, `api/me.php`, dan `api/alat.php` sudah memakai PDO `prepare()` + `execute()`. Nilai `LIMIT`/`OFFSET` divalidasi dengan `FILTER_VALIDATE_INT`. | **Low / Info** | Tidak ditemukan konkatenasi input user. Dipertahankan dengan PDO prepared statement (`ATTR_EMULATE_PREPARES => false`). | **Aman (verifikasi statis)** *(uji payload `' OR '1'='1` di login & `?search=`)* |
| **SEC-06** | **Cookie Sesi Tanpa Flag `HttpOnly` / `SameSite` Eksplisit** | `api/auth.php` memanggil `session_start()` tanpa konfigurasi eksplisit `httponly` dan `samesite`, sedangkan `api/login.php` memanggil `session_start()` terpisah. | **Low** | Menyeragamkan inisialisasi sesi melalui `api/auth.php` dengan `session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax'])` dan rotasi token CSRF saat login. | **Perlu retest lokal** *(verifikasi header `Set-Cookie` di DevTools/Postman)* |

---

## 3. Panduan Uji Ulang (Retest) Lokal di Laragon

1. Jalankan **Laragon 5 (`Start All`)** dan pastikan database `pemweb_obe` aktif serta berisi user dengan peran `admin` (atau `Notaris`) dan `viewer` (atau `Ahli Waris`).
2. **Uji `composer audit`** di Terminal Laragon:
   ```bash
   composer audit
   ```
   *(Dokumentasikan output-nya: proyek tidak memasang paket vendor pihak ketiga / tidak ada `composer.lock`).*
3. **Uji Access Control (Langkah 4) & CSRF (Langkah 5) via Postman / Thunder Client:**
   * `POST http://localhost/pemweb-obe/api/login.php` sebagai **viewer** -> salin `csrf` dari respons JSON.
   * `POST http://localhost/pemweb-obe/api/alat.php` dengan body JSON + `csrf` valid -> hasil yang diharapkan: **`403 Akses ditolak`**.
   * `POST http://localhost/pemweb-obe/api/login.php` sebagai **admin / Notaris** -> salin `csrf` baru dari respons JSON.
   * `POST http://localhost/pemweb-obe/api/alat.php` **tanpa** `csrf` -> hasil yang diharapkan: **`403 Permintaan tidak valid (CSRF token tidak cocok).`**.
   * `POST http://localhost/pemweb-obe/api/alat.php` **dengan** `csrf` valid (di body JSON `"csrf": "..."` atau header `X-CSRF-Token`) -> hasil yang diharapkan: **`201 Created`**.
4. **Uji XSS & UI di Browser (`http://localhost/pemweb-obe/`):**
   * Tambahkan aset dengan nama/lokasi mengandung `<script>alert(1)</script>` atau `<img src=x onerror=alert(1)>` (sebagai admin), buka tombol **Detail**, dan pastikan teks tampil sebagai teks biasa tanpa memicu pop-up JavaScript.
