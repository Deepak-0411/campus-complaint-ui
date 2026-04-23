<?php
require '../../config/common.php';
require '../../config/db.php';

setCommonHeaders('GET, OPTIONS');
handlePreflight();
requireMethod('GET');

$complaintId = isset($_GET['complaint_id']) ? (int)$_GET['complaint_id'] : 0;
if ($complaintId <= 0) {
    sendError('Valid complaint_id is required', 422);
}

$baseUrl = getBaseUrl() . '/';

// Fetch all feedback rows for this complaint
$stmt = $pdo->prepare(
    'SELECT f.id, f.feedback_type, f.rating, f.comment, f.created_at,
            f.given_by_name,
            u.name AS worker_name
     FROM feedback f
     LEFT JOIN users u ON f.given_by = u.id
     WHERE f.complaint_id = ?
     ORDER BY f.created_at ASC'
);
$stmt->execute([$complaintId]);
$rows = $stmt->fetchAll();

if (empty($rows)) {
    sendError('No feedback found for this complaint', 404);
}

// Fetch all images for these feedback rows in one query
$feedbackIds  = array_column($rows, 'id');
$placeholders = implode(',', array_fill(0, count($feedbackIds), '?'));
$imgStmt = $pdo->prepare(
    "SELECT feedback_id, file_path FROM feedback_images WHERE feedback_id IN ($placeholders) ORDER BY id ASC"
);
$imgStmt->execute($feedbackIds);

$imageMap = [];
foreach ($imgStmt->fetchAll() as $img) {
    $imageMap[$img['feedback_id']][] = $baseUrl . $img['file_path'];
}

// Split into worker_feedback and user_feedback
$workerFeedback = null;
$userFeedback   = null;

foreach ($rows as $row) {
    $entry = [
        'rating'     => (int)$row['rating'],
        'comment'    => $row['comment'],
        'created_at' => $row['created_at'],
        'images'     => $imageMap[$row['id']] ?? [],
    ];

    if ($row['feedback_type'] === 'worker') {
        $entry['worker_name'] = $row['worker_name'];
        $workerFeedback = $entry;
    } else {
        $entry['given_by_name'] = $row['given_by_name'] ?: 'Anonymous';
        $userFeedback = $entry;
    }
}

sendJSON([
    'worker_feedback' => $workerFeedback,
    'user_feedback'   => $userFeedback,
]);
