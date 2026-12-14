<?php
header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/auth.php';

requireLogin();

$method = $_SERVER['REQUEST_METHOD'];
$userId = (int)($_SESSION['user_id'] ?? 0);
$userRole = trim((string)($_SESSION['role'] ?? ''));
$userNama = trim((string)($_SESSION['nama'] ?? $userRole));

try {
    $pdo = db();

    if ($method === 'GET') {
        // Saring data di server sesuai role
        if (strcasecmp($userRole, 'Notaris') === 0) {
            $pencairan = $pdo->query("SELECT * FROM pengajuan_pencairan ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
            $dokumen = $pdo->query("SELECT * FROM dokumen_resmi ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
        } elseif (strcasecmp($userRole, 'Kepala Keluarga') === 0) {
            $pencairan = $pdo->query("SELECT * FROM pengajuan_pencairan ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
            $dokumen = $pdo->query("SELECT * FROM dokumen_resmi WHERE visibilitas IN ('Semua', 'Kepala & Notaris') ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
        } else {
            // Anggota Keluarga: hanya pengajuan miliknya & dokumen yang diizinkan ('Semua')
            $stmtP = $pdo->prepare("SELECT * FROM pengajuan_pencairan WHERE pemohon_user_id = ? ORDER BY id DESC");
            $stmtP->execute([$userId]);
            $pencairan = $stmtP->fetchAll(PDO::FETCH_ASSOC);

            $dokumen = $pdo->query("SELECT * FROM dokumen_resmi WHERE visibilitas = 'Semua' ORDER BY id DESC")->fetchAll(PDO::FETCH_ASSOC);
        }

        echo json_encode([
            'status' => 'success',
            'data' => [
                'pencairan' => $pencairan,
                'dokumen_resmi' => $dokumen
            ]
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) $input = [];
    requireCsrfToken($input);

    if ($method === 'POST') {
        $aksi = trim((string)($input['aksi'] ?? 'ajukan_pencairan'));

        if ($aksi === 'ajukan_pencairan') {
            requireRole(['Anggota Keluarga', 'Kepala Keluarga']);

            $jalur = ($input['jalur'] ?? 'Normal') === 'Darurat' ? 'Darurat' : 'Normal';
            $aset = trim((string)($input['aset_tujuan'] ?? ''));
            $alasan = trim((string)($input['alasan'] ?? ''));

            if ($aset === '' || mb_strlen($alasan) < 5) {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'error' => 'Tujuan aset dan keterangan (min. 5 karakter) wajib diisi.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $dariKepala = strcasecmp($userRole, 'Kepala Keluarga') === 0;
            $statusAwal = $dariKepala ? 'Menunggu Surat Pengantar Notaris' : 'Menunggu Cross-Check Notaris';
            $catatanAwal = $dariKepala
                ? 'Diajukan langsung oleh Kepala Keluarga; menunggu pembuatan Surat Pengantar Notaris.'
                : 'Menunggu pemeriksaan keaslian & anti-penipuan oleh Admin (Notaris).';

            $pdo->beginTransaction();
            $stmt = $pdo->prepare("INSERT INTO pengajuan_pencairan (pemohon_user_id, pemohon_nama, pemohon_role, jalur, aset_tujuan, alasan, status, catatan_notaris) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$userId, $userNama, $userRole, $jalur, $aset, $alasan, $statusAwal, $catatanAwal]);
            $newId = (int)$pdo->lastInsertId();

            // Otomatis catat sebagai Surat Masuk di arsip dokumen resmi
            $stmtDoc = $pdo->prepare("INSERT INTO dokumen_resmi (pencairan_id, arah, jenis_dokumen, judul, ringkasan, visibilitas, dibuat_oleh) VALUES (?, 'Surat Masuk', 'Permohonan Pencairan', ?, ?, 'Kepala & Notaris', ?)");
            $stmtDoc->execute([$newId, "Pengajuan Pencairan: {$aset}", "Jalur {$jalur} — {$alasan}", $userNama]);
            $pdo->commit();

            echo json_encode(['status' => 'success', 'message' => 'Pengajuan berhasil dikirim ke sistem.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($aksi === 'tambah_arsip') {
            requireRole(['Notaris']);
            $arah = ($input['arah'] ?? 'Surat Keluar') === 'Surat Masuk' ? 'Surat Masuk' : 'Surat Keluar';
            $jenis = trim((string)($input['jenis_dokumen'] ?? 'Arsip Notaris'));
            $nomor = trim((string)($input['nomor_surat'] ?? ''));
            $judul = trim((string)($input['judul'] ?? ''));
            $ringkasan = trim((string)($input['ringkasan'] ?? ''));
            $vis = in_array(($input['visibilitas'] ?? ''), ['Semua', 'Kepala & Notaris', 'Khusus Notaris'], true)
                ? $input['visibilitas'] : 'Kepala & Notaris';

            if ($judul === '') {
                http_response_code(400);
                echo json_encode(['status' => 'error', 'error' => 'Judul dokumen wajib diisi.'], JSON_UNESCAPED_UNICODE);
                exit;
            }

            $stmt = $pdo->prepare("INSERT INTO dokumen_resmi (arah, jenis_dokumen, nomor_surat, judul, ringkasan, visibilitas, dibuat_oleh) VALUES (?, ?, ?, ?, ?, ?, ?)");
            $stmt->execute([$arah, $jenis, $nomor !== '' ? $nomor : null, $judul, $ringkasan, $vis, $userNama]);

            echo json_encode(['status' => 'success', 'message' => 'Dokumen resmi berhasil dicatat.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    if ($method === 'PATCH') {
        $id = (int)($input['id'] ?? 0);
        $aksi = trim((string)($input['aksi'] ?? ''));
        if ($id <= 0 || $aksi === '') {
            http_response_code(400);
            echo json_encode(['status' => 'error', 'error' => 'Parameter tidak lengkap.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $stmtGet = $pdo->prepare("SELECT * FROM pengajuan_pencairan WHERE id = ?");
        $stmtGet->execute([$id]);
        $row = $stmtGet->fetch(PDO::FETCH_ASSOC);
        if (!$row) {
            http_response_code(404);
            echo json_encode(['status' => 'error', 'error' => 'Pengajuan tidak ditemukan.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($aksi === 'lolos' || $aksi === 'tolak-notaris') {
            requireRole(['Notaris']);
            if ($row['status'] !== 'Menunggu Cross-Check Notaris') {
                http_response_code(409);
                echo json_encode(['status' => 'error', 'error' => 'Status pengajuan sudah berubah.'], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $statusBaru = $aksi === 'lolos' ? 'Menunggu Persetujuan Kepala Keluarga' : 'Ditolak Notaris';
            $catatan = $aksi === 'lolos'
                ? 'Sudah diperiksa Notaris (lolos cross-check). Menunggu persetujuan Kepala Keluarga.'
                : 'Ditolak saat pemeriksaan Notaris (indikasi tidak sah / perlu klarifikasi).';

            $pdo->prepare("UPDATE pengajuan_pencairan SET status = ?, catatan_notaris = ? WHERE id = ?")->execute([$statusBaru, $catatan, $id]);
            echo json_encode(['status' => 'success', 'message' => 'Hasil cross-check Notaris disimpan.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($aksi === 'setuju' || $aksi === 'tolak-kepala') {
            requireRole(['Kepala Keluarga']);
            if ($row['status'] !== 'Menunggu Persetujuan Kepala Keluarga') {
                http_response_code(409);
                echo json_encode(['status' => 'error', 'error' => 'Pengajuan belum lolos cross-check Notaris atau sudah diputuskan.'], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $statusBaru = $aksi === 'setuju' ? 'Menunggu Surat Pengantar Notaris' : 'Ditolak Kepala Keluarga';
            $catatan = $aksi === 'setuju'
                ? 'Disetujui Kepala Keluarga. Siap dibuatkan Surat Pengantar oleh Notaris.'
                : 'Ditolak oleh Kepala Keluarga.';

            $pdo->prepare("UPDATE pengajuan_pencairan SET status = ?, catatan_kepala = ? WHERE id = ?")->execute([$statusBaru, $catatan, $id]);
            echo json_encode(['status' => 'success', 'message' => 'Keputusan Kepala Keluarga disimpan.'], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($aksi === 'buat-surat') {
            requireRole(['Notaris']);
            if ($row['status'] !== 'Menunggu Surat Pengantar Notaris') {
                http_response_code(409);
                echo json_encode(['status' => 'error', 'error' => 'Pengajuan belum siap dibuatkan Surat Pengantar.'], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $nomorSurat = sprintf('SP-WARIS/%s/%04d', date('Y'), $id);
            $catatan = "Surat Pengantar ({$nomorSurat}) telah dibuat Notaris untuk keperluan pencairan/penjualan aset.";

            $pdo->beginTransaction();
            $pdo->prepare("UPDATE pengajuan_pencairan SET status = 'Surat Pengantar Terbit', nomor_surat = ?, catatan_notaris = ? WHERE id = ?")->execute([$nomorSurat, $catatan, $id]);
            $pdo->prepare("INSERT INTO dokumen_resmi (pencairan_id, arah, jenis_dokumen, nomor_surat, judul, ringkasan, visibilitas, dibuat_oleh) VALUES (?, 'Surat Keluar', 'Surat Pengantar Pencairan', ?, ?, ?, 'Semua', ?)")
                ->execute([$id, $nomorSurat, "Surat Pengantar: {$row['aset_tujuan']}", "Pemohon: {$row['pemohon_nama']} ({$row['pemohon_role']}) — {$row['alasan']}", $userNama]);
            $pdo->commit();

            echo json_encode(['status' => 'success', 'message' => "Surat Pengantar {$nomorSurat} berhasil diterbitkan & masuk ke Dokumen Resmi."], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    http_response_code(405);
    echo json_encode(['status' => 'error', 'error' => 'Metode tidak didukung.'], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    http_response_code(500);
    echo json_encode(['status' => 'error', 'error' => 'Terjadi kesalahan pada server.'], JSON_UNESCAPED_UNICODE);
}