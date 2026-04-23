<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('PUT, OPTIONS');
handlePreflight();
requireMethod('PUT');

$worker = verifyToken('worker');
$data = getJsonInput();

$complaintId = isset($data['complaint_id']) ? (int)$data['complaint_id'] : 0;
$newStatus = trim($data['status'] ?? '');
$note = isset($data['note']) ? trim($data['note']) : null;

if ($complaintId <= 0 || $newStatus === '') {
    sendError('complaint_id and status are required', 422);
}

if (!in_array($newStatus, ['in_progress', 'resolved'], true)) {
    sendError('Worker can only set status to in_progress or resolved', 422);
}

$stmt = $pdo->prepare('SELECT id, assigned_to, status FROM complaints WHERE id = ? LIMIT 1');
$stmt->execute([$complaintId]);
$complaint = $stmt->fetch();

if (!$complaint) {
    sendError('Complaint not found', 404);
}

if ((int)$complaint['assigned_to'] !== (int)$worker['id']) {
    sendError('Not allowed', 403);
}

$oldStatus = $complaint['status'];

try {
    $pdo->beginTransaction();

    $updateStmt = $pdo->prepare('UPDATE complaints SET status = ? WHERE id = ?');
    $updateStmt->execute([$newStatus, $complaintId]);

    $logStmt = $pdo->prepare(
        'INSERT INTO status_logs (complaint_id, changed_by, old_status, new_status, note)
         VALUES (?, ?, ?, ?, ?)'
    );
    $logStmt->execute([$complaintId, $worker['id'], $oldStatus, $newStatus, $note]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendError('Failed to update complaint', 500, ['error' => $e->getMessage()]);
}

sendJSON(['success' => true]);
