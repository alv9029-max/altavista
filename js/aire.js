// Fotos de dron que envuelven al visitante, con los lugares cercanos marcados.
// Cada punto es [giro, altura] en grados, medido desde el centro de la foto. Las distancias son en línea recta desde el proyecto.
(() => {
  const AIRE = {
    buenaventura: {
      nombre: 'Buenaventura', foto: 'img/aire-buenaventura.webp', celular: 'img/aire-buenaventura-celular.webp', giro: 360, alto: 45, bajo: -70, pin: [-12.5, -33.9], vista: [6, -15],
      alt: 'Vista aérea de Buenaventura: su calle sale de la carretera y alrededor hay campos sembrados y cerros',
      lugares: [['Feria de Inquilpata', '1 km', 178.9, -14.8], ['Colegio N.º 50130', '700 m', -149.3, -19.9], ['Jardín N.º 307', '600 m', -153.3, -27], ['Posta de Conchacalla', '1.2 km', -84.4, -7.6], ['Colegio y posta de Compone', '1.4 km', -10.9, -6.6], ['Izcuchaca', '7 km', 136.7, -2.4], ['Carretera a Abancay', '', -92.6, -41.7]],
    },
    'sol-naciente': { // misma foto que Buenaventura: están a unos 350 m
      nombre: 'Sol Naciente', foto: 'img/aire-buenaventura.webp', celular: 'img/aire-buenaventura-celular.webp', giro: 360, alto: 45, bajo: -70, pin: [30.1, -26.8], vista: [24, -13],
      alt: 'Vista aérea de Sol Naciente: su calle con la transversal, entre campos verdes y cerros',
      lugares: [['Feria de Inquilpata', '1.1 km', 178.9, -14.8], ['Colegio N.º 50130', '900 m', -149.3, -19.9], ['Jardín N.º 307', '750 m', -153.3, -27], ['Posta de Conchacalla', '1.6 km', -84.4, -7.6], ['Colegio y posta de Compone', '1.4 km', -10.9, -6.6], ['Izcuchaca', '7 km', 136.7, -2.4], ['Carretera a Abancay', '', -92.6, -41.7]],
    },
    andenes: {
      nombre: 'Andenes', foto: 'img/aire-andenes.webp', celular: 'img/aire-andenes-celular.webp', giro: 252, alto: 46.5, bajo: -49.9, pin: [0, -33.5], vista: [14, -13],
      alt: 'Vista aérea de Andenes: sus dos calles junto al canal, entre campos sembrados y con los cerros al fondo',
      lugares: [['Colegio de Rahuanqui', '2.7 km', 32, -0.8], ['Colegio y posta de Huarocondo', '4.3 km', 68.7, -0.3], ['Andenes de Zurite', '3.5 km', -3, 0.6], ['Colegio y posta de Zurite', '4.8 km', -29.1, -0.1], ['Colegio de Tambo Real', '4.1 km', -65.3, 0]],
    },
  };
  const seccion = document.querySelector('.aire'); if (!seccion) return;
  const enPortada = !!seccion.dataset.aire, clave = seccion.dataset.aire || (window.LOTES?.proyectos[new URLSearchParams(location.search).get('p')] ? new URLSearchParams(location.search).get('p') : 'buenaventura');
  if (!AIRE[clave]) { seccion.remove(); return; }
  const marco = seccion.querySelector('.aire-marco'), pie = seccion.querySelector('.aire-pie'), texto = pie.querySelector('p'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, G = Math.PI / 180;
  const el = (t, c, h = '') => { const e = document.createElement(t); e.className = c; e.innerHTML = h; return e; };
  const foto = el('img', ''), capa = el('div', 'aire-capa'), cerca = el('div', 'aire-cerca'), botones = el('div', 'aire-cual');
  marco.append(foto, capa); pie.append(cerca);
  let d, visor = null, puntos = [];

  if (enPortada) {
    botones.setAttribute('role', 'group'); botones.setAttribute('aria-label', 'Elegir la vista');
    Object.keys(AIRE).forEach((k) => { const b = el('button', '', AIRE[k].nombre); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => { if (AIRE[k] !== d) poner(k); }); botones.append(b); });
    texto.before(botones);
  }

  function poner(k) {
    d = AIRE[k]; visor?.apagar(); capa.hidden = true;
    botones.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k));
    texto.textContent = `${d.nombre} y sus alrededores. La foto es de dron, del 26 de diciembre de 2026.`;
    const pin = el(enPortada ? 'a' : 'span', 'aire-pin', d.nombre); if (enPortada) pin.href = 'proyecto.html?p=' + k;
    puntos = [{ e: pin, a: d.pin[0], b: d.pin[1] }];
    Object.entries(AIRE).forEach(([o, q]) => { if (q === d || q.foto !== d.foto) return; const e = el('a', 'aire-pin', q.nombre); e.href = 'proyecto.html?p=' + o; puntos.push({ e, a: q.pin[0], b: q.pin[1] }); });
    const lista = el('ul', '');
    d.lugares.forEach(([n, km, a, b]) => {
      const e = el('div', 'aire-lugar', `<b>${n}</b>${km ? `<span>a ${km}</span>` : ''}`); e.setAttribute('aria-hidden', 'true');
      const p = { e, a, b }; puntos.push(p);
      const li = el('li', ''), bt = el('button', '', `${n}${km ? ` <span>a ${km}</span>` : ''}`); bt.type = 'button'; bt.disabled = true;
      bt.addEventListener('click', () => { puntos.forEach((q) => q.e.classList.toggle('activa', q === p)); marco.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'nearest' }); visor?.ir(a, b); });
      li.append(bt); lista.append(li);
    });
    capa.replaceChildren(...puntos.map((p) => p.e));
    cerca.replaceChildren(el('h3', '', 'Qué hay cerca'), lista, el('p', '', 'Distancias aproximadas en línea recta.'));
    foto.alt = d.alt; foto.removeAttribute('aria-hidden');
    foto.src = matchMedia('(max-width:640px)').matches ? d.celular : d.foto;
  }

  function crearVisor() {
    const tela = document.createElement('canvas'), gl = tela.getContext('webgl2', { antialias: false }); if (!gl) return null;
    const parte = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, parte(gl.VERTEX_SHADER, '#version 300 es\nout vec2 p;void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
    gl.attachShader(pr, parte(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 p;out vec4 c;uniform sampler2D f;uniform vec2 v,t;uniform vec3 m;
void main(){vec3 r=vec3(p*t,1.);float s=sin(v.y),k=cos(v.y);r=vec3(r.x,r.y*k+s,k-r.y*s);
float a=(v.x+atan(r.x,r.z))/m.x+.5,b=degrees(atan(r.y,length(r.xz)));c=textureLod(f,vec2(a,(m.y-b)/(m.y-m.z)),0.);}`));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    const u = (n) => gl.getUniformLocation(pr, n), uv = u('v'), ut = u('t'), um = u('m');
    let x = 0, y = 0, tx = 1, ty = 1, vf = 26, W = 1, H = 1, listo = false, visible = false, pedido = false, suelta = quieto, antes = 0, vx = 0, rumbo = 1, vuelo = null;
    const vuelta = (a) => ((a + 540) % 360 + 360) % 360 - 180, pedir = () => { if (!pedido && visible && listo) { pedido = true; requestAnimationFrame(pintar); } };
    const medir = () => {
      const r = Math.min(devicePixelRatio || 1, 2); W = marco.clientWidth; H = marco.clientHeight; if (!W || !H) return;
      tela.width = W * r; tela.height = H * r; const q = W / H; tx = Math.tan((q > 1 ? Math.min(88, 52 * q) : 52) * G / 2); ty = tx / q; vf = Math.atan(ty) / G; acomodar(); pedir();
    };
    // Si dos carteles se pisan, el segundo sube con un poste más largo
    function acomodar() {
      if (!listo) return; const k = (H / 2 / ty) * G, puestos = [];
      puntos.forEach((p) => {
        const w = p.e.offsetWidth, h = p.e.offsetHeight; let poste = 18;
        for (let i = 0; i < 40; i++) {
          const base = -p.b * k - poste; if (!puestos.some((o) => Math.abs(vuelta(o.a - p.a)) * k < (o.w + w) / 2 + 8 && base - h < o.base + 6 && base > o.base - o.h - 6)) break; poste += 8;
        }
        p.e.style.setProperty('--poste', poste + 'px'); puestos.push({ a: p.a, w, h, base: -p.b * k - poste }); p.w = w;
      });
    }
    function limitar() {
      y = Math.min(d.alto - vf - 1, Math.max(d.bajo + vf + 1, y)); if (d.giro === 360) return;
      const s = Math.sin(y * G), k = Math.cos(y * G), borde = Math.max(Math.atan2(tx, k - ty * s), Math.atan2(tx, k + ty * s)) / G, tope = Math.max(0, d.giro / 2 - borde - 0.5);
      if (Math.abs(x) >= tope) { rumbo = x > 0 ? -1 : 1; vx = 0; x = Math.max(-tope, Math.min(tope, x)); }
    }
    function pintar(t) {
      pedido = false; const dt = Math.min(50, t - antes || 16); antes = t;
      if (vuelo) { vuelo.t += dt; const q = Math.min(1, vuelo.t / 1100), e = q < 0.5 ? 4 * q ** 3 : 1 - (2 - 2 * q) ** 3 / 2; x = vuelo.x + vuelo.dx * e; y = vuelo.y + vuelo.dy * e; if (q === 1) vuelo = null; }
      else if (!suelta) x += dt * 0.0022 * rumbo; else if (Math.abs(vx) > 0.004 && x0 === null) { x += vx * dt; vx *= Math.pow(0.995, dt); }
      limitar();
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(uv, x * G, y * G); gl.uniform2f(ut, tx, ty); gl.uniform3f(um, d.giro * G, d.alto, d.bajo); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const se = Math.sin(y * G), ce = Math.cos(y * G);
      puntos.forEach((p) => {
        const a = (p.a - x) * G, b = p.b * G, X = Math.cos(b) * Math.sin(a), z0 = Math.cos(b) * Math.cos(a), Y = Math.sin(b) * ce - z0 * se, Z = Math.sin(b) * se + z0 * ce, px = (X / Z / tx + 1) * W / 2, py = (1 - Y / Z / ty) * H / 2;
        const fuera = Z < 0.2 || px < -p.w / 2 || px > W + p.w / 2 || py < 0 || py > H + 60; p.e.style.visibility = fuera ? 'hidden' : ''; if (!fuera) p.e.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%) translateY(calc(var(--poste)*-1))`;
      });
      if (vuelo || !suelta || (Math.abs(vx) > 0.004 && x0 === null)) pedir();
    }
    let x0 = null, y0 = 0, t0 = 0;
    tela.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; vx = 0; vuelo = null; suelta = true; tela.setPointerCapture(e.pointerId); });
    tela.addEventListener('pointermove', (e) => { if (x0 === null) return; const k = (Math.atan(ty) * 2) / G / H, dx = (x0 - e.clientX) * k; x += dx; y += (e.clientY - y0) * k; vx = quieto ? 0 : vx * 0.6 + (dx / Math.max(1, e.timeStamp - t0)) * 0.4; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; pedir(); });
    ['pointerup', 'pointercancel'].forEach((t) => tela.addEventListener(t, (e) => { if (e.timeStamp - t0 > 90) vx = 0; x0 = null; pedir(); }));
    tela.tabIndex = 0; tela.setAttribute('role', 'img');
    tela.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (!m) return; e.preventDefault(); suelta = true; vuelo = null; vx = 0; x += m[0]; y += m[1]; pedir(); });
    capa.addEventListener('focusin', () => { suelta = true; });
    const apagar = () => { listo = false; tela.hidden = true; capa.hidden = true; };
    tela.addEventListener('webglcontextlost', () => { apagar(); foto.removeAttribute('aria-hidden'); });
    marco.insertBefore(tela, capa); tela.hidden = true;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; antes = 0; pedir(); }).observe(marco);
    new ResizeObserver(medir).observe(marco); document.fonts?.ready.then(() => { acomodar(); pedir(); });
    return {
      apagar,
      cargar() {
        if (Math.max(foto.naturalWidth, foto.naturalHeight) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto); } catch { return; } // abierta como archivo suelto, queda la foto fija
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, d.giro === 360 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        [x, y] = d.vista; if (marco.clientWidth < marco.clientHeight) x = d.pin[0] + 4; vuelo = null; vx = 0; rumbo = 1; listo = true; tela.hidden = capa.hidden = false; foto.setAttribute('aria-hidden', 'true');
        tela.setAttribute('aria-label', d.alt + '. Usa las flechas del teclado para girar.'); texto.textContent = `Arrastra la foto para mirar alrededor de ${d.nombre}. La tomamos con dron el 26 de diciembre de 2026.`;
        cerca.querySelectorAll('button').forEach((b) => { b.disabled = false; }); medir();
      },
      ir(a, b) { suelta = true; vx = 0; const dx = d.giro === 360 ? vuelta(a - x) : a - x, dy = b - 4 - y; if (quieto) { x += dx; y += dy; } else vuelo = { t: 0, x, y, dx, dy }; pedir(); },
    };
  }
  foto.addEventListener('load', () => { visor ||= crearVisor(); visor?.cargar(); });
  // La foto pesa: se pide recién al acercarse
  const io = new IntersectionObserver((e) => { if (!e.some((q) => q.isIntersecting)) return; io.disconnect(); poner(clave); }, { rootMargin: '700px 0px' });
  io.observe(marco);
})();
