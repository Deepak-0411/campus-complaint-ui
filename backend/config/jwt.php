<?php
$SECRET = "CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_KEY_123456";

function base64url_encode($data) {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64url_decode($data) {
    $padding = strlen($data) % 4;
    if ($padding > 0) {
        $data .= str_repeat('=', 4 - $padding);
    }
    return base64_decode(strtr($data, '-_', '+/'));
}

function generateToken($payload) {
    global $SECRET;

    $issuedAt = time();
    $payload['iat'] = $issuedAt;
    $payload['exp'] = $issuedAt + 86400;

    $header = base64url_encode(json_encode([
        "alg" => "HS256",
        "typ" => "JWT"
    ]));

    $body = base64url_encode(json_encode($payload));
    $signature = base64url_encode(hash_hmac('sha256', "$header.$body", $SECRET, true));

    return "$header.$body.$signature";
}

function getAuthorizationHeader() {
    if (!empty($_SERVER['HTTP_AUTHORIZATION'])) {
        return trim($_SERVER['HTTP_AUTHORIZATION']);
    }

    if (!empty($_SERVER['REDIRECT_HTTP_AUTHORIZATION'])) {
        return trim($_SERVER['REDIRECT_HTTP_AUTHORIZATION']);
    }

    if (function_exists('getallheaders')) {
        $headers = getallheaders();
        foreach ($headers as $key => $value) {
            if (strtolower($key) === 'authorization') {
                return trim($value);
            }
        }
    }

    return null;
}

// Returns decoded payload if token is valid AND matches role, otherwise null (no exit).
function tryDecodeToken($role = null) {
    global $SECRET;

    $authHeader = getAuthorizationHeader();
    if (!$authHeader || stripos($authHeader, 'Bearer ') !== 0) return null;

    $token = trim(substr($authHeader, 7));
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;

    list($header, $payload, $signature) = $parts;

    $expected = base64url_encode(hash_hmac('sha256', "$header.$payload", $SECRET, true));
    if (!hash_equals($expected, $signature)) return null;

    $decoded = json_decode(base64url_decode($payload), true);
    if (!$decoded) return null;

    if (isset($decoded['exp']) && time() > (int)$decoded['exp']) return null;

    if ($role !== null && (empty($decoded['role']) || $decoded['role'] !== $role)) return null;

    return $decoded;
}

function verifyToken($role = null) {
    global $SECRET;

    $authHeader = getAuthorizationHeader();

    if (!$authHeader || stripos($authHeader, 'Bearer ') !== 0) {
        sendError("Unauthorized", 401);
    }

    $token = trim(substr($authHeader, 7));
    $parts = explode('.', $token);

    if (count($parts) !== 3) {
        sendError("Invalid token", 401);
    }

    list($header, $payload, $signature) = $parts;

    $expected = base64url_encode(hash_hmac('sha256', "$header.$payload", $SECRET, true));
    if (!hash_equals($expected, $signature)) {
        sendError("Invalid signature", 401);
    }

    $decodedPayload = json_decode(base64url_decode($payload), true);
    if (!$decodedPayload) {
        sendError("Invalid payload", 401);
    }

    if (isset($decodedPayload['exp']) && time() > (int)$decodedPayload['exp']) {
        sendError("Token expired", 401);
    }

    if ($role !== null) {
        if (empty($decodedPayload['role']) || $decodedPayload['role'] !== $role) {
            sendError("Forbidden", 403);
        }
    }

    return $decodedPayload;
}
