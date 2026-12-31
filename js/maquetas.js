// Maquetas de la portada: el mismo plano y los mismos estados que las páginas de cada proyecto.
// Un solo lienzo 3D dibuja los tres terrenos; giran apenas mientras la página avanza.
(() => {
  const cajas = [...document.querySelectorAll('[data-maqueta]')];
  if (!cajas.length || !window.LOTES || !window.PLANOS) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOR = { disponible: 0xb8ff4d, reservado: 0xff9ac8, vendido: 0x6358b3 }, ALTO = { disponible: 4.2, reservado: 1.9, vendido: 0.9 };
  const angosto = () => innerWidth <= 900;

  // Sin 3D: el mismo terreno, dibujado plano
  function dibujoPlano(caja) {
    const k = caja.dataset.maqueta, pl = window.PLANOS[k], lt = window.LOTES.proyectos[k].lotes, t = caja.querySelector('canvas'), x = t.getContext('2d');
    const r = Math.min(devicePixelRatio, 2), w = (t.width = caja.clientWidth * r), h = (t.height = caja.clientHeight * r), pts = pl.suelo.flat();
    let xx = 0, yy = 0, xy = 0; const b = window.AV.limites(pl), mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    pts.forEach(([i, j]) => { i -= mx; j -= my; xx += i * i; yy += j * j; xy += i * j; });
    const a = -0.5 * Math.atan2(2 * xy, xx - yy) + (angosto() ? Math.PI / 2 : 0), g = ([i, j]) => { i -= mx; j -= my; return [i * Math.cos(a) - j * Math.sin(a), i * Math.sin(a) + j * Math.cos(a)]; };
    const q = pts.map(g), an = Math.max(...q.map((p) => Math.abs(p[0]))) * 2, al = Math.max(...q.map((p) => Math.abs(p[1]))) * 2, s = Math.min((w * 0.86) / an, (h * 0.5) / al);
    const poli = (p, c) => { x.beginPath(); p.map(g).forEach(([i, j]) => x.lineTo(w / 2 + i * s, h / 2 + j * s)); x.closePath(); x.fillStyle = c; x.fill(); x.strokeStyle = '#3a3180'; x.lineWidth = s * 0.35; x.stroke(); };
    pl.suelo.forEach((p) => poli(p, '#3a3180')); pl.parque.forEach((p) => poli(p, '#5c9a1c'));
    for (const id in pl.lotes) poli(pl.lotes[id], '#' + COLOR[lt[id].estado].toString(16));
    caja.classList.add('lista');
  }

  function empezar() {
    const T = window.THREE; let render;
    try { render = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); } catch { cajas.forEach(dibujoPlano); return; }
    render.setClearColor(0, 0); render.shadowMap.enabled = true; render.shadowMap.type = T.PCFShadowMap; render.shadowMap.autoUpdate = false;
    render.setPixelRatio(1); render.setScissorTest(true);

    const forma = (p) => new T.Shape(p.map(([x, y]) => new T.Vector2(x, -y)));
    const encoger = (p, d) => { // mueve cada lado hacia adentro para dejar una junta entre lotes
      let a = 0; p.forEach((q, i) => { const s = p[(i + 1) % p.length]; a += q[0] * s[1] - s[0] * q[1]; });
      const g = a > 0 ? 1 : -1;
      const lados = p.map((q, i) => { const s = p[(i + 1) % p.length], l = Math.hypot(s[0] - q[0], s[1] - q[1]), u = [(s[0] - q[0]) / l, (s[1] - q[1]) / l]; return { o: [q[0] - u[1] * d * g, q[1] + u[0] * d * g], u }; });
      return p.map((q, i) => { const A = lados[(i + p.length - 1) % p.length], B = lados[i], k = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if (Math.abs(k) < 0.02) return B.o; const t = ((B.o[0] - A.o[0]) * B.u[1] - (B.o[1] - A.o[1]) * B.u[0]) / k; return [A.o[0] + A.u[0] * t, A.o[1] + A.u[1] * t]; });
    };

    const maquetas = cajas.map((caja) => {
      const pl = window.PLANOS[caja.dataset.maqueta], lotes = window.LOTES.proyectos[caja.dataset.maqueta].lotes, escena = new T.Scene();
      const b = window.AV.limites(pl), medio = new T.Vector3((b.x0 + b.x1) / 2, 0, (b.y0 + b.y1) / 2), radio = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2;
      const bloque = (p, alto, y, color) => { const m = new T.Mesh(new T.ExtrudeGeometry(forma(p), { depth: alto, bevelEnabled: false }).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color })); m.position.y = y; m.castShadow = m.receiveShadow = true; escena.add(m); return m; };
      const piso = new T.Mesh(new T.PlaneGeometry(radio * 6, radio * 6).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: 0x000000, opacity: 0.38 }));
      piso.position.set(medio.x, -3.1, medio.z); piso.receiveShadow = true; escena.add(piso);
      pl.suelo.forEach((p) => bloque(p, 3, -3, 0x453b94));
      pl.parque.forEach((p) => bloque(p, 0.35, 0, 0x4f8a17));

      // árboles de las áreas verdes
      const arboles = [];
      pl.parque.forEach((p) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); let k = 0;
        for (let x = Math.min(...xs) + 2; x < Math.max(...xs); x += 4.4) for (let y = Math.min(...ys) + 2; y < Math.max(...ys); y += 4.4) { k++; const q = [x + Math.sin(k * 7.3), y + Math.cos(k * 5.1)]; if (k % 4 && window.AV.dentro(p, q[0] + 1, q[1]) && window.AV.dentro(p, q[0] - 1, q[1] + 1)) arboles.push([...q, 0.8 + 0.4 * Math.abs(Math.sin(k * 3.7))]); } });
      if (arboles.length) { const c = new T.InstancedMesh(new T.IcosahedronGeometry(1.7, 1), new T.MeshLambertMaterial({ color: 0x6fae1f }), arboles.length), o = new T.Object3D(); arboles.forEach(([x, y, s], i) => { o.scale.setScalar(s); o.position.set(x, 2 * s, y); o.updateMatrix(); c.setMatrixAt(i, o.matrix); }); c.castShadow = true; escena.add(c); }

      let xx = 0, yy = 0, xy = 0; const esq = pl.suelo.flat(); esq.forEach(([x, y]) => { x -= medio.x; y -= medio.z; xx += x * x; yy += y * y; xy += x * y; });
      const eje = 0.5 * Math.atan2(2 * xy, xx - yy), ids = Object.keys(pl.lotes);
      const piezas = ids.map((id) => { const p = pl.lotes[id], c = window.AV.centro(p), e = lotes[id].estado, m = bloque(encoger(p, 0.32), 1, 0, COLOR[e]); m.scale.y = 0.02; return { m, alto: ALTO[e], libre: e === 'disponible', a: (c[0] - medio.x) * Math.cos(eje) + (c[1] - medio.z) * Math.sin(eje) }; });
      const min = Math.min(...piezas.map((z) => z.a)), max = Math.max(...piezas.map((z) => z.a)); piezas.forEach((z) => { z.t = ((z.a - min) / (max - min)) * 800 + (z.libre ? 600 : 0); });

      escena.add(new T.HemisphereLight(0xffffff, 0x6d62c9, 1.75));
      const sol = new T.DirectionalLight(0xfff3df, 2.5); sol.castShadow = true; sol.target.position.copy(medio); escena.add(sol, sol.target);
      Object.assign(sol.shadow.camera, { left: -radio * 1.1, right: radio * 1.1, top: radio * 1.1, bottom: -radio * 1.1, near: 1, far: radio * 5 }); sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.08;
      return { caja, tela: caja.querySelector('canvas'), escena, medio, radio, eje, sol, piezas, esq: esq.map(([x, y]) => new T.Vector3(x, 0, y)), cam: new T.PerspectiveCamera(26, 1, 1, 6000), p: 0.5, meta: 0.5, visible: false, t0: 0, lista: quieto };
    });

    const orbita = (o, d, az, el) => new T.Vector3(o.x + d * Math.cos(el) * Math.sin(az), o.y + d * Math.sin(el), o.z + d * Math.cos(el) * Math.cos(az));
    function encuadrar(m) { // acerca la cámara hasta que el terreno entra justo en la zona libre de textos
      const r = Math.min(devicePixelRatio || 1, angosto() ? 2 : 1.75); m.w = Math.round(m.caja.clientWidth * r); m.h = Math.round(m.caja.clientHeight * r); if (!m.w || !m.h) return;
      m.tela.width = m.w; m.tela.height = m.h; m.cam.aspect = m.w / m.h; m.cam.updateProjectionMatrix();
      const alto = m.cam.aspect < 1.05; let az = -m.eje + (alto ? Math.PI / 2 - 0.2 : -0.3); az = Math.atan2(Math.sin(az), Math.cos(az)); if (Math.abs(az) > Math.PI / 2) az -= Math.PI * Math.sign(az);
      const el = alto ? 0.82 : 0.78, o = m.medio.clone(), X = alto ? [-0.86, 0.86] : [-0.9, 0.9], Y = [-0.84, 0.8]; let d = m.radio * 4;
      for (let k = 0; k < 60; k++) {
        m.cam.position.copy(orbita(o, d, az, el)); m.cam.lookAt(o); m.cam.updateMatrixWorld();
        const q = m.esq.map((e) => e.clone().project(m.cam)), xs = q.map((e) => e.x), ys = q.map((e) => e.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        const s = Math.max((x1 - x0) / (X[1] - X[0]), (y1 - y0) / (Y[1] - Y[0])), px = (x0 + x1) / 2 - (X[0] + X[1]) / 2, py = (y0 + y1) / 2 - (Y[0] + Y[1]) / 2, h = Math.tan((m.cam.fov * Math.PI) / 360) * d;
        o.addScaledVector(new T.Vector3(Math.cos(az), 0, -Math.sin(az)), px * h * m.cam.aspect * 0.8).addScaledVector(new T.Vector3(-Math.sin(az), 0, -Math.cos(az)), ((py * h) / Math.sin(el)) * 0.8); d *= 1 + (s - 1) * 0.7;
      }
      m.v = { o, d, az, el };
      const luz = az - 0.95; m.sol.position.set(m.medio.x + Math.sin(luz) * m.radio * 1.5, m.radio * 1.35, m.medio.z + Math.cos(luz) * m.radio * 1.5); m.sol.shadow.camera.updateProjectionMatrix(); m.sombra = true;
    }
    function tamano() { maquetas.forEach(encuadrar); render.setSize(Math.max(...maquetas.map((m) => m.w || 1)), Math.max(...maquetas.map((m) => m.h || 1)), false); mirar(); }

    let pedido = false; const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(cuadro); } };
    function mirar() { maquetas.forEach((m) => { const r = m.caja.getBoundingClientRect(); m.visible = r.bottom > -40 && r.top < innerHeight + 40 && r.right > -40 && r.left < innerWidth + 40; m.meta = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))); m.dentro = r.top < innerHeight * 0.68 && r.left < innerWidth * 0.86; m.nueva = m.nueva || m.visible; }); pedir(); }
    function cuadro(t) {
      pedido = false; let sigue = false;
      maquetas.forEach((m) => {
        if (!m.visible || !m.v) return;
        if (m.dentro && !m.t0) m.t0 = t;
        if (!m.lista && m.t0) { let falta = false; m.piezas.forEach((z) => { const k = Math.min(1, Math.max(0, (t - m.t0 - z.t) / 900)), e = 1 - Math.pow(1 - k, 4); z.m.scale.y = Math.max(0.02, z.alto * e); if (k < 1) falta = true; }); m.lista = !falta; m.sombra = true; sigue = sigue || falta; }
        else if (m.lista && !m.puesta) { m.puesta = true; m.piezas.forEach((z) => { z.m.scale.y = z.alto; }); m.sombra = true; }
        const f = (quieto ? 0.5 : m.meta) - m.p; m.p += Math.abs(f) < 0.0004 ? f : f * 0.11; if (Math.abs(f) >= 0.0004) sigue = true;
        const { o, d, az, el } = m.v, g = m.p - 0.5;
        m.cam.position.copy(orbita(o, d * (1.03 + Math.abs(g) * 0.12), az + g * 0.62, el - g * 0.16)); m.cam.lookAt(o);
        if (m.sombra) { render.shadowMap.needsUpdate = true; m.sombra = false; }
        const y = render.domElement.height - m.h; render.setViewport(0, y, m.w, m.h); render.setScissor(0, y, m.w, m.h); render.clear(); render.render(m.escena, m.cam);
        const x = m.tela.getContext('2d'); x.clearRect(0, 0, m.w, m.h); x.drawImage(render.domElement, 0, 0, m.w, m.h, 0, 0, m.w, m.h); m.caja.classList.add('lista');
      });
      if (sigue) pedir();
    }
    addEventListener('scroll', mirar, { passive: true, capture: true }); // también al deslizar las tarjetas
    let ancho = 0; new ResizeObserver(() => { const n = cajas.map((c) => c.clientWidth + 'x' + c.clientHeight).join(); if (n !== ancho) { ancho = n; tamano(); } }).observe(cajas[0]);
    render.domElement.addEventListener('webglcontextrestored', tamano);
  }

  // La librería 3D pesa: se pide recién cuando el visitante se acerca a los proyectos
  let pedida = false;
  const cargar = () => { if (pedida) return; pedida = true; if (window.THREE) return empezar(); const s = document.createElement('script'); s.src = 'js/three.min.js'; s.onload = empezar; s.onerror = () => cajas.forEach(dibujoPlano); document.head.append(s); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); cargar(); } }, { rootMargin: '900px 0px' }); cajas.forEach((c) => io.observe(c)); } else cargar();
})();
