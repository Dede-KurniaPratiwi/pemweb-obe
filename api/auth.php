<?php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Helper untuk memastikan user sudah login
function requireLogin(): void {
    if (empty($_SESSION['user_id'])) {
        http_response_code(401);
        echo json_encode(['status' => 'error', 'error' => 'Silakan login']);
        exit;
    }
}

// Helper untuk membatasi hak akses berdasarkan role tertentu (Role-Based Access Control)
function requireRole(array $roles): void {
    requireLogin();
    
    if (!in_array($_SESSION['role'] ?? '', $roles, true)) {
        http_response_code(403);
        echo json_encode(['status' => 'error', 'error' => 'Akses ditolak']);
        exit;
    }
}