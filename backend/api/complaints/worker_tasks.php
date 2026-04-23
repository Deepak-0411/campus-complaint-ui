<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('GET, OPTIONS');
handlePreflight();
requireMethod('GET');

$worker = verifyToken('worker');

$stmt = $pdo->prepare(
    'SELECT * FROM complaints WHERE assigned_to = ? ORDER BY created_at DESC, id DESC'
);
$stmt->execute([$worker['id']]);
$tasks = $stmt->fetchAll();

if (!empty($tasks)) {
    $ids          = array_column($tasks, 'id');
    $placeholders = implode(',', array_fill(0, count($ids), '?'));

    $imgStmt = $pdo->prepare(
        "SELECT complaint_id, file_path FROM complaint_images
         WHERE complaint_id IN ($placeholders) ORDER BY id ASC"
    );
    $imgStmt->execute($ids);

    $baseUrl = getBaseUrl() . '/';

    $imageMap = [];
    foreach ($imgStmt->fetchAll() as $row) {
        $imageMap[$row['complaint_id']][] = $baseUrl . $row['file_path'];
    }

    foreach ($tasks as &$task) {
        $task['images'] = $imageMap[$task['id']] ?? [];
    }
    unset($task);
}

sendJSON([
    'data' => $tasks,
]);
