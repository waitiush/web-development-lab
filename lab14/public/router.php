<?php
// php -S хөгжүүлэлтийн серверийн router: /api/* → api.php, бусад нь (submit.php, style.css…) шууд.
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if ($path === '/api' || strpos($path, '/api/') === 0) {
    require __DIR__ . '/api.php';
    return true;
}
return false;
