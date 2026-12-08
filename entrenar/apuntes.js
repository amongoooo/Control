/* =====================================================================================================
   entrenar/apuntes.js · Plano de apuntes del modo «Los 9 pasos del LGDR» (v93)
   ---------------------------------------------------------------------------------------------------
   Un plano s para hacer apuntes mientras se resuelve el trazo: no se califica. Se guarda con el intento en curso
   (ui.js lo pone en ST.ap). Herramientas:
     × Polo · ○ Cero · • Punto · ◆ Ruptura · ◇ Llegada (sobre el eje real) — tocar pone uno (con «Par conjugado» también su
       reflejo), arrastrar lo mueve.
     ━ Tramo   arrastrar sobre el eje real (hasta el borde izquierdo = hasta −∞).
     ✳ Asíntotas  tocar el centroide σa en el eje real; n − m (1–4) en la barra.
     ∠ Vectores   tocar un punto (o un polo/cero, se pega a él): vectores desde cada polo y cero, con su ángulo y su distancia,
                  y abajo la tabla (y, plegadas, las sumas: ∠G, ángulo de salida/llegada y K por magnitud).
     ✎ Lápiz · ⌫ Borrar · Deshacer · Limpiar · Imán · Zoom · «Poner los de G(s)».
   mountNotes(host, {view, data, pz, step, onChange}) → {set(data), setStep(n), redraw(), destroy()}
     data = {it:[{t, re, im, c}], sg:[{a, b|null}], as:[{c, n}], vt:[{re, im}], ln:[[x, y, x, y…]], z}
   ===================================================================================================== */

const TL = {
  x: { s: '×', n: 'Polo' }, o: { s: '○', n: 'Cero' }, '.': { s: '•', n: 'Punto' }, r: { s: '◆', n: 'Ruptura' }, l: { s: '◇', n: 'Llegada' },
  sg: { s: '━', n: 'Tramo' }, as: { s: '✳', n: 'Asíntotas' }, vt: { s: '∠', n: 'Vectores' }, pen: { s: '✎', n: 'Lápiz' }, era: { s: '⌫', n: 'Borrar' }
};
const HINT = {
  x: 'Toca para poner un polo (×); arrástralo para moverlo. Con «Par conjugado» se pone también su reflejo.',
  o: 'Toca para poner un cero (○); arrástralo para moverlo. Con «Par conjugado» se pone también su reflejo.',
  '.': 'Toca para poner un punto (por ejemplo s₀); arrástralo para moverlo.',
  r: 'Toca sobre el eje real para marcar un punto de ruptura (◆).', l: 'Toca sobre el eje real para marcar un punto de llegada (◇).',
  sg: 'Arrastra sobre el eje real de un extremo al otro del tramo. Hasta el borde izquierdo = hasta −∞.',
  as: 'Toca el centroide σa sobre el eje real; elige n − m arriba. Arrástralo para moverlo.',
  vt: 'Toca un punto (o un polo/cero, se pega a él): verás el vector desde cada polo y cero, con su ángulo y su distancia.',
  pen: 'Dibuja a mano (por ejemplo las ramas).', era: 'Toca lo que quieras borrar.'
};
/* herramienta sugerida para cada paso del trazo */
const STEP_TOOL = { 1: 'x', 2: 'x', 3: 'sg', 4: 'pen', 5: 'as', 6: 'r', 7: 'pen', 8: 'vt', 9: 'vt' };
const STEP_HINT = {
  1: 'Pon los polos (×) y ceros (○) de G(s).', 2: 'Lo de arriba se refleja abajo: usa «Par conjugado».', 3: 'Marca los tramos del eje real con «Tramo».',
  4: 'Las ramas salen de los polos y llegan a los ceros o al infinito: dibújalas con el lápiz.', 5: 'Pon el centroide σa y elige n − m.',
  6: 'Marca la ruptura (◆) o la llegada (◇) sobre el eje real.', 7: 'Marca el cruce con jω (Punto) y dibuja por dónde cruzan las ramas.',
  8: 'Con «Vectores», toca el polo o cero complejo: verás el ángulo desde cada polo y cero.', 9: 'Con «Vectores», toca s₀: ángulos (∠G) y distancias (K).'
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (v, d) => { const s = String(+(+v).toFixed(d == null ? 3 : d)); return (s === '-0' ? '0' : s).replace(/^-/, '−'); };
const ptT = p => { const re = Math.abs(p.re) < 5e-4 ? 0 : p.re, im = Math.abs(p.im) < 5e-4 ? 0 : p.im; return im ? `${re ? num(re) : ''}${re ? (im < 0 ? ' − ' : ' + ') : im < 0 ? '−' : ''}j${num(Math.abs(im))}` : num(re); };
const r2 = v => Math.round(v * 1000) / 1000;
const DEG = 180 / Math.PI;
const empty = () => ({ it: [], sg: [], as: [], vt: [], ln: [], z: 1 });
const clean = d => { const o = Object.assign(empty(), d && typeof d === 'object' ? JSON.parse(JSON.stringify(d)) : {});
  ['it', 'sg', 'as', 'vt', 'ln'].forEach(k => { if (!Array.isArray(o[k])) o[k] = []; }); if (!(o.z > 0)) o.z = 1; return o; };

export function mountNotes(host, opts){
  const o = Object.assign({ data: null, pz: [], step: 0, onChange: () => {} }, opts || {});
  const V0 = o.view;
  let D = clean(o.data), tool = STEP_TOOL[o.step] || 'x', conj = true, mag = true, nAs = 3, sel = null, drag = null, undo = [], W = 0, H = 0, k = 1, touch = false, V = V0;
  if (D.as.length) nAs = D.as[D.as.length - 1].n;

  host.classList.add('ap');
  host.innerHTML = `
    <div class="ap-tools" role="toolbar" aria-label="Herramientas de apuntes">${Object.entries(TL).map(([t, v]) => `<button type="button" data-apt="${t}" aria-pressed="${t === tool}" title="${v.n}"><span aria-hidden="true">${v.s}</span>${v.n}</button>`).join('')}</div>
    <div class="ap-opts">
      <label class="ap-cj"><input type="checkbox" data-apcj checked> Par conjugado</label>
      <span class="ap-nm"><span>n − m:</span>${[1, 2, 3, 4].map(n => `<button type="button" data-apn="${n}" aria-pressed="${n === nAs}">${n}</button>`).join('')}</span>
      <span class="ap-sp"></span>
      <button type="button" class="btn sm" data-apmag aria-pressed="true" title="Pegar a la cuadrícula, al eje real y a los polos/ceros">Imán</button>
      <button type="button" class="btn sm" data-apz="-1" title="Alejar" aria-label="Alejar">−</button><button type="button" class="btn sm" data-apz="1" title="Acercar" aria-label="Acercar">+</button>
      <button type="button" class="btn sm" data-apu title="Deshacer (Ctrl+Z)">↶ Deshacer</button>
      <button type="button" class="btn sm" data-apclr>Limpiar</button>
      ${o.pz.length ? '<button type="button" class="btn sm" data-appz title="Pone los polos y ceros de G(s) que falten">Poner los de G(s)</button>' : ''}
    </div>
    <p class="ap-hint" aria-live="polite"></p>
    <div class="ap-wrap"><svg class="ap-svg" tabindex="0" role="application" aria-roledescription="plano s de apuntes" aria-label="Plano de apuntes"></svg></div>
    <div class="ap-sel" hidden></div>
    <div class="ap-vt" aria-live="polite"></div>`;
  const svg = host.querySelector('svg.ap-svg'), wrap = host.querySelector('.ap-wrap'), hint = host.querySelector('.ap-hint'), selBox = host.querySelector('.ap-sel'), vtBox = host.querySelector('.ap-vt');

  /* ---------------------------------------------------------------- geometría */
  const view = () => { const cx = (V0.x0 + V0.x1) / 2, cy = (V0.y0 + V0.y1) / 2, hw = (V0.x1 - V0.x0) / 2 / D.z, hh = (V0.y1 - V0.y0) / 2 / D.z;
    /* con zoom se conserva el eje imaginario a la vista si estaba */
    let x1 = cx + hw, x0 = cx - hw; if (V0.x1 > 0 && x1 < 0.5) { x0 += 0.5 - x1; x1 = 0.5; }
    return { x0, x1, y0: cy - hh, y1: cy + hh }; };
  const X = re => (re - V.x0) * k, Y = im => (V.y1 - im) * k;
  const world = e => { const r = svg.getBoundingClientRect(); return { re: V.x0 + (e.clientX - r.left) * (W / r.width) / k, im: V.y1 - (e.clientY - r.top) * (H / r.height) / k }; };
  const pts = () => { const out = []; D.it.forEach((p, i) => { out.push({ i, m: false, t: p.t, re: p.re, im: p.im }); if (p.c && Math.abs(p.im) > 1e-9) out.push({ i, m: true, t: p.t, re: p.re, im: -p.im }); }); return out; };
  const R = () => (touch ? 16 : 11);
  function snap(p, axis){
    let { re, im } = p; const rad = R();
    if (axis) im = 0;
    if (mag) {
      /* a un polo, cero o punto ya puesto */
      let best = null, bd = rad; pts().forEach(q => { const dd = Math.hypot(X(q.re) - X(re), Y(q.im) - Y(im)); if (dd < bd && (!axis || Math.abs(q.im) < 1e-9)) { bd = dd; best = q; } });
      if (best) return { re: best.re, im: best.im, hit: 1 };
      const g = 0.5; if (g * k >= 8) { const lim = Math.min(rad, g * k * 0.3), gx = Math.round(re / g) * g, gy = Math.round(im / g) * g;
        if (Math.abs(gx - re) * k <= lim) re = gx; if (!axis && Math.abs(gy - im) * k <= lim) im = gy; }
      if (!axis && Math.abs(im) * k <= rad) im = 0;
    }
    return { re: r2(re), im: r2(im) };
  }
  const near = (a, e) => Math.hypot(X(a.re) - X(e.re), Y(a.im) - Y(e.im));

  /* ---------------------------------------------------------------- dibujo */
  function size(){
    const cw = wrap.clientWidth; if (!cw) return false;
    /* el plano llena el ancho: si no cabe a lo alto, se amplía la vista a los lados (misma escala en x y en y) */
    const B = view(), xr = B.x1 - B.x0, yr = B.y1 - B.y0, maxH = Math.max(170, typeof o.maxH === 'function' ? o.maxH() : Math.min(innerHeight * 0.55, 480));
    W = Math.round(cw); H = Math.round(Math.min(maxH, cw * yr / xr)); k = Math.min(W / xr, H / yr);
    const cx = (B.x0 + B.x1) / 2, cy = (B.y0 + B.y1) / 2, hw = W / k / 2, hh = H / k / 2;
    V = { x0: cx - hw, x1: cx + hw, y0: cy - hh, y1: cy + hh };
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    return true;
  }
  const major = () => { for (const s of [0.5, 1, 2, 5, 10, 20]) if (s * k >= 40) return s; return 50; };
  const glyph = (t, x, y, r) => t === 'x' ? `<path d="M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}"/>`
    : t === 'o' ? `<circle cx="${x}" cy="${y}" r="${r}"/>` : t === '.' ? `<circle cx="${x}" cy="${y}" r="${r * 0.7}"/>`
    : `<path d="M${x} ${y - r * 1.15}L${x + r} ${y}L${x} ${y + r * 1.15}L${x - r} ${y}Z"/>`;
  /* vectores hacia un punto: ángulo (desde el eje real positivo) y distancia de cada polo/cero */
  function vecs(T){
    return pts().filter(q => (q.t === 'x' || q.t === 'o') && Math.hypot(q.re - T.re, q.im - T.im) > 1e-6)
      .map(q => ({ q, a: Math.atan2(T.im - q.im, T.re - q.re) * DEG, d: Math.hypot(T.re - q.re, T.im - q.im) }));
  }
  function draw(){
    if (!size()) return;
    let g = '';
    const st = major(), lines = (step, cls) => { let s = '';
      for (let x = Math.ceil(V.x0 / step) * step; x <= V.x1 + 1e-9; x += step) s += `M${X(x).toFixed(1)} 0V${H}`;
      for (let y = Math.ceil(V.y0 / step) * step; y <= V.y1 + 1e-9; y += step) s += `M0 ${Y(y).toFixed(1)}H${W}`;
      return `<path class="${cls}" d="${s}"/>`; };
    if (0.5 * k >= 8 && 0.5 < st) g += lines(0.5, 'pl-g0');
    g += lines(st, 'pl-g1') + `<path class="pl-ax" d="M0 ${Y(0)}H${W}M${X(0)} 0V${H}"/>`;
    let t = ''; const yl = Math.min(H - 4, Math.max(12, Y(0) + 13)), xl = Math.min(W - 4, Math.max(4, X(0) - 5));
    for (let x = Math.ceil(V.x0 / st) * st; x <= V.x1 + 1e-9; x += st) if (Math.abs(x) > 1e-9 && X(x) > 8 && X(x) < W - 8) t += `<text x="${X(x).toFixed(1)}" y="${yl}" text-anchor="middle">${num(x)}</text>`;
    for (let y = Math.ceil(V.y0 / st) * st; y <= V.y1 + 1e-9; y += st) if (Math.abs(y) > 1e-9 && Y(y) > 10 && Y(y) < H - 6) t += `<text x="${xl}" y="${(Y(y) + 4).toFixed(1)}" text-anchor="end">${y < 0 ? '−' : ''}j${num(Math.abs(y))}</text>`;
    g += `<g class="pl-tk">${t}</g>`;
    /* tramos */
    D.sg.forEach((s, i) => { const a = X(s.a), b = s.b == null ? -4 : X(s.b); g += `<path class="ap-sg${sel && sel.k === 'sg' && sel.i === i ? ' on' : ''}" d="M${a.toFixed(1)} ${Y(0)}H${b.toFixed(1)}"/>`;
      if (s.b == null) g += `<path class="ap-sga" d="M${(14).toFixed(1)} ${Y(0) - 6}L4 ${Y(0)}L14 ${Y(0) + 6}"/>`; });
    if (drag && drag.k === 'sgnew') { const a = X(drag.a), b = drag.b == null ? -4 : X(drag.b); g += `<path class="ap-sg tmp" d="M${a} ${Y(0)}H${b}"/>`; }
    /* asíntotas */
    D.as.forEach((a, i) => { const L = 3 * (W + H) / k; let p = '';
      for (let j = 0; j < a.n; j++) { const th = (2 * j + 1) * Math.PI / a.n; p += `M${X(a.c)} ${Y(0)}L${X(a.c + L * Math.cos(th)).toFixed(1)} ${Y(L * Math.sin(th)).toFixed(1)}`; }
      g += `<path class="ap-as${sel && sel.k === 'as' && sel.i === i ? ' on' : ''}" d="${p}"/><circle class="ap-asc" cx="${X(a.c)}" cy="${Y(0)}" r="4.5"/><text class="ap-lb" x="${X(a.c) + 6}" y="${Y(0) - 8}">σa = ${num(a.c, 2)}</text>`; });
    /* lápiz */
    D.ln.forEach(l => { let p = ''; for (let j = 0; j < l.length; j += 2) p += `${j ? 'L' : 'M'}${X(l[j]).toFixed(1)} ${Y(l[j + 1]).toFixed(1)}`; g += `<path class="ap-ln" d="${p}"/>`; });
    if (drag && drag.k === 'pen') { const l = drag.l; let p = ''; for (let j = 0; j < l.length; j += 2) p += `${j ? 'L' : 'M'}${X(l[j]).toFixed(1)} ${Y(l[j + 1]).toFixed(1)}`; g += `<path class="ap-ln" d="${p}"/>`; }
    /* vectores (con etiquetas solo en el punto elegido) */
    const cur = curT();
    D.vt.forEach((T, i) => { const on = i === cur, lab = [], labD = [];
      vecs(T).forEach(v => { const x1 = X(v.q.re), y1 = Y(v.q.im), x2 = X(T.re), y2 = Y(T.im);
        g += `<path class="ap-v ${v.q.t === 'o' ? 'z' : 'p'}${on ? ' on' : ''}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
        /* etiquetas solo si no hay otra fuente ya etiquetada muy cerca (polos juntos: los valores están en la tabla) */
        const free = on && !lab.some(q => Math.hypot(q[0] - x1, q[1] - y1) < 30); if (free) lab.push([x1, y1]);
        if (free) { const r = 15, a = v.a / DEG, ex = x1 + r * Math.cos(a), ey = y1 - r * Math.sin(a), lg = Math.abs(v.a) > 180 ? 1 : 0;
          g += `<path class="ap-arc" d="M${(x1 + r).toFixed(1)} ${y1.toFixed(1)}A${r} ${r} 0 ${lg} ${v.a > 0 ? 0 : 1} ${ex.toFixed(1)} ${ey.toFixed(1)}"/>`;
          const la = a / 2, lx = x1 + 24 * Math.cos(la), ly = y1 - 24 * Math.sin(la) + (Math.abs(v.a) < 20 ? -4 : 0);
          g += `<text class="ap-lb a ${v.q.t === 'o' ? 'z' : 'p'}" x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="middle">${num(v.a, 1)}°</text>`;
          const mx = x1 + (x2 - x1) * 0.42, my = y1 + (y2 - y1) * 0.42 - 5;
          if (Math.hypot(x2 - x1, y2 - y1) > 60 && !labD.some(q => Math.abs(q[0] - mx) < 34 && Math.abs(q[1] - my) < 13)) { labD.push([mx, my]);
            g += `<text class="ap-lb d" x="${mx.toFixed(1)}" y="${my.toFixed(1)}" text-anchor="middle">${num(v.d, 2)}</text>`; } } });
      g += `<g class="ap-t${on ? ' on' : ''}"><circle cx="${X(T.re)}" cy="${Y(T.im)}" r="6"/><path d="M${X(T.re) - 9} ${Y(T.im)}H${X(T.re) + 9}M${X(T.re)} ${Y(T.im) - 9}V${Y(T.im) + 9}"/></g>`; });
    /* polos, ceros y puntos */
    pts().forEach(p => { const x = X(p.re), y = Y(p.im), on = sel && sel.k === 'it' && sel.i === p.i;
      g += `<g class="ap-it ap-${p.t === '.' ? 'p' : p.t}${p.m ? ' mir' : ''}${on ? ' on' : ''}">${on ? `<circle class="ap-halo" cx="${x}" cy="${y}" r="13"/>` : ''}${glyph(p.t, x, y, p.t === 'r' || p.t === 'l' ? 6 : 6)}</g>`; });
    /* cuántos hay en el mismo lugar (polo doble) */
    const seen = {}; pts().forEach(p => { if (p.t !== 'x' && p.t !== 'o') return; const key = p.t + r2(p.re) + ',' + r2(p.im); seen[key] = (seen[key] || 0) + 1; });
    Object.entries(seen).forEach(([key, n]) => { if (n < 2) return; const [re, im] = key.slice(1).split(',').map(Number); g += `<text class="ap-lb" x="${X(re) + 8}" y="${Y(im) - 8}">${key[0] === 'x' ? '×' : '○'}${n}</text>`; });
    svg.innerHTML = g;
    table();
  }
  const curT = () => sel && sel.k === 'vt' ? sel.i : D.vt.length - 1;
  /* tabla de ángulos y distancias del punto elegido */
  function table(){
    const i = curT(), T = D.vt[i]; if (!T) { vtBox.innerHTML = ''; return; }
    const vs = vecs(T), ps = vs.filter(v => v.q.t === 'x'), zs = vs.filter(v => v.q.t === 'o');
    const atP = pts().find(q => q.t === 'x' && Math.hypot(q.re - T.re, q.im - T.im) < 1e-6), atZ = pts().find(q => q.t === 'o' && Math.hypot(q.re - T.re, q.im - T.im) < 1e-6);
    const sA = a => a.reduce((x, v) => x + v.a, 0), w180 = a => { const x = ((a % 360) + 360) % 360; return x > 180 + 1e-9 ? x - 360 : x; };
    const prod = a => a.reduce((x, v) => x * v.d, 1);
    const row = v => `<tr><td>${v.q.t === 'x' ? '×' : '○'} ${ptT(v.q)}</td><td>${num(v.a, 2)}°</td><td>${num(v.d, 3)}</td></tr>`;
    vtBox.innerHTML = vs.length ? `<p class="ap-vth">Hacia <b>${ptT(T)}</b>${atP ? ' (es un polo: ángulo de salida)' : atZ ? ' (es un cero: ángulo de llegada)' : ''}</p>
      <div class="ap-tw"><table class="ap-tb"><thead><tr><th>Desde</th><th>Ángulo</th><th>Distancia</th></tr></thead><tbody>${ps.map(row).join('')}${zs.map(row).join('')}</tbody></table></div>
      <details class="ap-sum"><summary>Sumas (para comprobar)</summary><p>Σ∠ceros − Σ∠polos = ${num(sA(zs), 2)}° − ${num(sA(ps), 2)}° = <b>${num(w180(sA(zs) - sA(ps)), 2)}°</b>${atP || atZ ? '' : ' (en el LGDR debe dar ±180°)'}</p>
        ${atP ? `<p>θ<sub>sal</sub> = 180° + Σ∠ceros − Σ∠otros polos = <b>${num(w180(180 + sA(zs) - sA(ps)), 2)}°</b></p>` : ''}${atZ ? `<p>θ<sub>lleg</sub> = 180° + Σ∠polos − Σ∠otros ceros = <b>${num(w180(180 + sA(ps) - sA(zs)), 2)}°</b></p>` : ''}
        ${atP || atZ ? '' : `<p>K = Π distancias a polos / Π distancias a ceros = ${num(prod(ps), 3)} / ${num(prod(zs), 3)} = <b>${num(prod(ps) / prod(zs), 3)}</b></p>`}</details>`
      : `<p class="ap-vth">Pon polos y ceros para ver sus vectores hacia ${ptT(T)}.</p>`;
  }
  /* casillas Re/Im del elegido (punto o polo/cero) */
  function selUI(){
    const it = sel && sel.k === 'it' ? D.it[sel.i] : sel && sel.k === 'vt' ? D.vt[sel.i] : sel && sel.k === 'as' ? D.as[sel.i] : null;
    if (!it) { selBox.hidden = true; return; }
    const isAs = sel.k === 'as', ax = isAs || (sel.k === 'it' && (it.t === 'r' || it.t === 'l'));
    selBox.hidden = false;
    selBox.innerHTML = `<span>${isAs ? 'Centroide σa' : sel.k === 'vt' ? 'Punto de los vectores' : TL[it.t].n}:</span>
      <label>Re <input data-apre value="${r2(isAs ? it.c : it.re)}" inputmode="decimal" autocomplete="off"></label>${ax ? '' : `<label>Im <input data-apim value="${r2(it.im)}" inputmode="decimal" autocomplete="off"></label>`}
      <button type="button" class="btn sm" data-apdel>Quitar</button>`;
  }
  const changed = () => { o.onChange(clean(D)); };
  const push = () => { undo.push(JSON.stringify(D)); if (undo.length > 40) undo.shift(); };
  function setTool(t){ tool = t; host.querySelectorAll('[data-apt]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.apt === t)));
    host.dataset.tool = t; hint.textContent = (o.step && STEP_HINT[o.step] ? `Paso ${o.step}: ${STEP_HINT[o.step]} ` : '') + HINT[t]; }

  /* ---------------------------------------------------------------- puntero */
  function hitAny(e, kinds){
    const P = world(e); let best = null, bd = R();
    if (kinds.includes('it')) pts().forEach(q => { const dd = near(q, P); if (dd < bd) { bd = dd; best = { k: 'it', i: q.i, m: q.m }; } });
    if (kinds.includes('vt')) D.vt.forEach((T, i) => { const dd = near(T, P); if (dd < bd) { bd = dd; best = { k: 'vt', i }; } });
    if (kinds.includes('as')) D.as.forEach((a, i) => { const dd = near({ re: a.c, im: 0 }, P); if (dd < bd) { bd = dd; best = { k: 'as', i }; } });
    if (kinds.includes('sg')) D.sg.forEach((s, i) => { const lo = s.b == null ? -Infinity : s.b, x = Math.min(s.a, Math.max(lo, P.re)), dd = Math.hypot(X(x) - X(P.re), Y(0) - Y(P.im)); if (dd < bd) { bd = dd; best = { k: 'sg', i }; } });
    if (kinds.includes('ln')) D.ln.forEach((l, i) => { for (let j = 0; j < l.length; j += 2) { const dd = Math.hypot(X(l[j]) - X(P.re), Y(l[j + 1]) - Y(P.im)); if (dd < bd) { bd = dd; best = { k: 'ln', i }; } } });
    return best;
  }
  function down(e){
    if (e.button > 0) return;
    touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    svg.focus({ preventScroll: true });
    const P = world(e), before = JSON.stringify(D);
    if (tool === 'era') { const h = hitAny(e, ['it', 'vt', 'as', 'sg', 'ln']); if (h) { push(); remove(h); } return; }
    if (['x', 'o', '.', 'r', 'l'].includes(tool)) {
      const h = hitAny(e, ['it']);
      if (h) { sel = h; drag = { k: 'it', i: h.i, m: h.m, before }; }
      else { const ax = tool === 'r' || tool === 'l', q = snap(P, ax); D.it.push({ t: tool, re: q.re, im: q.im, c: conj && (tool === 'x' || tool === 'o') ? 1 : 0 }); sel = { k: 'it', i: D.it.length - 1 }; drag = { k: 'it', i: sel.i, before }; }
    } else if (tool === 'vt') {
      const h = hitAny(e, ['vt']);
      if (h) { sel = h; drag = { k: 'vt', i: h.i, before }; }
      else { const q = snap(P); if (D.vt.length >= 3) D.vt.shift(); D.vt.push({ re: q.re, im: q.im }); sel = { k: 'vt', i: D.vt.length - 1 }; drag = { k: 'vt', i: sel.i, before }; }
    } else if (tool === 'as') {
      const h = hitAny(e, ['as']);
      if (h) { sel = h; drag = { k: 'as', i: h.i, before }; }
      else { const q = snap(P, true); D.as.push({ c: q.re, n: nAs }); sel = { k: 'as', i: D.as.length - 1 }; drag = { k: 'as', i: sel.i, before }; }
    } else if (tool === 'sg') { const q = snap(P, true); drag = { k: 'sgnew', a: q.re, b: q.re, before }; sel = null; }
    else if (tool === 'pen') { drag = { k: 'pen', l: [r2(P.re), r2(P.im)], before }; sel = null; }
    try { svg.setPointerCapture(e.pointerId); } catch (x) {}
    e.preventDefault(); draw(); selUI();
  }
  function move(e){
    if (!drag) return; const P = world(e);
    if (drag.k === 'it') { const it = D.it[drag.i], ax = it.t === 'r' || it.t === 'l', q = snap(P, ax); it.re = q.re; it.im = drag.m ? -q.im : q.im; }
    else if (drag.k === 'vt') { const q = snap(P); D.vt[drag.i] = { re: q.re, im: q.im }; }
    else if (drag.k === 'as') { D.as[drag.i].c = snap(P, true).re; }
    else if (drag.k === 'sgnew') { drag.b = X(P.re) < 10 ? null : snap(P, true).re; }
    else if (drag.k === 'pen') { const l = drag.l, lx = l[l.length - 2], ly = l[l.length - 1]; if (Math.hypot(X(P.re) - X(lx), Y(P.im) - Y(ly)) >= 2.5) l.push(r2(P.re), r2(P.im)); }
    e.preventDefault(); draw(); if (drag.k !== 'pen' && drag.k !== 'sgnew') selUI();
  }
  function up(){
    if (!drag) return; const g = drag; drag = null;
    if (g.k === 'sgnew') { const a = g.a, b = g.b; if (b == null || Math.abs(a - b) > 0.05) { const s = b == null ? { a: Math.max(a, -1e9), b: null } : { a: Math.max(a, b), b: Math.min(a, b) }; D.sg.push(s); } }
    if (g.k === 'pen' && g.l.length >= 4) D.ln.push(g.l);
    if (JSON.stringify(D) !== g.before) { undo.push(g.before); if (undo.length > 40) undo.shift(); changed(); }
    draw(); selUI();
  }
  function remove(h){
    if (h.k === 'it') D.it.splice(h.i, 1); else if (h.k === 'vt') D.vt.splice(h.i, 1); else if (h.k === 'as') D.as.splice(h.i, 1);
    else if (h.k === 'sg') D.sg.splice(h.i, 1); else if (h.k === 'ln') D.ln.splice(h.i, 1);
    sel = null; changed(); draw(); selUI();
  }
  svg.addEventListener('pointerdown', down);
  svg.addEventListener('pointermove', move);
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', e => {
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); push(); remove(sel); }
    else if (e.key === 'Escape') { sel = null; draw(); selUI(); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
  });
  function doUndo(){ const s = undo.pop(); if (!s) return; D = clean(JSON.parse(s)); sel = null; changed(); draw(); selUI(); }
  host.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !host.contains(b)) return;
    if (b.dataset.apt) { setTool(b.dataset.apt); return; }
    if (b.dataset.apn) { nAs = +b.dataset.apn; host.querySelectorAll('[data-apn]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      const i = sel && sel.k === 'as' ? sel.i : D.as.length - 1; if (D.as[i] && D.as[i].n !== nAs) { push(); D.as[i].n = nAs; changed(); draw(); } return; }
    if ('apmag' in b.dataset) { mag = !mag; b.setAttribute('aria-pressed', String(mag)); return; }
    if (b.dataset.apz) { D.z = Math.min(3, Math.max(0.4, D.z * (+b.dataset.apz > 0 ? 1.25 : 0.8))); changed(); draw(); return; }
    if ('apu' in b.dataset) { doUndo(); return; }
    if ('apclr' in b.dataset) { if (b.dataset.arm) { delete b.dataset.arm; b.textContent = 'Limpiar'; push(); const z = D.z; D = empty(); D.z = z; sel = null; changed(); draw(); selUI(); }
      else { b.dataset.arm = '1'; b.textContent = '¿Borrar todo? Toca otra vez'; setTimeout(() => { if (b.dataset.arm) { delete b.dataset.arm; b.textContent = 'Limpiar'; } }, 3500); } return; }
    if ('appz' in b.dataset) { push(); let n = 0;
      o.pz.forEach(p => { if (p.im < -1e-9) return; const has = D.it.filter(q => q.t === p.t && Math.abs(q.re - p.re) < 1e-6 && Math.abs(Math.abs(q.im) - Math.abs(p.im)) < 1e-6).length,
        need = o.pz.filter(q => q.t === p.t && Math.abs(q.re - p.re) < 1e-6 && Math.abs(q.im - p.im) < 1e-6).length;
        for (let j = has; j < need; j++) { D.it.push({ t: p.t, re: r2(p.re), im: r2(p.im), c: Math.abs(p.im) > 1e-9 ? 1 : 0 }); n++; } });
      /* los repetidos (polo doble) se cuentan una vez por cada uno; la lista trae los dos */
      hint.textContent = n ? `Listo: ${n} ${n === 1 ? 'elemento' : 'elementos'} de G(s).` : 'Ya estaban todos los polos y ceros de G(s).';
      if (n) changed(); draw(); return; }
    if ('apdel' in b.dataset && sel) { push(); remove(sel); return; }
  });
  host.addEventListener('change', e => {
    if (e.target.matches('[data-apcj]')) { conj = e.target.checked; return; }
    if (e.target.matches('[data-apre],[data-apim]') && sel) {
      const v = parseFloat(String(e.target.value).replace(',', '.').replace(/[−–]/g, '-')); if (!Number.isFinite(v)) { selUI(); return; }
      push(); const it = sel.k === 'it' ? D.it[sel.i] : sel.k === 'vt' ? D.vt[sel.i] : D.as[sel.i];
      if (sel.k === 'as') it.c = r2(v); else if (e.target.matches('[data-apre]')) it.re = r2(v); else it.im = r2(v);
      changed(); draw(); selUI();
    }
  });
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { const w = wrap.clientWidth; if (w && w !== ro.w) { ro.w = w; draw(); } }) : null;
  if (ro) ro.observe(wrap);
  setTool(tool); draw();
  return {
    set(d){ D = clean(d); sel = null; undo = []; draw(); selUI(); },
    setStep(n){ o.step = n; if (STEP_TOOL[n]) setTool(STEP_TOOL[n]); else setTool(tool); },
    redraw: draw,
    get data(){ return clean(D); },
    destroy(){ if (ro) ro.disconnect(); host.innerHTML = ''; host.classList.remove('ap'); }
  };
}
