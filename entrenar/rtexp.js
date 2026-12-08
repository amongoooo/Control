/* entrenar/rtexp.js — v90 · tablas de Routh: la solución dentro de la misma tabla y de dónde sale cada celda.
   Lo usan entrenar/ui.js (temas 18–19) y entrenar/parcial.js (1.er parcial). Sin dependencias (KaTeX llega por opts.tx / window.katex).

   symRT(c, o)         tabla simbólica: c = coeficientes (números o 'K'); detecta sola el cero en la primera columna (→ ε)
                       y la fila de ceros (→ dP/ds de la fila de arriba). Devuelve {N, T, info, er, zr, pa, V, tex}.
   solPaint(wrap, S, cells, tx)   pone lo correcto dentro de la tabla para llenar (td[data-cell="fila.col"]):
                       vacía → valor correcto en verde · mal → lo tuyo tachado y lo correcto debajo · bien → como está.
   explore(wrap, o)    clic (o Enter) sobre una celda, solo con la solución abierta o tras «Comprobar»: marca la celda, resalta las 4 que se usan
                       (pivote, pareja 1, pareja 2) y explica la cuenta debajo de la tabla (div.rx-box).
                       o = {S, full: () => bool (con números de la solución), user: () => bool (con tus valores, sin resultado)}. */

const gcd = (a, b) => b ? gcd(b, a % b) : a;
const lcm = (a, b) => a / gcd(a, b) * b;
const frac = x => { if (!Number.isFinite(x) || Math.abs(x - Math.round(x)) < 1e-9) return null;
  for (let q = 2; q <= 60; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) { const g = gcd(Math.abs(p), q); return [p / g, q / g]; } } return null; };
/* v93 · denominadores hasta 1000 (filas de Routh de 4.º orden, p. ej. 56 − 169K/594) */
const fracL = x => { if (!Number.isFinite(x)) return null; for (let q = 61; q <= 1000; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-10 * Math.max(1, Math.abs(x))) { const g = gcd(Math.abs(p), q); return [p / g, q / g]; } } return null; };
const pmul = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const padd = (a, b) => { const L = Math.max(a.length, b.length), r = Array(L).fill(0); a.forEach((x, i) => { r[L - a.length + i] += x; }); b.forEach((x, i) => { r[L - b.length + i] += x; }); return r; };
function pdivm(a, b){ a = a.slice(); const q = []; while (a.length >= b.length) { const f = a[0] / b[0]; q.push(f); for (let i = 0; i < b.length; i++) a[i] -= f * b[i]; a.shift(); } return { q, r: a }; }
function pgcd(a, b){
  const cl = P => { const m = Math.max(...P.map(Math.abs)) || 1; P = P.map(x => Math.abs(x) < 1e-7 * m ? 0 : x / m); while (P.length > 1 && !P[0]) P.shift(); return P; };
  a = cl(a); b = cl(b); if (a.length < b.length) [a, b] = [b, a];
  for (let g = 0; g < 20 && b.length > 1; g++) { let d = pdivm(a, b).r; const ma = Math.max(...a.map(Math.abs)) || 1; d = d.map(x => Math.abs(x) < 1e-7 * ma ? 0 : x); const r = cl(d.length ? d : [0]); a = b; b = r; if (b.every(x => !x)) return a; }   // v92: el residuo se compara con a (antes nunca daba 0)
  return [1];
}
/* racionales en una variable (K o ε): {n, d} = polinomios en potencias descendentes */
const Q = {
  c: v => ({ n: [v], d: [1] }), x: () => ({ n: [1, 0], d: [1] }),
  mul: (a, b) => Q.norm({ n: pmul(a.n, b.n), d: pmul(a.d, b.d) }),
  sub: (a, b) => Q.norm({ n: padd(pmul(a.n, b.d), pmul(b.n, a.d).map(x => -x)), d: pmul(a.d, b.d) }),
  div: (a, b) => Q.norm({ n: pmul(a.n, b.d), d: pmul(a.d, b.n) }),
  zero: a => a.n.every(x => Math.abs(x) < 1e-9),
  num: a => a.n.length === 1 && a.d.length === 1 ? a.n[0] / a.d[0] : null,
  norm(a){
    let N = a.n.slice(), D = a.d.slice();
    const trim = P => { while (P.length > 1 && Math.abs(P[0]) < 1e-9) P.shift(); return P; };
    trim(N); trim(D);
    if (N.every(x => Math.abs(x) < 1e-9)) return { n: [0], d: [1] };
    while (N.length > 1 && D.length > 1 && Math.abs(N[N.length - 1]) < 1e-9 && Math.abs(D[D.length - 1]) < 1e-9) { N.pop(); D.pop(); }
    /* v93 · división exacta (p. ej. (4K·(…))/(…) = 4K): con coeficientes grandes el m. c. d. numérico no siempre la encuentra */
    if (N.length >= D.length && D.length > 1) { const dv = pdivm(N, D), mx = Math.max(...N.map(Math.abs)) || 1; if (dv.r.every(x => Math.abs(x) < 1e-8 * mx)) { N = dv.q.map(x => { const r = Math.round(x); return Math.abs(x - r) < 1e-7 * Math.max(1, Math.abs(x)) ? r : x; }); D = [1]; } }
    if (N.length > 1 && D.length > 1) { const G = pgcd(N, D); if (G.length > 1) { N = pdivm(N, G).q; D = pdivm(D, G).q; } }
    let L = 1; N.concat(D).forEach(x => { const f = frac(x); if (f) L = lcm(L, f[1]); });
    if (L < 1e6) { N = N.map(x => Math.round(x * L * 1e9) / 1e9); D = D.map(x => Math.round(x * L * 1e9) / 1e9);
      if (N.concat(D).every(x => Number.isInteger(x))) { const g = N.concat(D).reduce((u, v) => gcd(u, Math.abs(v)), 0) || 1; N = N.map(x => x / g); D = D.map(x => x / g); } }
    if (D[0] < 0) { N = N.map(x => -x); D = D.map(x => -x); }
    return { n: N, d: D };
  }
};
const RL = (N, r) => Math.ceil((N + 1) / 2);   // v92: todas las filas con las mismas columnas (los ceros los escribe el alumno)

/* ---- TeX */
const nT = x => { if (Math.abs(x - Math.round(x)) < 1e-9) return String(Math.round(x)); const f = frac(x);
  return f ? `${f[0] < 0 ? '-' : ''}\\tfrac{${Math.abs(f[0])}}{${f[1]}}` : String(+x.toPrecision(5)); };
const apx = x => Math.abs(x - Math.round(x)) < 1e-9 ? null : String(+x.toPrecision(4));
/* polinomio en V; si el primer coeficiente es negativo y el término independiente positivo, se escribe al revés (2 − K) */
function polyT(c, V){
  const N = c.length - 1, t = [];
  c.forEach((a, i) => { const p = N - i; if (Math.abs(a) < 1e-12) return; const m = Math.abs(a);
    t.push({ neg: a < 0, s: (Math.abs(m - 1) < 1e-12 && p > 0 ? '' : nT(m)) + (p === 0 ? '' : p === 1 ? V : `${V}^{${p}}`) }); });
  if (!t.length) return '0';
  if (t.length > 1 && t[0].neg && !t[t.length - 1].neg && Math.abs(c[N]) > 1e-12) t.reverse();
  return t.map((x, i) => (i ? (x.neg ? ' - ' : ' + ') : x.neg ? '-' : '') + x.s).join('');
}
function qT(q, V){
  let N = q.n, D = q.d;
  if (D.length === 1) {
    N = N.map(x => x / D[0]);
    let L = 1; N.forEach(x => { const f = frac(x) || fracL(x); if (f) L = lcm(L, f[1]); });
    if (L === 1 || L > 1000 || N.length === 1) return polyT(N, V);
    const Ni = N.map(x => Math.round(x * L)), nz = Ni.filter(Boolean);
    if (nz.length === 1) return `${nz[0] < 0 ? '-' : ''}\\dfrac{${polyT(Ni.map(Math.abs), V)}}{${L}}`;
    return `\\dfrac{${polyT(Ni, V)}}{${L}}`;
  }
  return `\\dfrac{${polyT(N, V)}}{${polyT(D, V)}}`;
}

/* ---- tabla simbólica */
export function symRT(c){
  const N = c.length - 1, hasK = c.some(x => x === 'K' || Array.isArray(x)), q = x => (x === 'K' ? Q.x() : Array.isArray(x) ? Q.norm({ n: x.slice(), d: [1] }) : Q.c(+x));   // v92: [b, a] = b·K + a
  const T = [c.filter((_, i) => i % 2 === 0).map(q), c.filter((_, i) => i % 2 === 1).map(q)];
  while (T[1].length < RL(N, 1)) T[1].push(Q.c(0));
  const info = [T[0].map(() => ({ k: 'co' })), T[1].map(() => ({ k: 'co' }))], er = [];
  let zr = -1, eps = false;
  const g = (R, i) => i < R.length ? R[i] : Q.c(0);
  const fix = r => { const R = T[r];
    if (R.every(Q.zero)) { if (zr >= 0) return false; zr = r; const p = N - (r - 1);
      T[r] = T[r - 1].slice(0, RL(N, r)).map((x, j) => Q.mul(x, Q.c(p - 2 * j)));
      T[r].forEach((_, j) => { info[r][j] = Object.assign(info[r][j] || {}, { der: p - 2 * j }); }); }
    else if (Q.zero(R[0])) { if (hasK) return false; R[0] = Q.x(); eps = true; er.push(r); info[r][0].eps = 1; }
    return true; };
  if (!fix(1)) return null;
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2];
    if (Q.zero(A[0])) return null;
    const row = Array.from({ length: RL(N, r) }, (_, j) => Q.div(Q.sub(Q.mul(A[0], g(B, j + 1)), Q.mul(B[0], g(A, j + 1))), A[0]));
    info.push(row.map(x => ({ k: 'calc', raw: x }))); T.push(row);
    if (!fix(r)) return null; }
  const V = hasK ? 'K' : eps ? '\\varepsilon' : 's';
  return { N, T, info, er, zr, pa: zr >= 0 ? N - (zr - 1) : null, V, tex: T.map(R => R.map(x => qT(x, V))) };
}
const symCache = new Map();
export function symOf(c){ const k = JSON.stringify(c); if (!symCache.has(k)) symCache.set(k, symRT(c)); return symCache.get(k); }

/* ---- KaTeX con \htmlClass (colores por clase CSS, así siguen el tema claro/oscuro) */
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function ktx(t, disp){ const k = window.katex; if (!k) return `<code>${esc(t)}</code>`;
  try { return k.renderToString(t, { displayMode: !!disp, throwOnError: false, strict: 'ignore', trust: c => c.command === '\\htmlClass' }); } catch (e) { return `<code>${esc(t)}</code>`; } }
const sp = p => `s^{${p}}`;
const supS = p => String(p).split('').map(ch => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+ch]).join('');

/* ---- solución dentro de la tabla */
export function solPaint(wrap, S, cells, tx){
  if (!wrap || !S) return;
  tx = tx || ktx; wrap.classList.add('rx-sol');
  wrap.querySelectorAll('td[data-cell]').forEach(td => {
    const [r, j] = td.dataset.cell.split('.').map(Number); if (!S.tex[r] || S.tex[r][j] == null) return;
    const c = (cells || {})[td.dataset.cell] || {}, st = c.st === 'ok' ? 'ok' : c.st === 'arr' ? 'arr' : !c.st || c.st === 'vacio' ? 'vacio' : 'no';
    td.dataset.sv = st; if (c.st) td.dataset.st = c.st;
    let el = td.querySelector('.rx-sv');
    if (st === 'ok') { if (el) el.remove(); td.removeAttribute('tabindex'); return; }
    if (!el) { el = document.createElement('span'); el.className = 'rx-sv'; td.appendChild(el); }
    el.innerHTML = tx(S.tex[r][j].replace(/\\tfrac/g, '\\dfrac'));
    el.title = st === 'arr' ? 'Valor correcto (lo tuyo cuenta con arrastre)' : 'Valor correcto';
    if (st === 'vacio') td.tabIndex = 0; else td.removeAttribute('tabindex');
  });
  if (wrap.__rx) wrap.__rx.refresh();
}

/* ---- explicación de cada celda */
export function explore(wrap, o){
  if (!wrap || !o || !o.S) return null;
  if (wrap.__rx) { wrap.__rx.o = o; wrap.__rx.refresh(); return wrap.__rx; }
  const S = o.S, N = S.N, tw = wrap.querySelector('.en-rtw, .pp-rtw') || wrap.querySelector('table');
  const box = document.createElement('div'); box.className = 'rx-box'; box.setAttribute('aria-live', 'polite');
  tw.after(box);
  const st = { o, sel: null, box };
  const act = () => st.o.full() ? 'full' : st.o.user() ? 'user' : '';
  const td = (r, j) => wrap.querySelector(`td[data-cell="${r}.${j}"], td[data-cell0="${r}.${j}"]`);
  const pos = el => { const t = el && el.closest('td[data-cell]'); return t && wrap.contains(t) ? t.dataset.cell.split('.').map(Number) : null; };
  const clear = () => wrap.querySelectorAll('.rx-p,.rx-1,.rx-2,.rx-d,.rx-sel,.rx-row,.rx-z').forEach(e => { e.classList.remove('rx-p', 'rx-1', 'rx-2', 'rx-d', 'rx-sel', 'rx-row', 'rx-z'); delete e.dataset.rxb; });
  const add = (r, j, cl) => { const t = td(r, j); if (!t) return; t.classList.add(cl); if (t.dataset.cell0 != null) t.classList.add('rx-z'); };
  const rowLen = r => RL(N, r);
  function hl(p){
    clear(); if (!p || !act()) return;
    const [r, j] = p; add(r, j, 'rx-sel');
    if (r === S.zr) { for (let i = 0; i < rowLen(r - 1); i++) add(r - 1, i, 'rx-row'); add(r - 1, j, 'rx-d'); const t = td(r - 1, j); if (t) t.dataset.rxb = '× ' + S.info[r][j].der; return; }
    if (r < 2) return;
    add(r - 1, 0, 'rx-p'); add(r - 2, j + 1, 'rx-1'); add(r - 2, 0, 'rx-2'); add(r - 1, j + 1, 'rx-2');
  }
  /* valor de una celda: de la solución (TeX) o lo que escribiste (texto) */
  const solV = (r, j) => j < rowLen(r) ? S.tex[r][j] : '0';
  const userV = (r, j) => { if (j >= rowLen(r)) return '0'; const t = td(r, j), i = t && t.querySelector('input'); const v = i ? i.value.trim() : ''; return v || '□'; };
  const C = (cl, t) => `\\htmlClass{${cl}}{${t}}`;
  const H = (cl, t) => `<b class="${cl}">${esc(t)}</b>`;
  function text(p){
    const m = act(); if (!m) return '';
    if (!p) return '';
    const [r, j] = p, pw = N - r, lab = ktx(sp(pw)) + ` · columna ${j + 1}`;
    if (r < 2 && r !== S.zr) { const e = r === 0 ? N - 2 * j : N - 1 - 2 * j;
      return `<p><b>${lab}</b>: es un coeficiente de la ecuación característica, el de ${ktx(sp(e))}. Las dos primeras filas son los coeficientes alternados (${ktx(sp(N))}, ${ktx(sp(N - 2))}, … y ${ktx(sp(N - 1))}, ${ktx(sp(N - 3))}, …); de ahí para abajo, cada celda se calcula.</p>`; }
    if (r === S.zr) {
      const pa = S.pa, k = S.info[r][j].der, row = S.T[r - 1].length;
      const Ptx = m === 'full' ? Array.from({ length: row }, (_, i) => ({ c: S.tex[r - 1][i], e: pa - 2 * i })) : null;
      const term = (c, e) => `(${c})${e ? (e === 1 ? 's' : `s^{${e}}`) : ''}`;
      const P = m === 'full' ? `P(s)=${Ptx.map(x => term(x.c, x.e)).join('+')}` : '';
      const dP = m === 'full' ? `\\dfrac{dP}{ds}=${Ptx.filter(x => x.e > 0).map(x => term(`${x.e}\\cdot${x.c}`, x.e - 1)).join('+')}` : '';
      return `<p><b>${lab}</b> · <b>fila de ceros</b>: con las fórmulas, toda la fila ${ktx(sp(pw))} da 0. Se usa la fila de arriba (${ktx(sp(pw + 1))}, resaltada) como polinomio auxiliar ${ktx('P(s)')}, se deriva, y los coeficientes de ${ktx('dP/ds')} van en esta fila.</p>`
        + (m === 'full' ? ktx(`${P}`, true) + ktx(dP, true)
          + `<p>Esta celda: ${ktx(`${C('rx-cp', `(${S.tex[r - 1][j]})`)}\\cdot ${k} = ${S.tex[r][j]}`)} (coeficiente de ${ktx(sp(pa - 2 * j))} por su exponente ${k}).</p>`
          : `<p>Esta celda: ${H('rx-cp', '(' + userV(r - 1, j) + ')')} × ${k} (tu coeficiente de arriba por el exponente ${k} de ${ktx(sp(pa - 2 * j))}).</p>`);
    }
    const ep = S.info[r][j].eps;
    if (m === 'user') {
      return `<p><b>${lab}</b>: <span class="rx-lin">[${H('rx-cp', '(' + userV(r - 1, 0) + ')')}${H('rx-c1', '(' + userV(r - 2, j + 1) + ')')} − ${H('rx-c2', '(' + userV(r - 2, 0) + ')')}${H('rx-c2', '(' + userV(r - 1, j + 1) + ')')}] ÷ ${H('rx-cp', '(' + userV(r - 1, 0) + ')')}</span></p>`
        + `<p class="rx-hint">Con tus valores de las dos filas de arriba: el <span class="rx-cp">pivote</span> (primera celda de la fila de arriba) divide; se multiplica en cruz la <span class="rx-c1">pareja 1</span> (pivote × celda de dos filas arriba, una columna a la derecha) menos la <span class="rx-c2">pareja 2</span>.${ep ? ' Si te da 0 y el resto de la fila no es cero, cámbialo por ε.' : ''}</p>`;
    }
    const a0 = solV(r - 1, 0), b1 = solV(r - 2, j + 1), b0 = solV(r - 2, 0), a1 = solV(r - 1, j + 1);
    const f = `${sp(pw)}:\\ \\dfrac{${C('rx-g1', `${C('rx-cp', `(${a0})`)}${C('rx-c1', `(${b1})`)}`)}-${C('rx-g2', `${C('rx-c2', `(${b0})`)}${C('rx-c2', `(${a1})`)}`)}}{${C('rx-cp', a0)}}`;
    const raw = S.info[r][j].raw, rawT = qT(raw, S.V), nv = Q.num(raw), ap = nv != null ? apx(nv) : null;
    return `<p><b>${lab}</b>: el <span class="rx-cp">pivote</span> divide; se resta la <span class="rx-c2">pareja 2</span> a la <span class="rx-c1">pareja 1</span> (multiplicadas en cruz).</p>`
      + ktx(f, true) + ktx(`=${rawT}${ap ? `\\approx${ap}` : ''}`, true)
      + (ep ? `<p class="rx-eps">Da <b>0</b> y el resto de la fila ${ktx(sp(pw))} no es cero: <b>el 0 se cambió por ${ktx('\\varepsilon')}</b> (un número positivo muy pequeño) para poder seguir dividiendo.</p>` : '');
  }
  /* solo se ve con la solución abierta (o al terminar) o tras «Comprobar», y solo con una celda elegida con clic (o Enter) */
  function show(p){ const m = act(); if (!m) p = null; hl(p); box.hidden = !p; box.innerHTML = p ? text(p) : ''; box.classList.toggle('on', !!p); }
  st.refresh = () => { if (st.sel && (!td(...st.sel) || !act())) st.sel = null; show(st.sel); };
  const select = p => { st.sel = act() ? p : null; show(st.sel); };
  /* teclado: ↑ ↓ siempre; ← → en el borde del texto (o si la casilla es de solo lectura); Enter en una celda de solo lectura */
  const focusCell = (r, j) => { const t = wrap.querySelector(`td[data-cell="${r}.${j}"]`); if (!t) return false;
    const i = t.querySelector('input'); if (i && getComputedStyle(i).display !== 'none') i.focus(); else { if (t.tabIndex < 0) t.tabIndex = -1; t.focus(); } return true; };
  wrap.addEventListener('keydown', e => {
    const p = pos(e.target); if (!p || e.altKey || e.ctrlKey || e.metaKey) return;
    const [r, j] = p, i = e.target.tagName === 'INPUT' ? e.target : null, ro = !i || i.readOnly;
    let to = null;
    if (e.key === 'ArrowUp' && r > 0) to = [r - 1, Math.min(j, rowLen(r - 1) - 1)];
    else if (e.key === 'ArrowDown' && r < N) to = [r + 1, Math.min(j, rowLen(r + 1) - 1)];
    else if (e.key === 'ArrowLeft' && j > 0 && (ro || i.selectionStart === 0 && i.selectionEnd === 0)) to = [r, j - 1];
    else if (e.key === 'ArrowRight' && j < rowLen(r) - 1 && (ro || i.selectionStart === i.value.length)) to = [r, j + 1];
    else if (e.key === 'Enter' && ro) { e.preventDefault(); e.stopPropagation(); select(p); if (act()) box.scrollIntoView({ block: 'nearest' }); return; }
    if (to) { e.preventDefault(); focusCell(...to); }
  });
  wrap.addEventListener('click', e => { const p = pos(e.target); if (!p) return; select(p);
    const t = e.target.closest('td[data-cell]'), i = t.querySelector('input'); if (!(i && getComputedStyle(i).display !== 'none') && t.hasAttribute('tabindex')) t.focus(); });
  wrap.addEventListener('input', e => { const t = e.target.closest && e.target.closest('td[data-cell]'); if (!t) return;
    if (t.dataset.sv === 'no' || t.dataset.sv === 'arr') t.dataset.sv = 'ed';
    if (st.sel) setTimeout(st.refresh, 0); });
  wrap.__rx = st; show(null);
  return st;
}
export const RX = { Q, qT, polyT, symRT, supS };
