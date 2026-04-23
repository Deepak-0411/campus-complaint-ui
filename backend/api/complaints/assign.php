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
$workerId = isset($data['worker_id']) ? (int)$data['worker_id'] : 0;

if ($complaintId <= 0 || $workerId <= 0) {
    sendError('complaint_id and worker_id are required', 422);
}

$stmt = $pdo->prepare('SELECT id, status FROM complaints WHERE id = ? LIMIT 1');
$stmt->execute([$complaintId]);
$complaint = $stmt->fetch();
if (!$complaint) {
    sendError('Complaint not found', 404);
}

$stmt = $pdo->prepare("SELECT id, name, role FROM users WHERE id = ? LIMIT 1");
$stmt->execute([$workerId]);
$worker = $stmt->fetch();
if (!$worker || $worker['role'] !== 'worker') {
    sendError('Invalid worker', 422);
}

$oldStatus = $complaint['status'];
$newStatus = 'assigned';

try {
    $pdo->beginTransaction();

    $updateStmt = $pdo->prepare('UPDATE complaints SET assigned_to = ?, status = ? WHERE id = ?');
    $updateStmt->execute([$workerId, $newStatus, $complaintId]);

    $logStmt = $pdo->prepare(
        'INSERT INTO status_logs (complaint_id, changed_by, old_status, new_status, note)
         VALUES (?, ?, ?, ?, ?)'
    );
    $logStmt->execute([$complaintId, $admin['id'], $oldStatus, $newStatus, 'Assigned to worker']);

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendError('Failed to assign complaint', 500, ['error' => $e->getMessage()]);
}

sendJSON(['success' => true]);
