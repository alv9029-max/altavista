<?php
// Piezas comunes del panel de lotes. Los estados y la contraseña se guardan fuera de la web.
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }
date_default_timezone_set('America/Lima');
ini_set('display_errors', '0');

const ESTADOS = ['disponible', 'reservado', 'vendido'];
const GUARDA = "<?php exit; ?>\n"; // si alguien pidiera el archivo por la web, no vería nada
const DIAS = 30;

// Carpeta junto a public_html, así volver a subir la web nunca borra los cambios del cliente
function almacen($crear = false) {
  $fuera = dirname(__DIR__, 2) . '/altavista-guardado';
  $dentro = __DIR__ . '/guardado';
  foreach ([$fuera, $dentro] as $d) if (@is_dir($d) && @is_writable($d)) return $d;
  if (!$crear) return null;
  if (@mkdir($fuera, 0700)) return $fuera;
  if (@mkdir($dentro, 0700)) { file_put_contents("$dentro/.htaccess", "Require all denied\n"); return $dentro; }
  throw new RuntimeException('sin carpeta para guardar');
}

function leer($nombre) {
  $d = almacen();
  if (!$d || !is_file("$d/$nombre.php")) return [];
  $t = file_get_contents("$d/$nombre.php");
  $r = json_decode(substr($t, strlen(GUARDA)), true);
  if (!is_array($r)) throw new RuntimeException("no se pudo leer $nombre");
  return $r;
}

function escribir($nombre, $datos) {
  $f = almacen(true) . "/$nombre.php";
  $t = GUARDA . json_encode($datos, JSON_UNESCAPED_UNICODE);
  if (file_put_contents("$f.tmp", $t) !== strlen($t) || !rename("$f.tmp", $f)) throw new RuntimeException("no se pudo guardar $nombre");
}

// Un cambio a la vez, aunque dos personas guarden al mismo tiempo
function en_turno($hacer) {
  $c = fopen(almacen(true) . '/turno', 'c');
  if (!$c || !flock($c, LOCK_EX)) throw new RuntimeException('sin turno');
  try { return $hacer(); } finally { flock($c, LOCK_UN); fclose($c); }
}

// datos/lotes.js trae los lotes y su estado inicial; encima van los cambios hechos en el panel
function lotes() {
  $t = file_get_contents(dirname(__DIR__) . '/datos/lotes.js');
  $i = strpos($t, 'window.LOTES');
  $d = json_decode(rtrim(substr($t, strpos($t, '{', $i)), "; \r\n\t"), true);
  if (!is_array($d) || empty($d['proyectos'])) throw new RuntimeException('lotes.js no se entiende');
  $g = leer('estados');
  foreach ($g['lotes'] ?? [] as $p => $ls) foreach ($ls as $id => $e)
    if (isset($d['proyectos'][$p]['lotes'][$id]) && in_array($e, ESTADOS, true)) $d['proyectos'][$p]['lotes'][$id]['estado'] = $e;
  if (!empty($g['historial'])) $d['actualizado'] = date('Y-m-d', $g['historial'][0]['t']);
  return $d;
}

function sesion() {
  $d = almacen(true) . '/sesiones';
  if (!is_dir($d)) mkdir($d, 0700);
  ini_set('session.gc_maxlifetime', (string) (DIAS * 86400));
  ini_set('session.gc_probability', '1');
  ini_set('session.gc_divisor', '100');
  ini_set('session.use_strict_mode', '1');
  session_save_path($d);
  session_name('altavista_panel');
  $https = (($_SERVER['HTTPS'] ?? 'off') !== 'off' && ($_SERVER['HTTPS'] ?? '') !== '') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  session_set_cookie_params(['lifetime' => DIAS * 86400, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
  session_start();
}

// Al cambiar la contraseña se cierran las sesiones abiertas en otros equipos
function dentro() {
  $c = leer('clave');
  return !empty($c['serie']) && hash_equals($c['serie'], (string) ($_SESSION['serie'] ?? ''));
}
