<?php
declare(strict_types=1);

/**
 * concurrency.php-ийн «ажилтан» процесс: нэг зурагт $count удаа like өгнө.
 * Хэрэглээ: php like_worker.php <файл> <id> <count> <lock 0|1> <delay_us> <start_at>
 * start_at хүртэл хүлээдэг тул бүх ажилтан яг нэгэн зэрэг эхэлнэ (уралдаан хамгийн их).
 */
require __DIR__ . '/../src/bootstrap.php';
ini_set('display_errors', '0');

[, $file, $id, $count, $lock, $delayUs, $startAt] = $argv;
while (microtime(true) < (float) $startAt) {
    usleep(200);
}

$ok = $notFound = $errors = 0;
for ($i = 0; $i < (int) $count; $i++) {
    try {
        $r = @like_photo($file, (int) $id, ['lock' => $lock === '1', 'delay_us' => (int) $delayUs]);
        $r === null ? $notFound++ : $ok++;          // null: зураг «олдсонгүй» (бичиж байгаа файлыг хагас уншсан)
    } catch (Throwable $e) {
        $errors++;                                   // эвдэрсэн/хагас JSON
    }
}
echo json_encode(['ok' => $ok, 'not_found' => $notFound, 'errors' => $errors]);
