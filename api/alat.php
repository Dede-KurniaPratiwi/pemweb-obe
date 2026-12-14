<?php
header('Content-Type: application/json');
require_once '../config/database.php';
require_once 'auth.php';

// Ini akan melindungi SELURUH method (GET, POST, DELETE, dll) 
// sehingga wajib login terlebih dahulu.
requireLogin(); 

$method = $_SERVER['REQUEST_METHOD'];

try {
    // --- METHOD GET: Mengambil Daftar Aset atau Detail Berdasarkan ID ---
    if ($method === 'GET') {
        $id = $_GET['id'] ?? null;

        // Jika ada parameter ID, ambil data spesifik (GET by ID)
        if ($id !== null) {
            if (!filter_var($id, FILTER_VALIDATE_INT)) {
                http_response_code(400);
                echo json_encode(["status" => "error", "error" => "ID aset tidak valid."], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $stmt = db()->prepare("SELECT id, nama, kategori, jumlah, kondisi, lokasi, nilai_estimasi FROM aset WHERE id = ?");
            $stmt->execute([$id]);
            $alat = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$alat) {
                http_response_code(404);
                echo json_encode(["status" => "error", "error" => "Aset dengan ID tersebut tidak ditemukan."], JSON_UNESCAPED_UNICODE);
                exit;
            }

            http_response_code(200);
            echo json_encode(["status" => "success", "data" => $alat], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // Jika tidak ada ID, ambil daftar koleksi (pencarian, filter, dan pagination opsional)
        $search = trim((string)($_GET['search'] ?? ''));
        $kategori = trim((string)($_GET['kategori'] ?? ''));

        // Pagination aktif hanya jika client mengirim ?page= atau ?limit=
        // (tanpa keduanya, seluruh data dikembalikan agar frontend lama tetap berjalan)
        $paginated = isset($_GET['page']) || isset($_GET['limit']);
        $page = 1;
        $limit = 10;

        if ($paginated) {
            $page = filter_var($_GET['page'] ?? 1, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            $limit = filter_var($_GET['limit'] ?? 10, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1, 'max_range' => 100]]);

            if ($page === false || $limit === false) {
                http_response_code(400);
                echo json_encode(["status" => "error", "error" => "Parameter page harus bilangan bulat >= 1 dan limit harus 1 sampai 100."], 
                JSON_UNESCAPED_UNICODE);
                exit;
            }
        }

        $where = " WHERE 1=1";
        $params = [];

        if ($search !== '') {
            $where .= " AND nama LIKE ?";
            $params[] = "%$search%";
        }

        if ($kategori !== '') {
            $where .= " AND kategori = ?";
            $params[] = $kategori;
        }

        // Hitung total data yang cocok dengan filter (sebelum dibatasi LIMIT)
        $stmtTotal = db()->prepare("SELECT COUNT(*) FROM aset" . $where);
        $stmtTotal->execute($params);
        $total = (int)$stmtTotal->fetchColumn();

        $sql = "SELECT id, nama, kategori, jumlah, kondisi, lokasi, nilai_estimasi FROM aset" . $where . " ORDER BY id ASC";
        if ($paginated) {
            // $limit dan $offset sudah divalidasi sebagai integer, jadi aman dipakai langsung
            $offset = ($page - 1) * $limit;
            $sql .= " LIMIT " . (int)$limit . " OFFSET " . (int)$offset;
        }

        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $alats = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $response = [
            "status" => "success",
            "count" => count($alats),
            "total" => $total,
            "data" => $alats
        ];
        if ($paginated) {
            $response["pagination"] = [
                "page" => $page,
                "limit" => $limit,
                "total_pages" => (int)ceil($total / $limit)
            ];
        }

        http_response_code(200);
        echo json_encode($response, JSON_UNESCAPED_UNICODE);
        exit;
    }

    // --- METHOD POST: Menambahkan Aset Baru ---
    if ($method === 'POST') {
        requireRole(['admin', 'Notaris']);

        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);
        if (!is_array($input)) {
            $input = $_POST;
        }
        requireCsrfToken($input);

        $nama = trim((string)($input['nama'] ?? ''));
        $kategori = trim((string)($input['kategori'] ?? ''));
        $jumlah = filter_var($input['jumlah'] ?? null, FILTER_VALIDATE_INT);
        $nilai = max(0, (int)($input['nilai_estimasi'] ?? 0));
        $kondisi = trim((string)($input['kondisi'] ?? 'Baik'));
        if (!in_array($kondisi, ['Baik', 'Perlu Cek', 'Rusak'], true)) {
            $kondisi = 'Baik';
        }

        if ($nama === '' || $kategori === '' || $jumlah === false || $jumlah < 0) {
            http_response_code(400);
            echo json_encode(["status" => "error", "error" => "Data aset tidak valid atau tidak lengkap."], 
            JSON_UNESCAPED_UNICODE);
            exit;
        }

        $stmt = db()->prepare("INSERT INTO aset (nama, kategori, jumlah, kondisi, nilai_estimasi) VALUES (:nama, :kategori, :jumlah, :kondisi, :nilai_estimasi)");
        $stmt->execute(['nama' => $nama, 'kategori' => $kategori, 'jumlah' => $jumlah, 'kondisi' => $kondisi, 'nilai_estimasi' => $nilai]);
        http_response_code(201);
        echo json_encode([
            "status" => "success",
            "message" => "Aset pusaka berhasil ditambahkan.",
            "data" => [
                "id" => (int)db()->lastInsertId(),
                "nama" => $nama,
                "kategori" => $kategori,
                "jumlah" => $jumlah,
                "kondisi" => $kondisi,
                "nilai_estimasi" => $nilai
            ]
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // --- METHOD PUT / PATCH: Memperbarui Aset Berdasarkan ID ---
    if ($method === 'PUT' || $method === 'PATCH') {
        requireRole(['admin', 'Notaris']);

        $id = $_GET['id'] ?? null;
        
        if (!$id || !filter_var($id, FILTER_VALIDATE_INT)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "error" => "ID aset tidak valid atau tidak disertakan."], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);
        requireCsrfToken(is_array($input) ? $input : null);

        $nama = trim((string)($input['nama'] ?? ''));
        $kategori = trim((string)($input['kategori'] ?? ''));
        $jumlah = filter_var($input['jumlah'] ?? null, FILTER_VALIDATE_INT);
        $nilai = max(0, (int)($input['nilai_estimasi'] ?? 0));
        $kondisi = trim((string)($input['kondisi'] ?? 'Baik'));
        if (!in_array($kondisi, ['Baik', 'Perlu Cek', 'Rusak'], true)) {
            $kondisi = 'Baik';
        }

        if ($nama === '' || $kategori === '' || $jumlah === false || $jumlah < 0) {
            http_response_code(400);
            echo json_encode(["status" => "error", "error" => "Data pembaruan aset tidak valid atau tidak lengkap."], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $stmt = db()->prepare("UPDATE aset SET nama = :nama, kategori = :kategori, jumlah = :jumlah, kondisi = :kondisi, nilai_estimasi = :nilai_estimasi WHERE id = :id");
        $stmt->execute([
            'nama' => $nama,
            'kategori' => $kategori,
            'jumlah' => $jumlah,
            'kondisi' => $kondisi,
            'nilai_estimasi' => $nilai,
            'id' => $id
        ]);

        if ($stmt->rowCount() > 0) {
            http_response_code(200);
            echo json_encode([
                "status" => "success",
                "message" => "Aset pusaka berhasil diperbarui.",
                "data" => [
                    "id" => (int)$id,
                    "nama" => $nama,
                    "kategori" => $kategori,
                    "jumlah" => $jumlah,
                    "nilai_estimasi" => $nilai
                ]
            ], JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(404);
            echo json_encode(["status" => "error", "error" => "Aset dengan ID tersebut tidak ditemukan atau data tidak mengalami perubahan."], 
            JSON_UNESCAPED_UNICODE);
        }
        exit;
    }

    // --- METHOD DELETE: Menghapus Aset dari Database ---
    if ($method === 'DELETE') {
        // Hanya role 'admin' / 'Notaris' yang boleh menghapus
        requireRole(['admin', 'Notaris']);
        $rawInput = file_get_contents('php://input');
        $input = json_decode($rawInput, true);
        requireCsrfToken(is_array($input) ? $input : null); 

        $id = $_GET['id'] ?? null;
        
        if (!$id || !filter_var($id, FILTER_VALIDATE_INT)) {
            http_response_code(400);
            echo json_encode(["status" => "error", "error" => "ID aset tidak valid atau tidak disertakan."], 
            JSON_UNESCAPED_UNICODE);
            exit;
        }

        $stmt = db()->prepare("DELETE FROM aset WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() > 0) {
            http_response_code(200);
            echo json_encode(["status" => "success", "message" => "Aset pusaka berhasil dihapus."], 
            JSON_UNESCAPED_UNICODE);
        } else {
            http_response_code(404);
            echo json_encode(["status" => "error", "error" => "Aset dengan ID tersebut tidak ditemukan."], 
            JSON_UNESCAPED_UNICODE);
        }
        exit;
    }

    // Method selain yang di atas
    http_response_code(405);
    echo json_encode(["status" => "error", "error" => "Metode HTTP tidak diizinkan."], JSON_UNESCAPED_UNICODE);

} catch (PDOException $e) {
    error_log('[alat.php] PDOException: ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["status" => "error", "error" => "Terjadi kesalahan pada server basis data."], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    error_log('[alat.php] ' . get_class($e) . ': ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(["status" => "error", "error" => "Terjadi kesalahan internal pada server."], JSON_UNESCAPED_UNICODE);
}