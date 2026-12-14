<?php
header('Content-Type: application/json; charset=utf-8');
require_once '../config/database.php';
require_once 'auth.php';

if (!isset($pdo) && function_exists('db')) {
    $pdo = db();
}

$method = $_SERVER['REQUEST_METHOD'];

try {
    // 1. POST: Pendaftaran calon Anggota Keluarga (Publik)
    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
        $nama = trim((string)($input['nama'] ?? ''));
        $gender = trim((string)($input['jenis_kelamin'] ?? ''));
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $password = (string)($input['password'] ?? '');

        if ($nama === '' || !in_array($gender, ['Laki-laki', 'Perempuan'], true) || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Nama, jenis kelamin, email valid, dan password minimal 8 karakter wajib diisi.']);
            exit;
        }

        // Cek apakah email sudah ada di users atau pending_users
        $cekUser = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
        $cekUser->execute(['email' => $email]);
        $cekPending = $pdo->prepare('SELECT id, status FROM pending_users WHERE email = :email LIMIT 1');
        $cekPending->execute(['email' => $email]);

        if ($cekUser->fetch() || $cekPending->fetch()) {
            http_response_code(409);
            echo json_encode(['status' => 'error', 'error' => 'Email sudah terdaftar atau sedang dalam antrean verifikasi.']);
            exit;
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare('INSERT INTO pending_users (nama, jenis_kelamin, email, password_hash) VALUES (:nama, :gender, :email, :hash)');
        $stmt->execute([
            'nama' => $nama,
            'gender' => $gender,
            'email' => $email,
            'hash' => $hash,
        ]);

        echo json_encode(['status' => 'success', 'message' => 'Pendaftaran terkirim. Menunggu persetujuan Kepala Keluarga lalu verifikasi Notaris.']);
        exit;
    }

    // 2. GET: Daftar antrean pendaftaran (Hanya Kepala Keluarga & Notaris)
    if ($method === 'GET') {
        requireRole(['Notaris', 'admin', 'Kepala Keluarga']);
        $stmt = $pdo->query('SELECT id, nama, jenis_kelamin, email, status, catatan, created_at FROM pending_users ORDER BY created_at DESC');
        echo json_encode(['status' => 'success', 'data' => $stmt->fetchAll(PDO::FETCH_ASSOC)]);
        exit;
    }

    // 3. PATCH: Persetujuan Kepala Keluarga & Verifikasi Notaris
    if ($method === 'PATCH') {
        $input = json_decode(file_get_contents('php://input'), true) ?: [];
        requireCsrfToken($input);

        $id = (int)($input['id'] ?? 0);
        $aksi = trim((string)($input['aksi'] ?? ''));

        if ($id <= 0 || $aksi === '') {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Parameter id dan aksi wajib diisi.']);
            exit;
        }

        $stmt = $pdo->prepare('SELECT * FROM pending_users WHERE id = :id LIMIT 1');
        $stmt->execute(['id' => $id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);

        if (!$row) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'error' => 'Data pendaftaran tidak ditemukan.']);
            exit;
        }

        if ($aksi === 'izin-kepala' || $aksi === 'tolak-kepala') {
            requireRole(['Kepala Keluarga']);
            if ($row['status'] !== 'Menunggu Kepala Keluarga') {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'error' => 'Status pendaftaran tidak lagi menunggu Kepala Keluarga.']);
                exit;
            }
            $statusBaru = $aksi === 'izin-kepala' ? 'Menunggu Notaris' : 'Ditolak';
            $masukWaris = !empty($input['masuk_ahli_waris']);
            $catatan = $aksi === 'izin-kepala'
                ? ($masukWaris ? 'Masuk Ahli Waris' : 'Anggota Biasa')
                : 'Ditolak Kepala Keluarga';

            $upd = $pdo->prepare('UPDATE pending_users SET status = :st, catatan = :cat WHERE id = :id');
            $upd->execute(['st' => $statusBaru, 'cat' => $catatan, 'id' => $id]);
            echo json_encode([
                'status' => 'success',
                'message' => $aksi === 'izin-kepala'
                    ? "Disetujui Kepala Keluarga ($catatan), diteruskan ke Notaris."
                    : 'Pendaftaran ditolak Kepala Keluarga.'
            ]);
            exit;
        }

        if ($aksi === 'verifikasi-notaris' || $aksi === 'tolak-notaris') {
            requireRole(['Notaris', 'admin']);
            if ($row['status'] !== 'Menunggu Notaris') {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'error' => 'Pendaftaran harus disetujui Kepala Keluarga terlebih dahulu.']);
                exit;
            }

            if ($aksi === 'tolak-notaris') {
                $upd = $pdo->prepare('UPDATE pending_users SET status = "Ditolak" WHERE id = :id');
                $upd->execute(['id' => $id]);
                echo json_encode(['status' => 'success', 'message' => 'Pendaftaran ditolak oleh Notaris.']);
                exit;
            }

           $pdo->beginTransaction();
            $ins = $pdo->prepare('INSERT INTO users (nama, email, password_hash, role) VALUES (:nama, :email, :hash, "Ahli Waris")');
            $ins->execute([
                'nama' => $row['nama'],
                'email' => $row['email'],
                'hash' => $row['password_hash'],
            ]);

            if (($row['catatan'] ?? '') === 'Masuk Ahli Waris') {
                $insWaris = $pdo->prepare('INSERT INTO ahli_waris (nama, hubungan_keluarga, jenis_kelamin, golongan_waris, status_dokumen, status_verifikasi, aktif) VALUES (:nama, "Ahli Waris Terdaftar", :gender, "Golongan I", "Lengkap", "Terverifikasi", 1)');
                $insWaris->execute([
                    'nama' => $row['nama'],
                    'gender' => $row['jenis_kelamin'],
                ]);
            }

            $upd = $pdo->prepare('UPDATE pending_users SET status = "Disetujui" WHERE id = :id');
            $upd->execute(['id' => $id]);
            $pdo->commit();
        }

        http_response_code(400);
        echo json_encode(['status' => 'error', 'error' => 'Aksi tidak dikenali.']);
        exit;
    }

    http_response_code(405);
    echo json_encode(['status' => 'error', 'error' => 'Metode HTTP tidak diizinkan.']);
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['status' => 'error', 'error' => 'Terjadi kesalahan server.']);
}