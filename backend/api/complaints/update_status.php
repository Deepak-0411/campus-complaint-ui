<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('PUT, OPTIONS');
handlePreflight();
requireMethod('PUT');

$admin = verifyToken('admin');
$data = getJsonInput();

$complaintId = isset($data['complaint_id']) ? (int)$data['complaint_id'] : 0;
$newStatus = trim($data['status'] ?? '');
$note = isset($data['note']) ? trim($data['note']) : null;

$allowedStatuses = ['pending', 'assigned', 'in_progress', 'resolved'];

if ($complaintId <= 0 || $newStatus === '') {
    sendError('complaint_id and status are required', 422);
}

if (!in_array($newStatus, $allowedStatuses, true)) {
    sendError('Invalid status', 422);
}

$stmt = $pdo->prepare('SELECT id, status FROM complaints WHERE id = ? LIMIT 1');
$stmt->execute([$complaintId]);
$complaint = $stmt->fetch();
if (!$complaint) {
    sendError('Complaint not found', 404);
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
    $logStmt->execute([$complaintId, $admin['id'], $oldStatus, $newStatus, $note]);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendError('Failed to update status', 500, ['error' => $e->getMessage()]);
}

sendJSON(['success' => true]);
