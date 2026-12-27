// Funciones compartidas por la portada, las páginas de proyecto y el panel
window.AV = (() => {
  const ESTADOS = ['disponible', 'reservado', 'vendido'];
  const PLURAL = { disponible: 'Disponibles', reservado: 'Reservados', vendido: 'Vendidos' };
  const NOMBRE = { disponible: 'Disponible', reservado: 'Reservado', vendido: 'Vendido' };
  const numero = String((window.ALTAVISTA || {}).whatsapp || '').replace(/\D/g, '');
  const soles = (n) => `S/ ${Number(n).toLocaleString('en-US')}`;
  const metros = (n) => `${Number(n).toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0 })} m²`;
  const celular = numero.replace(/^51(?=\d{9}$)/, '').replace(/(\d{3})(?=\d)/g, '$1 ');
  const partes = (id) => { const [mz, n] = id.split('-'); return { mz, n: +n }; };
  const titulo = (id) => { const { mz, n } = partes(id); return `Manzana ${mz}, lote ${n}`; };
  const wa = (texto) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  const contar = (lotes) => Object.values(lotes).reduce((c, l) => { c[l.estado]++; return c; }, { disponible: 0, reservado: 0, vendido: 0 });
  const centro = (p) => {
    let a = 0, x = 0, y = 0;
    p.forEach(([x0, y0], i) => { const [x1, y1] = p[(i + 1) % p.length], k = x0 * y1 - x1 * y0; a += k; x += (x0 + x1) * k; y += (y0 + y1) * k; });
    return [x / (3 * a), y / (3 * a)];
  };
  const limites = (pl) => {
    const t = [...pl.suelo, ...pl.pista, ...pl.parque].flat(), xs = t.map((p) => p[0]), ys = t.map((p) => p[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  };

  const dentro = (p, x, y) => { let d = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) d = !d; return d; };
  // Lugar de la letra de cada manzana: junto a sus lotes, sin tapar ninguno, mejor fuera del terreno
  function letras(planos) {
    const polis = Object.values(planos.lotes), r = {}, R = 3.5;
    const libre = (x, y) => [...Array(12)].every((_, i) => { const a = (i * Math.PI) / 6; return !polis.some((p) => dentro(p, x + R * Math.cos(a), y + R * Math.sin(a))); });
    for (const mz of new Set(Object.keys(planos.lotes).map((id) => partes(id).mz))) {
      const l = Object.keys(planos.lotes).filter((id) => partes(id).mz === mz).map((id) => planos.lotes[id]), cs = l.map(centro);
      const m = [cs.reduce((a, c) => a + c[0], 0) / cs.length, cs.reduce((a, c) => a + c[1], 0) / cs.length];
      let mejor = null;
      l.forEach((p, k) => p.forEach((q, i) => {
        const s = p[(i + 1) % p.length], e = [(q[0] + s[0]) / 2, (q[1] + s[1]) / 2], d = Math.hypot(e[0] - cs[k][0], e[1] - cs[k][1]);
        for (const f of [4, 4.4, 5.5, 7]) {
          const x = e[0] + ((e[0] - cs[k][0]) / d) * f, y = e[1] + ((e[1] - cs[k][1]) / d) * f; if (!libre(x, y)) continue;
          const nota = Math.hypot(x - m[0], y - m[1]) + f + (planos.suelo.some((t) => dentro(t, x, y)) ? 60 : f < 6 ? 30 : 0) + (planos.parque.some((t) => dentro(t, x, y)) ? 90 : 0) + planos.calles.reduce((a, c) => a + (Math.hypot(c.en[0] - x, c.en[1] - y) < 32 ? 80 : 0), 0);
          if (!mejor || nota < mejor.nota) mejor = { x, y, nota };
        }
      }));
      r[mz] = mejor ? [mejor.x, mejor.y] : m;
    }
    return r;
  }

  // Plano en SVG: lo usa el panel, y las páginas de proyecto cuando el equipo no puede mostrar 3D
  const NS = 'http://www.w3.org/2000/svg';
  const nodo = (tag, at, padre) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); padre && padre.append(e); return e; };
  function planoSVG(planos, lotes, alTocar) {
    const b = limites(planos), m = 5;
    const svg = nodo('svg', { viewBox: `${b.x0 - m} ${b.y0 - m} ${b.x1 - b.x0 + 2 * m} ${b.y1 - b.y0 + 2 * m}`, class: 'plano-svg' });
    const poli = (p, clase, padre = svg) => nodo('polygon', { points: p.map((q) => q.join(',')).join(' '), class: clase }, padre);
    planos.pista.forEach((p) => poli(p, 'p-pista'));
    planos.suelo.forEach((p) => poli(p, 'p-suelo'));
    planos.parque.forEach((p) => poli(p, 'p-parque'));
    const grupos = {};
    for (const id in planos.lotes) {
      const g = nodo('g', { class: 'p-lote', tabindex: 0, role: 'button' }, svg), [x, y] = centro(planos.lotes[id]);
      poli(planos.lotes[id], '', g);
      nodo('text', { x, y: y + 1.3 }, g).textContent = partes(id).n;
      g.addEventListener('click', () => alTocar(id));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alTocar(id); } });
      grupos[id] = g;
    }
    const lt = letras(planos);
    for (const mz in lt) nodo('text', { x: lt[mz][0], y: lt[mz][1] + 2.9, class: 'p-letra' }, svg).textContent = mz;
    const pintar = (elegido) => {
      for (const id in grupos) {
        const g = grupos[id], e = lotes[id].estado;
        g.dataset.estado = e;
        g.classList.toggle('es-elegido', id === elegido);
        g.setAttribute('aria-label', `${titulo(id)}, ${e}`);
      }
      if (elegido && grupos[elegido]) svg.append(grupos[elegido]);
    };
    pintar();
    return { svg, pintar };
  }
  return { ESTADOS, PLURAL, NOMBRE, numero, celular, soles, metros, partes, titulo, wa, contar, centro, limites, dentro, letras, planoSVG };
})();
