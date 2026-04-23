<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

echo json_encode([
    'success' => true,
    'message' => 'SmartCampus API is running',
    'routes' => [
        'POST /api/auth/login.php',
        'POST /api/complaints/create.php',
        'GET /api/complaints/track.php?tracking_no=CMP-2025-00001',
        'GET /api/complaints/list.php',
        'PUT /api/complaints/assign.php',
        'PUT /api/complaints/update_status.php',
        'GET /api/complaints/worker_tasks.php',
        'PUT /api/complaints/worker_update.php',
        'POST /api/feedback/submit.php',
        'GET /api/feedback/get.php?complaint_id=1',
        'GET /api/workers/list.php'
    ]
]);
