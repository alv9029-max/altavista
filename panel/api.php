<?php
require __DIR__ . '/nucleo.php';
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function responder($codigo, $datos) { http_response_code($codigo); echo json_encode($datos, JSON_UNESCAPED_UNICODE); exit; }
function estado_actual() { return ['proyectos' => lotes()['proyectos'], 'historial' => array_slice(leer('estados')['historial'] ?? [], 0, 12)]; }

// Ocho intentos fallidos cada 15 minutos por conexión
function contar_intento() {
  return en_turno(function () {
    $ahora = time(); $ip = hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '');
    $todos = array_filter(array_map(function ($l) use ($ahora) { return array_values(array_filter($l, function ($t) use ($ahora) { return $t > $ahora - 900; })); }, leer('intentos')));
    if (count($todos[$ip] ?? []) >= 8) return false;
    $todos[$ip][] = $ahora; escribir('intentos', $todos);
    return true;
  });
}
function olvidar_intentos() { en_turno(function () { $t = leer('intentos'); unset($t[hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '')]); escribir('intentos', $t); }); }
function abrir_sesion($serie) { session_regenerate_id(true); $_SESSION['serie'] = $serie; }

try {
  // La cabecera propia impide que otra página web envíe cambios en nombre del cliente
  if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_ALTAVISTA'] ?? '') !== '1') responder(405, ['error' => 'Pedido no válido.']);
  $q = json_decode(file_get_contents('php://input', false, null, 0, 4096), true);
  if (!is_array($q)) responder(400, ['error' => 'Pedido no válido.']);
  $texto = function ($k) use ($q) { return is_string($q[$k] ?? null) ? $q[$k] : ''; };
  sesion();

  switch ($texto('accion')) {
    case 'entrar':
      if (!contar_intento()) responder(429, ['error' => 'Demasiados intentos. Espera 15 minutos y vuelve a probar.']);
      $c = leer('clave');
      if (empty($c['hash']) || !password_verify($texto('clave'), $c['hash'])) responder(403, ['error' => 'La contraseña no es correcta.']);
      olvidar_intentos(); abrir_sesion($c['serie']);
      responder(200, ['ok' => true]);

    case 'activar':
      if (!contar_intento()) responder(429, ['error' => 'Demasiados intentos. Espera 15 minutos y vuelve a probar.']);
      $f = __DIR__ . '/activacion.php';
      $huella = is_file($f) ? require $f : '';
      $codigo = strtoupper(preg_replace('/[^a-z0-9]/i', '', $texto('codigo')));
      if (!is_string($huella) || strlen($huella) !== 64 || !hash_equals($huella, hash('sha256', $codigo))) responder(403, ['error' => 'El código no es correcto.']);
      $largo = strlen($texto('clave'));
      if ($largo < 8 || $largo > 72) responder(422, ['error' => 'La contraseña debe tener entre 8 y 72 caracteres.']);
      $c = ['hash' => password_hash($texto('clave'), PASSWORD_DEFAULT), 'serie' => bin2hex(random_bytes(16))];
      en_turno(function () use ($c) { escribir('clave', $c); });
      olvidar_intentos(); abrir_sesion($c['serie']);
      responder(200, ['ok' => true]);

    case 'salir':
      $_SESSION = []; session_destroy();
      responder(200, ['ok' => true]);
  }

  if (!dentro()) responder(401, ['error' => 'Tu sesión terminó. Entra otra vez.']);
  session_write_close();

  switch ($texto('accion')) {
    case 'datos': responder(200, estado_actual());

    case 'cambiar':
      $p = $texto('proyecto'); $id = $texto('lote'); $de = $texto('de'); $a = $texto('a');
      $r = en_turno(function () use ($p, $id, $de, $a) {
        $lote = lotes()['proyectos'][$p]['lotes'][$id] ?? null;
        if (!$lote || !in_array($a, ESTADOS, true)) return 422;
        if ($lote['estado'] !== $de) return 409; // otra persona lo cambió antes
        if ($de === $a) return 200;
        $g = leer('estados') + ['lotes' => [], 'historial' => []];
        $g['lotes'][$p][$id] = $a;
        array_unshift($g['historial'], ['t' => time(), 'p' => $p, 'id' => $id, 'de' => $de, 'a' => $a]);
        $g['historial'] = array_slice($g['historial'], 0, 500);
        escribir('estados', $g);
        return 200;
      });
      if ($r === 422) responder(422, ['error' => 'Ese lote no existe.']);
      responder($r, estado_actual() + ($r === 409 ? ['error' => 'Otra persona cambió este lote hace un momento. Ya ves su estado actual.'] : []));
  }
  responder(400, ['error' => 'Pedido no válido.']);
} catch (Throwable $e) {
  error_log('Panel Altavista: ' . $e->getMessage());
  responder(500, ['error' => 'No se pudo guardar. Prueba otra vez en un momento.']);
}
