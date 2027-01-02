<?php
require __DIR__ . '/nucleo.php';
if (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'http') { header('Location: https://' . $_SERVER['HTTP_HOST'] . '/panel/', true, 302); exit; }
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Frame-Options: DENY');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
try { sesion(); $vista = dentro() ? 'panel' : (leer('clave') ? 'entrar' : 'activar'); }
catch (Throwable $e) { error_log('Panel Altavista: ' . $e->getMessage()); http_response_code(500); $vista = 'falla'; }
$v = function ($f) { return htmlspecialchars($f) . '?v=' . filemtime(__DIR__ . '/' . $f); };
?>
<!DOCTYPE html>
<html lang="es-PE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#403299">
<title>Panel de lotes | Altavista</title>
<link rel="icon" href="../img/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="<?= $v('../styles.css') ?>">
<link rel="stylesheet" href="<?= $v('../proyecto.css') ?>">
<link rel="stylesheet" href="<?= $v('panel.css') ?>">
</head>
<body class="pag-panel" data-vista="<?= $vista ?>">
<?php if ($vista === 'falla'): ?>
<main class="puerta"><div><h1>El panel no puede abrirse</h1><p>El hosting no permite guardar los cambios. Avisa a quien administra la web.</p></div></main>
<?php elseif ($vista !== 'panel'): ?>
<main class="puerta">
  <form id="f-entrar"<?= $vista === 'activar' ? ' hidden' : '' ?>>
    <h1>Panel de lotes</h1>
    <label for="clave">Contraseña</label>
    <input id="clave" type="password" autocomplete="current-password" required>
    <p class="error" role="alert"></p>
    <button class="btn">Entrar</button>
    <button type="button" class="texto" id="olvide">Olvidé la contraseña</button>
  </form>
  <form id="f-activar"<?= $vista === 'entrar' ? ' hidden' : '' ?>>
    <h1><?= $vista === 'entrar' ? 'Cambia la contraseña' : 'Activa el panel' ?></h1>
    <p>Escribe el código que te entregaron con la web y elige tu contraseña.</p>
    <label for="codigo">Código de activación</label>
    <input id="codigo" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
    <label for="nueva">Contraseña nueva</label>
    <input id="nueva" type="password" autocomplete="new-password" minlength="8" maxlength="72" aria-describedby="regla" required>
    <p id="regla">Usa 8 caracteres o más.</p>
    <label for="otra">Repite la contraseña</label>
    <input id="otra" type="password" autocomplete="new-password" maxlength="72" required>
    <p class="error" role="alert"></p>
    <button class="btn">Guardar y entrar</button>
<?php if ($vista === 'entrar'): ?>    <button type="button" class="texto" id="volver">Volver</button>
<?php endif ?>
  </form>
</main>
<?php else: ?>
<header class="p-barra">
  <h1>Panel de lotes</h1>
  <div id="proyectos" role="group" aria-label="Proyecto"></div>
  <p class="p-enlaces"><a id="ver-web" target="_blank" rel="noopener">Ver la web</a><button type="button" id="salir">Salir</button></p>
</header>
<main class="p-cuerpo">
  <section class="p-lotes" aria-label="Lotes del proyecto">
    <div id="cuenta" role="group" aria-label="Mostrar solo"></div>
    <div id="plano-panel"></div>
    <div id="lista"></div>
  </section>
  <aside class="p-lado">
    <p id="e-vacio">Toca un lote para cambiar su estado.</p>
    <div id="editor" hidden>
      <h2 id="e-titulo" tabindex="-1"></h2>
      <p id="e-area"></p>
      <button type="button" id="e-cerrar" aria-label="Cerrar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 1 10 8l7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z"/></svg></button>
      <div id="estados" role="group" aria-label="Estado del lote"></div>
    </div>
    <section id="historial" hidden><h2>Últimos cambios</h2><ul></ul></section>
  </aside>
</main>
<div id="aviso" role="status" hidden><p></p><button type="button" id="deshacer">Deshacer</button></div>
<script src="<?= $v('../datos/planos.js') ?>"></script>
<script src="<?= $v('../js/comun.js') ?>"></script>
<?php endif ?>
<script src="<?= $v('panel.js') ?>"></script>
</body>
</html>
