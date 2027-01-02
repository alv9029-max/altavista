(() => {
  const $ = (s) => document.querySelector(s), vista = document.body.dataset.vista;
  async function pedir(accion, datos = {}) {
    let r, j;
    try {
      r = await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Altavista': '1' }, body: JSON.stringify({ accion, ...datos }) });
      j = await r.json();
    } catch { return { codigo: 0, error: 'No hay conexión. El cambio no se guardó.' }; }
    return { codigo: r.status, ...j };
  }

  /* Entrada */
  if (vista === 'falla') return;
  if (vista !== 'panel') {
    const enviar = (form, preparar) => form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const error = form.querySelector('.error'), b = form.querySelector('.btn'), d = preparar(); error.textContent = '';
      if (d.error) { error.textContent = d.error; return; }
      b.disabled = true;
      const r = await pedir(...d);
      if (r.ok) { location.reload(); return; }
      b.disabled = false; error.textContent = r.codigo ? r.error : 'No hay conexión. Prueba otra vez.';
    });
    enviar($('#f-entrar'), () => ['entrar', { clave: $('#clave').value }]);
    enviar($('#f-activar'), () => $('#nueva').value !== $('#otra').value ? { error: 'Las dos contraseñas no son iguales.' } : ['activar', { codigo: $('#codigo').value, clave: $('#nueva').value }]);
    const cambiar = (a) => { $('#f-entrar').hidden = a; $('#f-activar').hidden = !a; (a ? $('#codigo') : $('#clave')).focus(); };
    $('#olvide').addEventListener('click', () => cambiar(true));
    $('#volver')?.addEventListener('click', () => cambiar(false));
    return;
  }

  /* Panel */
  const { ESTADOS, metros, partes, titulo, contar, planoSVG } = window.AV;
  const NOMBRE = { disponible: 'Libre', reservado: 'Reservado', vendido: 'Vendido' }, PLURAL = { disponible: 'Libres', reservado: 'Reservados', vendido: 'Vendidos' };
  let proyectos, historial, clave, elegido = null, filtro = null, plano = null, ultimo = null, ocupado = false, reloj;
  const lote = (k = clave, id = elegido) => proyectos[k].lotes[id];
  const angosto = matchMedia('(max-width:900px)');

  function avisar(texto, cambio = null, error = false) {
    ultimo = cambio; $('#aviso p').textContent = texto; $('#deshacer').hidden = !cambio; $('#aviso').classList.toggle('es-error', error); $('#aviso').hidden = false;
    clearTimeout(reloj); reloj = setTimeout(() => { $('#aviso').hidden = true; }, 9000);
  }
  const cuando = (t) => {
    const d = new Date(t * 1000), hoy = new Date(), ayer = new Date(); ayer.setDate(hoy.getDate() - 1);
    const hora = d.toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit' }), dia = d.toDateString();
    return `${dia === hoy.toDateString() ? 'Hoy' : dia === ayer.toDateString() ? 'Ayer' : d.toLocaleDateString('es-PE', { day: 'numeric', month: 'long' })}, ${hora}`;
  };

  function pintar() {
    const ls = proyectos[clave].lotes, c = contar(ls);
    $('#proyectos').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === clave));
    $('#cuenta').querySelectorAll('button').forEach((b) => { b.querySelector('b').textContent = c[b.dataset.estado]; b.setAttribute('aria-pressed', b.dataset.estado === filtro); });
    plano.pintar(elegido); if (filtro) plano.svg.dataset.filtro = filtro; else delete plano.svg.dataset.filtro;
    $('#lista').querySelectorAll('[data-id]').forEach((b) => {
      const e = ls[b.dataset.id].estado; b.dataset.estado = e; b.hidden = !!filtro && e !== filtro;
      b.setAttribute('aria-pressed', b.dataset.id === elegido); b.setAttribute('aria-label', `${titulo(b.dataset.id)}, ${NOMBRE[e].toLowerCase()}`);
    });
    $('#lista').querySelectorAll('section').forEach((s) => { s.hidden = !s.querySelector('[data-id]:not([hidden])'); });
    $('#editor').hidden = !elegido; $('#e-vacio').hidden = !!elegido;
    if (elegido) {
      $('#e-titulo').textContent = titulo(elegido); $('#e-area').textContent = `${proyectos[clave].nombre}, ${metros(lote().area)}`;
      $('#estados').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.estado === lote().estado));
    }
    $('#ver-web').href = `../proyecto.html?p=${clave}`;
    $('#historial').hidden = !historial.length;
    $('#historial ul').replaceChildren(...historial.map((h) => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = `${proyectos[h.p]?.nombre || h.p} ${h.id}: ${NOMBRE[h.de].toLowerCase()} a ${NOMBRE[h.a].toLowerCase()}`; s.textContent = cuando(h.t); li.append(b, s); return li;
    }));
  }
  function recibir(r) {
    if (r.codigo === 401) { location.reload(); return false; }
    if (r.proyectos) { proyectos = r.proyectos; historial = r.historial; }
    return true;
  }
  function cerrar() { const id = elegido; elegido = null; pintar(); if (id && angosto.matches) $(`#lista [data-id="${id}"]`)?.focus({ preventScroll: true }); }
  function elegir(id) { elegido = id; $('#aviso').hidden = true; pintar(); if (angosto.matches) $('#e-titulo').focus({ preventScroll: true }); }

  async function cambiar(k, id, a, deshacer = false) {
    const de = lote(k, id).estado; if (ocupado || de === a) return;
    ocupado = true; document.body.classList.add('guardando');
    const r = await pedir('cambiar', { proyecto: k, lote: id, de, a });
    ocupado = false; document.body.classList.remove('guardando');
    if (!recibir(r)) return;
    if (r.error) avisar(r.error, null, true);
    else { avisar(`${proyectos[k].nombre} ${id}: ${NOMBRE[a].toLowerCase()}. Ya se ve en la web.`, deshacer ? null : { k, id, a: de }); if (angosto.matches && elegido) cerrar(); }
    pintar();
  }

  function abrir(k) {
    clave = k; elegido = null; filtro = null;
    const ls = proyectos[k].lotes, mz = {};
    plano = planoSVG(window.PLANOS[k], ls, elegir);
    // planoSVG recuerda los lotes que recibió: se le pasa siempre el estado al día
    const pintarPlano = plano.pintar; plano.pintar = (id) => { for (const i in ls) ls[i].estado = proyectos[k].lotes[i].estado; pintarPlano(id); };
    $('#plano-panel').replaceChildren(plano.svg);
    for (const id in ls) (mz[partes(id).mz] ||= []).push(id);
    $('#lista').innerHTML = Object.entries(mz).map(([m, ids]) => `<section><h2>Manzana ${m}</h2><div>${ids.map((id) => `<button type="button" data-id="${id}">${partes(id).n}</button>`).join('')}</div></section>`).join('');
    pintar();
  }

  $('#estados').innerHTML = ESTADOS.map((e) => `<button type="button" data-estado="${e}"><i></i>${NOMBRE[e]}</button>`).join('');
  $('#cuenta').innerHTML = ESTADOS.map((e) => `<button type="button" data-estado="${e}"><i></i><span>${PLURAL[e]}</span> <b></b></button>`).join('');
  $('#estados').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) cambiar(clave, elegido, b.dataset.estado); });
  $('#cuenta').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { filtro = filtro === b.dataset.estado ? null : b.dataset.estado; pintar(); } });
  $('#lista').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) elegir(b.dataset.id); });
  $('#proyectos').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) abrir(b.dataset.k); });
  $('#e-cerrar').addEventListener('click', cerrar);
  $('#deshacer').addEventListener('click', () => { if (ultimo) cambiar(ultimo.k, ultimo.id, ultimo.a, true); });
  $('#salir').addEventListener('click', async () => { const r = await pedir('salir'); if (r.ok) location.reload(); else avisar('No se pudo salir. Revisa tu conexión.', null, true); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && elegido) cerrar(); });
  // Al volver a la pestaña, trae lo que otra persona haya cambiado
  document.addEventListener('visibilitychange', async () => { if (document.hidden || ocupado || !proyectos) return; const r = await pedir('datos'); if (r.codigo && !ocupado && recibir(r) && r.proyectos) pintar(); });

  (async () => {
    const r = await pedir('datos');
    if (!recibir(r)) return;
    if (!r.proyectos) { $('#e-vacio').textContent = r.codigo ? r.error : 'No hay conexión. Vuelve a abrir el panel.'; return; }
    $('#proyectos').innerHTML = Object.entries(proyectos).map(([k, p]) => `<button type="button" data-k="${k}">${p.nombre}</button>`).join('');
    abrir(Object.keys(proyectos)[0]);
  })();
})();
