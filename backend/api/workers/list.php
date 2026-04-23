<?php
require '../../config/common.php';
require '../../config/db.php';
require '../../config/jwt.php';

setCommonHeaders('GET, OPTIONS');
handlePreflight();
requireMethod('GET');

verifyToken('admin');

$stmt = $pdo->query("SELECT id, name FROM users WHERE role = 'worker' ORDER BY name ASC");
sendJSON([
    'workers' => $stmt->fetchAll()
]);
