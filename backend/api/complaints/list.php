<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('GET, OPTIONS');
handlePreflight();
requireMethod('GET');

verifyToken('admin');

$page    = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
$perPage = 20;
$offset  = ($page - 1) * $perPage;

$where  = ' WHERE 1=1 ';
$params = [];

if (!empty($_GET['status'])) {
    $where   .= ' AND c.status = ? ';
    $params[] = trim($_GET['status']);
}

if (!empty($_GET['category'])) {
    $where   .= ' AND c.category = ? ';
    $params[] = trim($_GET['category']);
}

$countSql  = 'SELECT COUNT(*) FROM complaints c' . $where;
$countStmt = $pdo->prepare($countSql);
$countStmt->execute($params);
$total = (int)$countStmt->fetchColumn();

$dataSql =
    'SELECT c.*, u.name AS assigned_worker_name
     FROM complaints c
     LEFT JOIN users u ON c.assigned_to = u.id' .
    $where .
    ' ORDER BY c.created_at DESC, c.id DESC
      LIMIT ' . (int)$perPage . ' OFFSET ' . (int)$offset;

$dataStmt = $pdo->prepare($dataSql);
$dataStmt->execute($params);
$complaints = $dataStmt->fetchAll();

if (!empty($complaints)) {
    // Fetch all images for the current page in one query
    $ids = array_column($complaints, 'id');
    $placeholders = implode(',', array_fill(0, count($ids), '?'));

    $imgStmt = $pdo->prepare(
        "SELECT complaint_id, file_path FROM complaint_images
         WHERE complaint_id IN ($placeholders) ORDER BY id ASC"
    );
    $imgStmt->execute($ids);

    $baseUrl = getBaseUrl() . '/';

    // Group images by complaint_id
    $imageMap = [];
    foreach ($imgStmt->fetchAll() as $row) {
        $imageMap[$row['complaint_id']][] = $baseUrl . $row['file_path'];
    }

    // Attach images array to each complaint
    foreach ($complaints as &$complaint) {
        $complaint['images'] = $imageMap[$complaint['id']] ?? [];
    }
    unset($complaint);
}

sendJSON([
    'data'     => $complaints,
    'total'    => $total,
    'page'     => $page,
    'per_page' => $perPage,
]);
