USE pemweb_obe;

-- Hapus tabel lama yang berelasi terlebih dahulu (urutan dibalik agar tidak error constraint)
DROP TABLE IF EXISTS peminjaman;
DROP TABLE IF EXISTS alat;
DROP TABLE IF EXISTS users;

-- 1. Tabel Users (Aktor / Pengguna Portal Keluarga)
CREATE TABLE users (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('Notaris','Kepala Keluarga','Ahli Waris') NOT NULL DEFAULT 'Ahli Waris',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabel Aset (Pusaka, Surat Berharga, Properti Keluarga)
CREATE TABLE aset (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(120) NOT NULL,
    kategori VARCHAR(80) NOT NULL,
    jumlah INT UNSIGNED NOT NULL DEFAULT 0,
    kondisi ENUM('Baik','Perlu Cek','Rusak') NOT NULL DEFAULT 'Baik',
    lokasi VARCHAR(150) NOT NULL DEFAULT 'Brankas Utama Notaris',
    tanggal_perolehan DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 3. Tabel Riwayat Distribusi / Pengelolaan Aset (Relasi One-to-Many dengan Users dan Aset)
CREATE TABLE distribusi_aset (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    aset_id BIGINT UNSIGNED NOT NULL,
    jumlah_diserahkan INT UNSIGNED NOT NULL DEFAULT 1,
    tanggal_serah DATE NOT NULL,
    keterangan TEXT NULL,
    status ENUM('Diajukan','Disetujui','Selesai','Ditolak') NOT NULL DEFAULT 'Diajukan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_distribusi_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_distribusi_aset FOREIGN KEY (aset_id) REFERENCES aset(id)
);


CREATE INDEX idx_aset_kategori ON aset(kategori);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_distribusi_status ON distribusi_aset(status);

SELECT * FROM users;