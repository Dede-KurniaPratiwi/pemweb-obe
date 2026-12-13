<?php
header('Content-Type: application/json');
require_once 'auth.php'; // auth.php sudah menjalankan session_start()

// Logout via POST (membersihkan sesi server dan kuki)
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $rawInput = file_get_contents('php://input');
    $input = json_decode($rawInput, true);

    if (!empty($_SESSION['csrf'])) {
        requireCsrfToken(is_array($input) ? $input : null);
    }

    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 42000,
            'path' => $params['path'],
            'domain' => $params['domain'],
            'secure' => (bool) $params['secure'],
            'httponly' => (bool) $params['httponly'],
            'samesite' => $params['samesite'] ?? 'Lax',
        ]);
    }

    session_destroy();

    http_response_code(200);
    echo json_encode([
        'status' => 'success',
        'message' => 'Logout berhasil, sesi telah selesai.'
    ]);
    exit;
} else {
    http_response_code(405);
    echo json_encode([
        'status' => 'error',
        'error' => 'Metode request tidak diizinkan. Gunakan POST.'
    ]);
}