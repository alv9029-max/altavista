<?php
// Entrega datos/lotes.js con los estados al día (ver datos/.htaccess)
require __DIR__ . '/nucleo.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
header('X-Content-Type-Options: nosniff');
try { echo 'window.LOTES = ', json_encode(lotes(), JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR), ";\n"; }
catch (Throwable $e) { error_log('Panel Altavista: ' . $e->getMessage()); readfile(dirname(__DIR__) . '/datos/lotes.js'); }
