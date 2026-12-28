// Escenas 3D de la portada, en metros: la compra paso a paso y el lote a escala.
// Un solo motor dibuja las dos y las copia a sus lienzos; solo trabaja cuando algo se mueve y está a la vista.
(() => {
  const cajas = { compra: document.querySelector('[data-escena=compra]'), lote: document.querySelector('[data-escena=lote]') };
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pasos = [...document.querySelectorAll('.pasos>li')];
  let paso = 0, medidas = window.LOTE_MEDIDAS || { f: 8, l: 20 }, vista = 'casa', despertar = () => {};

  // El paso activo es el que cruza el centro de la zona de lectura
  const marcar = () => {
    const y = innerHeight * (innerWidth <= 900 ? 0.72 : 0.5); let mejor = 0, dist = 1e9;
    pasos.forEach((p, i) => { const r = p.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - y); if (d < dist) { dist = d; mejor = i; } });
    if (mejor !== paso || !pasos[mejor].classList.contains('activo')) { paso = mejor; pasos.forEach((p, i) => p.classList.toggle('activo', i === paso)); }
    despertar();
  };
  addEventListener('scroll', marcar, { passive: true }); marcar();
  document.addEventListener('lote', (e) => { medidas = e.detail; despertar(); });
  document.querySelectorAll('[data-ver]').forEach((b) => b.addEventListener('click', () => { vista = b.dataset.ver; document.querySelectorAll('[data-ver]').forEach((o) => o.setAttribute('aria-pressed', o === b)); despertar(); }));

  function empezar() {
    const T = window.THREE; let render;
    try { render = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { document.documentElement.classList.add('sin-3d'); return; }
    render.setClearColor(0, 0); render.setPixelRatio(1); render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.setScissorTest(true);

    const mate = (color) => new T.MeshLambertMaterial({ color });
    const pon = (g, geo, color, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, typeof color === 'number' ? mate(color) : color); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const caja = (g, w, h, d, color, x, y, z) => pon(g, new T.BoxGeometry(w, h, d), color, x, y + h / 2, z);
    const grupo = (padre) => { const g = new T.Group(); padre.add(g); return g; };
    const persona = (g, x, z, color, alto = 1.7) => { pon(g, new T.CylinderGeometry(0.2, 0.34, alto * 0.78, 12), color, x, alto * 0.39, z); pon(g, new T.IcosahedronGeometry(0.24, 2), 0xf0c9a8, x, alto * 0.9, z); };
    const arbol = (g, x, z, s = 1) => { pon(g, new T.CylinderGeometry(0.16, 0.22, 1.6 * s, 7), 0x7a5a3a, x, 0.8 * s, z); pon(g, new T.IcosahedronGeometry(1.5 * s, 1), 0x6fae1f, x, 2.7 * s, z); pon(g, new T.IcosahedronGeometry(1.05 * s, 1), 0x83c42c, x + 0.7 * s, 3.7 * s, z + 0.2); };
    const auto = (g, x, z, color) => { const c = grupo(g); caja(c, 4.3, 0.75, 1.8, color, 0, 0.35, 0); caja(c, 2.2, 0.65, 1.55, 0xdedaf0, -0.2, 1.1, 0); [[-1.35, 0.9], [1.35, 0.9], [-1.35, -0.9], [1.35, -0.9]].forEach(([i, k]) => { pon(c, new T.CylinderGeometry(0.36, 0.36, 0.22, 14).rotateX(Math.PI / 2), 0x151033, i, 0.36, k); }); c.position.set(x, 0, z); return c; };
    // Casa de ejemplo de dos pisos; la fachada mira a la calle (+z) y su base mide 1 de ancho por 1 de fondo antes de escalarla
    const casa = (g, w, d, muro = 0xffffff, techo = 0x403299) => {
      const c = grupo(g); caja(c, w, 5.3, d, muro, 0, 0, -d / 2);
      const a = w / 2 + 0.35, s = new T.Shape([new T.Vector2(-a, 0), new T.Vector2(a, 0), new T.Vector2(0, w * 0.34)]);
      pon(c, new T.ExtrudeGeometry(s, { depth: d + 0.8, bevelEnabled: false }), techo, 0, 5.3, -d - 0.4);
      const v = (x, y, an, al, color) => caja(c, an, al, 0.1, color, x, y, 0.03); v(-w * 0.24, 0, 1.15, 2.2, techo); v(w * 0.2, 0.9, Math.min(2.2, w * 0.34), 1.4, 0x9d93dc); v(-w * 0.24, 3.4, Math.min(1.6, w * 0.26), 1.3, 0x9d93dc); v(w * 0.2, 3.4, Math.min(1.6, w * 0.26), 1.3, 0x9d93dc);
      return c;
    };
    const rotulo = (alto, fondo, tinta) => { // medida escrita, siempre de frente
      const t = document.createElement('canvas'); t.width = 256; t.height = 112; const x = t.getContext('2d'), tx = new T.CanvasTexture(t); tx.colorSpace = T.SRGBColorSpace;
      const s = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); s.scale.set(alto * 2.286, alto, 1); s.renderOrder = 5;
      s.escribir = (txt) => { if (s.txt === txt) return; s.txt = txt; x.clearRect(0, 0, 256, 112); x.font = '700 68px "Hanken Grotesk", sans-serif'; const w = x.measureText(txt).width + 52; x.fillStyle = fondo; x.fillRect(128 - w / 2, 8, w, 96); x.fillStyle = tinta; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 128, 59); tx.needsUpdate = true; }; return s;
    };
    const luces = (e, fuerza, r) => { e.add(new T.HemisphereLight(0xffffff, 0x8d84dc, fuerza)); const sol = new T.DirectionalLight(0xfff3df, 2.4); sol.position.set(-26, 44, 26); sol.target.position.set(0, 0, -10); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 130 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; e.add(sol, sol.target); };
    const orbita = (o, d, az, el) => new T.Vector3(o[0] + d * Math.cos(el) * Math.sin(az), o[1] + d * Math.sin(el), o[2] + d * Math.cos(el) * Math.cos(az));
    const acerca = (v, meta, k = 0.075) => (quieto || Math.abs(meta - v) < 0.0008 ? meta : v + (meta - v) * k);
    const tramo = (s, i, a = 1.5) => Math.max(0, Math.min(1, 1.15 - Math.abs(s - i) * a)), entre = (a, b, k) => a + (b - a) * k;

    // ---------- La compra: una cuadra donde un lote pasa de elegido a casa
    function compra(caja_) {
      const e = new T.Scene(); luces(e, 1.9, 44);
      caja(e, 64, 3, 58, 0x332a80, 0, -3, -13); caja(e, 64, 0.12, 7, 0x241c5c, 0, 0, 7.5); caja(e, 64, 0.22, 2, 0x8f86d6, 0, 0, 2.6);
      for (let k = -30; k <= 30; k += 6) caja(e, 2.6, 0.03, 0.18, 0xffffff, k, 0.12, 7.5);
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) if (i || j) caja(e, 7.7, 0.5, 18.7, (i + j) % 2 ? 0x7469cb : 0x7f75d3, i * 8, 0, -8 - j * 19.6 + 0.2);
      const V = (x, z, w, d) => { const c = casa(e, w, d, 0xdedaf5, 0x5448b4); c.position.set(x, 0.5, z); }; V(-16, -3, 6.4, 9); V(24, -3, 6.4, 8); V(-24, -3, 6.4, 8); V(24, -23, 6.4, 9);
      [[-22, -14, 0.9], [-10, -15, 0.8], [9.5, -4, 0.8], [14, -14, 1], [26, -15, 1], [-15, -25, 0.8], [2, -33, 0.8], [15, -31, 0.8], [-9, -34, 0.8]].forEach(([x, z, s]) => arbol(e, x, z, s)); auto(e, -13, 6, 0xb8ff4d); auto(e, 17, 9, 0xff9ac8);
      const lote = caja(e, 7.7, 1, 18.7, 0xb8ff4d, 0, 0, -7.8); lote.geometry.translate(0, 0.5, 0); lote.position.y = 0;
      const sobre = grupo(e);
      // 1. El mensaje
      const globo = grupo(sobre), W = 4.6, H = 3, R = 0.9, s = new T.Shape(); // globo de texto
      s.moveTo(-W + R, -H); s.lineTo(W - R, -H); s.quadraticCurveTo(W, -H, W, -H + R); s.lineTo(W, H - R); s.quadraticCurveTo(W, H, W - R, H); s.lineTo(-W + R, H); s.quadraticCurveTo(-W, H, -W, H - R); s.lineTo(-W, -H + R); s.quadraticCurveTo(-W, -H, -W + 0.5, -H); s.lineTo(-W + 0.5, -H - 1.7); s.lineTo(-W + 2.8, -H);
      pon(globo, new T.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false }), new T.MeshBasicMaterial({ color: 0xffffff }), 0, 0, -0.4); [-2, 0, 2].forEach((x) => pon(globo, new T.CylinderGeometry(0.58, 0.58, 0.3, 20).rotateX(Math.PI / 2), 0x403299, x, 0, 0.5));
      // 2. Los linderos
      const linderos = grupo(sobre), X = 3.85, Z0 = 1.55, Z1 = -17.15; [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]].forEach(([x, z]) => { caja(linderos, 0.28, 2, 0.28, 0xffffff, x, 0, z); caja(linderos, 0.95, 0.55, 0.08, 0xff9ac8, x + 0.5, 1.45, z); });
      [[0, Z0, X * 2, 0.1], [0, Z1, X * 2, 0.1], [-X, (Z0 + Z1) / 2, 0.1, Z0 - Z1], [X, (Z0 + Z1) / 2, 0.1, Z0 - Z1]].forEach(([x, z, w, d]) => caja(linderos, w, 0.1, d, 0xffffff, x, 1.05, z));
      const r1 = rotulo(1.9, '#fff', '#1b1642'), r2 = rotulo(1.9, '#fff', '#1b1642'); r1.position.set(0, 1.9, Z0 + 1.4); r2.position.set(X + 1.9, 1.9, -8); e.add(r1, r2);
      const gente = grupo(sobre); persona(gente, -0.9, -2.2, 0x403299); persona(gente, 0.5, -2.9, 0xff9ac8, 1.6); persona(gente, 1.5, -2.3, 0x403299, 1.1);
      // 3. El plano del lote, una hoja sobre el terreno
      const hoja = grupo(sobre), t = document.createElement('canvas'); t.width = 720; t.height = 960; const x = t.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, 720, 960); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const v = i === 1 && !j; x.fillStyle = v ? '#b8ff4d' : '#dedaf0'; x.fillRect(70 + i * 148, 400 - j * 330, 136, 318); }
      x.fillStyle = '#403299'; x.fillRect(70, 730, 580, 34); x.fillStyle = '#cfcaea'; [0, 1, 2].forEach((i) => x.fillRect(70, 805 + i * 40, [580, 500, 260][i], 16)); x.strokeStyle = '#403299'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(460, 900); x.bezierCurveTo(490, 820, 520, 930, 550, 870); x.bezierCurveTo(570, 840, 590, 930, 640, 865); x.stroke();
      const tx = new T.CanvasTexture(t); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; pon(hoja, new T.BoxGeometry(9.3, 12.4, 0.12), 0xffffff); const cara = pon(hoja, new T.PlaneGeometry(9.3, 12.4), new T.MeshBasicMaterial({ map: tx }), 0, 0, 0.08); cara.castShadow = false;
      // 4. La casa
      const hogar = grupo(sobre); casa(hogar, 6.4, 9.5).position.z = -4; arbol(hogar, -2.4, -15.2, 0.8); arbol(hogar, 2.3, -16, 0.65); caja(hogar, 1.3, 0.08, 5.4, 0xffffff, -1.55, 0, -1.2);
      const C = [{ az: 0.62, el: 0.62, d: 118, o: [0, 1, -11] }, { az: 0.5, el: 0.54, d: 72, o: [0.6, 0.6, -8] }, { az: 0.2, el: 0.34, d: 66, o: [0, 6, -7] }, { az: -0.52, el: 0.4, d: 66, o: [0, 3.6, -6.5] }];
      let p = quieto ? paso : 0;
      return { caja: caja_, e, cam: new T.PerspectiveCamera(26, 1, 1, 600), listo: false, mover(asp) {
        const antes = p; p = acerca(p, paso, 0.06); if (this.listo && antes === p) return false;
        const i = Math.min(2, Math.floor(p)), k0 = p - i, k = k0 * k0 * (3 - 2 * k0), a = C[i], b = C[i + 1], n = (q) => entre(a[q], b[q], k), o = a.o.map((v, j) => entre(v, b.o[j], k)), az = n('az'), ap = asp < 1 ? 1 + (1 - asp) * 0.75 : 1;
        this.cam.position.copy(orbita(o, n('d') * ap, az, n('el'))); this.cam.lookAt(...o); this.cam.setViewOffset(100 * asp, 100, 0, -7, 100 * asp, 100); // el título queda libre arriba
        const w = [0, 1, 2, 3].map((q) => tramo(p, q)), alto = entre(0.55, 2.2, w[0]); lote.scale.y = alto; sobre.position.y = alto;
        const ver = (g, v, f) => { g.visible = v > 0.01; if (g.visible) f(v); };
        ver(globo, w[0], (v) => { globo.scale.setScalar(0.85 * (0.4 + 0.6 * v) * Math.min(1, v * 3)); globo.position.set(1.5, 6.6, -6); globo.rotation.y = az; });
        ver(linderos, Math.min(1, p * 1.6 - 0.6) * (p > 2 ? 1 - (p - 2) * 1.6 : 1), (v) => { linderos.scale.y = v; });
        ver(gente, Math.min(1, Math.max(0, p * 2 - 1)), (v) => { gente.scale.setScalar(v); gente.position.x = entre(0.6, 0.9, k); gente.position.z = p > 2 ? (p - 2) * 1.1 : 0; });
        [r1, r2].forEach((r) => { r.visible = w[1] > 0.02; r.material.opacity = w[1]; }); r1.escribir('8 m'); r2.escribir('20 m');
        ver(hoja, w[2], (v) => { hoja.scale.setScalar(0.5 + 0.5 * v); hoja.position.set(0, entre(2, 9.2, v), -8); hoja.rotation.set(-0.22 - (1 - v) * 1.2, az * 0.8, 0); });
        ver(hogar, Math.max(0, p * 1.6 - 3.8), (v) => { hogar.scale.y = v; });
        return true;
      } };
    }

    // ---------- El lote a escala: frente y fondo mandan
    function aEscala(caja_) {
      const e = new T.Scene(); luces(e, 2.1, 36);
      caja(e, 46, 2.4, 50, 0xd6d1ee, 0, -2.4, -11.5); caja(e, 46, 0.1, 7, 0xb4abdf, 0, 0, 6.6); caja(e, 46, 0.2, 2, 0xf3f1fb, 0, 0, 1.6); for (let k = -20; k <= 20; k += 5) caja(e, 2.2, 0.03, 0.16, 0xffffff, k, 0.1, 6.6);
      auto(e, 5.5, 5, 0x1b1642); [[-19, -6, 1], [-17, -23, 1.1], [19, -14, 1.1], [18, -29, 0.9], [-20, -31, 0.8]].forEach(([x, z, s]) => arbol(e, x, z, s));
      const lote = caja(e, 1, 0.45, 1, 0x403299, 0, 0, 0); const borde = [0, 1, 2, 3].map(() => caja(e, 1, 0.16, 1, 0xb8ff4d, 0, 0.42, 0));
      const hogar = grupo(e), h = casa(hogar, 6, 9, 0xffffff, 0x5a4ec0); hogar.position.y = 0.45; const jardin = grupo(e); arbol(jardin, 0, 0, 0.75); jardin.position.y = 0.45;
      const gente = grupo(e); persona(gente, 0, 0, 0xff9ac8); persona(gente, 0.9, 0.3, 0xb8ff4d, 1.2); gente.position.y = 0.45;
      const cancha = grupo(e), B = mate(0xffffff); [[0, 0, 0.14, 18], [-4.5, 0, 0.14, 18], [4.5, 0, 0.14, 18], [0, 9, 9, 0.14], [0, -9, 9, 0.14], [0, 3, 9, 0.14], [0, -3, 9, 0.14]].slice(1).forEach(([x, z, w, d]) => pon(cancha, new T.BoxGeometry(w, 0.06, d), B, x, 0.03, z));
      [-4.9, 4.9].forEach((x) => caja(cancha, 0.14, 2.5, 0.14, 0x1b1642, x, 0, 0)); pon(cancha, new T.PlaneGeometry(9.8, 0.95), new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: 0.8 }), 0, 1.95, 0); persona(cancha, -1.6, 4.6, 0xb8ff4d, 1.75); persona(cancha, 1.5, -4.4, 0xff9ac8, 1.75); cancha.position.y = 0.5;
      const rf = rotulo(1.75, '#1b1642', '#fff'), rl = rotulo(1.75, '#1b1642', '#fff'); e.add(rf, rl);
      let f = medidas.f, l = medidas.l, c = 1, giro = 0, meta = 0, toque = null;
      caja_.addEventListener('pointerdown', (ev) => { toque = { x: ev.clientX, g: meta }; caja_.setPointerCapture(ev.pointerId); });
      caja_.addEventListener('pointermove', (ev) => { if (toque) { meta = Math.max(-1.15, Math.min(0.55, toque.g - (ev.clientX - toque.x) * 0.006)); despertar(); } });
      ['pointerup', 'pointercancel'].forEach((n) => caja_.addEventListener(n, () => { toque = null; }));
      return { caja: caja_, e, cam: new T.PerspectiveCamera(26, 1, 1, 600), listo: false, mover(asp) {
        const v = [f, l, c, giro].join(); f = acerca(f, medidas.f, 0.16); l = acerca(l, medidas.l, 0.16); c = acerca(c, vista === 'casa' ? 1 : 0, 0.12); giro = acerca(giro, meta, 0.14); if (this.listo && v === [f, l, c, giro].join()) return false;
        lote.scale.set(f, 1, l); lote.position.z = -l / 2; [[0, -0.1, f, 0.2], [0, -l + 0.1, f, 0.2], [-f / 2 + 0.1, -l / 2, 0.2, l], [f / 2 - 0.1, -l / 2, 0.2, l]].forEach(([x, z, w, d], i) => { borde[i].position.x = x; borde[i].position.z = z; borde[i].scale.set(w, 1, d); });
        const an = Math.min(f - 1.2, 9), fo = Math.min(l * 0.5, 11), K = Math.max(0, c * 2 - 1); hogar.visible = jardin.visible = gente.visible = K > 0.01; h.scale.set(an / 6, 1, fo / 9); hogar.scale.y = K || 0.01; hogar.position.z = -Math.min(3, l * 0.16); jardin.scale.setScalar(K || 0.01); jardin.position.set(-f / 2 + 1.9, 0.45, -l + 2.3); gente.scale.setScalar(K || 0.01); gente.position.set(f * 0.12, 0.45, -1.4);
        const q = Math.max(0, 1 - c * 2); cancha.visible = q > 0.01; cancha.scale.set(q || 0.01, q || 0.01, q || 0.01); cancha.position.z = -l / 2;
        rf.escribir(`${medidas.f} m`); rl.escribir(`${medidas.l} m`); rf.position.set(0, 1.1, 2); rl.position.set(f / 2 + 2.2, 1.1, -l / 2);
        const o = [1.5, 0.5, -10.5], ancho = asp > 1.25; this.cam.position.copy(orbita(o, ancho ? 90 : 88 + (1.25 - asp) * 62, 0.92 + giro, 0.52)); this.cam.lookAt(...o); return true;
      } };
    }

    const lista = [cajas.compra && compra(cajas.compra), cajas.lote && aEscala(cajas.lote)].filter(Boolean);
    let pedido = false; const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(cuadro); } };
    function medir() { const r = Math.min(devicePixelRatio || 1, 2); lista.forEach((m) => { m.w = Math.round(m.caja.clientWidth * r); m.h = Math.round(m.caja.clientHeight * r); m.t = m.caja.querySelector('canvas'); m.t.width = m.w; m.t.height = m.h; m.cam.aspect = m.w / (m.h || 1); m.cam.updateProjectionMatrix(); m.listo = false; }); render.setSize(Math.max(...lista.map((m) => m.w)), Math.max(...lista.map((m) => m.h)), false); pedir(); }
    function cuadro() {
      pedido = false; let sigue = false;
      lista.forEach((m) => {
        const r = m.caja.getBoundingClientRect(); if (!m.w || r.bottom < -60 || r.top > innerHeight + 60) return;
        if (!m.mover(m.cam.aspect)) return; m.listo = true; sigue = true;
        const y = render.domElement.height - m.h; render.setViewport(0, y, m.w, m.h); render.setScissor(0, y, m.w, m.h); render.clear(); render.render(m.e, m.cam);
        const x = m.t.getContext('2d'); x.clearRect(0, 0, m.w, m.h); x.drawImage(render.domElement, 0, 0, m.w, m.h, 0, 0, m.w, m.h); m.caja.classList.add('lista');
      });
      if (sigue) pedir();
    }
    despertar = pedir; const ro = new ResizeObserver(medir); lista.forEach((m) => ro.observe(m.caja)); render.domElement.addEventListener('webglcontextrestored', medir);
    document.fonts?.load('700 68px "Hanken Grotesk"').then(() => { lista.forEach((m) => { m.listo = false; m.e.traverse((o) => { if (o.escribir) { const t = o.txt; o.txt = null; if (t) o.escribir(t); } }); }); pedir(); });
    document.documentElement.classList.add('con-3d');
  }

  // El plano dibujado en la primera hoja es el de un proyecto real
  const dibujo = document.querySelector('#hoja-plano'), pl = window.PLANOS && window.PLANOS.andenes;
  if (dibujo && pl) { const b = window.AV.limites(pl), g = (p, c) => `<polygon points="${p.map((q) => q.map((n) => n.toFixed(1)).join()).join(' ')}" fill="${c}"/>`; dibujo.setAttribute('viewBox', [b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0].map((n) => n.toFixed(1)).join(' ')); dibujo.innerHTML = pl.suelo.map((p) => g(p, '#cfcaea')).join('') + pl.parque.map((p) => g(p, '#7fbf2e')).join('') + Object.values(pl.lotes).map((p, i) => g(p, i === 14 ? '#b8ff4d' : '#403299').replace('/>', ' stroke="#cfcaea" stroke-width=".9"/>')).join(''); }

  let pedida = false; const cargar = () => {
    if (pedida) return; pedida = true; if (window.THREE) return empezar();
    const ya = document.querySelector('script[src="js/three.min.js"]'), s = ya || document.createElement('script'); s.addEventListener('load', empezar); s.addEventListener('error', () => document.documentElement.classList.add('sin-3d')); if (!ya) { s.src = 'js/three.min.js'; document.head.append(s); }
  };
  const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); cargar(); } }, { rootMargin: '900px 0px' }); Object.values(cajas).forEach((c) => c && io.observe(c));
})();
