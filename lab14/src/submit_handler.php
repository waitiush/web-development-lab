<?php
declare(strict_types=1);

/**
 * submit.php-ийн логик (Даалгавар 2): шалгалт, sticky form, PRG (Post/Redirect/Get), XSS-ээс хамгаалалт.
 *  • GET        → form (flash мэдэгдэл байвал нэг удаа харуулж устгана)
 *  • POST зөв   → хадгалж, flash тавиад 303 redirect (refresh хийхэд дахин илгээгдэхгүй)
 *  • POST алдаа → 422 + form дахин (оруулсан утгууд хэвээр = sticky, алдааны мессежтэй)
 * Бүх хэрэглэгчийн текстийг e()-ээр escape хийнэ.
 */

function submit_security_headers(): array
{
    return [
        'Content-Type'            => 'text/html; charset=utf-8',
        'X-Content-Type-Options'  => 'nosniff',
        'Cache-Control'           => 'no-store',
        'Content-Security-Policy' => "default-src 'self'; style-src 'self'; form-action 'self'; frame-ancestors 'none'",
    ];
}

function render_field(string $name, string $label, string $type, array $values, array $errors, string $hint = ''): string
{
    $id = e($name);
    $invalid = isset($errors[$name]);
    $describedBy = $id . '-hint' . ($invalid ? ' ' . $id . '-error' : '');
    $html = '<div class="field">';
    $html .= '<label for="' . $id . '">' . e($label) . '</label>';
    $html .= '<input id="' . $id . '" name="' . $id . '" type="' . e($type) . '" value="' . e($values[$name] ?? '') . '"';
    $html .= ' aria-describedby="' . $describedBy . '"' . ($invalid ? ' aria-invalid="true"' : '') . '>';
    $html .= '<p id="' . $id . '-hint" class="hint">' . e($hint) . '</p>';
    if ($invalid) {
        $html .= '<p id="' . $id . '-error" class="error">' . e($errors[$name]) . '</p>';
    }
    return $html . '</div>';
}

function render_form(array $values = [], array $errors = [], ?array $flash = null): string
{
    $body = '<!DOCTYPE html><html lang="mn"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<title>Зураг нэмэх</title><link rel="stylesheet" href="style.css"></head><body><main>'
        . '<h1>Зураг нэмэх</h1>';

    if ($flash !== null) {
        $body .= '<p class="alert alert--success" role="status">' . e($flash['message'] ?? '') . '</p>';
    }
    if ($errors !== []) {
        $body .= '<div class="alert alert--error" role="alert"><p>Дараах алдааг засна уу:</p><ul>';
        foreach ($errors as $field => $message) {
            $body .= '<li><a href="#' . e($field) . '">' . e($message) . '</a></li>';
        }
        $body .= '</ul></div>';
    }

    $body .= '<form method="post" action="submit.php" novalidate>'
        . render_field('title', 'Зургийн нэр', 'text', $values, $errors, '2–80 тэмдэгт')
        . render_field('place', 'Газар', 'text', $values, $errors, '2–50 тэмдэгт')
        . render_field('date', 'Огноо', 'date', $values, $errors, 'ЖЖЖЖ-СС-ӨӨ, ирээдүйн огноо болохгүй')
        . render_field('tags', 'Таг (таслалаар)', 'text', $values, $errors, 'Заавал биш, 5 хүртэл')
        . '<button type="submit">Нэмэх</button></form></main></body></html>';
    return $body;
}

/**
 * @param array $session  $_SESSION (лавлагаагаар — flash тавьж/устгана)
 * @return array{status:int, headers:array, body:string}
 */
function handle_submit(string $method, array $post, array &$session, string $file, ?string $today = null): array
{
    $method = strtoupper($method);
    $headers = submit_security_headers();

    if ($method === 'GET') {
        $flash = $session['flash'] ?? null;
        unset($session['flash']);                     // flash нэг л удаа харагдана
        return ['status' => 200, 'headers' => $headers, 'body' => render_form([], [], is_array($flash) ? $flash : null)];
    }

    if ($method === 'POST') {
        $result = create_photo($file, $post, $today);
        if ($result['ok']) {
            $photo = $result['photo'];
            $session['flash'] = ['type' => 'success', 'message' => "«{$photo['title']}» зураг нэмэгдлээ (№ {$photo['id']})."];
            return ['status' => 303, 'headers' => ['Location' => 'submit.php', 'Cache-Control' => 'no-store'], 'body' => ''];   // PRG
        }
        return ['status' => 422, 'headers' => $headers, 'body' => render_form($result['values'], $result['errors'])];
    }

    return ['status' => 405, 'headers' => ['Allow' => 'GET, POST'] + $headers, 'body' => render_form()];
}
