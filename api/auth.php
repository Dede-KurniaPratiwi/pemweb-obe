<?php
ini_set('display_errors', '0');
ini_set('display_startup_errors', '0');
ini_set('log_errors', '1');

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

// Helper untuk memastikan user sudah login
function requireLogin(): void {
    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'error' => 'Silakan login'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// Helper untuk membatasi hak akses berdasarkan role tertentu (Role-Based Access Control)
function requireRole(array $roles): void {
    requireLogin();

    $userRole = strtolower(trim((string)($_SESSION['role'] ?? '')));
    $allowed = array_map(static fn(string $r): string => strtolower(trim($r)), $roles);

    if (!in_array($userRole, $allowed, true)) {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'error' => 'Akses ditolak'], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

// Membuat CSRF token sederhana berbasis session jika belum ada
function ensureCsrfToken(): string {
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

// Memverifikasi CSRF token dengan hash_equals() sebelum memproses perubahan state
function requireCsrfToken(?array $jsonInput = null): void {
    $token = $jsonInput['csrf']
        ?? $_POST['csrf']
        ?? $_SERVER['HTTP_X_CSRF_TOKEN']
        ?? '';

    $sessionToken = $_SESSION['csrf'] ?? '';

    if (!is_string($token) || $sessionToken === '' || !hash_equals($sessionToken, $token)) {
        http_response_code(403);
        echo json_encode([
            'status' => 'error',
            'error' => 'Permintaan tidak valid (CSRF token tidak cocok).'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}