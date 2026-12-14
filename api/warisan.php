<?php
header('Content-Type: application/json');
require_once '../config/database.php';
require_once 'auth.php';

requireLogin();

$method = $_SERVER['REQUEST_METHOD'];
$role = strtolower(trim((string)($_SESSION['role'] ?? '')));
$userId = (int)($_SESSION['user_id'] ?? 0);
$isAdmin = in_array($role, ['admin', 'notaris'], true);
$isKepala = in_array($role, ['kepala', 'kepala keluarga'], true);

try {
    // --- GET: Ringkasan, Daftar Ahli Waris, Permintaan Persetujuan, & Riwayat ---
    if ($method === 'GET') {
        // 1. Ringkasan aktual dari tabel aset & ahli_waris
        $asetStat = db()->query("SELECT COUNT(*) AS jumlah_aset, COALESCE(SUM(nilai_estimasi), 0) AS total_nilai FROM aset")->fetch(PDO::FETCH_ASSOC);
        $warisStat = db()->query("SELECT COUNT(*) AS total_ahli, SUM(CASE WHEN status_verifikasi = 'Terverifikasi' THEN 1 ELSE 0 END) AS terverifikasi FROM ahli_waris WHERE aktif = 1")->fetch(PDO::FETCH_ASSOC);

        $totalAhli = (int)($warisStat['total_ahli'] ?? 0);
        $terverifikasi = (int)($warisStat['terverifikasi'] ?? 0);
        $statusDoc = $totalAhli === 0
            ? 'Belum ada data'
            : ($terverifikasi === $totalAhli ? 'Semua Terverifikasi' : "$terverifikasi / $totalAhli Terverifikasi");

        // 2. Daftar ahli waris (batasi detail dokumen/keterangan pribadi untuk non-Admin & non-Kepala)
        $rows = db()->query("SELECT id, nama, hubungan_keluarga, jenis_kelamin, golongan_waris, status_dokumen, status_verifikasi, dokumen_pendukung, keterangan, aktif FROM ahli_waris ORDER BY aktif DESC, id ASC")->fetchAll(PDO::FETCH_ASSOC);
        $ahliWaris = array_map(static function (array $r) use ($isAdmin, $isKepala): array {
            if (!$isAdmin && !$isKepala) {
                $r['dokumen_pendukung'] = 'Terbatas (Khusus Notaris/Kepala Keluarga)';
                $r['keterangan'] = 'Detail pribadi dilindungi';
            }
            return $r;
        }, $rows);

        // 3. Permintaan persetujuan & riwayat (khusus Admin & Kepala Keluarga)
        $permintaan = [];
        $riwayat = [];
        if ($isAdmin || $isKepala) {
            $permintaan = db()->query("SELECT p.id, p.ahli_waris_id, p.jenis_aksi, p.payload_json, p.alasan, p.bukti_pendukung, p.status, p.catatan_keputusan, p.created_at, p.decided_at, u.nama AS nama_pengaju FROM permintaan_perubahan_waris p JOIN users u ON u.id = p.diajukan_oleh ORDER BY p.id DESC LIMIT 30")->fetchAll(PDO::FETCH_ASSOC);
            $riwayat = db()->query("SELECT id, aksi, aktor_nama, aktor_role, detail, created_at FROM riwayat_warisan ORDER BY id DESC LIMIT 40")->fetchAll(PDO::FETCH_ASSOC);
        }

        http_response_code(200);
        echo json_encode([
            'status' => 'success',
            'data' => [
                'ringkasan' => [
                    'total_nilai_aset' => (int)($asetStat['total_nilai'] ?? 0),
                    'jumlah_aset' => (int)($asetStat['jumlah_aset'] ?? 0),
                    'jumlah_ahli_waris' => $totalAhli,
                    'status_verifikasi' => $statusDoc
                ],
                'ahli_waris' => $ahliWaris,
                'permintaan' => $permintaan,
                'riwayat' => $riwayat
            ]
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // --- POST: Admin/Notaris Mengajukan Perubahan Ahli Waris (Butuh Persetujuan Kepala Keluarga) ---
    if ($method === 'POST') {
        requireRole(['admin', 'Notaris']);
        $input = json_decode(file_get_contents('php://input'), true);
        if (!is_array($input)) $input = $_POST;
        requireCsrfToken($input);

        $jenisAksi = trim((string)($input['jenis_aksi'] ?? ''));
        $alasan = trim((string)($input['alasan'] ?? ''));
        $bukti = trim((string)($input['bukti_pendukung'] ?? ''));
        $ahliWarisId = !empty($input['ahli_waris_id']) ? (int)$input['ahli_waris_id'] : null;
        $payload = $input['payload'] ?? [];

        if (!in_array($jenisAksi, ['Tambah', 'Ubah', 'Nonaktifkan'], true) || mb_strlen($alasan) < 5) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Jenis aksi tidak valid atau alasan minimal 5 karakter.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $pdo = db();
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("INSERT INTO permintaan_perubahan_waris (ahli_waris_id, jenis_aksi, payload_json, alasan, bukti_pendukung, diajukan_oleh) VALUES (?, ?, ?, ?, ?, ?)");
        $stmt->execute([$ahliWarisId, $jenisAksi, json_encode($payload, JSON_UNESCAPED_UNICODE), $alasan, $bukti, $userId]);
        $permintaanId = (int)$pdo->lastInsertId();

        $namaTarget = is_array($payload) && !empty($payload['nama']) ? $payload['nama'] : ('ID #' . ($ahliWarisId ?? '-'));
        $stmtLog = $pdo->prepare("INSERT INTO riwayat_warisan (permintaan_id, aksi, aktor_nama, aktor_role, detail) VALUES (?, ?, ?, ?, ?)");
        $stmtLog->execute([
            $permintaanId,
            "Mengajukan $jenisAksi Ahli Waris",
            (string)($_SESSION['nama'] ?? 'Admin'),
            (string)($_SESSION['role'] ?? 'Notaris'),
            "Target: $namaTarget | Alasan: $alasan"
        ]);

        $pdo->commit();
        http_response_code(201);
        echo json_encode(['status' => 'success', 'message' => 'Pengajuan perubahan dicatat dan menunggu persetujuan Kepala Keluarga.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // --- PATCH: Kepala Keluarga Menyetujui / Menolak Permintaan ---
    if ($method === 'PATCH') {
        requireRole(['Kepala Keluarga', 'kepala']);
        $input = json_decode(file_get_contents('php://input'), true);
        requireCsrfToken(is_array($input) ? $input : null);

        $permintaanId = (int)($input['permintaan_id'] ?? 0);
        $keputusan = trim((string)($input['keputusan'] ?? ''));
        $catatan = trim((string)($input['catatan'] ?? ''));

        if ($permintaanId <= 0 || !in_array($keputusan, ['Disetujui', 'Ditolak'], true)) {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Permintaan atau keputusan tidak valid.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $pdo = db();
        $pdo->beginTransaction();

        $stmtFind = $pdo->prepare("SELECT * FROM permintaan_perubahan_waris WHERE id = ? AND status = 'Menunggu Kepala Keluarga' FOR UPDATE");
        $stmtFind->execute([$permintaanId]);
        $req = $stmtFind->fetch(PDO::FETCH_ASSOC);

        if (!$req) {
            $pdo->rollBack();
            http_response_code(404);
            echo json_encode(['status' => 'error', 'error' => 'Permintaan tidak ditemukan atau sudah diproses.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $pdo->prepare("UPDATE permintaan_perubahan_waris SET status = ?, diputuskan_oleh = ?, catatan_keputusan = ?, decided_at = NOW() WHERE id = ?")
            ->execute([$keputusan, $userId, $catatan, $permintaanId]);

        if ($keputusan === 'Disetujui') {
            $payload = json_decode($req['payload_json'], true) ?: [];
            if ($req['jenis_aksi'] === 'Tambah') {
                $pdo->prepare("INSERT INTO ahli_waris (nama, hubungan_keluarga, jenis_kelamin, golongan_waris, status_dokumen, status_verifikasi, dokumen_pendukung, keterangan) VALUES (?, ?, ?, ?, ?, 'Terverifikasi', ?, ?)")
                    ->execute([
                        $payload['nama'] ?? '-',
                        $payload['hubungan_keluarga'] ?? 'Anak Kandung',
                        in_array($payload['jenis_kelamin'] ?? '', ['Laki-laki', 'Perempuan'], true) ? $payload['jenis_kelamin'] : 'Laki-laki',
                        $payload['golongan_waris'] ?? 'Golongan I',
                        $payload['status_dokumen'] ?? 'Perlu Verifikasi',
                        $req['bukti_pendukung'] ?? '',
                        $payload['keterangan'] ?? ''
                    ]);
            } elseif ($req['jenis_aksi'] === 'Ubah' && !empty($req['ahli_waris_id'])) {
                $pdo->prepare("UPDATE ahli_waris SET nama = ?, hubungan_keluarga = ?, jenis_kelamin = ?, status_dokumen = ?, status_verifikasi = ?, keterangan = ? WHERE id = ?")
                    ->execute([
                        $payload['nama'] ?? '-',
                        $payload['hubungan_keluarga'] ?? 'Anak Kandung',
                        in_array($payload['jenis_kelamin'] ?? '', ['Laki-laki', 'Perempuan'], true) ? $payload['jenis_kelamin'] : 'Laki-laki',
                        $payload['status_dokumen'] ?? 'Perlu Verifikasi',
                        $payload['status_verifikasi'] ?? 'Terverifikasi',
                        $payload['keterangan'] ?? '',
                        (int)$req['ahli_waris_id']
                    ]);
            } elseif ($req['jenis_aksi'] === 'Nonaktifkan' && !empty($req['ahli_waris_id'])) {
                $pdo->prepare("UPDATE ahli_waris SET aktif = 0, status_verifikasi = 'Nonaktif', keterangan = CONCAT(COALESCE(keterangan, ''), ' [Dinonaktifkan administratif; tidak menghapus hak waris hukum]') WHERE id = ?")
                    ->execute([(int)$req['ahli_waris_id']]);
            }
        }

        $pdo->prepare("INSERT INTO riwayat_warisan (permintaan_id, aksi, aktor_nama, aktor_role, detail) VALUES (?, ?, ?, ?, ?)")
            ->execute([
                $permintaanId,
                "Keputusan Kepala Keluarga: $keputusan ({$req['jenis_aksi']})",
                (string)($_SESSION['nama'] ?? 'Kepala Keluarga'),
                (string)($_SESSION['role'] ?? 'Kepala Keluarga'),
                $catatan !== '' ? $catatan : 'Tanpa catatan tambahan'
            ]);

        $pdo->commit();
        http_response_code(200);
        echo json_encode(['status' => 'success', 'message' => "Permintaan berhasil $keputusan."], JSON_UNESCAPED_UNICODE);
        exit;
    }

    http_response_code(405);
    echo json_encode(['status' => 'error', 'error' => 'Metode tidak diizinkan.'], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('[warisan.php] ' . $e->getMessage());
    http_response_code(500);
    echo json_encode(['status' => 'error', 'error' => 'Terjadi kesalahan pada server.'], JSON_UNESCAPED_UNICODE);
}