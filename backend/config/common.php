<?php
require_once __DIR__ . '/response.php';

function setCommonHeaders($methods = 'GET, POST, PUT, OPTIONS') {
    header('Content-Type: application/json');
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
}

function handlePreflight() {
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        http_response_code(200);
        exit;
    }
}

function requireMethod($method) {
    if ($_SERVER['REQUEST_METHOD'] !== $method) {
        sendError('Method not allowed', 405);
    }
}

function getJsonInput() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);

    if ($raw !== '' && $data === null) {
        sendError('Invalid JSON body', 400);
    }

    return $data ?: [];
}

function generateTrackingNumber(PDO $pdo) {
    $year = date('Y');

    $stmt = $pdo->prepare("SELECT COUNT(*) FROM complaints WHERE YEAR(created_at) = ?");
    $stmt->execute([$year]);
    $count = (int)$stmt->fetchColumn() + 1;

    return 'CMP-' . $year . '-' . str_pad((string)$count, 5, '0', STR_PAD_LEFT);
}

/**
 * Returns the base URL of this backend installation.
 * e.g. http://172.27.3.27/SmartCampusBackend
 */
function getBaseUrl(): string {
    $scheme = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on') ? 'https' : 'http';
    $host   = $_SERVER['HTTP_HOST'] ?? 'localhost';
    // DOCUMENT_ROOT is C:\xampp\htdocs, __DIR__ is .../htdocs/SmartCampusBackend/api/...
    // Strip DOCUMENT_ROOT from __DIR__ to get the web path of the project root
    $docRoot    = rtrim(str_replace('\\', '/', $_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
    $currentDir = str_replace('\\', '/', __DIR__);
    // Go up to project root (api/complaints → api → project root)
    $projectDir = str_replace('\\', '/', realpath(__DIR__ . '/../../'));
    $webPath    = str_replace($docRoot, '', $projectDir);
    return $scheme . '://' . $host . $webPath;
}

/**
 * Returns the absolute filesystem path to the uploads directory.
 * Creates it if it doesn't exist.
 */
function getUploadsDir(string $subDir): string {
    // Project root is two levels up from api/complaints (or api/feedback etc.)
    $projectRoot = realpath(__DIR__ . '/../../');
    $dir = $projectRoot . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . $subDir . DIRECTORY_SEPARATOR;
    if (!is_dir($dir)) {
        mkdir($dir, 0755, true);
    }
    return $dir;
}
