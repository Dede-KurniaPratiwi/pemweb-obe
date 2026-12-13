<?php
header('Content-Type: application/json');
require_once 'auth.php'; // Memuat sesi dan fungsi requireLogin()
require_once __DIR__ . '/../config/database.php';

if (empty($_SESSION['user_id'])) {
    http_response_code(200);
    echo json_encode([
        "status" => "guest",
        "data" => null
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// Ambil data profil dari database berdasarkan session user_id yang aktif
$stmt = db()->prepare("SELECT id, nama, email, role FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$user) {
    http_response_code(404);
    echo json_encode(["status" => "error", "error" => "User tidak ditemukan."]);
    exit;
}

$csrfToken = ensureCsrfToken();

http_response_code(200);
echo json_encode([
    "status" => "success",
    "data" => $user,
    "csrf" => $csrfToken
], JSON_UNESCAPED_UNICODE);