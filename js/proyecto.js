(() => {
  const { ESTADOS, PLURAL, NOMBRE, celular, soles, metros, partes, titulo, wa, contar, planoSVG } = window.AV;
  const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search);
  const todos = window.LOTES.proyectos, clave = todos[q.get('p')] ? q.get('p') : 'buenaventura';
  const datos = todos[clave], lotes = datos.lotes, planos = window.PLANOS[clave];
  const cuenta = contar(lotes), total = Object.keys(lotes).length;
  let elegido = null, filtro = null, visor = null, plano = null, conCasa = false;

  // Textos
  document.title = `${datos.nombre}: lotes disponibles en Anta | Altavista`;
  $('h1').textContent = datos.nombre;
  $('#resumen').textContent = `${cuenta.disponible} de ${total} lotes disponibles${cuenta.disponible && datos.desde ? `, desde ${soles(datos.desde)}` : ''}`;
  document.querySelectorAll('[data-p]').forEach((a) => { if (a.dataset.p === clave) a.setAttribute('aria-current', 'page'); });
  const f = new Date(window.LOTES.actualizado + 'T12:00:00');
  $('#fecha').textContent = `Disponibilidad actualizada el ${f.toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric' })}. Confirma el lote con un asesor antes de separar.`;
  const general = $('#wa-general'); general.href = wa(`Hola Altavista, quiero información y precios del proyecto ${datos.nombre}.`);
  $('#tel').textContent = celular; $('#tel').href = general.href;
  $('#otros').innerHTML = Object.keys(todos).filter((k) => k !== clave).map((k) => { const n = contar(todos[k].lotes).disponible; return `<a class="otro otro-${k}" href="proyecto.html?p=${k}"><strong style="view-transition-name:p-${k}">${todos[k].nombre}</strong><span>${n} lotes disponibles${n && todos[k].desde ? `, desde ${soles(todos[k].desde)}` : ''}</span></a>`; }).join('');

  // Cómo llegar: js/ruta.js dibuja el camino del proyecto abierto
  const lugar = window.UBICACIONES?.[clave];
  if (lugar) {
    $('#llegar').dataset.ruta = clave; $('#l-texto').innerHTML = lugar.texto;
    $('#llegar canvas').setAttribute('aria-label', `Mapa del camino desde Cusco hasta el proyecto ${datos.nombre}, pasando por Izcuchaca`);
    $('#l-ruta').href = `https://www.google.com/maps/dir/?api=1&destination=${lugar.en[1]},${lugar.en[0]}`;
    $('#l-visita').href = wa(`Hola Altavista, quiero visitar el proyecto ${datos.nombre}. ¿Qué día pueden recibirme?`);
  } else { $('#llegar').remove(); $('.ir-llegar').remove(); }

  // Filtros por estado, que también son la leyenda de colores
  $('#filtros').innerHTML = ESTADOS.map((e) => `<button type="button" data-estado="${e}" aria-pressed="false"><i></i>${PLURAL[e]} <b>${cuenta[e]}</b></button>`).join('');
  $('#filtros').addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    filtro = filtro === b.dataset.estado ? null : b.dataset.estado;
    $('#filtros').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.estado === filtro));
    visor?.filtrar(filtro); if (plano) plano.svg.dataset.filtro = filtro || '';
  });

  // Ficha del lote
  const ficha = $('#ficha'), angosto = matchMedia('(max-width:900px)');
  const pregunta = (id) => wa(`Hola Altavista, me interesa el lote ${partes(id).n} de la manzana ${partes(id).mz} en ${datos.nombre} (${metros(lotes[id].area)}${lotes[id].nota ? ', con ' + lotes[id].nota.toLowerCase() : ''}). ¿Sigue disponible y qué precio tiene?`);
  function abrir(id, opciones = {}) {
    elegido = id; const l = lotes[id], libre = l.estado === 'disponible';
    conCasa = false;
    $('#f-titulo').textContent = titulo(id);
    const est = $('#f-estado'); est.textContent = NOMBRE[l.estado]; est.dataset.estado = l.estado;
    const con = l.nota ? `, con ${l.nota.toLowerCase()}` : '';
    $('#f-dato').textContent = libre ? metros(l.area) : l.estado === 'reservado' ? 'Este lote ya está separado' : 'Este lote ya se vendió';
    $('#f-dato').classList.toggle('es-grande', libre);
    $('#f-area').textContent = libre ? `Área del terreno${con}. Te pasamos el precio por WhatsApp.` : `${metros(l.area)} de terreno${con}`;
    const a = $('#f-wa');
    a.textContent = libre ? 'Consultar por WhatsApp' : 'Preguntar por uno parecido';
    a.href = libre ? pregunta(id) : wa(`Hola Altavista, vi que el lote ${partes(id).n} de la manzana ${partes(id).mz} en ${datos.nombre} está ${l.estado}. ¿Tienen uno parecido?`);
    const c = $('#f-casa'); c.hidden = !libre || !!l.nota || !visor; c.textContent = 'Ver con una casa de ejemplo'; $('#f-nota').hidden = true;
    ficha.hidden = false; $('.visor').classList.add('con-lote'); $('#pista').hidden = true;
    ficha.classList.remove('entra'); void ficha.offsetWidth; ficha.classList.add('entra');
    visor?.elegir(id); plano?.pintar(id);
    history.replaceState(null, '', `?p=${clave}&lote=${id}`);
    if (angosto.matches || opciones.subir) $('#maqueta').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (opciones.foco) $('#f-titulo').focus({ preventScroll: true });
  }
  function cerrar() { elegido = null; ficha.hidden = true; $('.visor').classList.remove('con-lote'); $('#pista').hidden = false; visor?.elegir(null); plano?.pintar(null); visor?.todo(); history.replaceState(null, '', `?p=${clave}`); }
  $('#f-cerrar').addEventListener('click', cerrar);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && elegido) cerrar(); });
  $('#f-casa').addEventListener('click', (e) => { conCasa = !conCasa; visor.casa(conCasa ? elegido : null); e.target.textContent = conCasa ? 'Quitar la casa' : 'Ver con una casa de ejemplo'; $('#f-nota').hidden = !conCasa; });

  // Lista de lotes disponibles
  const libres = Object.keys(lotes).filter((id) => lotes[id].estado === 'disponible');
  const orden = { lote: () => 0, mayor: (a, b) => lotes[b].area - lotes[a].area, menor: (a, b) => lotes[a].area - lotes[b].area };
  let completa = false; const TOPE = libres.length <= 14 ? 14 : 10;
  function lista() {
    const l = [...libres].sort(orden[$('#orden').value]), v = completa ? l : l.slice(0, TOPE);
    $('#filas').innerHTML = v.map((id, i) => `<tr style="--n:${Math.min(i % TOPE, 12)}"><th scope="row"><span class="largo">Manzana </span>${partes(id).mz}<span class="largo">, lote</span> ${partes(id).n}${lotes[id].nota ? ` <em>${lotes[id].nota}</em>` : ''}</th><td>${metros(lotes[id].area)}</td><td><a class="pedir" target="_blank" rel="noopener" href="${pregunta(id)}" aria-label="Consultar por WhatsApp el precio de ${titulo(id)}">Consultar</a></td><td><button type="button" data-id="${id}" aria-label="Ver ${titulo(id)} en la maqueta">Ver<span class="largo"> en 3D</span></button></td></tr>`).join('');
    $('#mas').hidden = completa || l.length <= TOPE; $('#mas').textContent = `Mostrar los ${l.length} lotes`;
  }
  $('#orden').addEventListener('change', lista);
  $('#mas').addEventListener('click', () => { completa = true; lista(); $('#filas').children[TOPE]?.querySelector('button').focus({ preventScroll: true }); });
  $('#filas').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) abrir(b.dataset.id, { subir: true, foco: true }); });
  lista();

  // La lista y las franjas entran al llegar a ellas
  const partesPagina = document.querySelectorAll('.lista-lotes,#otros');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.04 });
    partesPagina.forEach((p) => io.observe(p));
  } else partesPagina.forEach((p) => p.classList.add('is-in'));

  // Maqueta 3D, o plano si el equipo no la puede mostrar
  const caja = $('#lienzo');
  const hay3D = () => { try { return !!window.THREE && !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
  function sin3D() {
    plano = planoSVG(planos, lotes, (id) => abrir(id)); const d = document.createElement('div'); d.className = 'plano-caja'; d.append(plano.svg); caja.append(d);
    document.body.classList.add('sin-3d'); $('#herramientas').hidden = true; $('#pista').textContent = 'Toca un lote para consultarlo.';
  }
  const margenes = () => (angosto.matches ? { a: 0.15, b: 0.17, l: 0.05, r: 0.05 } : { a: 0.13, b: 0.15, l: 0.04, r: 0.04 });
  function iniciar() {
    if (!hay3D()) sin3D();
    else try {
      visor = window.crearVisor3D(caja, planos, lotes, (id) => abrir(id), (m) => $('.visor').classList.toggle('movido', m));
      visor.margen(margenes()); angosto.addEventListener('change', () => visor.margen(margenes()));
      const aguja = $('#norte svg'); visor.alGirar((az) => { aguja.style.transform = `rotate(${az}rad)`; });
      $('#mas-zoom').addEventListener('click', () => visor.zoom(0.7)); $('#menos-zoom').addEventListener('click', () => visor.zoom(1.4)); $('#norte').addEventListener('click', () => visor.todo());
      $('#vistas').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#vistas').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); const pl = b.dataset.vista === 'plano'; visor.vista(pl); $('#pista').textContent = `Arrastra para ${pl ? 'mover el plano' : 'girar'}. Toca un lote para consultarlo.`; });
      window.visorAltavista = visor;
    } catch (e) { console.warn('No se pudo abrir la vista 3D:', e); caja.querySelector('canvas')?.remove(); visor = null; sin3D(); }
    const pedido = q.get('lote'); if (lotes[pedido]) abrir(pedido);
  }
  const fuentes = document.fonts ? Promise.all([document.fonts.load('800 40px "Mona Sans"', 'A'), document.fonts.load('600 40px "Hanken Grotesk"', '1'), document.fonts.load('700 40px "Hanken Grotesk"', '1')]) : Promise.resolve();
  Promise.race([fuentes, new Promise((r) => setTimeout(r, 1500))]).then(iniciar, iniciar);
})();
