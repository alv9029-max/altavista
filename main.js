(() => {
  const $ = (s) => document.querySelector(s);
  const numero = String((window.ALTAVISTA || {}).whatsapp || '').replace(/\D/g, '');
  const enlace = (a) => { a.href = `https://wa.me/${numero}?text=${encodeURIComponent(a.dataset.wa)}`; a.target = '_blank'; a.rel = 'noopener'; };
  document.querySelectorAll('[data-wa]').forEach(enlace);
  if (!numero) console.warn('Altavista: falta el número de WhatsApp en config.js');

  // Lotes disponibles de cada proyecto
  if (window.LOTES) document.querySelectorAll('[data-libres]').forEach((p) => {
    const l = window.LOTES.proyectos[p.dataset.libres].lotes, n = window.AV.contar(l).disponible;
    const poner = (v) => { p.textContent = n ? `${v} de ${Object.keys(l).length} lotes disponibles` : 'Todos los lotes están separados'; };
    poner(n); p.contar = () => { // cuenta hasta el número real cuando la franja entra en pantalla
      if (!n || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
      const t0 = performance.now(), paso = (t) => { const k = Math.min(1, Math.max(0, (t - t0 - 250) / 1100)); poner(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(paso); };
      requestAnimationFrame(paso);
    };
  });

  // Suma de los tres proyectos, junto a los colores de las maquetas
  if (window.LOTES) { const c = { disponible: 0, reservado: 0, vendido: 0 }; Object.values(window.LOTES.proyectos).forEach((p) => { const n = window.AV.contar(p.lotes); for (const e in c) c[e] += n[e]; }); document.querySelectorAll('.leyenda li').forEach((li) => { li.querySelector('b').textContent = c[li.dataset.e]; }); }

  // Precio desde el que se vende en cada proyecto
  if (window.LOTES) {
    const P = Object.values(window.LOTES.proyectos).filter((p) => p.desde).sort((a, b) => a.desde - b.desde), S = window.AV.soles;
    document.querySelectorAll('[data-desde]').forEach((e) => { const p = window.LOTES.proyectos[e.dataset.desde]; if (p.desde && window.AV.contar(p.lotes).disponible) e.textContent = `Lotes desde ${S(p.desde)}`; else e.remove(); });
    const t = P.map((p) => `${p.nombre} desde ${S(p.desde)}`); $('#desde-todos').textContent = t.length ? `${t.join(', ').replace(/, ([^,]*,\d{3})$/, ' y $1')}.` : '';
  }

  // Lote a escala: 1 unidad del dibujo = 1 metro
  const frente = $('#frente'), fondo = $('#fondo'), lote = $('#r-lote'), cancha = $('#r-cancha'), proyecto = $('#proyecto');
  const pintar = () => {
    const f = +frente.value, l = +fondo.value, m2 = f * l, veces = m2 / 162;
    $('#o-frente').textContent = `${f} m`;
    $('#o-fondo').textContent = `${l} m`;
    $('#area').textContent = m2;
    lote.style.transform = `scale(${l / 30}, ${f / 15})`;
    cancha.style.transform = `translate(${Math.max(0, (l - 18) / 2)}px, 3.5px)`;
    $('#comparacion').textContent =
      veces < 0.6 ? 'Es cerca de la mitad de una cancha de vóley.' :
      veces < 0.93 ? 'Es un poco menos que una cancha de vóley.' :
      veces <= 1.07 ? 'Es casi lo mismo que una cancha de vóley.' :
      veces < 1.75 ? `Es ${veces.toFixed(1)} veces una cancha de vóley.` :
      `Son ${veces.toFixed(1)} canchas de vóley.`;
    $('#plano').setAttribute('aria-label', `Plano a escala de un lote de ${f} por ${l} metros junto a la calle`);
    window.LOTE_MEDIDAS = { f, l }; document.dispatchEvent(new CustomEvent('lote', { detail: window.LOTE_MEDIDAS }));
    const wa = $('#wa-lote');
    wa.dataset.wa = `Hola Altavista, busco un lote de ${f} m de frente por ${l} m de fondo (${m2} m²) en ${proyecto.value ? 'el proyecto ' + proyecto.value : 'Anta'}. ¿Qué tienen disponible?`;
    enlace(wa);
  };
  frente.addEventListener('input', pintar);
  fondo.addEventListener('input', pintar);
  proyecto.addEventListener('change', pintar);
  pintar();

  // La barra se esconde al bajar y vuelve al subir
  const barra = $('.bar'); let antes = scrollY;
  addEventListener('scroll', () => { const y = scrollY, lejos = y > innerHeight * 0.9; if (Math.abs(y - antes) < 6 && lejos) return; barra.classList.toggle('fija', lejos); barra.classList.toggle('ver', lejos && y < antes); if (lejos && y > antes) menu.open = false; antes = y; }, { passive: true });

  // Menú del celular: se cierra al elegir, con Escape o al tocar fuera
  const menu = $('.menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });

  // Entradas, una sola vez
  const piezas = document.querySelectorAll('[data-reveal],[data-open],.proy');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); e.target.querySelector?.('.libres')?.contar?.(); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    piezas.forEach((p) => io.observe(p));
  } else piezas.forEach((p) => p.classList.add('is-in'));

  // Tiras que se deslizan (proyectos y fotos de Anta): los botones avanzan una pieza
  document.querySelectorAll('.carril,.tira').forEach((tira) => {
    const mandos = tira.closest('section').querySelectorAll('[data-mover]');
    const topes = () => mandos.forEach((b) => { b.disabled = +b.dataset.mover < 0 ? tira.scrollLeft < 8 : tira.scrollLeft > tira.scrollWidth - tira.clientWidth - 8; });
    mandos.forEach((b) => b.addEventListener('click', () => tira.scrollBy({ left: +b.dataset.mover * (tira.matches('.carril') ? tira.children[0].offsetWidth + 16 : tira.clientWidth * 0.6), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })));
    tira.addEventListener('scroll', topes, { passive: true }); addEventListener('resize', topes); topes();
  });

  // Papeles: el mensaje lleva los que se marcaron
  const pedirPapeles = $('#wa-papeles'), marcas = [...document.querySelectorAll('.hoja input')];
  const armar = () => { const n = marcas.filter((c) => c.checked); pedirPapeles.textContent = n.length ? `Pedir ${n.length} ${n.length === 1 ? 'papel' : 'papeles'}` : 'Pedir los papeles'; pedirPapeles.dataset.wa = n.length ? `Hola Altavista, antes de comprar quiero ver estos papeles:\n${n.map((c) => '- ' + c.value).join('\n')}` : 'Hola Altavista, quiero ver los papeles de un lote antes de comprar.'; enlace(pedirPapeles); };
  marcas.forEach((c) => c.addEventListener('change', armar)); armar();
})();
