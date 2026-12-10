<?php
declare(strict_types=1);

/**
 * HTTP давхарга (Даалгавар 4): cors_headers, route_api. Бүгд цэвэр функц:
 * хүсэлтийг массив болгон авч, хариуг ['status', 'headers', 'body'] массив болгон буцаана.
 */

const MAX_BODY_BYTES = 65536;

/** CORS толгойнууд. Зөвхөн жагсаалтад яг таарсан origin-д зөвшөөрнө (wildcard "*" жагсаалтад байвал л). */
function cors_headers(?string $origin, array $allowed): array
{
    $headers = ['Vary' => 'Origin'];                 // origin-оос хамаарч хариу өөр тул cache-д хэлнэ
    if ($origin === null || $origin === '') {
        return $headers;
    }
    if (in_array('*', $allowed, true)) {
        $headers['Access-Control-Allow-Origin'] = '*';
    } elseif (in_array($origin, $allowed, true)) {
        $headers['Access-Control-Allow-Origin'] = $origin;
    } else {
        return $headers;
    }
    $headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    $headers['Access-Control-Allow-Headers'] = 'Content-Type';
    $headers['Access-Control-Expose-Headers'] = 'Location';
    $headers['Access-Control-Max-Age'] = '600';
    return $headers;
}

function json_response(int $status, mixed $data, array $extra = []): array
{
    return [
        'status'  => $status,
        'headers' => array_merge([
            'Content-Type'           => 'application/json; charset=utf-8',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control'          => 'no-store',
        ], $extra),
        'body'    => json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR),
    ];
}

/** Хүсэлтийн бие → массив. Хоосон бие → []. Буруу JSON → null. */
function parse_request_body(string $body, string $contentType): ?array
{
    if (trim($body) === '') {
        return [];
    }
    if (stripos($contentType, 'application/x-www-form-urlencoded') !== false) {
        parse_str($body, $out);
        return $out;
    }
    try {
        $data = json_decode($body, true, 32, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        return null;
    }
    return is_array($data) ? $data : null;
}

/**
 * API чиглүүлэгч.
 *   GET  /api/photos            жагсаалт (q, place, tag, sort, order, page, per_page, min_likes)
 *   POST /api/photos            шинэ зураг (JSON) → 201 + Location
 *   GET  /api/photos/{id}       нэг зураг
 *   POST /api/photos/{id}/like  like +1
 * Мэдэгдэхгүй зам → 404; мэдэгдэх замд буруу method → 405 + Allow; OPTIONS → 204 (preflight).
 *
 * $req: method, path, query[], body, headers[] (жижиг үсгээр: origin, content-type), file, allowed_origins[], today?
 */
function route_api(array $req): array
{
    $method = strtoupper((string) ($req['method'] ?? 'GET'));
    $path = (string) ($req['path'] ?? '/');
    if ($path !== '/') {
        $path = rtrim($path, '/');
    }
    $headers = is_array($req['headers'] ?? null) ? $req['headers'] : [];
    $file = (string) ($req['file'] ?? '');
    $cors = cors_headers($headers['origin'] ?? null, $req['allowed_origins'] ?? []);

    $routes = [
        ['#^/api/photos$#',              ['GET' => 'list', 'POST' => 'create']],
        ['#^/api/photos/(\d{1,9})$#',      ['GET' => 'show']],
        ['#^/api/photos/(\d{1,9})/like$#', ['POST' => 'like']],
    ];
    $matched = null;
    foreach ($routes as [$regex, $methods]) {
        if (preg_match($regex, $path, $m)) {
            $matched = [$methods, array_slice($m, 1)];
            break;
        }
    }
    if ($matched === null) {
        return json_response(404, ['error' => 'Олдсонгүй'], $cors);
    }
    [$methods, $args] = $matched;
    $allow = implode(', ', array_merge(array_keys($methods), ['OPTIONS']));

    if ($method === 'OPTIONS') {                      // preflight
        return ['status' => 204, 'headers' => array_merge($cors, ['Allow' => $allow]), 'body' => ''];
    }
    if (!isset($methods[$method])) {
        return json_response(405, ['error' => 'Method Not Allowed', 'allow' => $allow], array_merge($cors, ['Allow' => $allow]));
    }

    try {
        switch ($methods[$method]) {
            case 'list':
                return json_response(200, list_photos($file, is_array($req['query'] ?? null) ? $req['query'] : []), $cors);

            case 'show':
                $photo = find_photo($file, (int) $args[0]);
                return $photo === null
                    ? json_response(404, ['error' => 'Зураг олдсонгүй'], $cors)
                    : json_response(200, $photo, $cors);

            case 'like':
                $photo = like_photo($file, (int) $args[0]);
                return $photo === null
                    ? json_response(404, ['error' => 'Зураг олдсонгүй'], $cors)
                    : json_response(200, $photo, $cors);

            case 'create':
                $body = (string) ($req['body'] ?? '');
                if (strlen($body) > MAX_BODY_BYTES) {
                    return json_response(413, ['error' => 'Хүсэлт хэт том байна'], $cors);
                }
                $input = parse_request_body($body, (string) ($headers['content-type'] ?? ''));
                if ($input === null) {
                    return json_response(400, ['error' => 'JSON буруу байна'], $cors);
                }
                $result = create_photo($file, $input, $req['today'] ?? null);
                if (!$result['ok']) {
                    return json_response(422, ['error' => 'Шалгалтад тэнцсэнгүй', 'errors' => $result['errors']], $cors);
                }
                return json_response(201, $result['photo'], array_merge($cors, ['Location' => '/api/photos/' . $result['photo']['id']]));
        }
    } catch (Throwable $e) {
        error_log('route_api: ' . $e->getMessage());     // дэлгэрэнгүйг клиентэд ил гаргахгүй
        return json_response(500, ['error' => 'Серверийн алдаа'], $cors);
    }
    return json_response(500, ['error' => 'Серверийн алдаа'], $cors);
}

/** Хариуг PHP-ийн гаралт руу гаргана. */
function emit_response(array $res): void
{
    http_response_code($res['status']);
    foreach ($res['headers'] as $name => $value) {
        header("{$name}: {$value}");
    }
    echo $res['body'];
}
