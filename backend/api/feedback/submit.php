<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('POST, OPTIONS');
handlePreflight();
requireMethod('POST');

// ── Determine who is submitting ───────────────────────────────
// Worker: sends a valid worker JWT  → feedback_type = 'worker'
// User:   no token, or non-worker   → feedback_type = 'user'

$workerPayload = tryDecodeToken('worker');
$isWorker      = $workerPayload !== null;

// ── Read fields (multipart/form-data) ─────────────────────────
$complaintId  = isset($_POST['complaint_id']) ? (int)$_POST['complaint_id'] : 0;
$trackingNo   = isset($_POST['tracking_no'])  ? trim($_POST['tracking_no']) : '';
$rating       = isset($_POST['rating'])       ? (int)$_POST['rating']       : 0;
$comment      = isset($_POST['comment'])      ? trim($_POST['comment'])      : null;
$givenByName  = isset($_POST['given_by_name'])? trim($_POST['given_by_name']): null;

// ── Resolve complaint ─────────────────────────────────────────
if ($complaintId <= 0 && $trackingNo !== '') {
    $stmt = $pdo->prepare('SELECT id, status, assigned_to FROM complaints WHERE tracking_no = ? LIMIT 1');
    $stmt->execute([$trackingNo]);
    $complaint = $stmt->fetch();
} elseif ($complaintId > 0) {
    $stmt = $pdo->prepare('SELECT id, status, assigned_to FROM complaints WHERE id = ? LIMIT 1');
    $stmt->execute([$complaintId]);
    $complaint = $stmt->fetch();
} else {
    sendError('complaint_id or tracking_no is required', 422);
}

if (!$complaint) {
    sendError('Complaint not found', 404);
}

if ($complaint['status'] !== 'resolved') {
    sendError('Feedback is only allowed after the complaint is resolved', 422);
}

$complaintId = (int)$complaint['id'];

// ── Validate rating ───────────────────────────────────────────
if ($rating < 1 || $rating > 5) {
    sendError('Rating must be between 1 and 5', 422);
}

// ── Duplicate check ───────────────────────────────────────────
if ($isWorker) {
    $stmt = $pdo->prepare(
        "SELECT id FROM feedback WHERE complaint_id = ? AND feedback_type = 'worker' AND given_by = ? LIMIT 1"
    );
    $stmt->execute([$complaintId, $workerPayload['id']]);
} else {
    $stmt = $pdo->prepare(
        "SELECT id FROM feedback WHERE complaint_id = ? AND feedback_type = 'user' LIMIT 1"
    );
    $stmt->execute([$complaintId]);
}
if ($stmt->fetch()) {
    sendError('Feedback already submitted', 409);
}

// ── Image validation ──────────────────────────────────────────
$allowedMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxFileSize      = 5 * 1024 * 1024;
$maxImages        = 5;
$uploadedFiles    = [];

if (!empty($_FILES['images']) && is_array($_FILES['images']['name'])) {
    $files = $_FILES['images'];
    $count = count($files['name']);

    if ($count > $maxImages) {
        sendError("Maximum $maxImages images allowed", 422);
    }

    for ($i = 0; $i < $count; $i++) {
        if ($files['error'][$i] === UPLOAD_ERR_NO_FILE) continue;
        if ($files['error'][$i] !== UPLOAD_ERR_OK) {
            sendError("Upload error on file " . ($i + 1), 422);
        }
        if ($files['size'][$i] > $maxFileSize) {
            sendError("File " . ($i + 1) . " exceeds 5 MB limit", 422);
        }
        $mime = mime_content_type($files['tmp_name'][$i]);
        if (!in_array($mime, $allowedMimeTypes, true)) {
            sendError("File " . ($i + 1) . " is not a supported image type", 422);
        }
        $uploadedFiles[] = ['tmp' => $files['tmp_name'][$i], 'mime' => $mime];
    }
}

// ── Uploads directory ─────────────────────────────────────────
$uploadsDir = getUploadsDir('feedback');

// ── Insert ────────────────────────────────────────────────────
try {
    $pdo->beginTransaction();

    $insertStmt = $pdo->prepare(
        'INSERT INTO feedback (complaint_id, feedback_type, given_by, given_by_name, rating, comment)
         VALUES (?, ?, ?, ?, ?, ?)'
    );
    $insertStmt->execute([
        $complaintId,
        $isWorker ? 'worker' : 'user',
        $isWorker ? $workerPayload['id'] : null,
        $isWorker ? null : ($givenByName ?: 'Anonymous'),
        $rating,
        $comment ?: null,
    ]);

    $feedbackId = (int)$pdo->lastInsertId();

    // Save images
    foreach ($uploadedFiles as $file) {
        $ext = match ($file['mime']) {
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/gif'  => 'gif',
            'image/webp' => 'webp',
            default      => 'jpg',
        };
        $filename = 'fb_' . $feedbackId . '_' . uniqid('', true) . '.' . $ext;
        $dest     = $uploadsDir . $filename;

        if (!move_uploaded_file($file['tmp'], $dest)) {
            $pdo->rollBack();
            sendError('Failed to save uploaded image', 500);
        }

        $imgStmt = $pdo->prepare(
            'INSERT INTO feedback_images (feedback_id, file_path) VALUES (?, ?)'
        );
        $imgStmt->execute([$feedbackId, 'uploads/feedback/' . $filename]);
    }

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    sendError('Failed to submit feedback', 500, ['error' => $e->getMessage()]);
}

sendJSON(['success' => true], 201);
