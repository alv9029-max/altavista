// Maqueta 3D de un proyecto. Las formas salen de datos/planos.js y los estados de datos/lotes.js
window.crearVisor3D = function (caja, planos, lotes, alTocar, alMover = () => {}) {
  const T = window.THREE, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOR = { disponible: 0xb8ff4d, reservado: 0xff9ac8, vendido: 0x8278c4 };
  const ALTO = { disponible: 1.5, reservado: 1, vendido: 0.5 };
  const FONDO = 0xd9d5f0;

  const render = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  render.setPixelRatio(Math.min(devicePixelRatio, 2));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;
  render.shadowMap.autoUpdate = false;
  caja.prepend(render.domElement);
  render.domElement.setAttribute('aria-hidden', 'true');

  const escena = new T.Scene();
  escena.background = new T.Color(FONDO);
  escena.fog = new T.Fog(FONDO, 420, 1100);
  const camara = new T.PerspectiveCamera(32, 1, 1, 3000);
  const control = new T.OrbitControls(camara, render.domElement);
  Object.assign(control, { enableDamping: !quieto, dampingFactor: 0.09, maxPolarAngle: 1.42, minDistance: 32, screenSpacePanning: false, zoomSpeed: 0.8, enableZoom: matchMedia('(pointer: coarse)').matches });

  escena.add(new T.HemisphereLight(0xffffff, 0xb7aee6, 2.1));
  const sol = new T.DirectionalLight(0xffffff, 1.9);
  escena.add(sol, sol.target);

  // --- piezas planas
  const b = window.AV.limites(planos), medio = new T.Vector3((b.x0 + b.x1) / 2, 0, (b.y0 + b.y1) / 2);
  const radio = Math.hypot(b.x1 - b.x0, b.y1 - b.y0) / 2;
  const forma = (p) => new T.Shape(p.map(([x, y]) => new T.Vector2(x, -y)));
  const plana = (p, color, y) => {
    const m = new T.Mesh(new T.ShapeGeometry(forma(p)).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color, side: T.DoubleSide }));
    m.position.y = y; m.receiveShadow = true; escena.add(m); return m;
  };
  // El piso es del mismo color que la página y solo recibe la sombra de la maqueta
  const suelo = new T.Mesh(new T.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new T.ShadowMaterial({ color: 0x403299, opacity: 0.28 }));
  suelo.receiveShadow = true; suelo.position.y = -1.7; escena.add(suelo);
  const base = (p, color) => { const m = new T.Mesh(new T.ExtrudeGeometry(forma(p), { depth: 1.55, bevelEnabled: false }).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color })); m.position.y = -1.6; m.castShadow = true; escena.add(m); };
  planos.suelo.forEach((p) => base(p, 0xbdb4e6)); planos.pista.forEach((p) => base(p, 0x5b5390));
  planos.pista.forEach((p) => plana(p, 0x6b629f, -0.02));
  planos.suelo.forEach((p) => plana(p, 0xf6f4ff, 0));
  planos.parque.forEach((p) => plana(p, 0x6fae1f, 0.12));

  // Cerros en el horizonte
  const cerros = (r, alto, color, fase) => {
    const v = [], n = 72;
    const h = (i) => alto * (0.45 + 0.3 * Math.sin(i * 0.9 + fase) * Math.sin(i * 0.37 + fase) + (i % 2 ? 0.16 : 0));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = ((i + 1) / n) * Math.PI * 2, j = (i + 1) % n;
      const A = [Math.cos(a) * r, Math.sin(a) * r], B = [Math.cos(c) * r, Math.sin(c) * r];
      v.push(A[0], -1, A[1], B[0], -1, B[1], B[0], h(j), B[1], A[0], -1, A[1], B[0], h(j), B[1], A[0], h(i), A[1]);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ color, side: T.DoubleSide, fog: false }));
    m.position.set(medio.x, 0, medio.z); escena.add(m);
  };
  cerros(900, 210, 0xc3bce8, 1); cerros(760, 120, 0xa9a0dc, 4);

  // Árboles en las áreas verdes
  const dentro = window.AV.dentro;
  const arboles = [];
  planos.parque.forEach((p) => {
    const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
    let k = 0;
    for (let x = Math.min(...xs) + 1.8; x < Math.max(...xs); x += 3.9) for (let y = Math.min(...ys) + 1.8; y < Math.max(...ys); y += 3.9) {
      k++; const q = [x + Math.sin(k * 7.3), y + Math.cos(k * 5.1)];
      if ([[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].every(([i, j]) => dentro(p, q[0] + i, q[1] + j)) && k % 4) arboles.push([...q, 0.75 + 0.35 * Math.abs(Math.sin(k * 3.7))]);
    }
  });
  if (arboles.length) {
    const copa = new T.InstancedMesh(new T.IcosahedronGeometry(1.5, 1), new T.MeshLambertMaterial({ color: 0x4c8a14, flatShading: true }), arboles.length);
    const tronco = new T.InstancedMesh(new T.CylinderGeometry(0.18, 0.24, 1.8, 6), new T.MeshLambertMaterial({ color: 0x4a3f7c }), arboles.length);
    const o = new T.Object3D();
    arboles.forEach(([x, y, s], i) => { o.scale.setScalar(s); o.position.set(x, 2.7 * s, y); o.updateMatrix(); copa.setMatrixAt(i, o.matrix); o.position.y = 0.9 * s; o.updateMatrix(); tronco.setMatrixAt(i, o.matrix); });
    copa.castShadow = tronco.castShadow = true; escena.add(copa, tronco);
  }

  // --- rótulos
  const rotulos = {};
  const rotulo = (txt, color, fuente) => {
    const k = txt + color + fuente; if (rotulos[k]) return rotulos[k];
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = fuente;
    const an = Math.ceil(x.measureText(txt).width) + 16; c.width = an; c.height = 120;
    x.font = fuente; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, an / 2, 64);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    return (rotulos[k] = { t, r: an / 120 });
  };
  const cartel = (txt, color, fuente, alto) => {
    const { t, r } = rotulo(txt, color, fuente);
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false })); s.scale.set(alto * r, alto, 1); return s;
  };
  planos.calles.forEach(({ nombre, en, dir }) => {
    const { t, r } = rotulo(nombre, '#5546b5', '600 84px "Hanken Grotesk", sans-serif');
    const m = new T.Mesh(new T.PlaneGeometry(4.4 * r, 4.4).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    const d = dir[0] < 0 ? [-dir[0], -dir[1]] : dir;
    m.rotation.y = Math.atan2(-d[1], d[0]); m.position.set(en[0], 0.15, en[1]); escena.add(m);
  });

  // --- lotes
  const encoger = (p, d) => { // mueve cada lado hacia adentro para dejar una junta entre lotes
    let a = 0; p.forEach((q, i) => { const s = p[(i + 1) % p.length]; a += q[0] * s[1] - s[0] * q[1]; });
    const g = a > 0 ? 1 : -1;
    const lados = p.map((q, i) => { const s = p[(i + 1) % p.length], l = Math.hypot(s[0] - q[0], s[1] - q[1]), u = [(s[0] - q[0]) / l, (s[1] - q[1]) / l]; return { o: [q[0] - u[1] * d * g, q[1] + u[0] * d * g], u }; });
    return p.map((q, i) => { const A = lados[(i + p.length - 1) % p.length], B = lados[i], k = A.u[0] * B.u[1] - A.u[1] * B.u[0]; if (Math.abs(k) < 0.02) return B.o; const t = ((B.o[0] - A.o[0]) * B.u[1] - (B.o[1] - A.o[1]) * B.u[0]) / k; return [A.o[0] + A.u[0] * t, A.o[1] + A.u[1] * t]; });
  };
  const piezas = {}, mallas = [];
  let orden = 0;
  for (const id in planos.lotes) {
    const p = planos.lotes[id], c = window.AV.centro(p);
    const g = new T.ExtrudeGeometry(forma(encoger(p, 0.17)), { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2);
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: COLOR.vendido }));
    m.castShadow = m.receiveShadow = true; m.userData.id = id; escena.add(m); mallas.push(m);
    piezas[id] = { m, c, p, alto: quieto ? 1 : 0.05, meta: 1, espera: orden++ * 7, color: new T.Color() };
  }
  // La ola recorre el terreno a lo largo; los disponibles suben al final para que resalten
  (() => {
    const e = [...planos.suelo].flat(), A = 0.5 * Math.atan2(...e.reduce((s, [x, y]) => { x -= medio.x; y -= medio.z; return [s[0] + 2 * x * y, s[1] + x * x - y * y]; }, [0, 0]));
    const v = Object.values(piezas).map((z) => (z.c[0] - medio.x) * Math.cos(A) + (z.c[1] - medio.z) * Math.sin(A)), a = Math.min(...v), l = Math.max(...v) - a;
    Object.keys(piezas).forEach((id, i) => { piezas[id].espera = ((v[i] - a) / l) * 900 + (lotes[id].estado === 'disponible' ? 650 : 0); });
  })();

  // Letras de manzana acostadas en el piso; giran para leerse siempre de frente
  const lugares = window.AV.letras(planos), giratorias = [];
  for (const mz in lugares) {
    const { t, r } = rotulo(mz, '#403299', '800 104px "Mona Sans", sans-serif');
    const m = new T.Mesh(new T.PlaneGeometry(11 * r, 11).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.position.set(lugares[mz][0], 0.25, lugares[mz][1]); escena.add(m); giratorias.push(m);
  }

  // Lado que da a la calle: dentro del terreno, pero fuera de otros lotes y del parque
  const enSuelo = (x, y) => planos.suelo.some((p) => dentro(p, x, y)) && !planos.parque.some((p) => dentro(p, x, y)) && !Object.values(planos.lotes).some((p) => dentro(p, x, y));
  const frente = (id) => {
    const p = planos.lotes[id], c = window.AV.centro(p);
    const l = p.map((q, i) => { const s = p[(i + 1) % p.length], m = [(q[0] + s[0]) / 2, (q[1] + s[1]) / 2], d = Math.hypot(m[0] - c[0], m[1] - c[1]); const f = [m[0] + ((m[0] - c[0]) / d) * 2.2, m[1] + ((m[1] - c[1]) / d) * 2.2]; return { i, largo: Math.hypot(q[0] - s[0], q[1] - s[1]), calle: enSuelo(...f), m, c }; });
    return l.filter((e) => e.calle && e.largo > 4).sort((a, z) => a.largo - z.largo)[0] || l.sort((a, z) => a.largo - z.largo)[0];
  };

  // Casa de ejemplo: ocupa la parte delantera del lote, dos pisos y techo a dos aguas
  const casa = (id) => {
    const p = planos.lotes[id], { i } = frente(id), n = p.length, q = encoger(p, 0.35);
    const A = q[i], B = q[(i + 1) % n], C = q[(i + 2) % n], D = q[(i + n - 1) % n];
    const en = (o, h, m) => { const l = Math.hypot(h[0] - o[0], h[1] - o[1]), k = Math.min(m, l * 0.8) / l; return [o[0] + (h[0] - o[0]) * k, o[1] + (h[1] - o[1]) * k]; };
    const planta = [en(A, D, 2), en(B, C, 2), en(B, C, 11.5), en(A, D, 11.5)], g = new T.Group();
    const cuerpo = new T.Mesh(new T.ExtrudeGeometry(forma(planta), { depth: 5.4, bevelEnabled: false }).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffffff }));
    const med = (u, v, t = 0.5) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    const f = encoger(planta, -0.45), M = med(f[0], f[1]), N = med(f[3], f[2]), y0 = 5.3, y1 = 8;
    const P = (r, y) => [r[0], y, r[1]], cara = (...v) => { const s = []; for (let k = 1; k < v.length - 1; k++) s.push(...v[0], ...v[k], ...v[k + 1]); return s; };
    const tg = new T.BufferGeometry();
    tg.setAttribute('position', new T.Float32BufferAttribute([...cara(P(f[0], y0), P(M, y1), P(N, y1), P(f[3], y0)), ...cara(P(f[1], y0), P(f[2], y0), P(N, y1), P(M, y1)), ...cara(P(f[0], y0), P(f[1], y0), P(M, y1)), ...cara(P(f[3], y0), P(N, y1), P(f[2], y0))], 3));
    tg.computeVertexNormals();
    const techo = new T.Mesh(tg, new T.MeshLambertMaterial({ color: 0x403299, side: T.DoubleSide }));
    g.add(cuerpo, techo);
    // puerta y ventanas en la fachada
    const ux = planta[1][0] - planta[0][0], uy = planta[1][1] - planta[0][1], an = Math.hypot(ux, uy), hx = planta[0][0] - planta[3][0], hy = planta[0][1] - planta[3][1], hl = Math.hypot(hx, hy);
    const vano = (t, y, w, h, color) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ color, side: T.DoubleSide })); m.position.set(planta[0][0] + ux * t + (hx / hl) * 0.06, y, planta[0][1] + uy * t + (hy / hl) * 0.06); m.rotation.y = Math.atan2(-uy, ux); g.add(m); };
    vano(0.27, 1.05, Math.min(1.1, an * 0.2), 2.1, 0x403299);
    [[0.7, 1.5], [0.27, 4], [0.7, 4]].forEach(([t, y]) => vano(t, y, Math.min(1.7, an * 0.28), 1.3, 0x7a6fc4));
    g.userData.centro = window.AV.centro(planta);
    g.traverse((m) => { m.castShadow = true; m.receiveShadow = true; });
    return g;
  };
  const fijas = {}; // lotes que ya se venden con casa
  for (const id in lotes) if (lotes[id].nota === 'Casa') { fijas[id] = casa(id); escena.add(fijas[id]); }

  // --- estado
  let elegido = null, encima = null, filtro = null, muestra = null;
  const claro = new T.Color(0xe4e1f3);
  function pintar() {
    for (const id in piezas) {
      const z = piezas[id], e = lotes[id].estado, apagado = filtro && e !== filtro && id !== elegido;
      z.m.material.color.set(COLOR[e]);
      if (apagado) z.m.material.color.copy(claro);
      else if (elegido && id !== elegido) z.m.material.color.lerp(claro, 0.55); // el elegido destaca del resto
      if (id === encima && id !== elegido) z.m.material.color.lerp(new T.Color(0xffffff), 0.45);
      z.meta = apagado ? 0.3 : ALTO[e] + (id === elegido ? 1 : 0);
      const tinta = fijas[id] ? '#ffffff' : apagado ? '#a9a3cf' : '#1b1642';
      if (z.tinta !== tinta) {
        z.tinta = tinta; if (z.r) { escena.remove(z.r); z.r.material.dispose(); }
        z.r = cartel(String(window.AV.partes(id).n), tinta, '700 92px "Hanken Grotesk", sans-serif', 4.6); { const c = fijas[id]?.userData.centro || z.c; z.r.position.set(c[0], 3, c[1]); } if (fijas[id]) { z.r.material.depthTest = false; z.r.renderOrder = 2; } escena.add(z.r);
      }
    }
    activo = true; pedir();
  }

  // --- cámara
  const eje = (() => { let xx = 0, yy = 0, xy = 0; planos.suelo.flat().forEach(([x, y]) => { x -= medio.x; y -= medio.z; xx += x * x; yy += y * y; xy += x * y; }); return 0.5 * Math.atan2(2 * xy, xx - yy); })();
  const esquinas = [...planos.suelo, ...planos.parque].flat().map(([x, y]) => new T.Vector3(x, 0, y));
  const orbita = (o, d, az, el) => new T.Vector3(o.x + d * Math.cos(el) * Math.sin(az), o.y + d * Math.sin(el), o.z + d * Math.cos(el) * Math.cos(az));
  const prueba = new T.PerspectiveCamera();
  let margen = { a: 0.1, b: 0.1, l: 0.05, r: 0.05 }; // parte del lienzo tapada por textos: arriba, abajo, izquierda, derecha
  function general(plano) {
    const alto = camara.aspect < 1.05;
    // La fila larga de lotes cruza la pantalla a lo ancho; en el celular, a lo alto
    let az = plano ? 0 : -eje + (alto ? Math.PI / 2 - 0.16 : -0.36);
    az = Math.atan2(Math.sin(az), Math.cos(az)); if (Math.abs(az) > Math.PI / 2) az -= Math.PI * Math.sign(az);
    const el = plano ? Math.PI / 2 - 0.001 : alto ? 0.86 : 0.66, o = medio.clone();
    prueba.fov = camara.fov; prueba.aspect = camara.aspect; prueba.near = 1; prueba.far = 5000; prueba.updateProjectionMatrix();
    let d = 60;
    const X = [-1 + 2 * margen.l, 1 - 2 * margen.r], Y = [-1 + 2 * margen.b, 1 - 2 * margen.a];
    for (let k = 0; k < 60; k++) { // acerca hasta que todo el terreno entra justo en la zona libre
      prueba.position.copy(orbita(o, d, az, el)); prueba.lookAt(o); prueba.updateMatrixWorld();
      const q = esquinas.map((e) => e.clone().project(prueba)), xs = q.map((e) => e.x), ys = q.map((e) => e.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const s = Math.max((x1 - x0) / (X[1] - X[0]), (y1 - y0) / (Y[1] - Y[0]));
      const px = (x0 + x1) / 2 - (X[0] + X[1]) / 2, py = (y0 + y1) / 2 - (Y[0] + Y[1]) / 2, h = Math.tan((prueba.fov * Math.PI) / 360) * d;
      const der = new T.Vector3(Math.cos(az), 0, -Math.sin(az)), frn = new T.Vector3(-Math.sin(az), 0, -Math.cos(az));
      o.addScaledVector(der, px * h * prueba.aspect * 0.8).addScaledVector(frn, ((py * h) / Math.max(0.35, Math.sin(el))) * 0.8);
      d *= 1 + (s - 1) * 0.7;
    }
    return { o, d, az, el };
  }
  const actual = () => { const v = camara.position.clone().sub(control.target), d = v.length(); return { o: control.target.clone(), d, az: Math.atan2(v.x, v.z), el: Math.asin(T.MathUtils.clamp(v.y / d, -1, 1)) }; };
  const poner = (v) => { camara.position.copy(orbita(v.o, v.d, v.az, v.el)); control.target.copy(v.o); camara.lookAt(v.o); };
  let vuelo = null, arriba = false, vistaGeneral = true;
  function volar(meta, ms = 1100) {
    const de = actual(); let g = meta.az - de.az; g = Math.atan2(Math.sin(g), Math.cos(g));
    control.enabled = false;
    if (quieto || ms === 0) { poner(meta); control.enabled = true; control.update(); vuelo = null; pedir(); return; }
    vuelo = { de, meta, g, t0: performance.now(), ms }; pedir();
  }
  const soltar = () => { if (vuelo) { vuelo = null; control.enabled = true; } };
  function verTodo(ms) { vistaGeneral = true; alMover(false); control.maxDistance = 5000; const g = general(arriba); volar(g, ms); tope = g.d * 1.5; }
  let tope = 800;
  function verLote(id) {
    vistaGeneral = false;
    const { m, c } = frente(id), afuera = Math.atan2(m[0] - c[0], m[1] - c[1]), o = new T.Vector3(c[0], camara.aspect > 1.05 ? 5.5 : 1, c[1]), ancho = camara.aspect > 1.05;
    const meta = arriba ? { o, d: 95, az: 0, el: Math.PI / 2 - 0.001 } : { o, d: ancho ? 78 : 92, az: afuera + 0.42, el: 0.56 };
    if (ancho) { const der = new T.Vector3(Math.cos(meta.az), 0, -Math.sin(meta.az)); o.addScaledVector(der, 7); } // deja libre el lado de la ficha
    volar(meta);
  }

  // --- dibujo: solo cuando algo cambia
  let llego = false;
  let pedido = false, activo = true, inicio = 0;
  const pedir = () => { if (!pedido) { pedido = true; requestAnimationFrame(cuadro); } };
  const alGirar = [];
  function cuadro(t) {
    pedido = false; inicio ||= t; let sigue = false;
    if (vuelo) {
      const k = Math.min(1, (t - vuelo.t0) / vuelo.ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, { de, meta, g } = vuelo;
      poner({ o: de.o.clone().lerp(meta.o, e), d: de.d + (meta.d - de.d) * e, az: de.az + g * e, el: de.el + (meta.el - de.el) * e });
      if (k >= 1) { vuelo = null; control.enabled = true; control.maxDistance = tope; control.update(); } else sigue = true;
    } else if (control.update()) sigue = true;
    if (activo) {
      activo = false;
      for (const id in piezas) {
        const z = piezas[id];
        if (t - inicio < z.espera) { activo = true; continue; }
        const f = z.meta - z.alto; z.alto = quieto || Math.abs(f) < 0.004 ? z.meta : z.alto + f * 0.16; if (z.alto !== z.meta) activo = true;
      }
      if (activo) sigue = true;
      render.shadowMap.needsUpdate = true;
    }
    const lejos = camara.position.distanceTo(control.target), k = T.MathUtils.clamp(lejos / 170, 0.5, 1), giro = actual().az;
    for (const id in piezas) { // de cerca los números se achican para no tapar el lote
      const z = piezas[id], i = z.r.material.map.image; z.m.scale.y = z.alto;
      z.r.scale.set((4.6 * k * i.width) / i.height, 4.6 * k, 1); z.r.visible = id !== muestraId; z.r.position.y = z.alto + (fijas[id] ? 6.6 : 0.4 + 1.6 * k);
    }
    giratorias.forEach((m) => { m.rotation.y = giro; });
    if (muestra) { // la casa crece desde el piso, con un leve rebote
      const k = quieto ? 1 : Math.min(1, (t - (muestra.userData.t0 ||= t)) / 620), r = 1 + 1.9 * Math.pow(k - 1, 3) + 0.9 * Math.pow(k - 1, 2);
      muestra.scale.y = Math.max(0.01, r); muestra.position.y = piezas[muestraId].alto; if (k < 1) { sigue = true; render.shadowMap.needsUpdate = true; }
    }
    for (const id in fijas) fijas[id].position.y = piezas[id].alto;
    render.render(escena, camara);
    alGirar.forEach((f) => f(giro));
    if (sigue) pedir();
  }
  control.addEventListener('change', pedir);
  control.addEventListener('start', () => { vistaGeneral = false; alMover(true); });

  let muestraId = null;
  function ponerCasa(id) { if (muestra) { escena.remove(muestra); muestra = null; } muestraId = null; if (id && !fijas[id]) { muestra = casa(id); muestraId = id; escena.add(muestra); } activo = true; pedir(); }

  // --- toques: un toque elige, arrastrar gira
  const rayo = new T.Raycaster(), tela = render.domElement; let abajo = null;
  const bajo = (e) => { const r = tela.getBoundingClientRect(); rayo.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camara); return rayo.intersectObjects(mallas, false)[0]?.object.userData.id || null; };
  tela.addEventListener('pointerdown', (e) => { soltar(); abajo = e.isPrimary ? [e.clientX, e.clientY] : null; if (e.pointerType === 'mouse') control.enableZoom = true; }, true);
  tela.addEventListener('pointerup', (e) => { if (abajo && Math.hypot(e.clientX - abajo[0], e.clientY - abajo[1]) < 7) { const id = bajo(e); if (id) alTocar(id); } abajo = null; });
  tela.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || e.buttons) return; const id = bajo(e); if (id !== encima) { encima = id; tela.style.cursor = id ? 'pointer' : 'grab'; pintar(); } });
  // La rueda mueve la página hasta que se hace clic en la maqueta; al salir, vuelve a mover la página
  tela.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { control.enableZoom = false; if (encima) { encima = null; pintar(); } } });

  function medir() {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    render.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
    if (!llego && elegido) { llego = true; const id = elegido; verTodo(0); verLote(id); return; } // enlace directo a un lote
    if (!llego && !quieto) { // primera vez: la cámara baja desde lo alto hasta la vista general
      llego = true; verTodo(0); const g = actual(); poner({ o: g.o, d: g.d * 1.45, az: g.az + 0.75, el: Math.min(1.35, g.el + 0.62) }); vistaGeneral = true; volar(g, 2300); return;
    }
    if (vistaGeneral && !vuelo) verTodo(0); else pedir();
  }
  sol.position.set(medio.x - radio * 0.7, radio * 1.3, medio.z + radio * 0.5); sol.target.position.copy(medio);
  Object.assign(sol.shadow.camera, { left: -radio * 1.1, right: radio * 1.1, top: radio * 1.1, bottom: -radio * 1.1, near: 1, far: radio * 4 });
  sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0006; sol.shadow.normalBias = 0.05; sol.shadow.camera.updateProjectionMatrix(); sol.castShadow = true;
  pintar();
  new ResizeObserver(medir).observe(caja);
  tela.addEventListener('webglcontextrestored', () => { activo = true; pedir(); });

  return {
    elegir(id, conVuelo = true) { elegido = id; if (id !== muestraId) ponerCasa(null); pintar(); if (id && conVuelo) verLote(id); },
    filtrar(e) { filtro = e; pintar(); },
    casa: ponerCasa,
    margen(m) { margen = m; if (vistaGeneral && llego) verTodo(0); },
    vista(desdeArriba) { arriba = desdeArriba; control.enableRotate = !arriba; control.maxPolarAngle = arriba ? 0.002 : 1.42; control.screenSpacePanning = arriba; control.mouseButtons.LEFT = arriba ? 2 : 0; control.touches.ONE = arriba ? 1 : 0; if (elegido) verLote(elegido); else verTodo(); },
    zoom(k) { vistaGeneral = false; alMover(true); const a = actual(); a.d = T.MathUtils.clamp(a.d * k, control.minDistance, tope); volar(a, 260); },
    todo() { verTodo(); },
    alGirar: (f) => alGirar.push(f),
    donde(id) { const v = new T.Vector3(piezas[id].c[0], piezas[id].alto, piezas[id].c[1]).project(camara), r = tela.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height]; },
  };
};
