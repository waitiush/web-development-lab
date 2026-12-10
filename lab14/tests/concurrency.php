<?php
declare(strict_types=1);

/**
 * Даалгавар 5 — зэрэг like-ийн туршилт ба flock-ийн нөлөө.
 *
 *   php tests/concurrency.php [--workers=8] [--likes=50] [--runs=3] [--delay-us=0]
 *
 * W ажилтан процесс тус бүр N удаа ТЭРЭЭР ЯГ НЭГ зурагт like өгнө. Хүлээгдэх like = W × N.
 *   • lock = false  : унших → өөрчлөх → бичих нь түгжээгүй → хоёр процесс нэг утгыг уншаад
 *                     хоёулаа +1 бичнэ → нэг like АЛДАГДАНА (lost update); бичиж байгаа файлыг
 *                     хагас уншвал JSON эвдэрнэ.
 *   • lock = true   : flock(LOCK_EX) нь унших-бичих хэсгийг нэг нэгээр нь явуулна → яг W × N.
 * Мөн нэг процессын дотор түгжээтэй/түгжээгүй like-ийн дундаж хугацааг хэмжиж flock-ийн «үнэ»-ийг гаргана.
 * (php -S нь нэг урсгалтай тул HTTP-ээр уралдаан үүсгэх боломжгүй — ингэж процессоор уралдуулна.)
 */
require __DIR__ . '/../src/bootstrap.php';

$opts = ['workers' => 8, 'likes' => 50, 'runs' => 3, 'delay-us' => 0];
foreach (array_slice($argv, 1) as $a) {
    if (preg_match('/^--([a-z-]+)=(\d+)$/', $a, $m) && isset($opts[$m[1]])) {
        $opts[$m[1]] = (int) $m[2];
    }
}
['workers' => $W, 'likes' => $N, 'runs' => $RUNS, 'delay-us' => $DELAY] = $opts;
$expected = $W * $N;

function fresh_file(): string
{
    $f = sys_get_temp_dir() . DIRECTORY_SEPARATOR . 'lab14_conc_' . bin2hex(random_bytes(5)) . '.json';
    file_put_contents($f, photos_encode([['id' => 1, 'title' => 'Туршилт', 'place' => 'Говь', 'date' => '2025-01-01', 'likes' => 0, 'tags' => [], 'src' => null]]));
    return $f;
}

function trial(int $W, int $N, bool $lock, int $delayUs): array
{
    $file = fresh_file();
    $startAt = microtime(true) + 0.5 + 0.15 * $W;              // бүх процесс эхлэхийг хүлээнэ
    $procs = [];
    for ($i = 0; $i < $W; $i++) {
        $p = proc_open([PHP_BINARY, __DIR__ . '/like_worker.php', $file, '1', (string) $N, $lock ? '1' : '0', (string) $delayUs, (string) $startAt],
            [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
        $procs[] = [$p, $pipes];
    }
    $ok = $notFound = $errors = 0;
    foreach ($procs as [$p, $pipes]) {
        $r = json_decode((string) stream_get_contents($pipes[1]), true) ?: ['ok' => 0, 'not_found' => 0, 'errors' => 0];
        stream_get_contents($pipes[2]);
        proc_close($p);
        $ok += $r['ok']; $notFound += $r['not_found']; $errors += $r['errors'];
    }
    $seconds = microtime(true) - $startAt;
    try {
        $actual = photos_read($file)[0]['likes'] ?? null;
    } catch (Throwable) {
        $actual = null;                                          // файл эвдэрсэн
    }
    @unlink($file);
    return ['actual' => $actual, 'ok' => $ok, 'not_found' => $notFound, 'errors' => $errors, 'seconds' => $seconds];
}

function per_op_us(int $n, bool $lock): float
{
    $f = fresh_file();
    $t = hrtime(true);
    for ($i = 0; $i < $n; $i++) {
        like_photo($f, 1, ['lock' => $lock]);
    }
    $us = (hrtime(true) - $t) / 1000 / $n;
    @unlink($f);
    return $us;
}

function median(array $xs): float
{
    sort($xs);
    $n = count($xs);
    return $n % 2 ? $xs[intdiv($n, 2)] : ($xs[$n / 2 - 1] + $xs[$n / 2]) / 2;
}

echo "Туршилт: {$W} ажилтан × {$N} like = {$expected} хүлээгдэх like" . ($DELAY > 0 ? " (унших/бичих хооронд {$DELAY} мкс хүлээлт)" : '') . ", {$RUNS} удаа\n\n";
printf("%-14s %-5s %9s %9s %9s %10s %8s %8s\n", 'Горим', 'Удаа', 'Хүлээгдэх', 'Гарсан', 'Алдагдсан', 'Олдсонгүй', 'Алдаа', 'Хугацаа');
echo str_repeat('-', 82), "\n";

$summary = [];
foreach ([false, true] as $lock) {
    $label = $lock ? 'flock (түгжээтэй)' : 'түгжээгүй';
    for ($run = 1; $run <= $RUNS; $run++) {
        $r = trial($W, $N, $lock, $DELAY);
        $actual = $r['actual'];
        $lost = $actual === null ? null : $expected - $actual;
        $summary[$label][] = $lost;
        printf("%-14s %-5d %9d %9s %9s %10d %8d %7.2fs\n", $label, $run, $expected,
            $actual === null ? 'эвдэрсэн' : (string) $actual, $lost === null ? '—' : (string) $lost, $r['not_found'], $r['errors'], $r['seconds']);
    }
}

echo "\nflock-ийн үнэ (нэг процессод, дарааллан; 7 удаа 1000 like, ээлжлэн, медиан):\n";
$a = $b = [];
for ($i = 0; $i < 7; $i++) {
    $a[] = per_op_us(1000, false);
    $b[] = per_op_us(1000, true);
}
$noLock = median($a);
$withLock = median($b);
printf("  түгжээгүй: %.1f мкс/like    flock: %.1f мкс/like    ялгаа: %+.1f мкс (%+.0f%%)\n", $noLock, $withLock, $withLock - $noLock, ($withLock / $noLock - 1) * 100);

$lockedOk = !in_array(false, array_map(static fn($l) => $l === 0, $summary['flock (түгжээтэй)']), true);
echo "\nДүн: flock-тэй " . ($lockedOk ? "бүх {$RUNS} туршилтад яг {$expected} like (алдагдалгүй)." : 'АЛДАГДАЛ ГАРСАН — шалгана уу!') . "\n";
exit($lockedOk ? 0 : 1);
