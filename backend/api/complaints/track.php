<?php
require '../../config/common.php';
require '../../config/db.php';

setCommonHeaders('GET, OPTIONS');
handlePreflight();
requireMethod('GET');

$trackingNo = isset($_GET['tracking_no']) ? trim($_GET['tracking_no']) : '';
if ($trackingNo === '') {
    sendError('tracking_no is required', 422);
}

$stmt = $pdo->prepare(
    'SELECT c.*, u.name AS assigned_worker_name
     FROM complaints c
     LEFT JOIN users u ON c.assigned_to = u.id
     WHERE c.tracking_no = ?
     LIMIT 1'
);
$stmt->execute([$trackingNo]);
$complaint = $stmt->fetch();

if (!$complaint) {
    sendError('Complaint not found', 404);
}

// Fetch images
$imgStmt = $pdo->prepare(
    'SELECT file_path FROM complaint_images WHERE complaint_id = ? ORDER BY id ASC'
);
$imgStmt->execute([$complaint['id']]);
$imagePaths = $imgStmt->fetchAll(PDO::FETCH_COLUMN);

// Build full URLs
$baseUrl = getBaseUrl() . '/';

$complaint['images'] = array_map(fn($p) => $baseUrl . $p, $imagePaths);

// Fetch status logs
$logsStmt = $pdo->prepare(
    'SELECT sl.id, sl.complaint_id, sl.changed_by, sl.old_status, sl.new_status,
            sl.note, sl.changed_at, u.name AS changed_by_name
     FROM status_logs sl
     LEFT JOIN users u ON sl.changed_by = u.id
     WHERE sl.complaint_id = ?
     ORDER BY sl.changed_at ASC, sl.id ASC'
);
$logsStmt->execute([$complaint['id']]);

sendJSON([
    'complaint' => $complaint,
    'logs'      => $logsStmt->fetchAll(),
]);
