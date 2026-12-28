// Recorrido animado desde Cusco: la cámara sigue la carretera y al llegar muestra el camino completo.
// Cada <div data-ruta="clave"> usa los datos de datos/ubicaciones.js
(() => {
  const U = window.UBICACIONES; if (!U) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = ([lon, lat]) => [(lon + 72.06) * 108.25, -(lat + 13.49) * 110.6]; // a kilómetros
  const vias = { a: U.vias.principales.map((v) => v.map(P)), b: U.vias.otras.map((v) => v.map(P)) };
  const suave = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)), mezcla = (a, b, k) => a + (b - a) * k;

  document.querySelectorAll('[data-ruta]').forEach((sec) => {
    const lugar = U[sec.dataset.ruta], tela = sec.querySelector('canvas'), x = tela.getContext('2d');
    const via = lugar.ruta.map(P), fin = P(lugar.en), largo = [0]; via.forEach((p, i) => { if (i) largo.push(largo[i - 1] + Math.hypot(p[0] - via[i - 1][0], p[1] - via[i - 1][1])); });
    const total = largo[largo.length - 1];
    const enKm = (d) => { let i = 1; while (i < largo.length - 1 && largo[i] < d) i++; const k = Math.min(1, Math.max(0, (d - largo[i - 1]) / (largo[i] - largo[i - 1] || 1))); return [mezcla(via[i - 1][0], via[i][0], k), mezcla(via[i - 1][1], via[i][1], k), i]; };
    const pueblos = [...U.pueblos, ...(lugar.pueblos || [])].map(([n, lon, lat, lado]) => { const p = P([lon, lat]); let m = 1e9, d = 0, c = p; via.forEach((q, i) => { const e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < m) { m = e; d = largo[i]; c = q; } }); return { n, p: c, d, lado }; });
    let w = 0, h = 0, r = 1, avance = quieto ? 1 : 0, t0 = 0, corriendo = false, pulso = 0;

    function camara(k) {
      const xs = via.map((p) => p[0]), ys = via.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), ancho = w > 900;
      const zona = ancho ? [w * 0.09, h * 0.17, w * 0.91, h * 0.56] : [w * 0.1, h * 0.2, w * 0.9, h * 0.8];
      const e = Math.min((zona[2] - zona[0]) / (x1 - x0), (zona[3] - zona[1]) / (y1 - y0)), cx = (zona[0] + zona[2]) / 2, cy = (zona[1] + zona[3]) / 2;
      const lejos = suave((k - 0.72) / 0.28), [ax, ay] = enKm(total * andar(k)), s = e * mezcla(ancho ? 2.5 : 4, 1, lejos);
      return { s, mx: mezcla(ax, (x0 + x1) / 2, lejos), my: mezcla(ay, (y0 + y1) / 2, lejos), cx, cy };
    }
    const andar = (k) => suave((k - 0.05) / 0.83);

    function dibujar() {
      if (!w) return;
      const c = camara(avance), g = ([i, j]) => [c.cx + (i - c.mx) * c.s, c.cy + (j - c.my) * c.s], d = total * andar(avance);
      x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round';
      const linea = (p, color, grosor) => { x.beginPath(); p.forEach((q) => x.lineTo(...g(q))); x.strokeStyle = color; x.lineWidth = grosor; x.stroke(); };
      vias.b.forEach((v) => linea(v, '#2a2261', 1.25)); vias.a.forEach((v) => linea(v, '#3c3286', 2.25));
      linea(via, '#6358b3', 5);
      const [ax, ay, i] = enKm(d); linea([...via.slice(0, i), [ax, ay]], '#b8ff4d', 5);
      if (d > total - 0.01) { x.setLineDash([2, 9]); linea([via[via.length - 1], fin], '#b8ff4d', 4); x.setLineDash([]); } // del camino al terreno
      const punto = (p, radio, color) => { x.beginPath(); x.arc(...g(p), radio, 0, 7); x.fillStyle = color; x.fill(); };
      const letra = (texto, p, dy, grande, ali, ver) => { const [i, j] = g(p); x.globalAlpha = ver; x.font = `600 ${grande ? 21 : 16}px "Hanken Grotesk", sans-serif`; x.textAlign = ali; x.lineWidth = 6; x.strokeStyle = '#151033'; x.fillStyle = '#fff'; x.strokeText(texto, i, j + dy); x.fillText(texto, i, j + dy); x.globalAlpha = 1; };
      pueblos.forEach((q) => { if (w < 640 && lugar.pueblos && (q.n === 'Cachimayo' || q.n === 'Pucyura')) return; const ver = suave((d - q.d + 1.2) / 1.2); if (ver) { x.globalAlpha = ver; punto(q.p, 6, '#fff'); punto(q.p, 3, '#151033'); x.globalAlpha = 1; letra(q.n, q.p, q.lado > 0 ? 30 : -18, false, 'center', ver); } });
      punto(via[0], 8, '#fff'); letra(U.origen.nombre, via[0], 34, true, w > 900 ? 'center' : 'right', 1);
      const llego = suave((avance - 0.88) / 0.12);
      if (llego) { // la casa del logo marca la llegada
        const [i, j] = g(fin), a = 1 + 0.6 * Math.sin(llego * Math.PI) * (1 - llego);
        if (pulso) { x.beginPath(); x.arc(i, j, 12 + pulso * 46, 0, 7); x.strokeStyle = `rgb(184 255 77/${1 - pulso})`; x.lineWidth = 3; x.stroke(); }
        x.save(); x.translate(i, j); x.scale(llego * a, llego * a); x.fillStyle = '#b8ff4d'; x.beginPath(); [[0, 0], [-9, -13], [-20, -13], [-20, -38], [20, -38], [20, -13], [9, -13]].forEach((q) => x.lineTo(...q)); x.fill(); x.fillStyle = '#151033'; x.beginPath(); [[0, -35], [-12, -24], [-8, -24], [-8, -16], [8, -16], [8, -24], [12, -24]].forEach((q) => x.lineTo(...q)); x.fill(); x.restore();
        letra(lugar.nombre, fin, lugar.abajo && w < 640 ? 46 : -50, true, 'left', llego);
      } else { punto([ax, ay], 13, '#b8ff4d'); punto([ax, ay], 6, '#151033'); if (avance > 0.05) letra(`${Math.round((d / total) * lugar.km)} km`, [ax, ay], -26, true, 'center', 1 - llego); }
    }
    function cuadro(t) {
      t0 ||= t; const k = (t - t0) / 9000; avance = Math.min(1, k); pulso = k > 1 ? ((k - 1) * 5) % 1 : 0; if (k > 1.4) { pulso = 0; corriendo = false; }
      dibujar(); if (corriendo) requestAnimationFrame(cuadro);
    }
    const correr = () => { t0 = 0; if (!corriendo) { corriendo = true; requestAnimationFrame(cuadro); } };
    const medir = () => { r = Math.min(devicePixelRatio || 1, 2); w = tela.clientWidth; h = tela.clientHeight; tela.width = w * r; tela.height = h * r; dibujar(); };
    new ResizeObserver(medir).observe(tela); document.fonts?.ready.then(dibujar);
    if (!quieto) { const io = new IntersectionObserver((e) => { if (e.some((q) => q.isIntersecting)) { io.disconnect(); correr(); } }, { threshold: 0.45 }); io.observe(tela); }

    // El mapa de Google se carga solo si se pide; al volver, el recorrido empieza otra vez
    const [repetir, satelite] = ['repetir', 'satelite'].map((n) => sec.querySelector(`[data-${n}]`)), mapa = sec.querySelector('.llegar-google');
    const ver = (google) => { if (google && !mapa.firstChild) { const f = document.createElement('iframe'); f.title = `${lugar.nombre} en Google Maps`; f.src = `https://www.google.com/maps?q=${lugar.en[1]},${lugar.en[0]}&t=k&z=${lugar.zoom || 19}&hl=es&output=embed`; mapa.append(f); } mapa.hidden = !google; satelite.setAttribute('aria-pressed', google); };
    satelite.addEventListener('click', () => ver(mapa.hidden));
    repetir.addEventListener('click', () => { ver(false); tela.scrollIntoView({ block: 'nearest' }); correr(); });
  });
})();
