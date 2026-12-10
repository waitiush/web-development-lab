<?php
declare(strict_types=1);

/**
 * Лаб 14 — тест. Ажиллуулах:  php tests/run-tests.php
 * 156 тест: функц (57) + шалгалт/submit (33) + repository (31) + жинхэнэ HTTP (14) + cors/router (21).
 * Гадны сан хэрэггүй. Анхааруулга/notice нь алдаа болж тест унагана (ErrorException).
 */

$root = dirname(__DIR__);
require $root . '/src/bootstrap.php';

set_error_handler(static function (int $no, string $str, string $file, int $line): bool {
    if (!(error_reporting() & $no)) {
        return false;                                  // @ -ээр дарагдсан анхааруулгыг үл тооно
    }
    throw new ErrorException($str, 0, $no, $file, $line);
});

// ---------------- жижиг тест ажиллуулагч ----------------
final class Failure extends Exception {}

$groups = [];
$cur = -1;
function group(string $name, int $expected): void { global $groups, $cur; $groups[] = ['name' => $name, 'expected' => $expected, 'tests' => []]; $cur = array_key_last($groups); }
function t(string $name, callable $fn): void { global $groups, $cur; $groups[$cur]['tests'][] = ['name' => $name, 'fn' => $fn]; }
function show(mixed $v): string { $s = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR); $s = $s === false ? var_export($v, true) : $s; return strlen($s) > 220 ? substr($s, 0, 220) . '…' : $s; }
function same(mixed $expected, mixed $actual, string $note = ''): void { if ($expected !== $actual) { throw new Failure(($note !== '' ? $note . ': ' : '') . 'хүлээсэн ' . show($expected) . ', гарсан ' . show($actual)); } }
function truthy(bool $cond, string $note = 'нөхцөл биелсэнгүй'): void { if (!$cond) { throw new Failure($note); } }
function contains(string $needle, string $hay, string $note = ''): void { if (!str_contains($hay, $needle)) { throw new Failure(($note !== '' ? $note . ': ' : '') . 'олдсонгүй ' . show($needle) . ' ← ' . show($hay)); } }
function lacks(string $needle, string $hay, string $note = ''): void { if (str_contains($hay, $needle)) { throw new Failure(($note !== '' ? $note . ': ' : '') . 'байх ёсгүй ' . show($needle) . ' ← ' . show($hay)); } }
function raises(string $class, callable $fn): void { try { $fn(); } catch (Throwable $e) { if ($e instanceof $class) { return; } throw new Failure("{$class} хүлээсэн, гарсан " . get_class($e) . ': ' . $e->getMessage()); } throw new Failure("{$class} хүлээсэн, шидэгдсэнгүй"); }

// ---------------- туслахууд ----------------
$GLOBALS['tmp_paths'] = [];
register_shutdown_function(static function (): void { foreach ($GLOBALS['tmp_paths'] as $p) { if (is_file($p)) { @unlink($p); } } });
function tmp_path(string $suffix = '.json'): string { $p = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'lab14_' . bin2hex(random_bytes(6)) . $suffix; $GLOBALS['tmp_paths'][] = $p; return $p; }
function ids(array $list): array { return array_column($list, 'id'); }

function fixture(): array
{
    return [
        ['id' => 1, 'title' => 'Уулын өглөө',     'place' => 'Хангай',      'date' => '2025-06-14', 'likes' => 2, 'tags' => ['уул', 'өглөө'],      'src' => 'img/photo1.jpg'],
        ['id' => 2, 'title' => 'Тунгалаг нуур',   'place' => 'Хөвсгөл',     'date' => '2025-07-02', 'likes' => 5, 'tags' => ['нуур', 'намар'],     'src' => 'img/photo2.jpg'],
        ['id' => 3, 'title' => 'Нарт ойн зам',    'place' => 'Тэрэлж',      'date' => '2025-09-21', 'likes' => 1, 'tags' => ['ой', 'зам'],         'src' => 'img/photo3.jpg'],
        ['id' => 4, 'title' => 'Элсэн манхан',    'place' => 'Говь',        'date' => '2025-05-30', 'likes' => 3, 'tags' => ['элс', 'говь'],       'src' => 'img/photo4.jpg'],
        ['id' => 5, 'title' => 'Хотын шөнө',      'place' => 'Улаанбаатар', 'date' => '2025-11-08', 'likes' => 0, 'tags' => ['хот', 'шөнө'],       'src' => 'img/photo5.jpg'],
        ['id' => 6, 'title' => 'Нуурын эрэг',     'place' => 'Хөвсгөл',     'date' => '2025-08-17', 'likes' => 1, 'tags' => ['нуур', 'эрэг'],      'src' => 'img/photo6.jpg'],
        ['id' => 7, 'title' => 'Өндөр уул',       'place' => 'Хангай',      'date' => '2025-12-01', 'likes' => 2, 'tags' => ['уул', 'өндөр'],      'src' => null],
        ['id' => 8, 'title' => 'Үзэсгэлэнт нуур', 'place' => 'Хөвсгөл',     'date' => '2025-10-10', 'likes' => 4, 'tags' => ['нуур', 'үзэсгэлэн'], 'src' => null],
    ];
}
function data_file(?array $photos = null): string { $p = tmp_path(); file_put_contents($p, photos_encode($photos ?? fixture())); return $p; }
const TODAY = '2026-12-15';
function valid_input(array $over = []): array { return array_merge(['title' => 'Шинэ зураг', 'place' => 'Орхон', 'date' => '2026-12-01', 'tags' => 'нуур, говь'], $over); }

// =====================================================================
// 1. Цэвэр функцүүд — 57 тест
// =====================================================================
group('1. Цэвэр функцүүд (e, input_string, input_int, norm_text, mn_compare, filter_photos, paginate)', 57);

// ---- e (7) ----
t('e: <script> escape хийгдэнэ', fn() => same('&lt;script&gt;alert(1)&lt;/script&gt;', e('<script>alert(1)</script>')));
t('e: " ба \' хоёулаа escape (attribute-д аюулгүй)', fn() => same('&quot;x&quot; &#039;y&#039;', e('"x" \'y\'')));
t('e: & нэг удаа; аль хэдийн escape хийсэн &lt; → &amp;lt;', function () { same('a &amp; b', e('a & b')); same('&amp;lt;', e('&lt;')); });
t('e: монгол текст (Ө, Ү) хэвээр', fn() => same('Хөвсгөл нуур Өвөл Үүл', e('Хөвсгөл нуур Өвөл Үүл')));
t('e: null, массив, объект → ""', function () { same('', e(null)); same('', e(['a'])); same('', e(new stdClass())); });
t('e: тоо, bool → мөр', function () { same('42', e(42)); same('3.5', e(3.5)); same('1', e(true)); same('', e(false)); });
t('e: буруу UTF-8 → хоосон биш, буруу байт үлдэхгүй (ENT_SUBSTITUTE)', function () { $r = e("a\xFFb"); contains('a', $r); contains('b', $r); lacks("\xFF", $r); });

// ---- input_string (9) ----
t('input_string: хоёр захын зайг тайрна', fn() => same('Нуур', input_string(['x' => "  Нуур \t "], 'x')));
t('input_string: байхгүй түлхүүр → default', function () { same('', input_string([], 'x')); same('?', input_string([], 'x', '?')); });
t('input_string: массив утга → default (title[]=x гэх мэт)', fn() => same('-', input_string(['x' => ['a']], 'x', '-')));
t('input_string: int, float → мөр', function () { same('42', input_string(['x' => 42], 'x')); same('1.5', input_string(['x' => 1.5], 'x')); });
t('input_string: null, bool → default', function () { same('d', input_string(['x' => null], 'x', 'd')); same('d', input_string(['x' => true], 'x', 'd')); });
t('input_string: удирдлагын тэмдэгт (NUL, BEL) устгана, текст үлдэнэ', fn() => same('Нуур', input_string(['x' => "Ну\x00у\x07р"], 'x')));
t('input_string: буруу UTF-8 → default', fn() => same('d', input_string(['x' => "ab\xFFcd"], 'x', 'd')));
t('input_string: \\r \\n \\t → нэг зай', function () { same('a b c', input_string(['x' => "a\nb\tc"], 'x')); same('a b', input_string(['x' => "a\r\n\r\nb"], 'x')); });
t('input_string: Unicode зай (NBSP, ideographic) мөн тайрна', fn() => same('Нуур', input_string(['x' => "\u{00A0}\u{3000}Нуур\u{00A0}"], 'x')));

// ---- input_int (10) ----
t('input_int: int хэвээр', fn() => same(7, input_int(['n' => 7], 'n')));
t('input_int: "42" мөр → 42', fn() => same(42, input_int(['n' => '42'], 'n')));
t('input_int: " 7 " (зайтай) → 7; "007" → 7', function () { same(7, input_int(['n' => ' 7 '], 'n')); same(7, input_int(['n' => '007'], 'n')); });
t('input_int: сөрөг "-3" → -3', fn() => same(-3, input_int(['n' => '-3'], 'n')));
t('input_int: float ("1.5", 1.5, "1e3") → default', function () { same(null, input_int(['n' => '1.5'], 'n')); same(null, input_int(['n' => 1.5], 'n')); same(9, input_int(['n' => '1e3'], 'n', 9)); });
t('input_int: "abc", "", "12abc", "+5" → default', function () { foreach (['abc', '', '12abc', '+5', '--1', '1 2'] as $bad) { same(5, input_int(['n' => $bad], 'n', 5), $bad); } });
t('input_int: байхгүй түлхүүр → default', function () { same(null, input_int([], 'n')); same(3, input_int([], 'n', 3)); });
t('input_int: [min, max]-аас гадуур → default', function () { same(1, input_int(['n' => '0'], 'n', 1, 1, 100)); same(1, input_int(['n' => '101'], 'n', 1, 1, 100)); });
t('input_int: хил дээр (min, max) зөвшөөрнө', function () { same(1, input_int(['n' => '1'], 'n', 9, 1, 100)); same(100, input_int(['n' => 100], 'n', 9, 1, 100)); });
t('input_int: хэт том тоо, bool, массив → default (overflow-гүй)', function () { same(0, input_int(['n' => '99999999999999999999'], 'n', 0)); same(0, input_int(['n' => true], 'n', 0)); same(0, input_int(['n' => [1]], 'n', 0)); });

// ---- norm_text (7) ----
t('norm_text: хоёр захыг тайрч, дотрох зайг нэгтгэнэ', fn() => same('нуур өглөө', norm_text("  нуур \n\t  өглөө  ")));
t('norm_text: Ө, Ү-тэй кирилл жижиг болно', fn() => same('өвөл үзэг', norm_text('ӨВӨЛ ҮЗЭГ')));
t('norm_text: латин жижиг болно', fn() => same('hello world', norm_text('Hello WORLD')));
t('norm_text: холимог "Hello МОНГОЛ"', fn() => same('hello монгол', norm_text('Hello МОНГОЛ')));
t('norm_text: хоосон / зөвхөн зай → ""', function () { same('', norm_text('')); same('', norm_text("   \t\n ")); });
t('norm_text: буруу UTF-8, мөр биш → ""', function () { same('', norm_text("ab\xFF")); same('', norm_text(123)); same('', norm_text(null)); });
t('norm_text: цифр, тэмдэгтийг хөндөхгүй', fn() => same('нуур-2025!', norm_text('Нуур-2025!')));

// ---- mn_compare (10) ----
t('mn_compare: цагаан толгойн дараалал а < б', function () { same(-1, mn_compare('а', 'б')); same(1, mn_compare('б', 'а')); });
t('mn_compare: тэнцүү → 0', fn() => same(0, mn_compare('нуур', 'нуур')));
t('mn_compare: том/жижиг үсэг ялгахгүй', fn() => same(0, mn_compare('НУУР', 'нуур')));
t('mn_compare: Ө нь О ба П-ийн ХООРОНД (strcmp-ээс өөр)', function () { same(-1, mn_compare('О', 'Ө')); same(-1, mn_compare('Ө', 'П')); same(-1, mn_compare('Ө', 'Я')); truthy(strcmp('Ө', 'Я') > 0, 'strcmp-д Ө нь Я-гийн хойно байдаг'); });
t('mn_compare: Ү нь У ба Ф-ийн ХООРОНД', function () { same(-1, mn_compare('У', 'Ү')); same(-1, mn_compare('Ү', 'Ф')); same(1, mn_compare('Ү', 'Т')); });
t('mn_compare: Е < Ё < Ж', function () { same(-1, mn_compare('Е', 'Ё')); same(-1, mn_compare('Ё', 'Ж')); });
t('mn_compare: богино угтвар түрүүлнэ ("нуур" < "нуурын")', function () { same(-1, mn_compare('нуур', 'нуурын')); same(1, mn_compare('нуурын', 'нуур')); });
t('mn_compare: цифр < латин < кирилл', function () { same(-1, mn_compare('2025', 'Abc')); same(-1, mn_compare('Abc', 'Аав')); same(-1, mn_compare('9', 'a')); });
t('mn_compare: usort-оор жинхэнэ жагсаалтыг зөв эрэмбэлнэ', function () {
    $list = ['Эрдэнэ', 'Өвөр', 'Нар', 'Үүл', 'Хан', 'Улс', 'Тэнгэр'];
    usort($list, 'mn_compare');
    same(['Нар', 'Өвөр', 'Тэнгэр', 'Улс', 'Үүл', 'Хан', 'Эрдэнэ'], $list);
});
t('mn_compare: зөвхөн -1/0/1; antisymmetric (a,b) = -(b,a)', function () {
    foreach ([['а', 'б'], ['Ө', 'я'], ['нуур', 'нуурын'], ['Abc', 'Аав'], ['x', 'x']] as [$a, $b]) {
        $r = mn_compare($a, $b); truthy(in_array($r, [-1, 0, 1], true), "{$a},{$b}");
        same($r, -mn_compare($b, $a), "{$a},{$b}");
    }
});

// ---- filter_photos (8) ----
t('filter_photos: шалгуургүй → бүгд (шинэ индекс 0..n-1)', function () { $r = filter_photos(fixture()); same(range(1, 8), ids($r)); same(range(0, 7), array_keys($r)); });
t('filter_photos: q гарчигт/тагт таарна, том/жижиг үсэг ялгахгүй', fn() => same([2, 6, 8], ids(filter_photos(fixture(), ['q' => 'НУУР']))));
t('filter_photos: q газарт таарна', fn() => same([2, 6, 8], ids(filter_photos(fixture(), ['q' => 'хөвсгөл']))));
t('filter_photos: q газар ба тагт зэрэг таарсан ч нэг л удаа', fn() => same([4], ids(filter_photos(fixture(), ['q' => 'говь']))));
t('filter_photos: зөвхөн зайтай q → шүүхгүй', fn() => same(range(1, 8), ids(filter_photos(fixture(), ['q' => "  \t "]))));
t('filter_photos: place яг таарна, том/жижиг үсэг ялгахгүй', function () { same([2, 6, 8], ids(filter_photos(fixture(), ['place' => 'ХӨВСГӨЛ']))); same([], ids(filter_photos(fixture(), ['place' => 'Хөвс']))); });
t('filter_photos: tag яг таарна (substring биш)', function () { same([1, 7], ids(filter_photos(fixture(), ['tag' => 'уул']))); same([], ids(filter_photos(fixture(), ['tag' => 'уу']))); });
t('filter_photos: нөхцлүүд AND; min_likes; хоосон үр дүн', function () {
    same([2, 6, 8], ids(filter_photos(fixture(), ['q' => 'нуур', 'place' => 'хөвсгөл'])));
    same([2, 8], ids(filter_photos(fixture(), ['q' => 'нуур', 'min_likes' => 4])));
    same([2, 4, 8], ids(filter_photos(fixture(), ['min_likes' => 3])));
    same([], ids(filter_photos(fixture(), ['q' => 'нуур', 'place' => 'Хангай'])));
});

// ---- paginate (6) ----
t('paginate: эхний хуудас, мета мэдээлэл', function () { $r = paginate(range(1, 8), 1, 3); same([1, 2, 3], $r['items']); same([1, 3, 8, 3], [$r['page'], $r['per_page'], $r['total'], $r['total_pages']]); });
t('paginate: сүүлийн хэсэгчилсэн хуудас', fn() => same([7, 8], paginate(range(1, 8), 3, 3)['items']));
t('paginate: хэт том page → сүүлийн хуудас руу', function () { $r = paginate(range(1, 8), 99, 3); same(3, $r['page']); same([7, 8], $r['items']); });
t('paginate: page < 1 → 1; per_page [1, 100]-д хязгаарлагдана', function () { same(1, paginate(range(1, 8), -5, 3)['page']); same(1, paginate(range(1, 8), 0, 3)['page']); same(1, paginate(range(1, 3), 1, 0)['per_page']); same(100, paginate(range(1, 3), 1, 5000)['per_page']); });
t('paginate: хоосон жагсаалт → items [], total 0, total_pages 1, page 1', function () { $r = paginate([], 5, 6); same([[], 1, 0, 1], [$r['items'], $r['page'], $r['total'], $r['total_pages']]); });
t('paginate: яг хуваагдах тоо, түлхүүр шинэчлэгдэнэ (assoc оролт)', function () { $r = paginate(['a' => 1, 'b' => 2, 'c' => 3, 'd' => 4, 'e' => 5, 'f' => 6], 2, 3); same(2, $r['total_pages']); same([4, 5, 6], $r['items']); });

// =====================================================================
// 2. validate_submission ба submit.php — 33 тест
// =====================================================================
group('2. validate_submission ба submit.php (шалгалт, sticky, PRG, XSS)', 33);

// ---- validate_submission (20) ----
t('validate: зөв оролт → ok, data бэлэн', function () { $r = validate_submission(valid_input(['title' => 'Тунгалаг нуур', 'place' => 'Хөвсгөл', 'date' => '2025-07-02', 'tags' => 'нуур, намар']), TODAY); same(true, $r['ok']); same([], $r['errors']); same(['title' => 'Тунгалаг нуур', 'place' => 'Хөвсгөл', 'date' => '2025-07-02', 'tags' => ['нуур', 'намар']], $r['data']); });
t('validate: хоёр захын зайг тайрна', function () { $r = validate_submission(['title' => '  Нуур  ', 'place' => ' Говь ', 'date' => ' 2025-07-02 '], TODAY); same(true, $r['ok']); same('Нуур', $r['data']['title']); same('2025-07-02', $r['data']['date']); });
t('validate: хоосон оролт → title, place, date алдаа (tags биш); data null', function () { $r = validate_submission([], TODAY); same(false, $r['ok']); same(['title', 'place', 'date'], array_keys($r['errors'])); same(null, $r['data']); });
t('validate: title 1 тэмдэгт → алдаа', fn() => same('Зургийн нэр дор хаяж 2 тэмдэгт байна.', validate_submission(valid_input(['title' => 'А']), TODAY)['errors']['title']));
t('validate: title 80 тэмдэгт зөв, 81 алдаа', function () { same(true, validate_submission(valid_input(['title' => str_repeat('a', 80)]), TODAY)['ok']); same('Зургийн нэр 80 тэмдэгтээс ихгүй байна.', validate_submission(valid_input(['title' => str_repeat('a', 81)]), TODAY)['errors']['title']); });
t('validate: уртыг БАЙТААР биш ТЭМДЭГТЭЭР тоолно (кирилл 2 байт)', function () { same(true, validate_submission(valid_input(['title' => str_repeat('Ө', 80), 'place' => str_repeat('ү', 50)]), TODAY)['ok']); same(['place'], array_keys(validate_submission(valid_input(['place' => str_repeat('ү', 51)]), TODAY)['errors'])); });
t('validate: place хоосон / 1 тэмдэгт → алдаа', function () { same('Газрын нэрийг оруулна уу.', validate_submission(valid_input(['place' => '']), TODAY)['errors']['place']); same('Газрын нэр дор хаяж 2 тэмдэгт байна.', validate_submission(valid_input(['place' => 'А']), TODAY)['errors']['place']); });
t('validate: огнооны буруу хэлбэр', function () { foreach (['2025/06/14', '14-06-2025', '2025-6-14', 'өчигдөр', '20250614'] as $d) { same('Огноог ЖЖЖЖ-СС-ӨӨ хэлбэрээр оруулна уу.', validate_submission(valid_input(['date' => $d]), TODAY)['errors']['date'] ?? '', $d); } });
t('validate: байхгүй огноо (2-р сарын 30, 13-р сар, 0-р сар)', function () { foreach (['2025-02-30', '2025-13-01', '2025-00-10', '2025-04-31'] as $d) { same('Ийм огноо байхгүй байна.', validate_submission(valid_input(['date' => $d]), TODAY)['errors']['date'] ?? '', $d); } });
t('validate: ирээдүйн огноо алдаа; өнөөдөр, өчигдөр зөв', function () { same('Огноо ирээдүйд байж болохгүй.', validate_submission(valid_input(['date' => '2026-12-16']), TODAY)['errors']['date']); same(true, validate_submission(valid_input(['date' => '2026-12-15']), TODAY)['ok']); same(true, validate_submission(valid_input(['date' => '2026-12-14']), TODAY)['ok']); });
t('validate: 1900-аас өмнөх огноо алдаа; 1900-01-01 зөв', function () { same('Огноо 1900 оноос хойших байна.', validate_submission(valid_input(['date' => '1899-12-31']), TODAY)['errors']['date']); same(true, validate_submission(valid_input(['date' => '1900-01-01']), TODAY)['ok']); });
t('validate: tags заавал биш → []', function () { $in = valid_input(); unset($in['tags']); $r = validate_submission($in, TODAY); same(true, $r['ok']); same([], $r['data']['tags']); });
t('validate: tags мөр цэвэрлэгдэж, давхардал арилна', function () { $r = validate_submission(valid_input(['tags' => ' Уул , УУЛ,  нуур ,']), TODAY); same(['уул', 'нуур'], $r['data']['tags']); same('Уул , УУЛ,  нуур ,', $r['values']['tags']); });
t('validate: tags массив хэлбэр; мөр биш элементийг алгасна', fn() => same(['нуур', 'намар'], validate_submission(valid_input(['tags' => ['Нуур', 'намар', 5, ['x']]]), TODAY)['data']['tags']));
t('validate: 5 таг зөв, 6 таг алдаа', function () { same(true, validate_submission(valid_input(['tags' => 'a,b,c,d,e']), TODAY)['ok']); same('Таг 5-аас олон байж болохгүй.', validate_submission(valid_input(['tags' => 'a,b,c,d,e,f']), TODAY)['errors']['tags']); });
t('validate: таг 20 тэмдэгт зөв, 21 алдаа', function () { same(true, validate_submission(valid_input(['tags' => str_repeat('ө', 20)]), TODAY)['ok']); same('Таг бүр 20 тэмдэгтээс ихгүй байна.', validate_submission(valid_input(['tags' => str_repeat('ө', 21)]), TODAY)['errors']['tags']); });
t('validate: гарчигт HTML байвал алдаа БИШ — текстээр хадгална (escape нь гаралтад)', function () { $r = validate_submission(valid_input(['title' => '<script>alert(1)</script>']), TODAY); same(true, $r['ok']); same('<script>alert(1)</script>', $r['data']['title']); });
t('validate: мөр биш (массив) утга → "оруулна уу" алдаа, анхааруулгагүй', function () { $r = validate_submission(['title' => ['x'], 'place' => ['y'], 'date' => ['2025-01-01']], TODAY); same(['title', 'place', 'date'], array_keys($r['errors'])); same('Зургийн нэрийг оруулна уу.', $r['errors']['title']); });
t('validate: алдаатай үед ч values буцна (sticky form-д)', function () { $r = validate_submission(['title' => 'x', 'place' => 'Говь', 'date' => 'bad', 'tags' => 'a'], TODAY); same(false, $r['ok']); same(['title' => 'x', 'place' => 'Говь', 'date' => 'bad', 'tags' => 'a'], $r['values']); });
t('validate: удирдлагын тэмдэгт устгагдана', fn() => same('Нуур', validate_submission(valid_input(['title' => "Нуур\x00\x07"]), TODAY)['data']['title']));

// ---- handle_submit / submit.php (13) ----
t('submit: GET → 200, HTML form, CSP ба nosniff толгойтой', function () { $s = []; $r = handle_submit('GET', [], $s, data_file()); same(200, $r['status']); contains('text/html; charset=utf-8', $r['headers']['Content-Type']); contains('<form method="post" action="submit.php"', $r['body']); foreach (['title', 'place', 'date', 'tags'] as $n) { contains('name="' . $n . '"', $r['body']); } contains("default-src 'self'", $r['headers']['Content-Security-Policy']); same('nosniff', $r['headers']['X-Content-Type-Options']); });
t('submit: flash байхгүй GET-д амжилтын мэдэгдэл байхгүй', function () { $s = []; lacks('alert--success', handle_submit('GET', [], $s, data_file())['body']); });
t('submit: POST зөв → 303 + Location (PRG), хоосон бие', function () { $s = []; $r = handle_submit('POST', valid_input(), $s, data_file(), TODAY); same(303, $r['status']); same('submit.php', $r['headers']['Location']); same('', $r['body']); });
t('submit: POST зөв → файлд хадгалагдсан (id 9, likes 0)', function () { $f = data_file(); $s = []; handle_submit('POST', valid_input(['title' => 'Орхоны хөндий']), $s, $f, TODAY); $p = photos_read($f); same(9, count($p)); same(['id' => 9, 'title' => 'Орхоны хөндий', 'likes' => 0], ['id' => $p[8]['id'], 'title' => $p[8]['title'], 'likes' => $p[8]['likes']]); });
t('submit: flash нэг л удаа — redirect-ийн дараах GET харуулж, дараагийнх нь харуулахгүй', function () { $f = data_file(); $s = []; handle_submit('POST', valid_input(), $s, $f, TODAY); truthy(isset($s['flash']), 'flash тавигдсан'); $g1 = handle_submit('GET', [], $s, $f); contains('Шинэ зураг', $g1['body']); contains('alert--success', $g1['body']); $g2 = handle_submit('GET', [], $s, $f); lacks('alert--success', $g2['body']); same(false, isset($s['flash'])); });
t('submit: POST алдаатай → 422, алдааны мессеж, role="alert"', function () { $s = []; $r = handle_submit('POST', valid_input(['place' => '']), $s, data_file(), TODAY); same(422, $r['status']); contains('Газрын нэрийг оруулна уу.', $r['body']); contains('role="alert"', $r['body']); });
t('submit: sticky form — оруулсан утгууд хэвээр үлдэнэ', function () { $s = []; $r = handle_submit('POST', ['title' => 'Хөх нуур', 'place' => '', 'date' => '2025-01-01', 'tags' => 'нуур'], $s, data_file(), TODAY); contains('value="Хөх нуур"', $r['body']); contains('value="2025-01-01"', $r['body']); contains('value="нуур"', $r['body']); contains('id="place" name="place" type="text" value=""', $r['body']); });
t('submit: алдаатай үед юу ч хадгалагдахгүй', function () { $f = data_file(); $s = []; handle_submit('POST', valid_input(['title' => '']), $s, $f, TODAY); same(8, count(photos_read($f))); same(false, isset($s['flash'])); });
t('submit: XSS — sticky утга escape хийгдэнэ', function () { $s = []; $r = handle_submit('POST', ['title' => '"><script>alert(1)</script>', 'place' => '', 'date' => '2025-01-01'], $s, data_file(), TODAY); lacks('<script', $r['body']); contains('value="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"', $r['body']); });
t('submit: XSS — flash мэдэгдэл дэх гарчиг escape хийгдэнэ', function () { $f = data_file(); $s = []; handle_submit('POST', valid_input(['title' => '<img src=x onerror=alert(1)>']), $s, $f, TODAY); $r = handle_submit('GET', [], $s, $f); lacks('<img', $r['body']); contains('&lt;img src=x onerror=alert(1)&gt;', $r['body']); });
t('submit: алдаатай талбар бүрт aria-invalid ба aria-describedby', function () { $s = []; $r = handle_submit('POST', [], $s, data_file(), TODAY); same(3, substr_count($r['body'], 'aria-invalid="true"')); contains('aria-describedby="title-hint title-error"', $r['body']); contains('<a href="#title">', $r['body']); });
t('submit: дэмжигдээгүй method (PUT) → 405 + Allow: GET, POST', function () { $s = []; $r = handle_submit('PUT', [], $s, data_file()); same(405, $r['status']); same('GET, POST', $r['headers']['Allow']); });
t('submit: зэрэгцсэн/массив талбар (title[]=x) → 422, анхааруулга/500 биш', function () { $s = []; $r = handle_submit('POST', ['title' => ['x'], 'place' => ['y'], 'date' => ['2025-01-01'], 'tags' => ['a']], $s, data_file(), TODAY); same(422, $r['status']); });

// =====================================================================
// 3. list_photos, like_photo, create_photo — 31 тест
// =====================================================================
group('3. list_photos, like_photo, create_photo', 31);

// ---- list_photos (11) ----
t('list_photos: анхдагч — id-аар, 6 / хуудас, 8 нийт, 2 хуудас', function () { $r = list_photos(data_file()); same([1, 2, 3, 4, 5, 6], ids($r['items'])); same([1, 6, 8, 2], [$r['page'], $r['per_page'], $r['total'], $r['total_pages']]); });
t('list_photos: per_page=100 → бүгд; хэт том per_page → анхдагч 6', function () { same(8, count(list_photos(data_file(), ['per_page' => '100'])['items'])); same(6, list_photos(data_file(), ['per_page' => '1000'])['per_page']); });
t('list_photos: sort=title — монгол цагаан толгойн дараалал (Ө, Ү зөв байрлалтай)', fn() => same([3, 6, 7, 2, 1, 8, 5, 4], ids(list_photos(data_file(), ['sort' => 'title', 'per_page' => '100'])['items'])));
t('list_photos: sort=title&order=desc урвуу', fn() => same([4, 5, 8, 1, 2, 7, 6, 3], ids(list_photos(data_file(), ['sort' => 'title', 'order' => 'desc', 'per_page' => '100'])['items'])));
t('list_photos: sort=likes — их нь түрүүлж, тэнцвэл id-аар', fn() => same([2, 8, 4, 1, 7, 3, 6, 5], ids(list_photos(data_file(), ['sort' => 'likes', 'per_page' => '100'])['items'])));
t('list_photos: sort=date — шинэ нь түрүүлж; order=asc урвуу', function () { same([7, 5, 8, 3, 6, 2, 1, 4], ids(list_photos(data_file(), ['sort' => 'date', 'per_page' => '100'])['items'])); same([4, 1, 2, 6, 3, 8, 5, 7], ids(list_photos(data_file(), ['sort' => 'date', 'order' => 'asc', 'per_page' => '100'])['items'])); });
t('list_photos: q шүүлт + мета (total шүүгдсэн тоо)', function () { $r = list_photos(data_file(), ['q' => 'нуур', 'per_page' => '2']); same([2, 6], ids($r['items'])); same([3, 2], [$r['total'], $r['total_pages']]); same([8], ids(list_photos(data_file(), ['q' => 'нуур', 'per_page' => '2', 'page' => '2'])['items'])); });
t('list_photos: place, tag, min_likes шүүлт', function () { same([1, 7], ids(list_photos(data_file(), ['place' => 'Хангай'])['items'])); same([1, 7], ids(list_photos(data_file(), ['tag' => 'уул'])['items'])); same([2, 4, 8], ids(list_photos(data_file(), ['min_likes' => '3'])['items'])); });
t('list_photos: буруу sort ("title; DROP TABLE") → id-аар, алдаагүй', fn() => same([1, 2, 3, 4, 5, 6], ids(list_photos(data_file(), ['sort' => 'title; DROP TABLE'])['items'])));
t('list_photos: page хэт том → сүүлийн хуудас; page=abc → 1', function () { same(2, list_photos(data_file(), ['page' => '99'])['page']); same(1, list_photos(data_file(), ['page' => 'abc'])['page']); });
t('list_photos: файл байхгүй → хоосон жагсаалт (алдаагүй)', function () { $r = list_photos(tmp_path('.missing')); same([[], 0, 1], [$r['items'], $r['total'], $r['total_pages']]); });

// ---- like_photo (10) ----
t('like_photo: likes +1, шинэчлэгдсэн зургийг буцаана', function () { $p = like_photo(data_file(), 1); same(3, $p['likes']); same(1, $p['id']); });
t('like_photo: файлд хадгалагдана', function () { $f = data_file(); like_photo($f, 2); same(6, find_photo($f, 2)['likes']); });
t('like_photo: олдохгүй id → null, файл өөрчлөгдөхгүй', function () { $f = data_file(); $before = file_get_contents($f); same(null, like_photo($f, 999)); same($before, file_get_contents($f)); });
t('like_photo: бусад зураг хөндөгдөхгүй', function () { $f = data_file(); like_photo($f, 3); $after = photos_read($f); $exp = fixture(); $exp[2]['likes'] = 2; same($exp, $after); });
t('like_photo: давтан like хуримтлагдана (3 удаа → +3)', function () { $f = data_file(); like_photo($f, 5); like_photo($f, 5); same(3, like_photo($f, 5)['likes']); });
t('like_photo: id 0, сөрөг → null', function () { $f = data_file(); same(null, like_photo($f, 0)); same(null, like_photo($f, -1)); });
t('like_photo: файл хүчинтэй JSON хэвээр, зургийн тоо ижил', function () { $f = data_file(); like_photo($f, 1); like_photo($f, 4); json_decode(file_get_contents($f), true, 512, JSON_THROW_ON_ERROR); same(8, count(photos_read($f))); });
t('like_photo: буцсан зургийн бусад талбар (title, tags) хэвээр', function () { $p = like_photo(data_file(), 4); same(['Элсэн манхан', ['элс', 'говь'], 'Говь'], [$p['title'], $p['tags'], $p['place']]); });
t('like_photo: lock=false горим нэг процесст адилхан ажиллана', function () { same(3, like_photo(data_file(), 1, ['lock' => false])['likes']); });
t('like_photo: эвдэрсэн файл → RuntimeException, файл ХӨНДӨГДӨХГҮЙ (өгөгдөл арилахгүй)', function () { $f = tmp_path(); file_put_contents($f, '[{"id":1,"likes":'); raises(RuntimeException::class, fn() => like_photo($f, 1)); same('[{"id":1,"likes":', file_get_contents($f)); });

// ---- create_photo (10) ----
t('create_photo: зөв → ok, id = max + 1 (9), likes 0', function () { $r = create_photo(data_file(), valid_input(), TODAY); same(true, $r['ok']); same([9, 0], [$r['photo']['id'], $r['photo']['likes']]); });
t('create_photo: хадгалагдаж, жагсаалтад гарна', function () { $f = data_file(); create_photo($f, valid_input(['title' => 'Орхоны хөндий']), TODAY); same(9, list_photos($f, ['per_page' => '100'])['total']); same('Орхоны хөндий', find_photo($f, 9)['title']); });
t('create_photo: алдаатай → ok false, errors, файл өөрчлөгдөхгүй', function () { $f = data_file(); $before = file_get_contents($f); $r = create_photo($f, valid_input(['title' => '']), TODAY); same(false, $r['ok']); truthy(isset($r['errors']['title'])); same($before, file_get_contents($f)); });
t('create_photo: хоосон файлд эхний id = 1', function () { $f = tmp_path(); file_put_contents($f, ''); same(1, create_photo($f, valid_input(), TODAY)['photo']['id']); });
t('create_photo: цэвэрлэсэн утга хадгална (trim, tags цэвэр массив)', function () { $r = create_photo(data_file(), ['title' => '  Нуур  ', 'place' => ' Говь ', 'date' => '2025-07-02', 'tags' => ' Уул , УУЛ, нуур'], TODAY); same(['Нуур', 'Говь', ['уул', 'нуур']], [$r['photo']['title'], $r['photo']['place'], $r['photo']['tags']]); });
t('create_photo: XSS текстийг ХЭВЭЭР хадгална (escape нь гаралтад), JSON-д аюулгүй', function () { $f = data_file(); $r = create_photo($f, valid_input(['title' => '<script>alert(1)</script>']), TODAY); same('<script>alert(1)</script>', find_photo($f, 9)['title']); contains('&lt;script&gt;', e($r['photo']['title'])); });
t('create_photo: клиентийн id, likes, src-ийг үл тоомсорлоно (mass assignment)', function () { $r = create_photo(data_file(), valid_input(['id' => 999, 'likes' => 1000, 'src' => 'javascript:alert(1)']), TODAY); same([9, 0, null], [$r['photo']['id'], $r['photo']['likes'], $r['photo']['src']]); });
t('create_photo: дараалсан нэмэлт → id 9, 10', function () { $f = data_file(); same(9, create_photo($f, valid_input(), TODAY)['photo']['id']); same(10, create_photo($f, valid_input(['title' => 'Хоёр дахь']), TODAY)['photo']['id']); });
t('create_photo: ирээдүйн огноо татгалзана', fn() => same(false, create_photo(data_file(), valid_input(['date' => '2027-01-01']), TODAY)['ok']));
t('create_photo: зургийн түлхүүрүүд яг [id, title, place, date, likes, tags, src]', fn() => same(['id', 'title', 'place', 'date', 'likes', 'tags', 'src'], array_keys(create_photo(data_file(), valid_input(), TODAY)['photo'])));

// =====================================================================
// 3б. Жинхэнэ HTTP тест (php -S) — 14 тест
// =====================================================================
group('3б. Жинхэнэ HTTP тест (php -S сервер дээр)', 14);

$http = ['server' => null];

function start_server(string $dataFile): array
{
    global $root;
    $sock = stream_socket_server('tcp://127.0.0.1:0', $errno, $errstr);
    $name = stream_socket_get_name($sock, false);
    $port = (int) substr($name, strrpos($name, ':') + 1);
    fclose($sock);

    $log = tmp_path('.log');
    $env = array_merge(getenv() ?: [], ['PHOTOS_FILE' => $dataFile, 'ALLOWED_ORIGINS' => 'http://127.0.0.1:5500,http://localhost:5500']);
    $proc = proc_open([PHP_BINARY, '-S', "127.0.0.1:{$port}", '-t', $root . '/public', $root . '/public/router.php'],
        [0 => ['pipe', 'r'], 1 => ['file', $log, 'a'], 2 => ['file', $log, 'a']], $pipes, $root, $env);
    if (!is_resource($proc)) {
        throw new RuntimeException('php -S эхлээгүй');
    }
    for ($i = 0; $i < 100; $i++) {
        $c = @fsockopen('127.0.0.1', $port, $en, $es, 0.2);
        if ($c) { fclose($c); register_shutdown_function(static function () use ($proc): void { @proc_terminate($proc); }); return ['proc' => $proc, 'base' => "http://127.0.0.1:{$port}", 'log' => $log]; }
        usleep(100000);
    }
    @proc_terminate($proc);
    throw new RuntimeException('php -S сервер 10 секундэд бэлэн болсонгүй. Лог: ' . (is_file($log) ? file_get_contents($log) : ''));
}

function server(): array
{
    global $http;
    if ($http['server'] === null) {
        $http['file'] = data_file();
        $http['server'] = start_server($http['file']);
    }
    return $http['server'];
}

/** @return array{status:int, headers:array<string,string>, body:string, cookies:array} */
function http(string $method, string $path, array $headers = [], ?string $body = null): array
{
    $ctx = stream_context_create(['http' => [
        'method' => $method, 'header' => implode("\r\n", array_merge(['Connection: close'], $headers)),
        'content' => $body ?? '', 'ignore_errors' => true, 'follow_location' => 0, 'timeout' => 10,
    ]]);
    $resp = file_get_contents(server()['base'] . $path, false, $ctx);
    $lines = $http_response_header ?? [];
    preg_match('#^HTTP/\S+ (\d{3})#', $lines[0] ?? '', $m);
    $h = []; $cookies = [];
    foreach (array_slice($lines, 1) as $line) {
        if (!str_contains($line, ':')) { continue; }
        [$k, $v] = explode(':', $line, 2);
        $k = strtolower(trim($k)); $v = trim($v);
        if ($k === 'set-cookie') { $cookies[] = explode(';', $v)[0]; }
        $h[$k] = $v;
    }
    return ['status' => (int) ($m[1] ?? 0), 'headers' => $h, 'body' => (string) $resp, 'cookies' => $cookies];
}
function jbody(array $r): array { return json_decode($r['body'], true, 512, JSON_THROW_ON_ERROR); }
const JSON_H = ['Content-Type: application/json'];
const ORIGIN = 'http://127.0.0.1:5500';

t('HTTP: GET /api/photos → 200, JSON, 6 зураг, нийт 8', function () { $r = http('GET', '/api/photos'); same(200, $r['status']); contains('application/json', $r['headers']['content-type']); $b = jbody($r); same([6, 8], [count($b['items']), $b['total']]); });
t('HTTP: GET /api/photos?q=нуур&per_page=2 → нийт 3, 2 зураг', function () { $b = jbody(http('GET', '/api/photos?q=' . rawurlencode('нуур') . '&per_page=2')); same([3, 2], [$b['total'], count($b['items'])]); });
t('HTTP: GET /api/photos/2 → 200, "Тунгалаг нуур"', function () { $r = http('GET', '/api/photos/2'); same(200, $r['status']); same('Тунгалаг нуур', jbody($r)['title']); });
t('HTTP: GET /api/photos/999 → 404 JSON алдаа', function () { $r = http('GET', '/api/photos/999'); same(404, $r['status']); contains('application/json', $r['headers']['content-type']); truthy(isset(jbody($r)['error'])); });
t('HTTP: POST /api/photos/1/like → 200, likes 3, дараа нь GET-д хадгалагдсан', function () { $r = http('POST', '/api/photos/1/like'); same(200, $r['status']); same(3, jbody($r)['likes']); same(3, jbody(http('GET', '/api/photos/1'))['likes']); });
t('HTTP: POST /api/photos (JSON) → 201, Location, id 9', function () { $r = http('POST', '/api/photos', JSON_H, json_encode(['title' => 'Орхоны хөндий', 'place' => 'Орхон', 'date' => '2025-08-01', 'tags' => ['хөндий']], JSON_UNESCAPED_UNICODE)); same(201, $r['status']); same('/api/photos/9', $r['headers']['location']); same(9, jbody($r)['id']); });
t('HTTP: POST /api/photos алдаатай → 422, errors.title', function () { $r = http('POST', '/api/photos', JSON_H, json_encode(['title' => '', 'place' => 'Орхон', 'date' => '2025-08-01'])); same(422, $r['status']); truthy(isset(jbody($r)['errors']['title'])); });
t('HTTP: POST /api/photos эвдэрсэн JSON → 400', fn() => same(400, http('POST', '/api/photos', JSON_H, '{"title":')['status']));
t('HTTP: DELETE /api/photos → 405 + Allow', function () { $r = http('DELETE', '/api/photos'); same(405, $r['status']); same('GET, POST, OPTIONS', $r['headers']['allow']); });
t('HTTP: OPTIONS preflight → 204, CORS толгойнууд', function () { $r = http('OPTIONS', '/api/photos', ['Origin: ' . ORIGIN, 'Access-Control-Request-Method: POST', 'Access-Control-Request-Headers: content-type']); same(204, $r['status']); same(ORIGIN, $r['headers']['access-control-allow-origin']); contains('POST', $r['headers']['access-control-allow-methods']); same('600', $r['headers']['access-control-max-age']); same('', $r['body']); });
t('HTTP: зөвшөөрсөн origin-д ACAO байна, зөвшөөрөөгүйд байхгүй', function () { $ok = http('GET', '/api/photos', ['Origin: ' . ORIGIN]); same(ORIGIN, $ok['headers']['access-control-allow-origin']); $bad = http('GET', '/api/photos', ['Origin: http://evil.example']); same(200, $bad['status']); same(false, isset($bad['headers']['access-control-allow-origin'])); });
t('HTTP: мэдэгдэхгүй зам → 404', fn() => same(404, http('GET', '/api/nope')['status']));
t('HTTP: GET /submit.php → 200, HTML form, CSP', function () { $r = http('GET', '/submit.php'); same(200, $r['status']); contains('text/html', $r['headers']['content-type']); contains('<form method="post"', $r['body']); contains("default-src 'self'", $r['headers']['content-security-policy']); });
t('HTTP: POST /submit.php → 303 (PRG) → cookie-тэй GET flash харуулж, дахин харуулахгүй', function () {
    $r = http('POST', '/submit.php', ['Content-Type: application/x-www-form-urlencoded'], http_build_query(['title' => 'Хөх нуур', 'place' => 'Хөвсгөл', 'date' => '2025-08-01']));
    same(303, $r['status']); same('submit.php', $r['headers']['location']); truthy(count($r['cookies']) > 0, 'session cookie');
    $cookie = 'Cookie: ' . $r['cookies'][0];
    $g1 = http('GET', '/submit.php', [$cookie]); contains('Хөх нуур', $g1['body']); contains('alert--success', $g1['body']);
    lacks('alert--success', http('GET', '/submit.php', [$cookie])['body']);
});

// =====================================================================
// 4. cors_headers, route_api — 21 тест
// =====================================================================
group('4. cors_headers, route_api (preflight, 405 + Allow)', 21);

const ALLOWED = ['http://127.0.0.1:5500', 'http://localhost:5500'];
function api(string $method, string $path, array $o = []): array
{
    return route_api(array_merge(['method' => $method, 'path' => $path, 'query' => [], 'body' => '', 'headers' => [], 'file' => '', 'allowed_origins' => ALLOWED, 'today' => TODAY], $o));
}
function apij(array $r): array { return json_decode($r['body'], true, 512, JSON_THROW_ON_ERROR); }

// ---- cors_headers (8) ----
t('cors_headers: зөвшөөрсөн origin-ийг ACAO-д яг буцаана', fn() => same('http://localhost:5500', cors_headers('http://localhost:5500', ALLOWED)['Access-Control-Allow-Origin']));
t('cors_headers: үргэлж Vary: Origin', function () { same('Origin', cors_headers('http://127.0.0.1:5500', ALLOWED)['Vary']); same('Origin', cors_headers('http://evil.example', ALLOWED)['Vary']); same('Origin', cors_headers(null, ALLOWED)['Vary']); });
t('cors_headers: зөвшөөрөөгүй origin → ACAO, Allow-Methods байхгүй', function () { $h = cors_headers('http://evil.example', ALLOWED); same(['Vary'], array_keys($h)); });
t('cors_headers: origin байхгүй (null, "") → ACAO байхгүй', function () { same(false, isset(cors_headers(null, ALLOWED)['Access-Control-Allow-Origin'])); same(false, isset(cors_headers('', ALLOWED)['Access-Control-Allow-Origin'])); });
t('cors_headers: зөвшөөрсөнд Methods, Headers, Max-Age, Expose-Headers орно', function () { $h = cors_headers('http://127.0.0.1:5500', ALLOWED); same('GET, POST, OPTIONS', $h['Access-Control-Allow-Methods']); same('Content-Type', $h['Access-Control-Allow-Headers']); same('600', $h['Access-Control-Max-Age']); same('Location', $h['Access-Control-Expose-Headers']); });
t('cors_headers: жагсаалтад "*" байвал ACAO = "*"', fn() => same('*', cors_headers('http://anything.example', ['*'])['Access-Control-Allow-Origin']));
t('cors_headers: origin яг таарна (угтвар/дагавар/scheme/порт хуурахгүй)', function () { foreach (['http://127.0.0.1:5500.evil.com', 'http://evil.com/http://127.0.0.1:5500', 'https://127.0.0.1:5500', 'http://127.0.0.1:55001', 'HTTP://127.0.0.1:5500', 'http://127.0.0.1:5500/'] as $o) { same(false, isset(cors_headers($o, ALLOWED)['Access-Control-Allow-Origin']), $o); } });
t('cors_headers: "null" origin татгалзана; бүх утга мөр', function () { same(false, isset(cors_headers('null', ALLOWED)['Access-Control-Allow-Origin'])); foreach (cors_headers('http://127.0.0.1:5500', ALLOWED) as $k => $v) { truthy(is_string($k) && is_string($v), $k); } });

// ---- route_api (13) ----
t('route_api: GET /api/photos → 200 JSON, items', function () { $r = api('GET', '/api/photos', ['file' => data_file()]); same(200, $r['status']); contains('application/json', $r['headers']['Content-Type']); same(8, apij($r)['total']); });
t('route_api: төгсгөлийн "/" адил (/api/photos/)', fn() => same(200, api('GET', '/api/photos/', ['file' => data_file()])['status']));
t('route_api: GET /api/photos/3 → 200 нэг зураг', function () { $r = api('GET', '/api/photos/3', ['file' => data_file()]); same(200, $r['status']); same('Нарт ойн зам', apij($r)['title']); });
t('route_api: GET /api/photos/xyz, /api/photos/1.5 → 404; id олдохгүй → 404', function () { $f = data_file(); same(404, api('GET', '/api/photos/xyz', ['file' => $f])['status']); same(404, api('GET', '/api/photos/1.5', ['file' => $f])['status']); same(404, api('GET', '/api/photos/999', ['file' => $f])['status']); });
t('route_api: POST /api/photos/5/like → 200, likes +1', function () { $r = api('POST', '/api/photos/5/like', ['file' => data_file()]); same(200, $r['status']); same(1, apij($r)['likes']); });
t('route_api: POST like олдохгүй id → 404', fn() => same(404, api('POST', '/api/photos/999/like', ['file' => data_file()])['status']));
t('route_api: POST /api/photos зөв JSON → 201 + Location', function () { $r = api('POST', '/api/photos', ['file' => data_file(), 'headers' => ['content-type' => 'application/json'], 'body' => json_encode(valid_input(), JSON_UNESCAPED_UNICODE)]); same(201, $r['status']); same('/api/photos/9', $r['headers']['Location']); same(9, apij($r)['id']); });
t('route_api: POST алдаатай → 422 + errors', function () { $r = api('POST', '/api/photos', ['file' => data_file(), 'body' => json_encode(['title' => 'x'])]); same(422, $r['status']); same(['title', 'place', 'date'], array_keys(apij($r)['errors'])); });
t('route_api: эвдэрсэн JSON → 400; 64KB-аас том бие → 413', function () { $f = data_file(); same(400, api('POST', '/api/photos', ['file' => $f, 'body' => '{bad'])['status']); same(413, api('POST', '/api/photos', ['file' => $f, 'body' => str_repeat('a', MAX_BODY_BYTES + 1)])['status']); same(400, api('POST', '/api/photos', ['file' => $f, 'body' => '"string"'])['status']); });
t('route_api: буруу method → 405 + Allow (замаас хамаарна)', function () { $f = data_file(); $r = api('DELETE', '/api/photos', ['file' => $f]); same(405, $r['status']); same('GET, POST, OPTIONS', $r['headers']['Allow']); same('GET, OPTIONS', api('POST', '/api/photos/1', ['file' => $f])['headers']['Allow']); same('POST, OPTIONS', api('GET', '/api/photos/1/like', ['file' => $f])['headers']['Allow']); same(405, api('PUT', '/api/photos', ['file' => $f])['status']); });
t('route_api: OPTIONS preflight (зөвшөөрсөн origin) → 204, хоосон бие, CORS + Allow', function () { $r = api('OPTIONS', '/api/photos', ['headers' => ['origin' => 'http://127.0.0.1:5500', 'access-control-request-method' => 'POST']]); same(204, $r['status']); same('', $r['body']); same('http://127.0.0.1:5500', $r['headers']['Access-Control-Allow-Origin']); same('GET, POST, OPTIONS', $r['headers']['Allow']); contains('POST', $r['headers']['Access-Control-Allow-Methods']); });
t('route_api: OPTIONS (зөвшөөрөөгүй origin) → 204 боловч ACAO байхгүй; мэдэгдэхгүй замд OPTIONS → 404', function () { $r = api('OPTIONS', '/api/photos', ['headers' => ['origin' => 'http://evil.example']]); same(204, $r['status']); same(false, isset($r['headers']['Access-Control-Allow-Origin'])); same(404, api('OPTIONS', '/api/nope')['status']); });
t('route_api: мэдэгдэхгүй зам → 404 JSON; бүх хариу nosniff; жинхэнэ хүсэлтэд ч ACAO', function () { $f = data_file(); $r = api('GET', '/api/nope', ['file' => $f]); same(404, $r['status']); truthy(isset(apij($r)['error'])); $ok = api('GET', '/api/photos', ['file' => $f, 'headers' => ['origin' => 'http://127.0.0.1:5500']]); same('nosniff', $ok['headers']['X-Content-Type-Options']); same('http://127.0.0.1:5500', $ok['headers']['Access-Control-Allow-Origin']); });

// =====================================================================
// Ажиллуулах
// =====================================================================
$passed = 0; $total = 0; $wrong = [];
foreach ($groups as $g) {
    echo "\n{$g['name']}\n";
    if (count($g['tests']) !== $g['expected']) { $wrong[] = "{$g['name']}: " . count($g['tests']) . " тест (хүлээсэн {$g['expected']})"; }
    $ok = 0;
    foreach ($g['tests'] as $test) {
        $total++;
        try { ($test['fn'])(); $ok++; $passed++; echo "  ✔ {$test['name']}\n"; }
        catch (Throwable $e) { echo "  ✘ {$test['name']}\n      " . str_replace("\n", "\n      ", $e->getMessage()) . (($e instanceof Failure) ? '' : ' (' . get_class($e) . ' @ ' . basename($e->getFile()) . ':' . $e->getLine() . ')') . "\n"; }
    }
    echo "  → {$ok}/" . count($g['tests']) . "\n";
}
echo "\nНИЙТ: {$passed}/{$total} амжилттай\n";
if ($wrong !== []) { echo "АНХААР — тестийн тоо зөрсөн:\n  " . implode("\n  ", $wrong) . "\n"; }
exit($passed === $total && $wrong === [] ? 0 : 1);
