<?php
declare(strict_types=1);

/** Фото өгөгдлийн JSON файл. Тест болон сервер PHOTOS_FILE орчны хувьсагчаар солино. */
function photos_file(): string
{
    $f = getenv('PHOTOS_FILE');
    return ($f !== false && $f !== '') ? $f : dirname(__DIR__) . '/data/photos.json';
}

/** CORS-д зөвшөөрөх origin-ууд (frontend-ийн хаяг). ALLOWED_ORIGINS="a,b" гэж солино. */
function allowed_origins(): array
{
    $env = getenv('ALLOWED_ORIGINS');
    if ($env !== false && $env !== '') {
        return array_values(array_filter(array_map('trim', explode(',', $env)), 'strlen'));
    }
    return ['http://127.0.0.1:5500', 'http://localhost:5500'];   // VS Code Live Server
}
