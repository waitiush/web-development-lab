<?php
declare(strict_types=1);

/**
 * Цэвэр функцүүд (Даалгавар 1): e, input_string, input_int, norm_text, mn_compare,
 * filter_photos, paginate. mbstring өргөтгөл ШААРДАХГҮЙ (Windows-ийн PHP-д анхдагчаар унтраастай).
 */

// Монгол кирилл цагаан толгой (35 үсэг) — Ө, Ү нь О, У-ын дараа байрлана
const MN_UPPER = 'АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ';
const MN_LOWER = 'абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя';

/** HTML-д аюулгүй болгоно (XSS-ээс хамгаална). Скаляр биш утга → "". */
function e(mixed $value): string
{
    if (!is_scalar($value)) {
        return '';
    }
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** UTF-8 мөрийн тэмдэгтүүдийн жагсаалт. Буруу UTF-8 бол null. */
function utf8_chars(string $s): ?array
{
    $chars = preg_split('//u', $s, -1, PREG_SPLIT_NO_EMPTY);
    return $chars === false ? null : $chars;
}

/** Тэмдэгтийн тоо (байт биш). Буруу UTF-8 бол 0. */
function text_length(string $s): int
{
    $chars = utf8_chars($s);
    return $chars === null ? 0 : count($chars);
}

/** Жижиг үсэг болгоно: латин (ASCII) ба монгол кирилл. mb_strtolower хэрэггүй. */
function lower_text(string $s): string
{
    static $map = null;
    if ($map === null) {
        $map = array_combine(utf8_chars(MN_UPPER), utf8_chars(MN_LOWER));
    }
    return strtr(strtr($s, $map), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz');
}

/**
 * Хэрэглэгчийн оруулсан мөрийг цэвэрлэж авна: $src[$key].
 * Тоо → мөр; null, bool, массив, буруу UTF-8 → $default.
 * \r \n \t → зай, бусад удирдлагын тэмдэгт устгана, хоёр захын (Unicode) зайг тайрна.
 */
function input_string(array $src, string $key, string $default = ''): string
{
    if (!array_key_exists($key, $src)) {
        return $default;
    }
    $v = $src[$key];
    if (is_int($v) || is_float($v)) {
        $v = (string) $v;
    }
    if (!is_string($v) || !preg_match('//u', $v)) {
        return $default;
    }
    $v = preg_replace('/[\r\n\t]+/', ' ', $v);
    $v = preg_replace('/[\x00-\x1F\x7F]/', '', $v);
    return (string) preg_replace('/^\s+|\s+$/u', '', $v);
}

/**
 * Бүхэл тоо авна: int эсвэл "42", " 7 ", "-3" гэх мэт мөр. Float ("1.5"), хоосон, үсэгтэй,
 * 18-аас олон оронтой, мөн [$min, $max]-аас гадуурх утга → $default.
 */
function input_int(array $src, string $key, ?int $default = null, ?int $min = null, ?int $max = null): ?int
{
    if (!array_key_exists($key, $src)) {
        return $default;
    }
    $v = $src[$key];
    if (is_int($v)) {
        $n = $v;
    } elseif (is_string($v) && preg_match('/^\s*(-?\d{1,18})\s*$/', $v, $m)) {
        $n = (int) $m[1];
    } else {
        return $default;
    }
    if (($min !== null && $n < $min) || ($max !== null && $n > $max)) {
        return $default;
    }
    return $n;
}

/** Хайлт/харьцуулалтад зориулж: зай нэгтгэж, хоёр захыг тайрч, жижиг үсэг болгоно. Буруу UTF-8 → "". */
function norm_text(mixed $s): string
{
    if (!is_string($s) || !preg_match('//u', $s)) {
        return '';
    }
    $s = preg_replace('/[\x00-\x1F\x7F]+/', ' ', $s);
    $s = preg_replace('/\s+/u', ' ', $s);
    return lower_text(trim((string) $s));
}

/** Нэг тэмдэгтийн эрэмбийн түлхүүр: цифр < латин < монгол кирилл (цагаан толгойн дарааллаар) < бусад. */
function mn_rank(string $ch): array
{
    static $index = null;
    if ($index === null) {
        $index = array_flip(utf8_chars(MN_LOWER));
    }
    if (strlen($ch) === 1) {
        if ($ch >= '0' && $ch <= '9') {
            return [0, $ch];
        }
        if ($ch >= 'a' && $ch <= 'z') {
            return [1, $ch];
        }
    }
    if (isset($index[$ch])) {
        return [2, $index[$ch]];
    }
    return [3, $ch];
}

/**
 * Монгол цагаан толгойн дарааллаар харьцуулна: -1, 0, 1. Том/жижиг үсэг ялгахгүй.
 * Энгийн strcmp нь Ө (U+04E8), Ү (U+04AE)-ийг «Я»-гийн ХОЙНО тавьдаг — энэ нь О/У-ын дараа тавина.
 */
function mn_compare(string $a, string $b): int
{
    $ca = utf8_chars(lower_text($a));
    $cb = utf8_chars(lower_text($b));
    if ($ca === null || $cb === null) {
        return strcmp($a, $b) <=> 0;                       // буруу UTF-8: байтаар
    }
    $n = min(count($ca), count($cb));
    for ($i = 0; $i < $n; $i++) {
        $r = mn_rank($ca[$i]) <=> mn_rank($cb[$i]);
        if ($r !== 0) {
            return $r;
        }
    }
    return count($ca) <=> count($cb);
}

/**
 * Фото шүүнэ (шинэ жагсаалт буцаана, оролтыг өөрчлөхгүй). criteria:
 *   q — гарчиг/газар/тагт хайх (substring, том/жижиг үсэг ялгахгүй; зөвхөн зай бол шүүхгүй)
 *   place — газар яг таарна; tag — таг яг таарна; min_likes — likes >= тоо
 * Нөхцлүүд нь AND.
 */
function filter_photos(array $photos, array $criteria = []): array
{
    $q = norm_text($criteria['q'] ?? '');
    $place = norm_text($criteria['place'] ?? '');
    $tag = norm_text($criteria['tag'] ?? '');
    $minLikes = isset($criteria['min_likes']) && is_int($criteria['min_likes']) ? $criteria['min_likes'] : null;

    $out = [];
    foreach ($photos as $p) {
        $tags = array_map('norm_text', is_array($p['tags'] ?? null) ? $p['tags'] : []);
        if ($place !== '' && norm_text($p['place'] ?? '') !== $place) {
            continue;
        }
        if ($tag !== '' && !in_array($tag, $tags, true)) {
            continue;
        }
        if ($minLikes !== null && (int) ($p['likes'] ?? 0) < $minLikes) {
            continue;
        }
        if ($q !== '') {
            $haystack = array_merge([norm_text($p['title'] ?? ''), norm_text($p['place'] ?? '')], $tags);
            $found = false;
            foreach ($haystack as $h) {
                if ($h !== '' && str_contains($h, $q)) {
                    $found = true;
                    break;
                }
            }
            if (!$found) {
                continue;
            }
        }
        $out[] = $p;
    }
    return $out;
}

/**
 * Хуудаслана. per_page-ийг [1, 100]-д, page-ийг [1, total_pages]-д хязгаарлана.
 * Хоосон жагсаалт → items [], total 0, total_pages 1, page 1.
 */
function paginate(array $items, int $page = 1, int $per_page = 6): array
{
    $per_page = max(1, min(100, $per_page));
    $total = count($items);
    $total_pages = max(1, (int) ceil($total / $per_page));
    $page = max(1, min($page, $total_pages));
    return [
        'items'       => array_slice(array_values($items), ($page - 1) * $per_page, $per_page),
        'page'        => $page,
        'per_page'    => $per_page,
        'total'       => $total,
        'total_pages' => $total_pages,
    ];
}
