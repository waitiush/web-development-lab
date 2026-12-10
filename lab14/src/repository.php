<?php
declare(strict_types=1);

/**
 * Өгөгдлийн давхарга (Даалгавар 3): list_photos, like_photo, create_photo.
 * Өгөгдөл нь нэг JSON файл. Унших-өөрчлөх-бичих нь flock(LOCK_EX)-ээр хамгаалагдсан
 * тул зэрэг like-ууд алдагдахгүй (Даалгавар 5). opts['lock'] => false нь ЗӨВХӨН туршилтад.
 */

function photos_decode(string $json, string $file): array
{
    if (trim($json) === '') {
        return [];                                   // шинэ/хоосон файл
    }
    try {
        $data = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException $e) {
        throw new RuntimeException("Өгөгдлийн файл эвдэрсэн: {$file}", 0, $e);
    }
    if (!is_array($data)) {
        throw new RuntimeException("Өгөгдлийн файл массив биш: {$file}");
    }
    return array_values($data);
}

function photos_encode(array $photos): string
{
    return json_encode(array_values($photos), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
}

/** Бүх зургийг уншина (хуваалцсан түгжээтэй — бичиж байгаа үед хагас уншихаас сэргийлнэ). */
function photos_read(string $file): array
{
    if (!is_file($file)) {
        return [];
    }
    $h = fopen($file, 'rb');
    if ($h === false) {
        throw new RuntimeException("Файл нээгдсэнгүй: {$file}");
    }
    try {
        flock($h, LOCK_SH);
        $json = stream_get_contents($h);
        flock($h, LOCK_UN);
    } finally {
        fclose($h);
    }
    return photos_decode((string) $json, $file);
}

/**
 * Унших → $fn → бичих хэсгийг ГАНЦ тэгшээр гүйцэтгэнэ.
 * $fn(array $photos): array{0: ?array, 1: mixed} — [шинэ жагсаалт (null бол бичихгүй), үр дүн]
 * opts: lock (анхдагч true), delay_us — унших ба бичих хооронд хүлээх (уралдааныг туршихад).
 */
function photos_mutate(string $file, callable $fn, array $opts = []): mixed
{
    $lock = $opts['lock'] ?? true;
    $delay = (int) ($opts['delay_us'] ?? 0);

    if (!$lock) {                                    // ТҮГЖЭЭГҮЙ (аюултай) — зөвхөн туршилтад
        $photos = is_file($file) ? photos_decode((string) file_get_contents($file), $file) : [];
        [$new, $result] = $fn($photos);
        if ($delay > 0) {
            usleep($delay);
        }
        if ($new !== null) {
            file_put_contents($file, photos_encode($new));
        }
        return $result;
    }

    $h = fopen($file, 'c+');                          // байхгүй бол үүсгэнэ, таслахгүй
    if ($h === false) {
        throw new RuntimeException("Файл нээгдсэнгүй: {$file}");
    }
    try {
        if (!flock($h, LOCK_EX)) {
            throw new RuntimeException("Түгжээ авч чадсангүй: {$file}");
        }
        $photos = photos_decode((string) stream_get_contents($h), $file);   // эвдэрсэн бол энд шидэнэ, юу ч бичигдэхгүй
        [$new, $result] = $fn($photos);
        if ($delay > 0) {
            usleep($delay);
        }
        if ($new !== null) {
            $out = photos_encode($new);
            rewind($h);
            ftruncate($h, 0);
            fwrite($h, $out);
            fflush($h);
        }
        flock($h, LOCK_UN);
        return $result;
    } finally {
        fclose($h);
    }
}

/**
 * Жагсаалт: шүүх (q, place, tag, min_likes), эрэмбэлэх (sort: id|title|likes|date, order: asc|desc),
 * хуудаслах (page, per_page). Буруу утга аюултай биш: анхдагч руу буцна.
 * title-ийн эрэмбэ нь mn_compare (монгол цагаан толгой). Тэнцвэл id-аар.
 */
function list_photos(string $file, array $params = []): array
{
    $sort = input_string($params, 'sort', 'id');
    if (!in_array($sort, ['id', 'title', 'likes', 'date'], true)) {
        $sort = 'id';
    }
    $order = strtolower(input_string($params, 'order'));
    if (!in_array($order, ['asc', 'desc'], true)) {
        $order = in_array($sort, ['likes', 'date'], true) ? 'desc' : 'asc';
    }

    $photos = filter_photos(photos_read($file), [
        'q'         => input_string($params, 'q'),
        'place'     => input_string($params, 'place'),
        'tag'       => input_string($params, 'tag'),
        'min_likes' => input_int($params, 'min_likes', null, 0),
    ]);

    usort($photos, static function (array $a, array $b) use ($sort, $order): int {
        $cmp = match ($sort) {
            'title' => mn_compare((string) $a['title'], (string) $b['title']),
            'likes' => (int) $a['likes'] <=> (int) $b['likes'],
            'date'  => strcmp((string) $a['date'], (string) $b['date']) <=> 0,
            default => (int) $a['id'] <=> (int) $b['id'],
        };
        if ($order === 'desc') {
            $cmp = -$cmp;
        }
        return $cmp !== 0 ? $cmp : ((int) $a['id'] <=> (int) $b['id']);
    });

    return paginate(
        $photos,
        input_int($params, 'page', 1, 1) ?? 1,
        input_int($params, 'per_page', 6, 1, 100) ?? 6
    );
}

/** Нэг зургийг id-аар. Олдохгүй бол null. */
function find_photo(string $file, int $id): ?array
{
    foreach (photos_read($file) as $p) {
        if (($p['id'] ?? null) === $id) {
            return $p;
        }
    }
    return null;
}

/** like +1 (түгжээтэй). Шинэчлэгдсэн зургийг буцаана; id олдохгүй бол null (юу ч бичихгүй). */
function like_photo(string $file, int $id, array $opts = []): ?array
{
    return photos_mutate($file, static function (array $photos) use ($id): array {
        foreach ($photos as $i => $p) {
            if (($p['id'] ?? null) === $id) {
                $photos[$i]['likes'] = (int) ($p['likes'] ?? 0) + 1;
                return [$photos, $photos[$i]];
            }
        }
        return [null, null];
    }, $opts);
}

/**
 * Шинэ зураг нэмнэ. Оролтыг validate_submission-ээр шалгана. id (хамгийн их + 1), likes = 0,
 * src = null-ийг СЕРВЕР тавина — клиентийн илгээсэн id/likes/src-ийг үл тоомсорлоно (mass assignment).
 * @return array{ok: bool, errors: array, values: array, photo: ?array}
 */
function create_photo(string $file, array $input, ?string $today = null, array $opts = []): array
{
    $v = validate_submission($input, $today);
    if (!$v['ok']) {
        return ['ok' => false, 'errors' => $v['errors'], 'values' => $v['values'], 'photo' => null];
    }
    $photo = photos_mutate($file, static function (array $photos) use ($v): array {
        $max = 0;
        foreach ($photos as $p) {
            $max = max($max, (int) ($p['id'] ?? 0));
        }
        $photo = [
            'id'    => $max + 1,
            'title' => $v['data']['title'],
            'place' => $v['data']['place'],
            'date'  => $v['data']['date'],
            'likes' => 0,
            'tags'  => $v['data']['tags'],
            'src'   => null,
        ];
        $photos[] = $photo;
        return [$photos, $photo];
    }, $opts);
    return ['ok' => true, 'errors' => [], 'values' => $v['values'], 'photo' => $photo];
}
