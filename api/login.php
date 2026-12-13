<?php
// Paksa buang cache file di server lokal
if (function_exists('opcache_invalidate')) {
    opcache_invalidate(__FILE__, true);
}

header('Content-Type: application/json');
require_once '../config/database.php';
require_once 'auth.php';

$method = $_SERVER['REQUEST_METHOD'];

// --- ENDPOINT LOGIN ---
if ($method === 'POST') {
    try {
        if (!isset($pdo) && function_exists('db')) {
            $pdo = db();
        }

        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);

        $email = $input['email'] ?? $_POST['email'] ?? '';
        $password = $input['password'] ?? $_POST['password'] ?? '';

        if (empty($email) || empty($password)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Email dan password wajib diisi']);
            exit;
        }

        $stmt = $pdo->prepare('SELECT id, nama, email, password_hash, role FROM users WHERE email = :email');
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$user || !password_verify($password, $user['password_hash'])) {
            http_response_code(401);
            echo json_encode(['status' => 'error', 'error' => 'Email atau password salah']);
            exit;
        }

        session_regenerate_id(true);

        $_SESSION['user_id'] = (int)$user['id'];
        $_SESSION['role'] = trim($user['role']);
        $_SESSION['nama'] = $user['nama'];
        $_SESSION['csrf'] = bin2hex(random_bytes(32));

        echo json_encode([
            'status' => 'success',
            'message' => 'Login berhasil',
            'role' => trim($user['role']),
            'nama' => $user['nama'],
            'csrf' => $_SESSION['csrf']
        ], JSON_UNESCAPED_UNICODE);
        exit;
    } catch (Throwable $e) {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'error' => 'Terjadi kesalahan pada server.']);
        exit;
    }
}

http_response_code(405);
echo json_encode(['status' => 'error', 'error' => 'Metode HTTP tidak diizinkan.']);