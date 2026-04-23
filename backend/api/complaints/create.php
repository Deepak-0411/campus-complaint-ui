<?php
require '../../config/common.php';
require '../../config/db.php';

// Mailer is optional — if it fails to load, complaints still work
$mailerLoaded = false;
ob_start();
try {
    require_once '../../config/mailer.php';
    $mailerLoaded = true;
} catch (Throwable $e) {}
ob_end_clean();

setCommonHeaders('POST, OPTIONS');
handlePreflight();
requireMethod('POST');

// This endpoint accepts multipart/form-data (for image uploads)
// Text fields come from $_POST, images from $_FILES['images']

$complainant_name  = trim($_POST['complainant_name'] ?? '');
$complainant_email = isset($_POST['complainant_email']) && trim($_POST['complainant_email']) !== ''
    ? trim($_POST['complainant_email']) : null;
$complainant_phone = isset($_POST['complainant_phone']) && trim($_POST['complainant_phone']) !== ''
    ? trim($_POST['complainant_phone']) : null;
$category    = trim($_POST['category'] ?? '');
$location    = trim($_POST['location'] ?? '');
$description = trim($_POST['description'] ?? '');
$priority    = trim($_POST['priority'] ?? 'medium');

$allowedCategories = ['internet', 'water', 'electricity', 'cleaning', 'maintenance', 'other'];
$allowedPriorities = ['low', 'medium', 'high'];
$allowedMimeTypes  = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxFileSize       = 5 * 1024 * 1024; // 5 MB per image
$maxImages         = 5;

if ($complainant_name === '' || $category === '' || $location === '' || $description === '') {
    sendError('complainant_name, category, location and description are required', 422);
}

if (!in_array($category, $allowedCategories, true)) {
    sendError('Invalid category', 422);
}

if (!in_array($priority, $allowedPriorities, true)) {
    sendError('Invalid priority', 422);
}

if ($complainant_email !== null && !filter_var($complainant_email, FILTER_VALIDATE_EMAIL)) {
    sendError('Invalid complainant_email', 422);
}

// ── Image validation ──────────────────────────────────────────────────────────
$uploadedFiles = [];

if (!empty($_FILES['images']) && is_array($_FILES['images']['name'])) {
    $files = $_FILES['images'];
    $count = count($files['name']);

    if ($count > $maxImages) {
        sendError("Maximum $maxImages images allowed", 422);
    }

    for ($i = 0; $i < $count; $i++) {
        if ($files['error'][$i] === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($files['error'][$i] !== UPLOAD_ERR_OK) {
            sendError("Upload error on file " . ($i + 1), 422);
        }
        if ($files['size'][$i] > $maxFileSize) {
            sendError("File " . ($i + 1) . " exceeds 5 MB limit", 422);
        }

        $mime = mime_content_type($files['tmp_name'][$i]);
        if (!in_array($mime, $allowedMimeTypes, true)) {
            sendError("File " . ($i + 1) . " is not a supported image type (jpeg/png/gif/webp)", 422);
        }

        $uploadedFiles[] = [
            'tmp'  => $files['tmp_name'][$i],
            'mime' => $mime,
        ];
    }
}

// ── Resolve uploads directory ─────────────────────────────────────────────────
$uploadsDir = getUploadsDir('complaints');

// ── Generate tracking number ──────────────────────────────────────────────────
$trackingNo = generateTrackingNumber($pdo);

// ── DB transaction ────────────────────────────────────────────────────────────
try {
    $pdo->beginTransaction();

    $stmt = $pdo->prepare(
        'INSERT INTO complaints
            (tracking_no, complainant_name, complainant_email, complainant_phone,
             category, location, description, priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $trackingNo,
        $complainant_name,
        $complainant_email,
        $complainant_phone,
        $category,
        $location,
        $description,
        $priority,
    ]);

    $complaintId = (int)$pdo->lastInsertId();

    // Status log
    $logStmt = $pdo->prepare(
        'INSERT INTO status_logs (complaint_id, changed_by, old_status, new_status, note)
         VALUES (?, ?, ?, ?, ?)'
    );
    $logStmt->execute([$complaintId, null, null, 'pending', 'Complaint created']);

    // Move files and record paths
    $savedPaths = [];
    foreach ($uploadedFiles as $file) {
        $ext      = match ($file['mime']) {
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/gif'  => 'gif',
            'image/webp' => 'webp',
            default      => 'jpg',
        };
        $filename = $complaintId . '_' . uniqid('', true) . '.' . $ext;
        $dest     = $uploadsDir . $filename;

        if (!move_uploaded_file($file['tmp'], $dest)) {
            $pdo->rollBack();
            sendError('Failed to save uploaded image', 500);
        }

        $imgStmt = $pdo->prepare(
            'INSERT INTO complaint_images (complaint_id, file_path) VALUES (?, ?)'
        );
        $imgStmt->execute([$complaintId, 'uploads/complaints/' . $filename]);
        $savedPaths[] = 'uploads/complaints/' . $filename;
    }

    $pdo->commit();
} catch (Throwable $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }
    sendError('Failed to create complaint', 500, ['error' => $e->getMessage()]);
}

// ── Send confirmation email (best-effort, non-blocking) ───────
if ($mailerLoaded && $complainant_email !== null) {
    ob_start();
    try {
        sendComplaintEmail(
            $complainant_email,
            $complainant_name,
            $trackingNo,
            ucfirst($category),
            $location
        );
    } catch (Throwable $e) {}
    ob_end_clean();
}

sendJSON([
    'success'    => true,
    'tracking_no' => $trackingNo,
], 201);
