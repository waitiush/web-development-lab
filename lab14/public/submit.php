<?php
declare(strict_types=1);

require __DIR__ . '/../src/bootstrap.php';

session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax']);
session_start();

$res = handle_submit($_SERVER['REQUEST_METHOD'] ?? 'GET', $_POST, $_SESSION, photos_file());
session_write_close();                                // redirect-ээс өмнө session хадгалагдсан байх ёстой

emit_response($res);
