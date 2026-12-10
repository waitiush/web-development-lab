<?php
declare(strict_types=1);

// API-ийн нэг оролт. router.php нь /api/* хүсэлтийг энд дамжуулна.
require __DIR__ . '/../src/bootstrap.php';

$in = fopen('php://input', 'rb');
$body = $in === false ? '' : (string) stream_get_contents($in, MAX_BODY_BYTES + 1);   // хэт том биеийг бүтнээр нь унших хэрэггүй

emit_response(route_api([
    'method'          => $_SERVER['REQUEST_METHOD'] ?? 'GET',
    'path'            => parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/',
    'query'           => $_GET,
    'body'            => $body,
    'headers'         => [
        'origin'       => $_SERVER['HTTP_ORIGIN'] ?? null,
        'content-type' => $_SERVER['CONTENT_TYPE'] ?? '',
    ],
    'file'            => photos_file(),
    'allowed_origins' => allowed_origins(),
]));
