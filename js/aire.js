// Fotos de dron. "360" se mira arrastrando en todas direcciones; "ancho" se recorre de lado a lado.
(() => {
  const AIRE = {
    buenaventura: { foto: 'img/aire-buenaventura.webp', celular: 'img/aire-buenaventura-celular.webp', nombre: 'Buenaventura', pin: [-12.5, -33.9], vista: [-7, -15], alt: 'Vista aérea de Buenaventura: su calle sale de la carretera y alrededor hay campos sembrados y cerros', texto: 'Arrastra la foto para mirar alrededor de Buenaventura. La tomamos con dron el 26 de diciembre de 2026.' },
    andenes: { ancha: true, foto: 'img/aire-andenes.webp', celular: 'img/aire-andenes-celular.webp', nombre: 'Andenes', pin: [50, 83], alt: 'Vista aérea de Andenes: sus dos calles junto al canal, entre campos sembrados y con los cerros al fondo', texto: 'Desliza la foto para recorrer los alrededores de Andenes. La tomamos con dron el 26 de diciembre de 2026.' },
  };
  const seccion = document.querySelector('.aire'); if (!seccion) return;
  const clave = seccion.dataset.aire || (window.LOTES?.proyectos[new URLSearchParams(location.search).get('p')] ? new URLSearchParams(location.search).get('p') : 'buenaventura'), d = AIRE[clave];
  if (!d) { seccion.remove(); return; }
  const marco = seccion.querySelector('.aire-marco'), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, enPortada = !!seccion.dataset.aire;
  seccion.querySelector('.aire-pie p').textContent = d.ancha ? d.texto : d.texto.replace('Arrastra la foto para mirar alrededor de Buenaventura', 'Buenaventura y sus alrededores'); // si no hay visor, no se pide arrastrar
  marco.classList.add(d.ancha ? 'es-ancha' : 'es-360');
  marco.innerHTML = `<div class="aire-tira"><picture><source media="(max-width:640px)" srcset="${d.celular}"><img alt="${d.alt}"></picture>${enPortada ? `<a class="aire-pin" href="proyecto.html?p=${clave}">${d.nombre}</a>` : `<span class="aire-pin">${d.nombre}</span>`}</div>`;
  const tira = marco.firstChild, foto = tira.querySelector('img'), pin = tira.querySelector('.aire-pin');

  if (d.ancha) {
    pin.style.left = d.pin[0] + '%'; pin.style.top = d.pin[1] + '%'; marco.tabIndex = 0; marco.setAttribute('role', 'region'); marco.setAttribute('aria-label', 'Foto aérea de ' + d.nombre);
    foto.addEventListener('load', () => { marco.scrollLeft = (marco.scrollWidth - marco.clientWidth) * 0.5; });
    let x0 = null, s0 = 0; // con el dedo se desliza sola; con el mouse se arrastra
    marco.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; x0 = e.clientX; s0 = marco.scrollLeft; marco.setPointerCapture(e.pointerId); e.preventDefault(); marco.focus({ preventScroll: true }); });
    marco.addEventListener('pointermove', (e) => { if (x0 !== null) marco.scrollLeft = s0 - (e.clientX - x0); });
    ['pointerup', 'pointercancel'].forEach((t) => marco.addEventListener(t, () => { x0 = null; }));
  } else pin.hidden = true;

  function mirador() { // la foto envuelve al visitante; un sombreador la proyecta sin deformarla
    const tela = document.createElement('canvas'), gl = tela.getContext('webgl2', { antialias: false }); if (!gl || Math.max(foto.naturalWidth, foto.naturalHeight) > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return;
    const ALTO = 45, BAJO = -70, G = Math.PI / 180;
    const parte = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, parte(gl.VERTEX_SHADER, '#version 300 es\nout vec2 p;void main(){p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
    gl.attachShader(pr, parte(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 p;out vec4 c;uniform sampler2D f;uniform vec2 v,t;
void main(){vec3 r=vec3(p*t,1.);float s=sin(v.y),k=cos(v.y);r=vec3(r.x,r.y*k+s,k-r.y*s);
float a=(v.x+atan(r.x,r.z))/6.2831853+.5,b=degrees(atan(r.y,length(r.xz)));c=textureLod(f,vec2(a,(${ALTO}.-b)/${ALTO - BAJO}.),0.);}`));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, foto); } catch { return; } // abierta como archivo suelto, queda la foto fija
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const uv = gl.getUniformLocation(pr, 'v'), ut = gl.getUniformLocation(pr, 't');
    let [x, y] = d.vista, tx = 1, ty = 1, vf = 50, visible = false, pedido = false, suelta = quieto, antes = 0, vx = 0;
    const medir = () => { const r = Math.min(devicePixelRatio || 1, 2), w = marco.clientWidth, h = marco.clientHeight; if (!w || !h) return; tela.width = w * r; tela.height = h * r; const q = w / h; tx = Math.tan((q > 1 ? Math.min(88, 52 * q) : 52) * G / 2); ty = tx / q; vf = Math.atan(ty) / G; pedir(); };
    const pedir = () => { if (!pedido && visible) { pedido = true; requestAnimationFrame(pintar); } };
    function pintar(t) {
      pedido = false; const dt = Math.min(50, t - antes || 16); antes = t;
      if (!suelta) x += dt * 0.0022; else if (Math.abs(vx) > 0.004 && x0 === null) { x += vx * dt; vx *= Math.pow(0.995, dt); }
      y = Math.min(ALTO - vf - 1, Math.max(BAJO + vf + 1, y));
      gl.viewport(0, 0, tela.width, tela.height); gl.uniform2f(uv, x * G, y * G); gl.uniform2f(ut, tx, ty); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const a = (d.pin[0] - x) * G, b = d.pin[1] * G, e = y * G, X = Math.cos(b) * Math.sin(a), z0 = Math.cos(b) * Math.cos(a), Y = Math.sin(b) * Math.cos(e) - z0 * Math.sin(e), Z = Math.sin(b) * Math.sin(e) + z0 * Math.cos(e);
      pin.hidden = Z < 0.2 || Math.abs(X / Z / tx) > 1.1 || Math.abs(Y / Z / ty) > 1; if (!pin.hidden) { pin.style.left = 50 + (X / Z / tx) * 50 + '%'; pin.style.top = 50 - (Y / Z / ty) * 50 + '%'; }
      if (!suelta || (Math.abs(vx) > 0.004 && x0 === null)) pedir();
    }
    let x0 = null, y0 = 0, t0 = 0;
    tela.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; vx = 0; suelta = true; tela.setPointerCapture(e.pointerId); });
    tela.addEventListener('pointermove', (e) => { if (x0 === null) return; const k = (Math.atan(ty) * 2) / G / marco.clientHeight, dx = (x0 - e.clientX) * k; x += dx; y += (e.clientY - y0) * k; vx = quieto ? 0 : vx * 0.6 + (dx / Math.max(1, e.timeStamp - t0)) * 0.4; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; pedir(); });
    ['pointerup', 'pointercancel'].forEach((t) => tela.addEventListener(t, (e) => { if (e.timeStamp - t0 > 90) vx = 0; x0 = null; pedir(); }));
    tela.tabIndex = 0; tela.setAttribute('role', 'img'); tela.setAttribute('aria-label', d.alt + '. Usa las flechas del teclado para girar.');
    tela.addEventListener('keydown', (e) => { const m = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (!m) return; e.preventDefault(); suelta = true; vx = 0; x += m[0]; y += m[1]; pedir(); });
    pin.addEventListener('focus', () => { suelta = true; });
    tela.addEventListener('webglcontextlost', () => { tela.remove(); foto.removeAttribute('aria-hidden'); pin.hidden = true; });
    foto.setAttribute('aria-hidden', 'true'); tira.insertBefore(tela, pin); seccion.querySelector('.aire-pie p').textContent = d.texto;
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; antes = 0; pedir(); }).observe(marco);
    new ResizeObserver(medir).observe(marco); medir();
  }
  // La foto pesa: se pide recién al acercarse
  const io = new IntersectionObserver((e) => { if (!e.some((x) => x.isIntersecting)) return; io.disconnect(); if (!d.ancha) foto.addEventListener('load', mirador); foto.src = d.foto; }, { rootMargin: '700px 0px' });
  io.observe(marco);
})();
