<?php
declare(strict_types=1);

/**
 * Contoh konfigurasi koneksi basis data PDO.
 * Salin file ini menjadi config/database.php lalu sesuaikan kredensial lokal.
 * Jangan commit config/database.php ke Git (sudah tercantum di .gitignore).
 */
function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $name = getenv('DB_NAME') ?: 'pemweb_obe';
    $user = getenv('DB_USER') ?: 'YOUR_DB_USER';
    $pass = getenv('DB_PASS') ?: 'YOUR_DB_PASSWORD';

    $dsn = "mysql:host={$host};dbname={$name};charset=utf8mb4";

    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]);

    return $pdo;
}
