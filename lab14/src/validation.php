<?php
declare(strict_types=1);

/**
 * validate_submission — зураг нэмэх form/API-ийн оролтыг шалгана (Даалгавар 2).
 *
 * @return array{ok: bool, errors: array<string,string>, values: array<string,string>, data: ?array}
 *   values — цэвэрлэсэн оролт (sticky form-д буцаан харуулна, алдаатай үед ч бий)
 *   data   — зөв үед хадгалах бэлэн өгөгдөл (title, place, date, tags[])
 */
function validate_submission(array $input, ?string $today = null): array
{
    $today ??= date('Y-m-d');
    $errors = [];
    $values = [
        'title' => input_string($input, 'title'),
        'place' => input_string($input, 'place'),
        'date'  => input_string($input, 'date'),
        'tags'  => '',
    ];

    // --- гарчиг: 2–80 тэмдэгт ---
    $len = text_length($values['title']);
    if ($len === 0) {
        $errors['title'] = 'Зургийн нэрийг оруулна уу.';
    } elseif ($len < 2) {
        $errors['title'] = 'Зургийн нэр дор хаяж 2 тэмдэгт байна.';
    } elseif ($len > 80) {
        $errors['title'] = 'Зургийн нэр 80 тэмдэгтээс ихгүй байна.';
    }

    // --- газар: 2–50 тэмдэгт ---
    $len = text_length($values['place']);
    if ($len === 0) {
        $errors['place'] = 'Газрын нэрийг оруулна уу.';
    } elseif ($len < 2) {
        $errors['place'] = 'Газрын нэр дор хаяж 2 тэмдэгт байна.';
    } elseif ($len > 50) {
        $errors['place'] = 'Газрын нэр 50 тэмдэгтээс ихгүй байна.';
    }

    // --- огноо: ЖЖЖЖ-СС-ӨӨ, бодит, 1900-аас хойш, ирээдүй биш ---
    $date = $values['date'];
    if ($date === '') {
        $errors['date'] = 'Огноог оруулна уу.';
    } elseif (!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $date, $m)) {
        $errors['date'] = 'Огноог ЖЖЖЖ-СС-ӨӨ хэлбэрээр оруулна уу.';
    } elseif (!checkdate((int) $m[2], (int) $m[3], (int) $m[1])) {
        $errors['date'] = 'Ийм огноо байхгүй байна.';
    } elseif ((int) $m[1] < 1900) {
        $errors['date'] = 'Огноо 1900 оноос хойших байна.';
    } elseif ($date > $today) {
        $errors['date'] = 'Огноо ирээдүйд байж болохгүй.';
    }

    // --- таг: заавал биш. "a, b, c" мөр эсвэл массив. ≤ 5 таг, тус бүр ≤ 20 тэмдэгт ---
    $raw = $input['tags'] ?? '';
    $parts = is_array($raw) ? array_values(array_filter($raw, 'is_string')) : explode(',', input_string($input, 'tags'));
    $tags = [];
    foreach ($parts as $part) {
        $t = norm_text($part);
        if ($t !== '' && !in_array($t, $tags, true)) {
            $tags[] = $t;
        }
    }
    $values['tags'] = is_array($raw) ? implode(', ', $tags) : input_string($input, 'tags');
    if (count($tags) > 5) {
        $errors['tags'] = 'Таг 5-аас олон байж болохгүй.';
    } else {
        foreach ($tags as $t) {
            if (text_length($t) > 20) {
                $errors['tags'] = 'Таг бүр 20 тэмдэгтээс ихгүй байна.';
                break;
            }
        }
    }

    $ok = $errors === [];
    return [
        'ok'     => $ok,
        'errors' => $errors,
        'values' => $values,
        'data'   => $ok ? ['title' => $values['title'], 'place' => $values['place'], 'date' => $values['date'], 'tags' => $tags] : null,
    ];
}
