<?php
function sendJSON($data, $code = 200) {
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function sendError($msg, $code = 400, $extra = []) {
    sendJSON(array_merge([
        "success" => false,
        "message" => $msg
    ], $extra), $code);
}
