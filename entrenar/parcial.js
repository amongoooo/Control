/* =====================================================================================================
   entrenar/parcial.js · Pestaña «1.er parcial» del Laboratorio LGDR (examen de competencia I: Routh‑Hurwitz y error en
   estado estable, 8 preguntas, 100 puntos, 90 minutos)
   ---------------------------------------------------------------------------------------------------
   index.html la carga con import() la primera vez que se abre #parcial1 y llama init(section) cada vez que se muestra.
   · Datos: «Examen original» (los números del examen) o «Variante» (otros números con la misma estructura, semilla > 0).
   · Modo práctica: cada pregunta se comprueba sola y trae su solución paso a paso. Modo simulacro: 90 min, sin calificar
     hasta entregar (la calculadora se puede quitar, como en el examen real).
   · Casillas: tablas de Routh para llenar (se aceptan expresiones y K; una fila multiplicada por un positivo también vale),
     plano s (entrenar/plano.js) para ubicar polos y ceros, botones para elegir (tipo del sistema, tipo de error…), casillas
     numéricas que aceptan ∞, y explicaciones con autoevaluación (preguntas 4 y 8).
   · Calificación con arrastre: una celda o un resultado que sale bien con los valores (equivocados) que escribiste antes
     cuenta completo («con arrastre»).
   · Guardado: localStorage['lgdr-parcial1-v1'] (solo este dispositivo; no entra en la sincronización).
   ===================================================================================================== */
import { rng, newSeed, calcEnv, usesVars, close, readPts, ptsStr, expandPts, matchPts, ptTol } from './motor.js?v=7';
import { mountPlane, fmtList } from './plano.js?v=2';
import { symOf, solPaint, explore } from './rtexp.js?v=3';

const d = document, root = d.documentElement, KEY = 'lgdr-parcial1-v1', DUR = 90 * 60e3;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tx = (t, disp) => { const k = window.katex; if (!k) return esc(t); try { return k.renderToString(t, { throwOnError: false, displayMode: !!disp }); } catch (e) { return esc(t); } };
const TXD = t => `<div class="pp-eq">${tx(t, true)}</div>`;

/* ------------------------------------------------------------------ números y polinomios */
function n(x, sig){
  if (!Number.isFinite(x)) return x > 0 ? '\\infty' : '-\\infty';
  if (Math.abs(x) < 1e-10) return '0';
  let s = String(+x.toPrecision(sig || 4));
  if (/e/.test(s)) s = x.toExponential(2).replace(/e\+?(-?)(\d+)/, (m, g, e) => `\\times10^{${g}${e}}`);
  return s;
}
const nt = x => n(x).replace('\\infty', '∞').replace(/^-/, '−');
/* fracción exacta con denominador chico (o null) */
function frac(x){
  if (!Number.isFinite(x) || Math.abs(x - Math.round(x)) < 1e-9) return null;
  for (let q = 2; q <= 60; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) { const g = gcd(Math.abs(p), q); return [p / g, q / g]; } }
  return null;
}
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const nf = x => { const f = frac(x); return f ? `${f[0] < 0 ? '-' : ''}\\tfrac{${Math.abs(f[0])}}{${f[1]}} \\approx ${n(x)}` : n(x); };
const pmul = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const padd = (a, b) => { const L = Math.max(a.length, b.length), r = Array(L).fill(0); a.forEach((x, i) => { r[L - a.length + i] += x; }); b.forEach((x, i) => { r[L - b.length + i] += x; }); return r; };
/* polinomio (coeficientes de mayor a menor) → TeX */
function polyTeX(c, v){
  v = v || 's'; const N = c.length - 1; let s = '';
  c.forEach((a, i) => { const p = N - i; if (Math.abs(a) < 1e-12) return;
    const sg = a < 0 ? '-' : '+', m = Math.abs(a), co = (m === 1 && p > 0) ? '' : n(m), pw = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    s += (s ? ` ${sg} ` : (a < 0 ? '-' : '')) + co + pw; });
  return s || '0';
}
const fac = (r, v) => r === 0 ? (v || 's') : `(${v || 's'} ${r > 0 ? '+' : '-'} ${n(Math.abs(r))})`;
/* raíces (Durand–Kerner) → [{re, im}] */
function roots(c){
  c = c.slice(); while (c.length > 1 && Math.abs(c[0]) < 1e-14) c.shift();
  const N = c.length - 1; if (N < 1) return [];
  const a = c.map(x => x / c[0]);
  let z = Array.from({ length: N }, (_, k) => ({ re: Math.cos(2 * Math.PI * k / N + 0.4) * 1.3, im: Math.sin(2 * Math.PI * k / N + 0.4) * 1.3 }));
  const mul = (p, q) => ({ re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re });
  const div = (p, q) => { const m = q.re * q.re + q.im * q.im || 1e-300; return { re: (p.re * q.re + p.im * q.im) / m, im: (p.im * q.re - p.re * q.im) / m }; };
  for (let it = 0; it < 800; it++) {
    let mx = 0;
    z = z.map((zi, i) => { let pv = { re: 1, im: 0 }; for (let k = 1; k <= N; k++) { pv = mul(pv, zi); pv.re += a[k]; }
      let den = { re: 1, im: 0 }; z.forEach((zj, j) => { if (j !== i) den = mul(den, { re: zi.re - zj.re, im: zi.im - zj.im }); });
      const dz = div(pv, den); mx = Math.max(mx, Math.hypot(dz.re, dz.im)); return { re: zi.re - dz.re, im: zi.im - dz.im }; });
    if (mx < 1e-13) break;
  }
  return z.map(w => ({ re: Math.abs(w.re) < 1e-9 ? 0 : w.re, im: Math.abs(w.im) < 1e-7 ? 0 : w.im }));
}
/* tabla de Routh numérica (sin casos especiales: con un cero en la primera columna devuelve null) */
const RL = (N, r) => Math.ceil((N + 1) / 2);   // v92: todas las filas con las mismas columnas (los ceros los escribe el alumno)
function routh(c){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2 === 1)];
  while (T[1].length < RL(N, 1)) T[1].push(0);
  for (let r = 2; r <= N; r++) {
    const A = T[r - 1], B = T[r - 2], g = (R, i) => i < R.length ? R[i] : 0;
    if (Math.abs(A[0]) < 1e-12) return null;
    T.push(Array.from({ length: RL(N, r) }, (_, j) => (A[0] * g(B, j + 1) - B[0] * g(A, j + 1)) / A[0]));
  }
  return T;
}
const sgnCh = col => { let s = 0; for (let i = 1; i < col.length; i++) if (Math.sign(col[i]) !== Math.sign(col[i - 1])) s++; return s; };
/* casos especiales: un cero solo en la primera columna se cambia por ε (eps numérico); una fila toda de ceros se cambia por la
   derivada del polinomio auxiliar (la fila de arriba). → {T, zr (índice de la fila de ceros o −1), er:[filas con ε]} o null */
function routhX(c, eps){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2 === 1)], er = []; let zr = -1;
  while (T[1].length < RL(N, 1)) T[1].push(0);
  const fix = r => { const R = T[r];
    if (R.every(x => Math.abs(x) < 1e-9)) { if (zr >= 0) return false; const p = N - (r - 1); T[r] = T[r - 1].slice(0, RL(N, r)).map((v, j) => v * (p - 2 * j)); zr = r; }
    else if (Math.abs(R[0]) < 1e-9) { if (eps == null) return false; R[0] = eps; er.push(r); }
    return true; };
  if (!fix(1)) return null;
  for (let r = 2; r <= N; r++) {
    const A = T[r - 1], B = T[r - 2], g = (R, i) => i < R.length ? R[i] : 0;
    T.push(Array.from({ length: RL(N, r) }, (_, j) => (A[0] * g(B, j + 1) - B[0] * g(A, j + 1)) / A[0]));
    if (!fix(r)) return null;
  }
  return { T, zr, er };
}
/* la misma tabla con ε simbólico (funciones racionales en ε: {n, d} con coeficientes de mayor a menor) para la solución */
const RQ = {
  c: v => ({ n: [v], d: [1] }), eps: () => ({ n: [1, 0], d: [1] }),
  mul: (a, b) => RQ.norm({ n: pmul(a.n, b.n), d: pmul(a.d, b.d) }),
  sub: (a, b) => RQ.norm({ n: padd(pmul(a.n, b.d), pmul(b.n, a.d).map(x => -x)), d: pmul(a.d, b.d) }),
  div: (a, b) => RQ.norm({ n: pmul(a.n, b.d), d: pmul(a.d, b.n) }),
  zero: a => a.n.every(x => Math.abs(x) < 1e-9),
  norm(a){
    let N = a.n.slice(), D = a.d.slice();
    const trim = P => { while (P.length > 1 && Math.abs(P[0]) < 1e-9) P.shift(); return P; };
    trim(N); trim(D);
    if (N.every(x => Math.abs(x) < 1e-9)) return { n: [0], d: [1] };
    while (N.length > 1 && D.length > 1 && Math.abs(N[N.length - 1]) < 1e-9 && Math.abs(D[D.length - 1]) < 1e-9) { N.pop(); D.pop(); }
    if (N.length > 1 && D.length > 1) { const G = pgcd(N, D); if (G.length > 1) { N = pdivm(N, G).q; D = pdivm(D, G).q; } }
    /* coeficientes enteros sin factor común; denominador con primer coeficiente positivo */
    let L = 1; N.concat(D).forEach(x => { const f = frac(x); if (f) L = L * f[1] / gcd(L, f[1]); });
    if (L < 1e6) { N = N.map(x => Math.round(x * L)); D = D.map(x => Math.round(x * L)); const g = N.concat(D).reduce((u, v) => gcd(u, Math.abs(v)), 0) || 1; N = N.map(x => x / g); D = D.map(x => x / g); }
    if (D[0] < 0) { N = N.map(x => -x); D = D.map(x => -x); }
    if (D.length === 1 && D[0] !== 1) { N = N.map(x => x / D[0]); D = [1]; }
    return { n: N, d: D };
  },
  tex: a => a.d.length === 1 && a.d[0] === 1 ? polyTeX(a.n, '\\varepsilon') : `\\dfrac{${polyTeX(a.n, '\\varepsilon')}}{${polyTeX(a.d, '\\varepsilon')}}`,
  at: (a, e) => { const ev = P => P.reduce((s, x) => s * e + x, 0); return ev(a.n) / ev(a.d); }
};
/* división y m. c. d. de polinomios (coeficientes de mayor a menor, con tolerancia) */
function pdivm(a, b){
  a = a.slice(); const q = [];
  while (a.length >= b.length) { const f = a[0] / b[0]; q.push(f); for (let i = 0; i < b.length; i++) a[i] -= f * b[i]; a.shift(); }
  return { q, r: a };
}
function pgcd(a, b){
  const cl = P => { const m = Math.max(...P.map(Math.abs)) || 1; P = P.map(x => Math.abs(x) < 1e-7 * m ? 0 : x / m); while (P.length > 1 && !P[0]) P.shift(); return P; };
  a = cl(a); b = cl(b); if (a.length < b.length) [a, b] = [b, a];
  for (let g = 0; g < 20 && b.length > 1; g++) { let d = pdivm(a, b).r; const ma = Math.max(...a.map(Math.abs)) || 1; d = d.map(x => Math.abs(x) < 1e-9 * ma ? 0 : x); const r = cl(d.length ? d : [0]); a = b; b = r; if (b.every(x => !x)) return a; }   // v92: el residuo se compara con a (antes nunca daba 0)
  return [1];
}
function routhSym(c){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0).map(RQ.c), c.filter((_, i) => i % 2 === 1).map(RQ.c)];
  while (T[1].length < RL(N, 1)) T[1].push(RQ.c(0));
  const fix = r => { if (RQ.zero(T[r][0]) && !T[r].every(RQ.zero)) T[r][0] = RQ.eps(); };
  fix(1);
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2], g = (R, i) => i < R.length ? R[i] : RQ.c(0);
    T.push(Array.from({ length: RL(N, r) }, (_, j) => RQ.div(RQ.sub(RQ.mul(A[0], g(B, j + 1)), RQ.mul(B[0], g(A, j + 1))), A[0]))); fix(r); }
  return T;
}
const EPS = [0.011, 0.023, 0.041, 1e-4];   // valores de prueba de ε (el último, para los signos cuando ε → 0⁺)
const rz = k => k === 1 ? 'raíz' : 'raíces';
const rootCount = c => { const rr = roots(c); return { rhp: rr.filter(w => w.re > 1e-5).length, jw: rr.filter(w => Math.abs(w.re) <= 1e-5).length, lhp: rr.filter(w => w.re < -1e-5).length }; };
const sup = p => ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶'][p] || '^' + p;

/* ------------------------------------------------------------------ datos del examen y variantes */
const ORIG = {
  q1: { c: [1, 3, 5, 6, 2] },
  q2: { A: 10, p: [1, 2, 3] },
  q3: { a: 2, b: 1, Kt: -1 },
  q5: { A: 5, p: [5] },
  q6: { a: 2, Kx: 10, et: 0.05 },
  q7: { A: 10, z: 1, m: 1, p: [2, 3], inp: 2 },
  e1: { c: [1, 2, 3, 6, 5, 3] },            // Nise, ejemplo 6.2 (cero en la primera columna)
  e2: { c: [1, 7, 6, 42, 8, 56] }           // Nise, ejemplo 6.4 (fila de ceros)
};
const denOf = p => p.reduce((acc, r) => pmul(acc, [1, r]), [1]);
function gen(seed){
  if (!seed) return JSON.parse(JSON.stringify(ORIG));
  const r = rng(seed), P = {};
  /* 1 · polinomio de 4.º orden (estable o no, mitad y mitad), sin ceros en la primera columna */
  { const want = r() < 0.5; let c;
    for (let g = 0; g < 2000; g++) { c = [1, r.int(1, 6), r.int(1, 12), r.int(1, 12), r.int(1, 10)]; const T = routh(c);
      if (!T || T.some(R => Math.abs(R[0]) < 0.05)) continue; if ((sgnCh(T.map(R => R[0])) === 0) === want) break; }
    P.q1 = { c }; }
  /* 2 · G = A/[(s+a)(s+b)(s+c)] con A por abajo o por arriba del límite */
  { const p = r.distinct(3, 1, 6).sort((x, y) => x - y), D = denOf(p), Ac = D[1] * D[2] - D[3];
    const A = r() < 0.55 ? r.int(1, Math.max(1, Math.floor(0.8 * Ac))) : r.int(Math.ceil(1.2 * Ac), Math.ceil(2 * Ac));
    P.q2 = { A, p }; }
  /* 3 · s³ + a s² + b s + K */
  { let a, b; do { a = r.int(1, 6); b = r.int(1, 6); } while (a * b < 2);
    const Kc = a * b; let Kt; do { Kt = r.pick([-1, -2, -3, -1, Kc + r.int(1, 6), 2 * Kc, Math.max(1, Math.round(Kc / 2))]); } while (Kt === 0 || Kt === Kc);
    P.q3 = { a, b, Kt }; }
  /* 5 · tipo 0 con escalón */
  P.q5 = r() < 0.5 ? { A: r.int(1, 20), p: [r.int(1, 8)] } : { A: r.int(2, 30), p: r.distinct(2, 1, 6).sort((x, y) => x - y) };
  /* 6 · K/[s(s+a)] con rampa */
  P.q6 = { a: r.int(1, 8), Kx: r.pick([4, 5, 8, 10, 20, 25]), et: r.pick([0.1, 0.05, 0.02]) };
  /* 7 · A(s+z)/[sᵐ(s+p)(s+q)], entrada al azar; lazo cerrado estable */
  for (let g = 0; g < 500; g++) {
    const m = r.pick([0, 1, 1, 2]), p = r.distinct(2, 1, 6).sort((x, y) => x - y); let z; do { z = r.int(1, 5); } while (p.includes(z));
    const A = r.int(2, 20), inp = r.pick([0, 1, 2, 2]), o = { A, z, m, p, inp };
    if (roots(q7char(o)).every(w => w.re < -0.02)) { P.q7 = o; break; }
  }
  if (!P.q7) P.q7 = JSON.parse(JSON.stringify(ORIG.q7));
  /* E1 · cero en la primera columna (solo ese elemento): 4.º orden [1, a, b, ab, d] o 5.º orden [1, a, b, ab, c, d] */
  for (let g = 0; g < 2000 && !P.e1; g++) {
    const a = r.int(1, 5), b = r.int(1, 6), c = r.pick([[1, a, b, a * b, r.int(1, 9)], [1, a, b, a * b, r.int(1, 9), r.int(1, 9)]]);
    const X = routhX(c, 1e-7); if (!X || X.zr >= 0 || X.er.length !== 1) continue;
    if (EPS.some(e => { const Y = routhX(c, e); return !Y || Y.er.length !== 1 || Y.T.some(R => Math.abs(R[0]) < 1e-12); })) continue;
    const s0 = X.T.map(R => Math.sign(R[0])), s1 = routhX(c, 1e-4).T.map(R => Math.sign(R[0]));
    if (s0.join() !== s1.join() || rootCount(c).jw) continue;
    P.e1 = { c };
  }
  if (!P.e1) P.e1 = JSON.parse(JSON.stringify(ORIG.e1));
  /* E2 · fila de ceros: (s + c)·P(s) con P par: s² + ω², s² − α² (raíz a la derecha) o (s² + α²)(s² + β²) */
  { const c = r.int(1, 8), k = r.pick([0, 0, 1, 2, 2]);
    let aux; if (k === 0) aux = [1, 0, r.pick([1, 2, 3, 4, 5, 9])]; else if (k === 1) aux = [1, 0, -r.pick([1, 2, 4, 9])];
    else { const u = r.distinct(2, 1, 9).sort((x, y) => x - y); aux = pmul([1, 0, u[0]], [1, 0, u[1]]); }
    P.e2 = { c: pmul([1, c], aux) }; }
  return P;
}
const q7char = o => padd(pmul(Array(o.m + 1).fill(0).map((_, i) => i ? 0 : 1), denOf(o.p)), [o.A, o.A * o.z]);
const G7TeX = o => `\\dfrac{${o.A}${fac(o.z)}}{${o.m === 0 ? '' : o.m === 1 ? 's' : 's^2'}${o.p.map(x => fac(x)).join('')}}`;
const INP = [{ nm: 'Escalón', art: 'el escalón', al: 'al escalón', t: 'escalón unitario', R: '\\tfrac{1}{s}', e: 'posición', K: 'K_p', f: 'e(\\infty)=\\dfrac{1}{1+K_p}', lim: 'K_p=\\lim_{s\\to0}G(s)' },
  { nm: 'Rampa', art: 'la rampa', al: 'a la rampa', t: 'rampa unitaria', R: '\\tfrac{1}{s^2}', e: 'velocidad', K: 'K_v', f: 'e(\\infty)=\\dfrac{1}{K_v}', lim: 'K_v=\\lim_{s\\to0}sG(s)' },
  { nm: 'Parábola', art: 'la parábola', al: 'a la parábola', t: 'parábola unitaria', R: '\\tfrac{1}{s^3}', e: 'aceleración', K: 'K_a', f: 'e(\\infty)=\\dfrac{1}{K_a}', lim: 'K_a=\\lim_{s\\to0}s^2G(s)' }];
/* constante de error K_i de A(s+z)/[sᵐ ∏(s+p)] para la entrada i (0 escalón, 1 rampa, 2 parábola) */
const kConst = (A, zs, m, ps, i) => i < m ? Infinity : i > m ? 0 : A * zs.reduce((x, y) => x * y, 1) / ps.reduce((x, y) => x * y, 1);
const eOf = (i, K) => i === 0 ? 1 / (1 + K) : 1 / K;

/* ------------------------------------------------------------------ preguntas */
const TK = [0.37, 1.3, 3.7, -2.1, 7.9];      // valores de prueba para las expresiones con K
const CH_TIPO = [0, 1, 2, 3].map(v => ({ v, l: 'Tipo ' + v }));
const CH_ERR = INP.map((x, v) => ({ v, l: `${x.nm} → error de ${x.e} (${tx(x.K)})` }));
const CH_EST = [{ v: 1, l: 'Sí, es estable' }, { v: 0, l: 'No, es inestable' }, { v: 2, l: 'Marginalmente estable' }];
const plView = (pts, extra) => {
  const all = pts.concat(extra || []).concat([{ re: 0, im: 0 }]);
  const x0 = Math.floor(Math.min(...all.map(p => p.re), -1)) - 1, x1 = Math.max(1, Math.ceil(Math.max(...all.map(p => p.re))) + 1);
  const Y = Math.max(2, Math.ceil(Math.max(...all.map(p => Math.abs(p.im)))) + 1);
  return { x0, x1, y0: -Y, y1: Y };
};
const rootsPl = c => roots(c).map(w => ({ t: 'x', re: w.re, im: w.im }));

function QS(P){
  const q1 = P.q1, q2 = P.q2, q3 = P.q3, q5 = P.q5, q6 = P.q6, q7 = P.q7;
  const ch2 = padd(denOf(q2.p), [q2.A]), den2 = denOf(q2.p);
  const ab = q3.a * q3.b, ch7 = q7char(q7);
  const g5 = { A: q5.A, z: [], m: 0, p: q5.p }, Kp5 = kConst(q5.A, [], 0, q5.p, 0);
  const K7 = kConst(q7.A, [q7.z], q7.m, q7.p, q7.inp);
  const G5 = `\\dfrac{${q5.A}}{${q5.p.map(x => fac(x)).join('')}}`;
  const e1 = P.e1, e2 = P.e2, X1 = routhX(e1.c, 1e-7), N1 = e1.c.length - 1, sg1 = X1.T.map(R => Math.sign(R[0])), rc1 = rootCount(e1.c);
  const X2 = routhX(e2.c, null), N2 = e2.c.length - 1, zr = X2.zr, pa = N2 - (zr - 1), rc2 = rootCount(e2.c), cs2 = sgnCh(X2.T.map(R => R[0]));
  const pows = (p0, k) => Array.from({ length: k }, (_, j) => `s${sup(p0 - 2 * j)}`);
  return [
  { n: 1, pts: 10, parte: 1, t: 'Tabla de Routh de un polinomio de 4.º orden',
    en: `Dado el siguiente polinomio característico:${TXD(polyTeX(q1.c))}`,
    inc: { a: 'Construye la tabla de Routh‑Hurwitz.', b: 'Determina si el sistema es estable.', x: 'Extra (no cuenta): ubica las raíces en el plano s.' },
    items: [
      { k: 'r', i: 'a', type: 'routh', w: 6, coef: () => q1.c },
      { k: 'cs', i: 'b', type: 'num', w: 1.5, l: 'Cambios de signo en la primera columna', ex: sgnCh(routh(q1.c).map(R => R[0])), arr: c => c.sc('r') },
      { k: 'est', i: 'b', type: 'ch', w: 1.5, l: '¿El sistema es estable?', opts: CH_EST, ex: sgnCh(routh(q1.c).map(R => R[0])) ? 0 : 1, arr: c => c.estFrom('cs', 'r') },
      { k: 'rhp', i: 'b', type: 'num', w: 1, l: 'Raíces en el semiplano derecho', ex: sgnCh(routh(q1.c).map(R => R[0])), arr: c => c.num('cs') ?? c.sc('r') },
      { k: 'pl', i: 'x', type: 'plane', w: 0, l: `Las ${q1.c.length - 1} raíces del polinomio`, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, ex: rootsPl(q1.c), view: plView(roots(q1.c)), tools: [q1.c.length - 1] }
    ],
    sol: () => solRouth(q1.c) + solFirst(q1.c) },

  { n: 2, pts: 15, parte: 1, t: 'Estabilidad de un lazo cerrado con Routh',
    en: `Un sistema con retroalimentación unitaria negativa tiene la siguiente función de transferencia:${TXD(`G(s)=\\dfrac{${q2.A}}{${polyTeX(den2)}}`)}`,
    inc: { a: 'Determina la estabilidad del sistema usando el criterio de Routh‑Hurwitz.', b: '¿Cuántas raíces del polinomio están en el semiplano derecho?', x: 'Extra (no cuenta): ubica los polos de lazo cerrado.' },
    items: [
      { k: 'ce', i: 'a', type: 'vec', w: 3, l: `Ecuación característica ${tx('1+G(s)=0')}: escribe sus coeficientes`, labels: [3, 2, 1, 0].map(p => `s${sup(p)}`), ex: ch2 },
      { k: 'r', i: 'a', type: 'routh', w: 6, coef: () => ch2, src: 'ce' },
      { k: 'cs', i: 'a', type: 'num', w: 2, l: 'Cambios de signo en la primera columna', ex: sgnCh(routh(ch2).map(R => R[0])), arr: c => c.sc('r') },
      { k: 'est', i: 'a', type: 'ch', w: 2, l: '¿El sistema es estable?', opts: CH_EST, ex: sgnCh(routh(ch2).map(R => R[0])) ? 0 : 1, arr: c => c.estFrom('cs', 'r') },
      { k: 'rhp', i: 'b', type: 'num', w: 2, l: 'Raíces en el semiplano derecho', ex: sgnCh(routh(ch2).map(R => R[0])), arr: c => c.num('cs') ?? c.sc('r') },
      { k: 'pl', i: 'x', type: 'plane', w: 0, l: 'Polos de lazo cerrado (raíces de 1 + G = 0)', marks: ['x'], sym: true, snap: 0.25, abs: 0.15, ex: rootsPl(ch2), view: plView(roots(ch2)), tools: [3] }
    ],
    sol: () => `<p>Con retroalimentación unitaria, ${tx('T(s)=\\dfrac{G}{1+G}')} y los polos de lazo cerrado son las raíces de ${tx('1+G(s)=0')}: el denominador más el numerador.</p>`
      + TXD(`${polyTeX(den2)} + ${q2.A} = ${polyTeX(ch2)} = 0`) + solRouth(ch2) + solFirst(ch2)
      + `<p>Atajo para 3.<sup>er</sup> orden ${tx('s^3+a_2s^2+a_1s+a_0')}: es estable si todos los coeficientes son positivos y ${tx('a_2a_1>a_0')}: ${tx(`${ch2[1]}\\cdot${ch2[2]}=${ch2[1] * ch2[2]}\\ ${ch2[1] * ch2[2] > ch2[3] ? '>' : '<'}\\ ${ch2[3]}`)}.</p>` },

  { n: 3, pts: 15, parte: 1, t: 'Rango de K para estabilidad',
    en: `Considera el sistema con la siguiente ecuación característica:${TXD(`${polyTeX([1, q3.a, q3.b])} + K = 0`)}`,
    inc: { a: 'Encuentra el rango de valores de K para que el sistema sea estable.', b: `¿Qué sucede si ${tx('K=' + n(q3.Kt))}? Justifica tu respuesta.`, x: 'Extra (no cuenta)' },
    TK: TK.concat([q3.Kt]),
    items: [
      { k: 'r', i: 'a', type: 'routh', w: 6, K: true, coef: K => [1, q3.a, q3.b, K] },
      { k: 'kmin', i: 'a', type: 'num', w: 1.5, l: 'Rango: K mayor que', ex: 0, pre: '', post: '< K' },
      { k: 'kmax', i: 'a', type: 'num', w: 1.5, l: 'y K menor que', ex: ab },
      { k: 'fc', i: 'b', type: 'vec', w: 2, l: `Primera columna con ${tx('K=' + n(q3.Kt))}`, labels: [3, 2, 1, 0].map(p => `s${sup(p)}`), ex: [1, q3.a, (ab - q3.Kt) / q3.a, q3.Kt], arr: c => c.colAt('r', 5) },
      { k: 'cs', i: 'b', type: 'num', w: 1, l: 'Cambios de signo', ex: sgnCh([1, q3.a, (ab - q3.Kt) / q3.a, q3.Kt]), arr: c => c.scVec('fc') },
      { k: 'est', i: 'b', type: 'ch', w: 1.5, l: `Con ${tx('K=' + n(q3.Kt))}, ¿el sistema es estable?`, opts: CH_EST, ex: q3.Kt > 0 && q3.Kt < ab ? 1 : 0, arr: c => { const v = c.num('cs') ?? c.scVec('fc'); return v == null ? null : v ? 0 : 1; } },
      { k: 'rhp', i: 'b', type: 'num', w: 1.5, l: 'Raíces en el semiplano derecho', ex: sgnCh([1, q3.a, (ab - q3.Kt) / q3.a, q3.Kt]), arr: c => c.num('cs') ?? c.scVec('fc') },
      { k: 'w', i: 'x', type: 'num', w: 0, l: `Con K = K<sub>crít</sub> el sistema oscila: frecuencia ${tx('\\omega')} (rad/s)`, ex: Math.sqrt(q3.b) },
      { k: 'pl', i: 'x', type: 'plane', w: 0, l: `Raíces con ${tx('K=' + n(q3.Kt))}`, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, ex: rootsPl([1, q3.a, q3.b, q3.Kt]), view: plView(roots([1, q3.a, q3.b, q3.Kt])), tools: [3] }
    ],
    sol: () => solQ3(q3) },

  { n: 4, pts: 10, parte: 1, t: 'Qué representa la tabla de Routh',
    en: 'Explica con tus propias palabras qué representa la tabla de Routh‑Hurwitz y cómo se relaciona con la estabilidad de un sistema de control.',
    inc: { a: 'Comprueba que lo entendiste (5 puntos)', b: 'Tu explicación y autoevaluación (5 puntos)' },
    items: [
      { k: 'i1', i: 'a', type: 'num', w: 1.25, l: 'La primera columna de una tabla es 1, 3, −2, 4, 5. ¿Cuántas raíces hay en el semiplano derecho?', ex: 2, wide: true },
      { k: 'i2', i: 'a', type: 'ch', w: 1.25, l: 'Si todos los elementos de la primera columna tienen el mismo signo, el sistema es…', opts: [{ v: 0, l: 'Estable' }, { v: 1, l: 'Inestable' }, { v: 2, l: 'Siempre marginalmente estable' }], ex: 0 },
      { k: 'i3', i: 'a', type: 'ch', w: 1.25, l: 'Una fila completa de ceros indica que…', opts: [{ v: 0, l: 'Hay raíces simétricas respecto al origen (por ejemplo ±jω): se sigue con la derivada del polinomio auxiliar.' }, { v: 1, l: 'El sistema es estable y la tabla termina ahí.' }, { v: 2, l: 'Solo hay que cambiar el cero por ε y seguir.' }], ex: 0 },
      { k: 'i4', i: 'a', type: 'ch', w: 1.25, l: `${tx('s^3+2s^2-s+4=0')}: sin hacer la tabla, ¿puede ser estable?`, opts: [{ v: 0, l: 'No: hay un coeficiente negativo (falla la condición necesaria).' }, { v: 1, l: 'Sí, si la primera columna sale positiva.' }, { v: 2, l: 'No se sabe sin calcular las raíces.' }], ex: 0 },
      { k: 'tx', i: 'b', type: 'text', w: 0, l: 'Tu explicación (como la escribirías en el examen)' },
      { k: 'ck', i: 'b', type: 'chk', w: 5, l: 'Autoevaluación: marca lo que sí mencionaste (1 punto cada uno)', model: MODEL4, list: [
        'Se arma con los coeficientes del polinomio (ecuación) característico, 1 + G(s)H(s) = 0.',
        'Cada fila nueva se calcula con las dos de arriba (regla del «determinante» 2×2 entre el primer elemento de la fila anterior).',
        'El número de cambios de signo en la primera columna es el número de raíces (polos de lazo cerrado) en el semiplano derecho.',
        'Estable ⇔ la primera columna no cambia de signo; así se sabe sin calcular las raíces.',
        'Mencioné los casos especiales (cero en la primera columna, fila de ceros) o su uso para hallar el rango de K.'] }
    ],
    sol: () => '' },

  { n: 5, pts: 10, parte: 2, t: 'Error al escalón de un sistema tipo 0',
    en: `Para un sistema con retroalimentación unitaria negativa con la siguiente función de transferencia:${TXD(`G(s)=${G5}`)}`,
    inc: { a: 'Calcula el error en estado estable para una entrada tipo escalón unitario.' },
    items: [
      { k: 'pl', i: 'a', type: 'plane', w: 2, l: 'Ubica los polos (×) y ceros (○) de G(s)', marks: ['x', 'o'], sym: true, snap: 0.5, abs: 0.2, ex: q5.p.map(x => ({ t: 'x', re: -x, im: 0 })), view: plView(q5.p.map(x => ({ re: -x, im: 0 }))) },
      { k: 'tipo', i: 'a', type: 'ch', w: 2, l: 'Tipo del sistema (polos de G en el origen)', opts: CH_TIPO, ex: 0, arr: c => c.tipoPl('pl') },
      { k: 'te', i: 'a', type: 'ch', w: 2, l: 'Entrada escalón: ¿qué error y qué constante usas?', opts: CH_ERR, ex: 0, wide: true },
      { k: 'kc', i: 'a', type: 'num', w: 2, inf: true, l: 'Valor de la constante', ex: Kp5 },
      { k: 'e', i: 'a', type: 'num', w: 2, inf: true, l: 'e(∞) =', ex: eOf(0, Kp5), arr: c => c.eFrom('te', 'kc') }
    ],
    sol: () => solErr(g5, 0, `G(s)=${G5}`) },

  { n: 6, pts: 15, parte: 2, t: 'Error a la rampa y efecto de K',
    en: `Un sistema tiene la siguiente función de transferencia en lazo cerrado con retroalimentación unitaria negativa:${TXD(`T(s)=\\dfrac{G(s)}{1+G(s)}\\quad\\text{con}\\quad G(s)=\\dfrac{K}{s${fac(q6.a)}}`)}`,
    inc: { a: 'Determina el tipo de sistema.', b: 'Calcula el error en estado estable para una entrada tipo rampa (puedes escribir K en la respuesta, p. ej. 3/K).', c: '¿Cómo afecta el valor de K al error?', x: 'Extra (no cuenta)' },
    TK: TK.concat([q6.Kx]),
    items: [
      { k: 'pl', i: 'a', type: 'plane', w: 2, l: 'Ubica los polos (×) y ceros (○) de G(s)', marks: ['x', 'o'], sym: true, snap: 0.5, abs: 0.2, ex: [{ t: 'x', re: 0, im: 0 }, { t: 'x', re: -q6.a, im: 0 }], view: plView([{ re: -q6.a, im: 0 }]) },
      { k: 'tipo', i: 'a', type: 'ch', w: 2, l: 'Tipo del sistema', opts: CH_TIPO, ex: 1, arr: c => c.tipoPl('pl') },
      { k: 'te', i: 'b', type: 'ch', w: 2, l: 'Entrada rampa: ¿qué error y qué constante usas?', opts: CH_ERR, ex: 1, wide: true },
      { k: 'kc', i: 'b', type: 'num', w: 2.5, K: true, inf: true, l: 'Valor de la constante (en términos de K)', ex: K => K / q6.a },
      { k: 'e', i: 'b', type: 'num', w: 2.5, K: true, inf: true, l: 'e(∞) =', ex: K => q6.a / K, arr: c => c.eFrom('te', 'kc') },
      { k: 'ef', i: 'c', type: 'ch', w: 2, l: 'Al aumentar K…', opts: [
        { v: 0, l: `El error disminuye: ${tx(`e=${q6.a}/K`)} es inversamente proporcional a K y nunca llega a cero.` },
        { v: 1, l: 'El error aumenta.' }, { v: 2, l: 'K no afecta el error porque el sistema es tipo 1.' },
        { v: 3, l: 'Con K suficientemente grande el error se vuelve exactamente cero.' }], ex: 0 },
      { k: 'e10', i: 'c', type: 'num', w: 1, l: `Con ${tx('K=' + q6.Kx)}, e(∞) =`, ex: q6.a / q6.Kx, arr: c => c.at('e', 5) },
      { k: 'kn', i: 'c', type: 'num', w: 1, l: `¿Qué K hace que ${tx('e(\\infty)=' + q6.et)}?`, ex: q6.a / q6.et },
      { k: 'stab', i: 'x', type: 'ch', w: 0, l: '¿Hay un límite para subir K por estabilidad?', opts: [
        { v: 0, l: `No: ${tx(`s^2+${q6.a}s+K`)} es estable para todo K > 0 (pero el sobrepaso crece, ${tx(`\\zeta=${n(q6.a / 2)}/\\sqrt{K}`)}).` },
        { v: 1, l: `Sí: se vuelve inestable para K > ${q6.a}.` }, { v: 2, l: 'Sí: se vuelve inestable para K > 1.' }], ex: 0 }
    ],
    sol: () => solErr({ A: 1, z: [], m: 1, p: [q6.a], K: true }, 1, `G(s)=\\dfrac{K}{s${fac(q6.a)}}`)
      + `<p><b>c)</b> ${tx(`e(\\infty)=\\dfrac{${q6.a}}{K}`)}: al aumentar K el error baja (es inversamente proporcional), pero nunca llega a cero mientras el sistema sea tipo 1. Con ${tx('K=' + q6.Kx)}: ${tx(`e=${q6.a}/${q6.Kx}=${n(q6.a / q6.Kx)}`)}. Para ${tx('e=' + q6.et)}: ${tx(`K=${q6.a}/${q6.et}=${n(q6.a / q6.et)}`)}.</p>`
      + `<p>Límite por estabilidad: el lazo cerrado es ${tx(`s^2+${q6.a}s+K=0`)}; con Routh (o porque todos los coeficientes de un polinomio de 2.º orden son positivos) es estable para todo ${tx('K>0')}. Lo que empeora es el transitorio: ${tx(`\\omega_n=\\sqrt K,\\ \\zeta=\\dfrac{${q6.a}}{2\\sqrt K}`)} baja y el sobrepaso sube.</p>` },

  { n: 7, pts: 15, parte: 2, t: `Error ${INP[q7.inp].al} y tipo del sistema`,
    en: `Considera un sistema con retroalimentación unitaria negativa con:${TXD(`G(s)=${G7TeX(q7)}`)}`,
    inc: { a: 'Determina el tipo de sistema.', b: `Calcula el error en estado estable para una entrada tipo ${INP[q7.inp].nm.toLowerCase()}.`, x: 'Extra (no cuenta): ¿el lazo cerrado es estable? (el error con el valor final solo vale si lo es)' },
    items: [
      { k: 'pl', i: 'a', type: 'plane', w: 3, l: `Ubica los polos (×) y ceros (○) de G(s)${q7.m > 1 ? ' (polo doble: pon dos ×; usa «+ Agregar» y escribe Re = 0)' : ''}`, marks: ['x', 'o'], sym: true, snap: 0.5, abs: 0.2, max: 8,
        ex: Array(q7.m).fill(0).map(() => ({ t: 'x', re: 0, im: 0 })).concat(q7.p.map(x => ({ t: 'x', re: -x, im: 0 })), [{ t: 'o', re: -q7.z, im: 0 }]), view: plView(q7.p.concat([q7.z]).map(x => ({ re: -x, im: 0 }))) },
      { k: 'tipo', i: 'a', type: 'ch', w: 3, l: 'Tipo del sistema', opts: CH_TIPO, ex: q7.m, arr: c => c.tipoPl('pl') },
      { k: 'te', i: 'b', type: 'ch', w: 3, l: `Entrada ${INP[q7.inp].nm.toLowerCase()}: ¿qué error y qué constante usas?`, opts: CH_ERR, ex: q7.inp, wide: true },
      { k: 'kc', i: 'b', type: 'num', w: 3, inf: true, l: 'Valor de la constante', ex: K7 },
      { k: 'e', i: 'b', type: 'num', w: 3, inf: true, l: 'e(∞) =', ex: eOf(q7.inp, K7), arr: c => c.eFrom('te', 'kc') },
      { k: 'ce', i: 'x', type: 'vec', w: 0, l: `Coeficientes de ${tx('1+G(s)=0')}`, labels: Array(ch7.length).fill(0).map((_, i) => `s${sup(ch7.length - 1 - i)}`), ex: ch7 },
      { k: 'r', i: 'x', type: 'routh', w: 0, coef: () => ch7, src: 'ce' },
      { k: 'est', i: 'x', type: 'ch', w: 0, l: '¿El lazo cerrado es estable?', opts: CH_EST, ex: 1, arr: c => c.estFrom(null, 'r') }
    ],
    sol: () => solErr({ A: q7.A, z: [q7.z], m: q7.m, p: q7.p }, q7.inp, `G(s)=${G7TeX(q7)}`)
      + `<p><b>Comprobación de estabilidad</b> (el valor final solo vale si el lazo cerrado es estable): ${tx('1+G(s)=0')} da</p>${TXD(polyTeX(ch7) + '=0')}` + solRouth(ch7) + solFirst(ch7) },

  { n: 8, pts: 10, parte: 2, t: 'Tipos de entrada y error en estado estable',
    en: 'Explica la diferencia entre los tipos de entrada (escalón, rampa, parábola) y cómo afectan el error en estado estable en sistemas de control.',
    inc: { a: 'Completa la tabla y las fórmulas (6 puntos)', b: 'Tu explicación y autoevaluación (4 puntos)' },
    items: [
      { k: 'g', i: 'a', type: 'grid', w: 4.5, l: 'Error en estado estable según el tipo del sistema y la entrada', rows: ['Tipo 0', 'Tipo 1', 'Tipo 2'], cols: ['Escalón', 'Rampa', 'Parábola'],
        opts: [{ v: 0, l: '0' }, { v: 1, l: 'Finito' }, { v: 2, l: '∞' }], ex: [[1, 2, 2], [0, 1, 2], [0, 0, 1]] },
      ...INP.map((x, i) => ({ k: 'f' + i, i: 'a', type: 'ch', w: 0.5, l: `Fórmula para la ${x.t}`, wide: true,
        opts: INP.map((y, v) => ({ v, l: tx(`${y.f.replace('e(\\infty)', 'e')},\\ ${y.lim}`) })), ex: i })),
      { k: 'tx', i: 'b', type: 'text', w: 0, l: 'Tu explicación (como la escribirías en el examen)' },
      { k: 'ck', i: 'b', type: 'chk', w: 4, l: 'Autoevaluación: marca lo que sí mencionaste (1 punto cada uno)', model: MODEL8, list: [
        'Describí cada entrada: escalón (posición constante, R = 1/s), rampa (velocidad constante, 1/s²) y parábola (aceleración constante, 1/s³).',
        'El error se calcula con el teorema del valor final, e(∞) = lím sE(s), y solo si el lazo cerrado es estable.',
        'Relacioné cada entrada con su constante: Kp (escalón), Kv (rampa), Ka (parábola).',
        'Expliqué que el tipo del sistema (integradores 1/s en G) decide si el error es 0, finito o ∞, y que subir K reduce el error finito.'] }
    ],
    sol: () => '' },

  { n: 9, lb: 'E1', pts: 10, parte: 3, extra: true, t: 'Caso especial: cero en la primera columna (ε)',
    en: `Determina cuántas raíces del siguiente polinomio están en el semiplano derecho:${TXD(polyTeX(e1.c) + '=0')}<p class="pp-mut">Al hacer la tabla aparece un <b>cero en la primera columna</b> (y el resto de esa fila no es cero): cámbialo por ${tx('\\varepsilon')}, un número positivo muy pequeño, y sigue la tabla con ${tx('\\varepsilon')}. Después mira el signo de cada elemento cuando ${tx('\\varepsilon\\to0^+')}.</p>`,
    inc: { a: `Construye la tabla con ${tx('\\varepsilon')}.`, b: `Signos de la primera columna con ${tx('\\varepsilon\\to0^+')} y conclusión.`, x: 'Extra (no cuenta): ubica las raíces.' },
    TK: EPS,
    items: [
      { k: 'r', i: 'a', type: 'routh', w: 5, sp: true, eps: true, coef: () => e1.c },
      { k: 'sg', i: 'b', type: 'sg', w: 2, l: `Signo de cada elemento de la primera columna (${tx('\\varepsilon\\to0^+')})`, labels: Array.from({ length: N1 + 1 }, (_, r) => `s${sup(N1 - r)}`), ex: sg1, arr: c => c.signsAt('r', 3) },
      { k: 'cs', i: 'b', type: 'num', w: 1, l: 'Cambios de signo', ex: sgnCh(sg1), arr: c => c.scSg('sg') ?? c.scAt('r', 3) },
      { k: 'rhp', i: 'b', type: 'num', w: 1, l: 'Raíces en el semiplano derecho', ex: rc1.rhp, arr: c => c.num('cs') ?? c.scSg('sg') },
      { k: 'est', i: 'b', type: 'ch', w: 1, l: '¿El sistema es estable?', opts: CH_EST, ex: rc1.rhp ? 0 : 1, arr: c => { const v = c.num('cs') ?? c.scSg('sg'); return v == null ? null : v ? 0 : 1; } },
      { k: 'pl', i: 'x', type: 'plane', w: 0, l: `Las ${N1} raíces`, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, ex: rootsPl(e1.c), view: plView(roots(e1.c)), tools: [N1] }
    ],
    sol: () => solEps(e1.c) },

  { n: 10, lb: 'E2', pts: 10, parte: 3, extra: true, t: 'Caso especial: fila completa de ceros',
    en: `Determina cuántas raíces del siguiente polinomio están en el semiplano derecho, en el izquierdo y sobre el eje ${tx('j\\omega')}:${TXD(polyTeX(e2.c) + '=0')}<p class="pp-mut">Si una <b>fila completa sale de ceros</b>, el polinomio tiene raíces simétricas respecto al origen. Arma el <b>polinomio auxiliar</b> P(s) con la fila de arriba (potencias que bajan de 2 en 2), derívalo y pon los coeficientes de ${tx('dP/ds')} en lugar de los ceros; luego sigue la tabla.</p>`,
    inc: { a: 'Encuentra la fila de ceros y el polinomio auxiliar.', b: 'Completa la tabla (con la derivada en lugar de la fila de ceros).', c: 'Conclusión.', x: 'Extra (no cuenta): ubica las raíces.' },
    items: [
      { k: 'zr', i: 'a', type: 'ch', w: 1, l: '¿Qué fila sale toda de ceros?', opts: Array.from({ length: N2 - 1 }, (_, j) => ({ v: N2 - 1 - j, l: `Fila ${tx(`s^{${N2 - 1 - j}}`)}` })), ex: N2 - zr },
      { k: 'aux', i: 'a', type: 'vec', w: 1.5, scale: true, l: `Polinomio auxiliar ${tx('P(s)')} (de la fila de arriba): coeficientes`, labels: pows(pa, X2.T[zr - 1].length), ex: X2.T[zr - 1] },
      { k: 'dp', i: 'a', type: 'vec', w: 1.5, scale: true, l: `Derivada ${tx('dP/ds')}: coeficientes`, labels: pows(pa - 1, X2.T[zr].length), ex: X2.T[zr], arr: c => c.deriv('aux', pa) },
      { k: 'r', i: 'b', type: 'routh', w: 3, sp: true, zr, coef: () => e2.c },
      { k: 'cs', i: 'c', type: 'num', w: 0.5, l: 'Cambios de signo en la primera columna', ex: cs2, arr: c => c.sc('r') },
      { k: 'rhp', i: 'c', type: 'num', w: 0.5, l: 'Raíces en el semiplano derecho', ex: rc2.rhp, arr: c => c.num('cs') ?? c.sc('r') },
      { k: 'jw', i: 'c', type: 'num', w: 0.5, l: `Raíces sobre el eje ${tx('j\\omega')}`, ex: rc2.jw },
      { k: 'lhp', i: 'c', type: 'num', w: 0.5, l: 'Raíces en el semiplano izquierdo', ex: rc2.lhp, arr: c => { const a = c.num('rhp'), b = c.num('jw'); return a == null || b == null ? null : N2 - a - b; } },
      { k: 'est', i: 'c', type: 'ch', w: 1, l: '¿Cómo es el sistema?', opts: CH_EST, ex: rc2.rhp ? 0 : rc2.jw ? 2 : 1 },
      { k: 'pl', i: 'x', type: 'plane', w: 0, l: `Las ${N2} raíces`, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, ex: rootsPl(e2.c), view: plView(roots(e2.c)), tools: [N2] }
    ],
    sol: () => solZero(e2.c) }
  ];
}
const MODEL4 = `<p>La tabla de Routh‑Hurwitz es un arreglo que se arma con los <b>coeficientes del polinomio característico</b> (el denominador del lazo cerrado, ${tx('1+G(s)H(s)=0')}). Las dos primeras filas son los coeficientes alternados; cada fila siguiente se calcula con las dos de arriba:</p>`
  + `<div class="pp-eq">${tx('b_1=\\dfrac{a_{n-1}a_{n-2}-a_na_{n-3}}{a_{n-1}}', true)}</div>`
  + `<p>Sirve para saber <b>cuántas raíces (polos de lazo cerrado) están en el semiplano derecho sin calcularlas</b>: el número de cambios de signo en la primera columna es igual al número de polos con parte real positiva. Por eso el sistema es <b>estable si y solo si la primera columna no cambia de signo</b>. Antes de hacer la tabla, si falta un coeficiente o alguno tiene otro signo, ya no es estable (condición necesaria).</p>`
  + `<p>Casos especiales: un cero en la primera columna se cambia por ${tx('\\varepsilon')} pequeño; una fila de ceros indica raíces simétricas respecto al origen (posibles polos sobre ${tx('j\\omega')}): se usa la derivada del polinomio auxiliar. Con una ganancia K como incógnita, la tabla da el <b>rango de K</b> para que sea estable y, en el límite, la frecuencia a la que oscila.</p>`;
const MODEL8 = `<p>Las entradas de prueba representan qué tan «exigente» es la referencia: el <b>escalón</b> (${tx('R=1/s')}) es un cambio súbito a una posición constante; la <b>rampa</b> (${tx('R=1/s^2')}) pide seguir una posición que crece a velocidad constante, y la <b>parábola</b> (${tx('R=1/s^3')}) una que crece con aceleración constante.</p>`
  + `<p>Con retroalimentación unitaria, ${tx('E(s)=\\dfrac{R(s)}{1+G(s)}')} y, si el lazo cerrado es estable, ${tx('e(\\infty)=\\lim_{s\\to0}sE(s)')}:</p>`
  + `<div class="pp-eq">${tx('e_{esc}=\\dfrac{1}{1+K_p},\\quad e_{ramp}=\\dfrac{1}{K_v},\\quad e_{par}=\\dfrac{1}{K_a}', true)}</div>`
  + `<p>con ${tx('K_p=\\lim G,\\ K_v=\\lim sG,\\ K_a=\\lim s^2G')}. El <b>tipo</b> (número de integradores ${tx('1/s')} en G) decide el resultado: un tipo 0 sigue al escalón con error finito y no sigue la rampa ni la parábola (∞); un tipo 1 tiene error 0 al escalón, finito a la rampa e ∞ a la parábola; un tipo 2 tiene error 0 al escalón y a la rampa y finito a la parábola. Entre más exigente la entrada, más integradores hacen falta; cuando el error es finito, subir la ganancia lo reduce (sin olvidar la estabilidad).</p>`;

/* ------------------------------------------------------------------ soluciones */
function routhHTML(T, N){
  return `<div class="pp-rts"><table class="pp-rtt"><tbody>${T.map((R, r) => `<tr><th>${tx(`s^{${N - r}}`)}</th>${R.map(v => `<td>${tx(n(v))}</td>`).join('')}${'<td></td>'.repeat(T[0].length - R.length)}</tr>`).join('')}</tbody></table></div>`;
}
function solRouth(c){
  const T = routh(c), N = c.length - 1;
  let s = `<p><b>Tabla.</b> Las dos primeras filas son los coeficientes alternados (${tx(`s^{${N}}`)}: ${c.filter((_, i) => i % 2 === 0).join(', ')}; ${tx(`s^{${N - 1}}`)}: ${c.filter((_, i) => i % 2 === 1).join(', ')}${(N + 1) % 2 ? ', 0' : ''}). Cada elemento nuevo se calcula con las dos filas de arriba:</p>`;
  const L = [];
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2], g = (R, i) => i < R.length ? R[i] : 0;
    T[r].forEach((v, j) => L.push(`s^{${N - r}}:\\ \\dfrac{(${n(A[0])})(${n(g(B, j + 1))})-(${n(B[0])})(${n(g(A, j + 1))})}{${n(A[0])}}=${nf(v)}`)); }
  s += `<div class="pp-eqs">${L.map(t => `<div class="pp-eq">${tx(t, true)}</div>`).join('')}</div>` + routhHTML(T, N);
  return s;
}
function solFirst(c){
  const T = routh(c), col = T.map(R => R[0]), cs = sgnCh(col), rr = roots(c);
  return `<p><b>Primera columna:</b> ${col.map(v => tx(n(v))).join(', ')} → <b>${cs} cambio${cs === 1 ? '' : 's'} de signo</b>, así que hay <b>${cs} ${rz(cs)} en el semiplano derecho</b> y el sistema <b>${cs ? 'es inestable' : 'es estable'}</b>.</p>`
    + `<p class="pp-mut">Comprobación (las raíces, con la calculadora › Ecuación): ${tx(rr.filter(w => w.im >= 0).map(w => w.im ? `${n(w.re)}\\pm j${n(w.im)}` : n(w.re)).join(',\\ '))}.</p>`;
}
function solEps(c){
  const N = c.length - 1, T = routhSym(c), X = routhX(c, 1e-7), er = X.er[0], sg = X.T.map(R => Math.sign(R[0])), cs = sgnCh(sg), rc = rootCount(c), rr = roots(c);
  const mx = T[0].length;
  return `<p>Las primeras filas salen como siempre; en la fila ${tx(`s^{${N - er}}`)} el primer elemento da 0 (y el resto no), así que se cambia por ${tx('\\varepsilon')} y se sigue con las mismas fórmulas:</p>`
    + `<div class="pp-rts"><table class="pp-rtt"><tbody>${T.map((Rw, r) => `<tr><th>${tx(`s^{${N - r}}`)}</th>${Rw.map(v => `<td>${tx(RQ.tex(v))}</td>`).join('')}${'<td></td>'.repeat(mx - Rw.length)}<td class="pp-sgc">${sg[r] > 0 ? '+' : '−'}</td></tr>`).join('')}</tbody></table></div>`
    + `<p class="pp-mut">La última columna es el signo de cada elemento de la primera columna cuando ${tx('\\varepsilon\\to0^+')} (por ejemplo, ${tx('\\tfrac{6\\varepsilon-7}{\\varepsilon}\\to-\\infty')} es negativo).</p>`
    + `<p><b>${cs} cambio${cs === 1 ? '' : 's'} de signo</b> → <b>${rc.rhp} ${rz(rc.rhp)} en el semiplano derecho</b>${rc.rhp ? ': el sistema es inestable' : ': el sistema es estable'}. (Da lo mismo con ${tx('\\varepsilon\\to0^-')}: el número de cambios no depende del signo que elijas para ε.)</p>`
    + `<p class="pp-mut">Raíces: ${tx(rr.filter(w => w.im >= -1e-12).sort((a, b) => b.re - a.re).map(w => w.im > 1e-9 ? `${n(w.re)}\\pm j${n(w.im)}` : n(w.re)).join(',\\ '))}.</p>`;
}
function solZero(c){
  const N = c.length - 1, X = routhX(c, null), T = X.T, zr = X.zr, pa = N - (zr - 1), A = T[zr - 1], rc = rootCount(c), rr = roots(c), cs = sgnCh(T.map(R => R[0]));
  const aux = A.map((v, j) => [v, pa - 2 * j]), auxP = []; aux.forEach(([v, p]) => { auxP[pa - p] = v; }); for (let i = 0; i <= pa; i++) if (auxP[i] == null) auxP[i] = 0;
  const der = A.slice(0, T[zr].length).map((v, j) => v * (pa - 2 * j)), derP = Array(pa).fill(0); der.forEach((v, j) => { derP[2 * j] = v; });
  const ar = roots(auxP), mx = T[0].length;
  return `<p>Con la fórmula de siempre, la fila ${tx(`s^{${N - zr}}`)} sale <b>toda de ceros</b>. El polinomio auxiliar se arma con la fila de arriba (${tx(`s^{${pa}}`)}), con potencias que bajan de 2 en 2:</p>`
    + TXD(`P(s)=${polyTeX(auxP)}\\qquad\\Rightarrow\\qquad \\dfrac{dP}{ds}=${polyTeX(derP)}`)
    + `<p>Los coeficientes de ${tx('dP/ds')} (${der.map(v => n(v)).join(', ')}) van en lugar de la fila de ceros y se sigue la tabla:</p>`
    + `<div class="pp-rts"><table class="pp-rtt"><tbody>${T.map((Rw, r) => `<tr${r === zr ? ' class="pp-zr"' : ''}><th>${tx(`s^{${N - r}}`)}</th>${Rw.map(v => `<td>${tx(nf(v).replace(/\\approx.*/, ''))}</td>`).join('')}${'<td></td>'.repeat(mx - Rw.length)}</tr>`).join('')}</tbody></table></div>`
    + `<p class="pp-mut">Puedes dividir una fila entre un número positivo (por ejemplo, la fila de ${tx('P(s)')} entre ${n(A[0])}) sin cambiar el resultado.</p>`
    + `<p><b>Lectura:</b> ${cs} cambio${cs === 1 ? '' : 's'} de signo → <b>${rc.rhp} ${rz(rc.rhp)} en el semiplano derecho</b>. Las raíces de ${tx('P(s)')} (${pa} en total) son simétricas: ${tx(ar.filter(w => w.im >= -1e-12).map(w => Math.abs(w.re) < 1e-6 ? `\\pm j${n(Math.abs(w.im))}` : w.im > 1e-6 ? `${n(w.re)}\\pm j${n(w.im)}` : n(w.re)).filter((v, i, L) => L.indexOf(v) === i).join(',\\ '))}`
    + `${rc.jw ? `, así que hay <b>${rc.jw} sobre el eje ${tx('j\\omega')}</b>` : ''}; ${N - pa === 1 ? 'la otra raíz sale' : `las otras ${N - pa} raíces salen`} de la parte de la tabla de arriba. Total: ${rc.rhp} a la derecha, ${rc.jw} sobre ${tx('j\\omega')} y ${rc.lhp} a la izquierda → `
    + `<b>${rc.rhp ? 'inestable' : rc.jw ? 'marginalmente estable (oscila sin crecer ni apagarse)' : 'estable'}</b>.</p>`
    + `<p class="pp-mut">Raíces: ${tx(rr.filter(w => w.im >= -1e-12).sort((a, b) => b.re - a.re).map(w => w.im > 1e-9 ? (Math.abs(w.re) < 1e-6 ? `\\pm j${n(w.im)}` : `${n(w.re)}\\pm j${n(w.im)}`) : n(w.re)).join(',\\ '))}.</p>`;
}
function solQ3(o){
  const a = o.a, b = o.b, ab = a * b, Kt = o.Kt, s1 = (ab - Kt) / a, rr = roots([1, a, b, Kt]), cs = sgnCh([1, a, s1, Kt]);
  return `<p><b>a)</b> Tabla con K como incógnita:</p>`
    + `<div class="pp-rts"><table class="pp-rtt"><tbody><tr><th>${tx('s^3')}</th><td>${tx('1')}</td><td>${tx(String(b))}</td></tr><tr><th>${tx('s^2')}</th><td>${tx(String(a))}</td><td>${tx('K')}</td></tr><tr><th>${tx('s^1')}</th><td>${tx(`\\dfrac{${ab}-K}{${a}}`)}</td><td>${tx('0')}</td></tr><tr><th>${tx('s^0')}</th><td>${tx('K')}</td><td>${tx('0')}</td></tr></tbody></table></div>`
    + TXD(`s^1:\\ \\dfrac{(${a})(${b})-(1)(K)}{${a}}=\\dfrac{${ab}-K}{${a}},\\qquad s^0:\\ \\dfrac{\\frac{${ab}-K}{${a}}\\,K-${a}\\cdot0}{\\frac{${ab}-K}{${a}}}=K`)
    + `<p>Para que no haya cambios de signo, toda la primera columna debe ser positiva:</p>`
    + TXD(`\\dfrac{${ab}-K}{${a}}>0\\ \\Rightarrow\\ K<${ab},\\qquad K>0\\qquad\\Rightarrow\\qquad \\boxed{0<K<${ab}}`)
    + `<p class="pp-mut">Extra: con ${tx(`K=${ab}`)} la fila ${tx('s^1')} es toda cero; el polinomio auxiliar de la fila ${tx('s^2')} es ${tx(`${a}s^2+${ab}=0\\Rightarrow s=\\pm j${n(Math.sqrt(b))}`)}: oscila a ${tx(`\\omega=${n(Math.sqrt(b))}`)} rad/s.</p>`
    + `<p><b>b)</b> Con ${tx('K=' + n(Kt))} la primera columna es ${tx(`1,\\ ${a},\\ \\dfrac{${ab}-(${n(Kt)})}{${a}}=${nf(s1)},\\ ${n(Kt)}`)} → <b>${cs} cambio${cs === 1 ? '' : 's'} de signo</b>: ${cs ? `<b>el sistema es inestable</b>, con ${cs} ${rz(cs)} en el semiplano derecho${Kt < 0 ? ' (además, con K negativo el polinomio tiene un coeficiente negativo: falla la condición necesaria)' : ` (${n(Kt)} queda fuera del rango 0 < K < ${ab})`}.` : `<b>el sistema es estable</b> (${n(Kt)} está dentro de 0 < K < ${ab}).`}</p>`
    + `<p class="pp-mut">Raíces con ${tx('K=' + n(Kt))}: ${tx(rr.filter(w => w.im >= 0).map(w => w.im ? `${n(w.re)}\\pm j${n(w.im)}` : n(w.re)).join(',\\ '))}.</p>`;
}
/* g = {A, z:[ceros], m, p:[polos], K?}; i = entrada */
function solErr(g, i, Gt){
  const I = INP[i], Kc = g.K ? null : kConst(g.A, g.z, g.m, g.p, i), num = g.K ? 'K' : g.A + g.z.map(x => fac(x)).join(''), dpp = g.p.map(x => fac(x)).join('');
  const pz = [...Array(g.m).fill('0'), ...g.p.map(x => n(-x))];
  let s = `<p><b>Tipo:</b> G tiene ${g.m === 0 ? 'ningún polo' : g.m === 1 ? 'un polo' : g.m + ' polos'} en el origen (polos: ${pz.join(', ')}${g.z.length ? '; cero' + (g.z.length > 1 ? 's' : '') + ': ' + g.z.map(x => n(-x)).join(', ') : ''}) → <b>tipo ${g.m}</b>.</p>`;
  s += `<p><b>Entrada ${I.t}</b> (${tx('R(s)=' + I.R)}) → error de ${I.e}: ${tx(I.f)}, con ${tx(I.lim)}.</p>`;
  const pw = i === 0 ? '' : i === 1 ? 's\\cdot' : 's^2\\cdot';
  const sm = g.m === 0 ? '' : g.m === 1 ? 's' : 's^2';
  if (g.K) {
    s += TXD(`${I.K}=\\lim_{s\\to0}s\\cdot\\dfrac{K}{s${dpp}}=\\dfrac{K}{${g.p.reduce((x, y) => x * y, 1)}}\\qquad\\Rightarrow\\qquad e(\\infty)=\\dfrac{1}{${I.K}}=\\boxed{\\dfrac{${g.p.reduce((x, y) => x * y, 1)}}{K}}`);
  } else {
    const val = Kc === Infinity ? '\\infty' : n(Kc), e = eOf(i, Kc);
    const sp = k => k === 1 ? 's' : 's^{' + k + '}';
    const sub = i === g.m ? `\\dfrac{${g.A}${g.z.map(x => '\\cdot' + x).join('')}}{${g.p.join('\\cdot')}}` : i > g.m ? `\\lim_{s\\to0}\\dfrac{${sp(i - g.m)}\\cdot ${num}}{${dpp}}` : `\\lim_{s\\to0}\\dfrac{${num}}{${sp(g.m - i)}${dpp}}`;
    s += TXD(`${I.K}=\\lim_{s\\to0}${pw}\\dfrac{${num}}{${sm}${dpp}}=${sub}=${val}`);
    s += TXD(`e(\\infty)=${i === 0 ? `\\dfrac{1}{1+${val === '\\infty' ? '\\infty' : val}}` : `\\dfrac{1}{${val}}`}=\\boxed{${e === Infinity ? '\\infty' : nf(e)}}`);
    s += `<p class="pp-mut">${e === Infinity ? `Error infinito: un sistema tipo ${g.m} no puede seguir ${I.art} (haría falta tipo ${i}).` : e === 0 ? `Error cero: el tipo ${g.m} es mayor que lo que pide ${I.art}.` : `Error finito: el tipo ${g.m} es justo el que pide ${I.art}; subir la ganancia lo reduce.`}</p>`;
  }
  return `<p>${tx(Gt)}</p>` + s;
}

/* ------------------------------------------------------------------ estado */
let SEC = null, BOX = null, ST = null, QQ = null, PL = {}, tick = 0, armT = 0;
const blank = (mode, seed) => ({ v: 1, mode: mode || 'p', seed: seed || 0, cc: ST ? ST.cc : 0, A: {}, chk: {}, sol: {}, ex: {}, t0: 0, el: 0, done: false, H: ST ? ST.H : [] });
function load(){ try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.v === 1 && o.A) return Object.assign(blank(), o); } catch (e) {} return null; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
const key = (q, k, c) => `${q}:${k}${c != null ? ':' + c : ''}`;
const hasAns = () => Object.keys(ST.A).some(k => ST.A[k] !== '' && ST.A[k] != null);

/* ---- lectura de lo escrito → valores en los puntos de prueba */
function pv(raw, o, ts){
  let s = String(raw == null ? '' : raw).trim();
  if (!s) return { empty: true };
  s = s.replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/');
  if (o.inf && /^\+?(∞|inf|infinito|infinity)$/i.test(s)) return { ok: true, v: ts.map(() => Infinity) };
  if (/^[-+]?\d+,\d+$/.test(s)) s = s.replace(',', '.');
  s = s.replace(/ε|Ɛ|eps/gi, 'ε');
  if (/ε/.test(s) && !o.eps) return { err: 'Aquí no va ε.' };
  if (o.eps) s = s.replace(/ε/g, 'y');
  const hasK = /[kK]/.test(s) || (o.eps && /y/.test(s));
  if (/[kK]/.test(s) && !o.K) return { err: 'Aquí va un número (sin K).' };
  if (!hasK) { const x = Number(s); if (Number.isFinite(x)) return { ok: true, v: ts.map(() => x) }; }
  const E = window.LGDRCalc && window.LGDRCalc.engine;
  if (!E) return { err: 'Escribe solo un número (la calculadora aún no carga).' };
  let node; try { node = E.parse(s.replace(/[kK]/g, 'x')); } catch (e) { return { err: 'No entiendo lo que escribiste (revisa paréntesis y signos).' }; }
  const env = calcEnv(), vars = !hasK && usesVars(node);
  try { const v = ts.map(t => { const z = E.evaluate(node, { deg: true, ans: env.ans, vars: Object.assign({}, env.vars, hasK ? (o.eps ? { y: { re: t, im: 0 } } : { x: { re: t, im: 0 } }) : {}) });
      if (!Number.isFinite(z.re) || Math.abs(z.im) > 1e-9 * Math.max(1, Math.abs(z.re))) throw 0; return z.re; });
    return { ok: true, v, vars }; }
  catch (e) { return { err: 'Error matemático en lo que escribiste.' }; }
}
const same1 = (a, b) => (!Number.isFinite(a) || !Number.isFinite(b)) ? a === b : close(a, b, { tol: 0.01, abs: 1e-3 });
const eqv = (a, b) => !!a && !!b && a.length === b.length && a.every((x, i) => same1(x, b[i]));
const arrOf = (ex, ts) => ts.map(t => typeof ex === 'function' ? ex(t) : ex);
/* fila del alumno = fila esperada × λ > 0 (multiplicar una fila por un positivo no cambia la tabla) */
function rowScaled(S, E){
  if (S.some(x => !x) || !E.length) return false;
  let lam = null;
  for (let j = 0; j < E.length; j++) for (let t = 0; t < E[j].length; t++) {
    if (Math.abs(E[j][t]) > 1e-9) { const l = S[j][t] / E[j][t]; if (!(l > 0)) return false; if (lam == null) lam = l; else if (!close(l, lam, { tol: 0.01, abs: 1e-6 })) return false; }
    else if (Math.abs(S[j][t]) > 1e-6) return false;
  }
  return lam != null;
}

/* ------------------------------------------------------------------ calificación */
function gradeQ(q){
  const qn = q.n, ts = q.TK || TK, out = {}, ctx = mkCtx(q, out);
  let pts = 0, max = 0;
  q.items.forEach(it => { const r = gradeItem(q, it, ts, ctx); out[it.k] = r; if (it.w) { max += it.w; pts += it.w * (r.frac || 0); } });
  return { pts, max, items: out };
}
function mkCtx(q, out){
  const ts = q.TK || TK, qn = q.n;
  const it = k => q.items.find(x => x.k === k);
  const c = {
    num: k => { const p = pv(ST.A[key(qn, k)], { inf: true }, [1]); return p.ok ? p.v[0] : null; },
    at: (k, idx) => { const I = it(k); const p = pv(ST.A[key(qn, k)], { K: !!I.K, inf: true }, ts); return p.ok ? ts.map(() => p.v[idx]) : null; },
    table: k => stuTable(q, it(k), ts),
    colAt: (k, idx) => { const T = c.table(k); if (!T || T.some(R => !R[0])) return null; return T.map(R => R[0][idx]); },
    sc: k => { const col = c.colAt(k, 0); return col && col.every(x => Math.abs(x) > 1e-9) ? sgnCh(col) : null; },
    scVec: k => { const I = it(k), v = I.labels.map((_, i) => pv(ST.A[key(qn, k, i)], {}, [1])); return v.every(p => p.ok && Math.abs(p.v[0]) > 1e-9) ? sgnCh(v.map(p => p.v[0])) : null; },
    estFrom: (csk, rk) => { const v = (csk ? c.num(csk) : null) ?? (rk ? c.sc(rk) : null); return v == null ? null : v ? 0 : 1; },
    signsAt: (k, idx) => { const col = c.colAt(k, idx); return col ? col.map(Math.sign) : null; },
    scAt: (k, idx) => { const col = c.colAt(k, idx); return col && col.every(x => Math.abs(x) > 1e-12) ? sgnCh(col) : null; },
    scSg: k => { const I = it(k), v = I.ex.map((_, i) => ST.A[key(qn, k, i)]); return v.every(x => x != null && x !== '') ? sgnCh(v.map(Number)) : null; },
    deriv: (k, p0) => { const I = it(k), v = I.ex.map((_, i) => pv(ST.A[key(qn, k, i)], {}, [1])); if (!v.every(x => x.ok)) return null; return it('dp').ex.map((_, j) => v[j].v[0] * (p0 - 2 * j)); },
    tipoPl: k => { const L = readPts(ST.A[key(qn, k)]); return L.length ? L.filter(p => p.t === 'x' && Math.hypot(p.re, p.im) < 0.2).length : null; },
    eFrom: (tek, kck) => { const te = ST.A[key(qn, tek)], I = it(kck); if (te == null) return null; const p = pv(ST.A[key(qn, kck)], { K: !!I.K, inf: true }, ts); return p.ok ? p.v.map(K => eOf(+te, K)) : null; }
  };
  return c;
}
/* tabla del alumno: T[r][j] = valores en los puntos de prueba (o null) */
function stuTable(q, it, ts){
  const N = it.coef(1).length - 1, T = [];
  for (let r = 0; r <= N; r++) { T.push(Array.from({ length: RL(N, r) }, (_, j) => { const p = pv(ST.A[key(q.n, it.k, r + '.' + j)], { K: !!it.K, eps: !!it.eps }, ts); return p.ok ? p.v : null; })); }
  return T;
}
function expTable(it, ts){
  const per = ts.map(t => it.sp ? (routhX(it.coef(), it.eps ? t : null) || {}).T : routh(it.coef(t)));
  return per[0].map((R, r) => R.map((_, j) => per.map(T => T ? T[r][j] : NaN)));
}
function gradeItem(q, it, ts, ctx){
  const qn = q.n;
  const one = (raw, ex, opt, arr) => {
    const p = pv(raw, opt, opt.K ? ts : [1]);
    if (p.empty) return { st: 'vacio' }; if (p.err) return { st: 'err', msg: p.err };
    const E = arrOf(ex, opt.K ? ts : [1]);
    if (eqv(p.v, E)) return { st: 'ok' };
    if (arr) { const A = opt.K ? arr : arr && [arr[0]]; if (A && eqv(p.v, A) && !eqv(A, E)) return { st: 'arr' }; }
    return { st: 'no' };
  };
  const toArr = v => v == null ? null : Array.isArray(v) ? v : ts.map(() => v);
  switch (it.type) {
    case 'num': { const r = one(ST.A[key(qn, it.k)], it.ex, { K: !!it.K, inf: !!it.inf }, it.arr ? toArr(it.arr(ctx)) : null); r.frac = r.st === 'ok' || r.st === 'arr' ? 1 : 0; return r; }
    case 'ch': { const v = ST.A[key(qn, it.k)]; if (v == null) return { st: 'vacio', frac: 0 };
      if (+v === it.ex) return { st: 'ok', frac: 1 }; const a = it.arr ? it.arr(ctx) : null;
      return a != null && +v === +a && +a !== it.ex ? { st: 'arr', frac: 1 } : { st: 'no', frac: 0 }; }
    case 'vec': { const A = it.arr ? it.arr(ctx) : null, cells = it.ex.map((ex, i) => one(ST.A[key(qn, it.k, i)], ex, {}, A ? [A[i]] : null));
      if (it.scale && cells.some(x => x.st !== 'ok')) { const V = it.ex.map((_, i) => { const p = pv(ST.A[key(qn, it.k, i)], {}, [1]); return p.ok ? p.v : null; });
        if (rowScaled(V, it.ex.map(x => [x]))) cells.forEach(x => { x.st = 'ok'; });
        else if (A && rowScaled(V, A.map(x => [x]))) cells.forEach(x => { x.st = 'arr'; }); }
      const g = cells.filter(x => x.st === 'ok' || x.st === 'arr').length; return { cells, frac: g / cells.length, st: g === cells.length ? (cells.some(x => x.st === 'arr') ? 'arr' : 'ok') : cells.every(x => x.st === 'vacio') ? 'vacio' : 'no' }; }
    case 'routh': {
      const E = expTable(it, ts), S = stuTable(q, it, ts), N = E.length - 1, cells = {};
      let src = null; if (it.src) { const I = q.items.find(x => x.k === it.src); const cv = I.ex.map((_, i) => { const p = pv(ST.A[key(qn, it.src, i)], {}, [1]); return p.ok ? ts.map(() => p.v[0]) : null; });
        if (cv.every(Boolean)) src = [cv.filter((_, i) => i % 2 === 0), cv.filter((_, i) => i % 2 === 1)]; }
      const z = ts.map(() => 0), g = (R, i) => i < R.length ? R[i] : z;
      for (let r = 0; r <= N; r++) {
        let D = null;   // fila que sale con lo que escribiste arriba (arrastre)
        if (r < 2 && src) D = Array.from({ length: E[r].length }, (_, j) => src[r][j] || z);
        if (r >= 2) { const A = S[r - 1], B = S[r - 2];
          if (A[0] && A.every(Boolean) && B.every(Boolean) && A[0].every(x => Math.abs(x) > 1e-9)) D = E[r].map((_, j) => ts.map((_, t) => (A[0][t] * g(B, j + 1)[t] - B[0][t] * g(A, j + 1)[t]) / A[0][t]));
          /* fila de ceros esperada: con lo que escribiste, la derivada del auxiliar de tu fila de arriba */
          if (it.sp && r === it.zr && A.every(Boolean)) { const p0 = N - (r - 1); D = E[r].map((_, j) => A[j].map(v => v * (p0 - 2 * j))); }
          /* un cero en la primera columna se escribe como ε */
          if (it.eps && D) D[0] = D[0].map((v, t) => Math.abs(v) < 1e-9 ? ts[t] : v); }
        /* una fila × positivo vale si tiene 2 celdas o más (o depende de K); con una sola celda cualquier positivo «escalaría» */
        const canSc = E[r].filter(c => c.some(x => Math.abs(x) > 1e-12)).length > 1 || !!it.K || !!it.eps, okRow = canSc && rowScaled(S[r], E[r]), arrRow = canSc && D && !okRow && rowScaled(S[r], D);
        E[r].forEach((ev, j) => { const raw = ST.A[key(qn, it.k, r + '.' + j)], p = pv(raw, { K: !!it.K, eps: !!it.eps }, ts);
          let st; if (p.empty) st = 'vacio'; else if (p.err) st = 'err'; else if (eqv(p.v, ev) || okRow) st = 'ok'; else if (D && (eqv(p.v, D[j]) || arrRow)) st = 'arr'; else st = 'no';
          cells[r + '.' + j] = { st, msg: p.err }; });
      }
      const L = Object.values(cells), gd = L.filter(x => x.st === 'ok' || x.st === 'arr').length;
      return { cells, frac: gd / L.length, st: gd === L.length ? (L.some(x => x.st === 'arr') ? 'arr' : 'ok') : L.every(x => x.st === 'vacio') ? 'vacio' : 'no' };
    }
    case 'plane': { const got = expandPts(readPts(ST.A[key(qn, it.k)]), it); if (!got.length) return { st: 'vacio', frac: 0 };
      const m = matchPts(got, it.ex, it); return { st: m.ok ? 'ok' : 'no', frac: m.ok ? 1 : m.h / Math.max(m.n, m.m), m }; }
    case 'sg': { const A = it.arr ? it.arr(ctx) : null, cells = it.ex.map((ex, i) => { const v = ST.A[key(qn, it.k, i)]; if (v == null || v === '') return { st: 'vacio' };
        return +v === ex ? { st: 'ok' } : A && A[i] != null && +v === A[i] && A[i] !== ex ? { st: 'arr' } : { st: 'no' }; });
      const g = cells.filter(x => x.st === 'ok' || x.st === 'arr').length; return { cells, frac: g / cells.length, st: g === cells.length ? (cells.some(x => x.st === 'arr') ? 'arr' : 'ok') : cells.every(x => x.st === 'vacio') ? 'vacio' : 'no' }; }
    case 'grid': { const cells = it.ex.map((R, r) => R.map((ex, c) => { const v = ST.A[key(qn, it.k, r + '.' + c)]; return v == null || v === '' ? 'vacio' : +v === ex ? 'ok' : 'no'; }));
      const L = cells.flat(), g = L.filter(x => x === 'ok').length; return { cells, frac: g / L.length, st: g === L.length ? 'ok' : L.every(x => x === 'vacio') ? 'vacio' : 'no' }; }
    case 'chk': { const on = it.list.filter((_, i) => ST.A[key(qn, it.k, i)]).length, shown = chkOpen(q);
      return { st: shown ? (on === it.list.length ? 'ok' : on ? 'no' : 'vacio') : 'pend', frac: shown ? on / it.list.length : 0 }; }
    default: return { st: 'na', frac: 0 };
  }
}
const chkOpen = q => ST.done || (ST.mode === 'p' && (ST.ex[q.n] || ST.sol[q.n]));

/* ------------------------------------------------------------------ dibujo */
const ST_TXT = { ok: '✓', arr: '✓', no: '✗', err: '✗' };
function inputHTML(qn, it, c, extra){
  const v = ST.A[key(qn, it.k, c)] ?? '';
  return `<input class="pp-in" data-ans data-q="${qn}" data-k="${it.k}"${c != null ? ` data-c="${c}"` : ''} data-label="${esc(extra || '')}" value="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next"${ST.done ? ' readonly' : ''}>`;
}
function itemHTML(q, it){
  const qn = q.n, L = it.l || '', lab = strip(L);
  switch (it.type) {
    case 'num': return `<div class="pp-it pp-num${it.wide ? ' wide' : ''}" data-it="${it.k}"><label class="en-f"><span class="en-fl">${L}</span><span class="en-fi">${inputHTML(qn, it, null, `${qn}. ${lab}`)}<span class="en-st" aria-hidden="true"></span></span><span class="en-pv" data-pv></span></label>${it.inf ? `<button type="button" class="btn sm pp-inf" data-inf title="Escribir ∞">∞</button>` : ''}</div>`;
    case 'ch': return `<div class="pp-it pp-ch${it.wide || it.opts.some(o => strip(o.l).length > 26) ? ' wide' : ''}" data-it="${it.k}"><span class="pp-cl">${L}</span><div class="pp-opts" role="group">${it.opts.map(o => `<button type="button" class="pp-op" data-op="${o.v}" aria-pressed="${ST.A[key(qn, it.k)] == o.v}"${ST.done ? ' disabled' : ''}>${o.l}</button>`).join('')}</div><span class="pp-cst" aria-hidden="true"></span></div>`;
    case 'vec': return `<div class="pp-it pp-vec" data-it="${it.k}"><span class="pp-cl">${L}</span><div class="pp-vr">${it.labels.map((lb, i) => `<label class="pp-vc"><span>${lb}</span>${inputHTML(qn, it, i, `${qn}. ${lab} · ${lb}`)}</label>`).join('')}</div></div>`;
    case 'routh': { const N = it.coef(1).length - 1, C = RL(N, 0);
      return `<div class="pp-it pp-rt" data-it="${it.k}"><span class="pp-cl">Tabla de Routh${it.K ? ' (puedes escribir K: p. ej. <code>(2-K)/2</code>)' : ''}${it.eps ? ' (escribe ε con el botón o como <code>eps</code>: p. ej. <code>(6ε-7)/ε</code>)' : ''}${it.zr ? ' (en la fila de ceros escribe los coeficientes de dP/ds)' : ''}</span>${it.eps && !ST.done ? '<div class="pp-tl"><button type="button" class="btn sm pp-epsb" data-epsins title="Escribir ε en la celda donde estabas">Escribir ε</button></div>' : ''}<div class="pp-rtw"><table class="pp-rtg"><tbody>${Array.from({ length: N + 1 }, (_, r) => `<tr><th>s${sup(N - r)}</th>${Array.from({ length: C }, (_, j) => j < RL(N, r) ? `<td data-cell="${r}.${j}">${inputHTML(qn, it, r + '.' + j, `${qn}. Routh s${sup(N - r)} · col. ${j + 1}`)}<span class="pp-cpv" data-cpv></span></td>` : `<td class="pp-0" data-cell0="${r}.${j}"></td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="pp-hint">Escribe números o expresiones (<code>(3*5-6)/3</code>, <code>50/6</code>). Escribe <b>0</b> en las celdas que valgan cero. Una fila multiplicada por un número positivo también vale.</p></div>`; }
    case 'plane': return `<div class="pp-it pp-pl" data-it="${it.k}"><span class="pp-cl">${L}</span>${it.tools ? `<div class="pp-tl"><button type="button" class="btn sm" data-eqn="${it.tools[0]}">Calculadora: Ecuación · grado ${it.tools[0]}</button><span class="pp-mut">y «→ las ${it.tools[0]} raíces»</span></div>` : ''}<div class="en-pl" data-pl="${qn}:${it.k}"></div></div>`;
    case 'sg': return `<div class="pp-it pp-vec pp-sgi" data-it="${it.k}"><span class="pp-cl">${L}</span><div class="pp-vr">${it.labels.map((lb, i) => { const v = ST.A[key(qn, it.k, i)]; return `<label class="pp-vc" data-cell="${i}"><span>${lb}</span><select data-q="${qn}" data-k="${it.k}" data-c="${i}" aria-label="${esc('Signo ' + lb)}"${ST.done ? ' disabled' : ''}><option value="">—</option><option value="1"${v === 1 ? ' selected' : ''}>+</option><option value="-1"${v === -1 ? ' selected' : ''}>−</option></select></label>`; }).join('')}</div></div>`;
    case 'grid': return `<div class="pp-it pp-gr" data-it="${it.k}"><span class="pp-cl">${L}</span><div class="pp-grw"><table class="pp-grt"><thead><tr><th></th>${it.cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${it.rows.map((rw, r) => `<tr><th>${rw}</th>${it.cols.map((_, c) => { const v = ST.A[key(qn, it.k, r + '.' + c)]; return `<td data-cell="${r}.${c}"><select data-q="${qn}" data-k="${it.k}" data-c="${r}.${c}" aria-label="${esc(rw + ', ' + it.cols[c])}"${ST.done ? ' disabled' : ''}><option value="">—</option>${it.opts.map(o => `<option value="${o.v}"${v != null && v !== '' && +v === o.v ? ' selected' : ''}>${o.l}</option>`).join('')}</select></td>`; }).join('')}</tr>`).join('')}</tbody></table></div></div>`;
    case 'text': return `<div class="pp-it pp-tx" data-it="${it.k}"><label class="pp-cl" for="pp-t${qn}">${L}</label><textarea id="pp-t${qn}" data-q="${qn}" data-k="${it.k}" rows="5" placeholder="Escribe aquí tu respuesta…"${ST.done ? ' readonly' : ''}>${esc(ST.A[key(qn, it.k)] || '')}</textarea></div>`;
    case 'chk': { const open = chkOpen(q);
      return `<div class="pp-it pp-ck" data-it="${it.k}">${open ? `<div class="pp-model"><span class="en-sh">Respuesta modelo</span>${it.model}</div><span class="pp-cl">${L}</span><ul class="pp-ckl">${it.list.map((t, i) => `<li><label><input type="checkbox" data-q="${qn}" data-k="${it.k}" data-c="${i}"${ST.A[key(qn, it.k, i)] ? ' checked' : ''}> <span>${esc(t)}</span></label></li>`).join('')}</ul>`
        : `<p class="pp-mut">${ST.mode === 'x' ? 'Al entregar verás la respuesta modelo y te calificarás tú con la lista.' : 'Cuando termines de escribir, toca «Comprobar» o «Ver solución»: aparece la respuesta modelo y una lista para calificarte.'}</p>`}</div>`; }
  }
  return '';
}
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
function qHTML(q){
  const groups = [...new Set(q.items.map(it => it.i))];
  return `<article class="card pp-q" data-q="${q.n}" id="pp-q${q.n}">
    <header class="pp-qh"><span class="pp-qn${q.lb ? ' x' : ''}">${q.lb || q.n}</span><div class="pp-qt"><h3>${q.t}</h3><span class="pp-pts">${q.extra ? 'Extra · práctica (no cuenta en los 100)' : q.pts + ' pts'}</span></div><span class="pp-sc" data-sc></span></header>
    <div class="pp-en">${q.en}</div>
    ${groups.map(g => `<section class="pp-inc${g === 'x' ? ' x' : ''}" data-g="${g}"><h4>${g === 'x' ? '' : `<span class="pp-ik">${g})</span> `}${q.inc[g] || ''}</h4><div class="pp-its">${q.items.filter(it => it.i === g).map(it => itemHTML(q, it)).join('')}</div></section>`).join('')}
    <div class="pp-fb" data-fb></div>
    ${ST.mode === 'p' && !ST.done ? `<div class="pp-act"><button type="button" class="btn primary" data-chkq>Comprobar</button><button type="button" class="btn" data-solq aria-expanded="${!!ST.sol[q.n]}">${ST.sol[q.n] ? 'Ocultar solución' : 'Ver solución'}</button><button type="button" class="btn" data-clrq>Borrar</button></div>` : ''}
    <div class="pp-sol" data-sol${(ST.sol[q.n] || ST.done) && q.sol() ? '' : ' hidden'}>${(ST.sol[q.n] || ST.done) ? solBlock(q) : ''}</div>
  </article>`;
}
function solBlock(q){ const s = q.sol(); return s ? `<span class="en-sh">Solución</span>${s}` : ''; }

function render(){
  dropPlanes();
  const done = ST.done, run = ST.mode === 'x' && ST.t0 && !done;
  QQ = QS(gen(ST.seed)).filter(q => !q.extra || (ST.mode === 'p' && !done));
  const head = `<div class="card pp-head">
    <div class="pp-ht"><div><p class="pp-eye">Departamento de Ingeniería Mecatrónica · Control</p><h3>Examen de competencia I</h3><p class="pp-mut">90 minutos · Parte I: Routh‑Hurwitz (50 pts) · Parte II: error en estado estable (50 pts)</p></div>
      <div class="pp-big" data-tot></div></div>
    <div class="pp-set">
      <div class="pp-sg"><span>Modo</span><div class="seg"><button type="button" data-mode="p" aria-pressed="${ST.mode === 'p'}">Práctica</button><button type="button" data-mode="x" aria-pressed="${ST.mode === 'x'}">Simulacro 90 min</button></div></div>
      <div class="pp-sg"><span>Datos</span><div class="seg"><button type="button" data-seed="0" aria-pressed="${!ST.seed}">Examen original</button><button type="button" data-seed="v" aria-pressed="${!!ST.seed}">Variante</button></div>${ST.seed ? `<button type="button" class="btn sm" data-seed="n">Otra variante</button>` : ''}</div>
      ${ST.mode === 'x' ? `<div class="pp-sg"><span>Calculadora</span><div class="seg"><button type="button" data-cc="0" aria-pressed="${!ST.cc}">No (como el real)</button><button type="button" data-cc="1" aria-pressed="${!!ST.cc}">Sí</button></div></div>` : ''}
    </div>
    <p class="pp-warn" data-warn hidden></p>
    <details class="pp-how"${ST.mode === 'x' ? '' : ' open'}><summary>Cómo se usa</summary>
      <ul><li><b>Práctica:</b> responde y toca «Comprobar» en cada pregunta; «Ver solución» muestra el procedimiento. Los botones de la calculadora (abajo a la derecha) sirven para las raíces (Ecuación) y las cuentas.</li>
      <li><b>Simulacro:</b> 90 minutos, sin calificar hasta «Entregar». Al final ves tu calificación sobre 100, cada pregunta marcada y las soluciones.</li>
      <li><b>Tablas de Routh:</b> llena cada celda (también las dos primeras filas, con los coeficientes). Acepta expresiones como <code>(3*5-6)/3</code> y, en la pregunta 3, la K (<code>(2-K)/2</code>).</li>
      <li><b>Plano s:</b> elige Polo × o Cero ○ y toca el plano; arrastra para mover, «Quitar» para borrar. El imán pega a la cuadrícula.</li>
      <li><b>Error:</b> elige el tipo de entrada/constante y escribe el valor; para infinito toca <b>∞</b> (o escribe <code>inf</code>).</li>
      <li><b>Con arrastre:</b> si un resultado sale bien con un valor equivocado que escribiste antes, cuenta completo.</li>
      <li><b>Variante:</b> los mismos tipos de preguntas con otros números, para practicar más.</li></ul></details>
  </div>`;
  let body;
  if (ST.mode === 'x' && !ST.t0 && !done) {
    body = `<div class="card pp-start"><h3>Simulacro del examen</h3><p>8 preguntas, 100 puntos y <b>90 minutos</b>. No se califica nada hasta que entregues. ${ST.cc ? 'Con calculadora.' : 'Sin calculadora, como en el examen real (puedes cambiarlo arriba).'}</p>
      <p class="pp-mut">Instrucciones del examen: responde de manera clara y justifica todos tus procedimientos (en papel, en tu libreta); aquí escribes los resultados.</p>
      <button type="button" class="btn primary pp-go" data-startx>Empezar (90:00)</button></div>`;
  } else {
    body = (done ? resultsHTML() : '') + QQ.map((q, i) => (i === 0 || QQ[i - 1].parte !== q.parte ? `<h3 class="pp-parte">${q.parte === 1 ? 'Parte I: Análisis de estabilidad · Criterio de Routh‑Hurwitz (50 puntos)' : q.parte === 2 ? 'Parte II: Análisis de error en estado estable (50 puntos)' : 'Extra: casos especiales de la tabla de Routh (no cuentan en los 100 puntos)'}</h3>` : '') + qHTML(q)).join('')
      + (run ? `<div class="pp-endx"><button type="button" class="btn primary" data-sub>Entregar examen</button></div>` : '')
      + (ST.mode === 'p' && !done ? `<div class="pp-endx"><button type="button" class="btn primary" data-chkall>Comprobar todo</button><button type="button" class="btn" data-reset>Borrar todas mis respuestas</button></div>` : '')
      + (done ? `<div class="pp-endx">${endBtns()}</div>` : '');
  }
  const bar = run ? `<div class="pp-xbar" data-xbar><span class="pp-clk" data-clock>90:00</span><span class="pp-mut" data-cnt></span><span class="pp-sp"></span><button type="button" class="btn primary sm" data-sub>Entregar</button></div>` : '';
  BOX.innerHTML = bar + head + body + histHTML();
  const ccOk = ST.mode === 'p' || !!ST.cc || done, U = window.__lgdrCalcUI;
  root.classList.toggle('pp-cc', ccOk); if (!ccOk && U && U.isOpen()) U.close();
  if (window.__lgdrCcSync) window.__lgdrCcSync();
  mountPlanes(); QQ.forEach(q => rtQ(q));
  QQ.forEach(q => { if ((ST.mode === 'p' && ST.chk[q.n]) || done) paintQ(q); });
  previews(); updTotals(); clock();
}
function endBtns(){ return `<button type="button" class="btn primary" data-again>Repetir este examen</button>${ST.seed ? '' : ''}<button type="button" class="btn" data-newv>Simulacro con una variante</button><button type="button" class="btn" data-mode="p">Pasar a práctica</button>`; }
function resultsHTML(){
  const R = QQ.map(q => ({ q, g: gradeQ(q) })), tot = R.reduce((s, r) => s + r.g.pts, 0), mx = R.reduce((s, r) => s + r.g.max, 0);
  const pct = Math.round(tot / mx * 100);
  return `<div class="card pp-res"><div class="en-score ${pct >= 70 ? 'ok' : 'bad'}"><b>${fmt1(tot)} / ${mx}</b><span>${pct >= 70 ? 'Aprobado' : 'Aún no: 70 para aprobar'} · tiempo ${mmss(ST.el)}${ST.seed ? ' · variante' : ' · examen original'}</span></div>
    <table class="pp-rtab"><thead><tr><th>Pregunta</th><th>Puntos</th></tr></thead><tbody>${R.map(r => `<tr><td><a href="#pp-q${r.q.n}" data-goq="${r.q.n}">${r.q.n}. ${r.q.t}</a></td><td>${fmt1(r.g.pts)} / ${r.g.max}</td></tr>`).join('')}</tbody></table>
    <p class="pp-mut">Las preguntas 4 y 8 tienen una parte de autoevaluación: márcala abajo y la calificación se actualiza.</p></div>`;
}
const fmt1 = x => String(Math.round(x * 10) / 10);
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function histHTML(){
  const H = (ST.H || []).slice(0, 8); if (!H.length) return '';
  return `<details class="card pp-hist"><summary>Mis simulacros (${ST.H.length})</summary><table class="pp-rtab"><tbody>${H.map(h => `<tr><td>${new Date(h.t).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td><td>${h.s ? 'Variante' : 'Original'}</td><td>${fmt1(h.p)} / 100</td><td>${mmss(h.el)}</td></tr>`).join('')}</tbody></table></details>`;
}

/* ---- planos */
function mountPlanes(){
  QQ.forEach(q => q.items.forEach(it => { if (it.type !== 'plane') return;
    const host = BOX.querySelector(`[data-pl="${q.n}:${it.k}"]`); if (!host) return;
    PL[q.n + ':' + it.k] = mountPlane(host, { view: it.view, marks: it.marks, sym: it.sym, real: false, snap: it.snap, max: it.max || 10, magnet: ST.mag !== 0, ro: ST.done,
      value: readPts(ST.A[key(q.n, it.k)]), label: `${q.n}. ${strip(it.l)}`,
      onChange: reps => { if (ST.done) return; if (reps.length) ST.A[key(q.n, it.k)] = ptsStr(reps); else delete ST.A[key(q.n, it.k)]; save(); clearQ(q.n); updTotals(); },
      onMagnet: on => { ST.mag = on ? 1 : 0; save(); Object.values(PL).forEach(p => p.setMagnet(on)); } });
  }));
}
function dropPlanes(){ Object.values(PL).forEach(p => { try { p.destroy && p.destroy(); } catch (e) {} }); PL = {}; }

/* v90 · tablas de Routh: de dónde sale cada celda (colores) y, con la solución abierta o entregado, lo correcto dentro de la tabla */
function rtQ(q, g){
  const art = BOX.querySelector(`.pp-q[data-q="${q.n}"]`); if (!art) return;
  q.items.forEach(it => { if (it.type !== 'routh') return; const el = art.querySelector(`[data-it="${it.k}"]`), S = symOf(it.coef('K')); if (!el || !S) return;
    explore(el, { S, full: () => !!(ST.done || ST.sol[q.n]), user: () => !ST.done && ST.mode === 'p' && !!ST.chk[q.n] });
    if (ST.done || ST.sol[q.n]) { g = g || gradeQ(q); const r = g.items[it.k]; solPaint(el, S, (r && r.cells) || {}, tx); } });
}
/* ---- marcas */
function paintQ(q){
  const g = gradeQ(q), art = BOX.querySelector(`.pp-q[data-q="${q.n}"]`); if (!art) return g;
  q.items.forEach(it => { const r = g.items[it.k], el = art.querySelector(`[data-it="${it.k}"]`); if (!el || !r) return;
    el.dataset.st = r.st;
    if (it.type === 'num') { const f = el.querySelector('.en-f'); f.dataset.st = r.st; const pvv = el.querySelector('[data-pv]'); if (r.st === 'err') { pvv.textContent = r.msg; pvv.className = 'en-pv bad'; } }
    if (it.type === 'vec') el.querySelectorAll('input').forEach((inp, i) => { inp.parentNode.dataset.st = r.cells[i].st; });
    if (it.type === 'routh') Object.entries(r.cells).forEach(([c, x]) => { const td = el.querySelector(`[data-cell="${c}"]`); if (td) td.dataset.st = x.st; });
    if (it.type === 'sg') r.cells.forEach((x, i) => { const lb = el.querySelector(`[data-cell="${i}"]`); if (lb) lb.dataset.st = x.st; });
    if (it.type === 'grid') r.cells.forEach((R, i) => R.forEach((st, j) => { const td = el.querySelector(`[data-cell="${i}.${j}"]`); if (td) td.dataset.st = st; }));
    if (it.type === 'ch') el.querySelectorAll('.pp-op').forEach(b => { b.dataset.st = ''; if (+b.dataset.op === it.ex && (r.st !== 'ok' && r.st !== 'arr') && (ST.done || ST.sol[q.n])) b.dataset.st = 'sol'; });
    if (it.type === 'plane') { const P = PL[q.n + ':' + it.k]; if (P) { P.mark(r.m ? r.m.good : null); if (ST.done || ST.sol[q.n]) P.solution(it.ex, b => ptTol(b, it)); } }
  });
  const sc = art.querySelector('[data-sc]'); sc.textContent = `${fmt1(g.pts)} / ${g.max}`; sc.dataset.st = g.pts >= g.max - 1e-9 ? 'ok' : g.pts > 0 ? 'mid' : 'no';
  const fb = art.querySelector('[data-fb]'), bad = q.items.filter(it => it.w && g.items[it.k] && !['ok', 'arr', 'na'].includes(g.items[it.k].st));
  const arr = q.items.some(it => g.items[it.k] && g.items[it.k].st === 'arr' || (g.items[it.k] && g.items[it.k].cells && Object.values(g.items[it.k].cells).some(x => (x.st || x) === 'arr')));
  const pl = q.items.filter(it => it.type === 'plane' && g.items[it.k] && g.items[it.k].m).map(it => { const m = g.items[it.k].m; return m.ok ? '' : `Plano: ${m.h} de ${m.n} bien ubicados${m.m > m.n ? ` · sobran ${m.m - m.h}` : m.m < m.n ? ` · faltan ${m.n - m.h}` : ''}.`; }).filter(Boolean);
  rtQ(q, g);
  fb.className = 'pp-fb ' + (bad.length ? 'no' : 'ok');
  fb.innerHTML = (bad.length ? `Revisa lo marcado en rojo (${bad.length} parte${bad.length > 1 ? 's' : ''}).` : '¡Todo bien!') + (arr ? ' Lo marcado con línea punteada cuenta «con arrastre» (sale bien con tus valores de antes).' : '') + (pl.length ? ' ' + pl.join(' ') : '')
    + (q.items.some(it => it.type === 'routh') ? (ST.done || ST.sol[q.n] ? ' Toca una celda de la tabla para ver de dónde sale.' : ST.mode === 'p' ? ' Toca una celda de la tabla para ver qué celdas se usan en su cuenta.' : '') : '');
  return g;
}
function clearQ(qn){
  if (ST.done) return;
  delete ST.chk[qn];
  const art = BOX.querySelector(`.pp-q[data-q="${qn}"]`); if (!art) return;
  art.querySelectorAll('[data-st]').forEach(e => { if (!e.matches('[data-sc]')) delete e.dataset.st; });
  const fb = art.querySelector('[data-fb]'); fb.textContent = ''; fb.className = 'pp-fb';
  const sc = art.querySelector('[data-sc]'); sc.textContent = ''; delete sc.dataset.st;
  Object.entries(PL).forEach(([k, p]) => { if (k.startsWith(qn + ':')) p.mark(null); });
}
function previews(scope){
  (scope || BOX).querySelectorAll('input[data-ans]').forEach(prev1);
}
function prev1(i){
  const q = QQ.find(x => x.n === +i.dataset.q), it = q && q.items.find(x => x.k === i.dataset.k); if (!it) return;
  const out = i.closest('td') ? i.closest('td').querySelector('[data-cpv]') : (i.closest('.pp-it') || i.parentNode).querySelector('[data-pv]'); if (!out) return;
  const s = i.value.trim(); out.className = out.dataset.cpv != null ? 'pp-cpv' : 'en-pv';
  if (!s || /^[-−+]?\d*[.,]?\d+$/.test(s) || /^∞$/.test(s)) { out.textContent = ''; return; }
  const p = pv(s, { K: !!it.K, inf: !!it.inf, eps: !!it.eps }, [0.01]);
  if (p.err) { out.textContent = p.err.replace(/\s*\(.*\)/, ''); out.classList.add('bad'); return; }
  if (p.ok && /[kKε]|eps/i.test(s)) { out.textContent = ''; return; }
  if (p.ok) out.textContent = '= ' + nt(p.v[0]) + (p.vars ? ' (de la calculadora)' : '');
}
function updTotals(){
  const el = BOX.querySelector('[data-tot]');
  if (el) {
    if (ST.done || ST.mode === 'p') { const R = QQ.map(q => ({ q, g: (ST.done || ST.chk[q.n]) ? gradeQ(q) : null }));
      const M = R.filter(r => !r.q.extra), tot = M.reduce((s, r) => s + (r.g ? r.g.pts : 0), 0), chk = M.filter(r => r.g).reduce((s, r) => s + r.q.pts, 0);
      el.innerHTML = ST.done ? `<b>${fmt1(tot)}</b><span>/ 100</span>` : `<b>${fmt1(tot)}</b><span>de ${chk} comprobados</span>`; }
    else el.innerHTML = ST.t0 ? '<b>⏱</b><span>simulacro en curso</span>' : '';
  }
  const cnt = BOX.querySelector('[data-cnt]');
  if (cnt) { const a = QQ.filter(q => q.items.some(it => Object.keys(ST.A).some(k => k.startsWith(q.n + ':' + it.k) && ST.A[k] !== '' && ST.A[k] != null))).length; cnt.textContent = `${a} de ${QQ.length} con respuestas`; }
}

/* ---- reloj del simulacro (solo cuenta con la página a la vista) */
let last = 0;
function clock(){
  clearInterval(tick); if (!(ST.mode === 'x' && ST.t0 && !ST.done)) return;
  last = Date.now();
  const step = () => { if (!SEC || SEC.hidden || d.hidden) { last = Date.now(); return; }
    const now = Date.now(); ST.el += now - last; last = now; if (Math.random() < 0.2) save();
    const left = DUR - ST.el, c = BOX.querySelector('[data-clock]'); if (c) { c.textContent = mmss(left); c.classList.toggle('low', left < 10 * 60e3); }
    if (left <= 0) { submit(true); } };
  step(); tick = setInterval(step, 1000);
}
function submit(auto){
  ST.done = true; clearInterval(tick);
  const tot = QQ.reduce((s, q) => s + gradeQ(q).pts, 0);
  ST.H = [{ t: Date.now(), s: ST.seed, p: Math.round(tot * 10) / 10, el: ST.el }].concat(ST.H || []).slice(0, 20); save();
  render(); if (auto) warn('Se acabó el tiempo: el examen se entregó solo.');
  SEC.scrollIntoView({ block: 'start' });
}
function updHist(){ if (!ST.done || !ST.H || !ST.H.length) return; ST.H[0].p = Math.round(QQ.reduce((s, q) => s + gradeQ(q).pts, 0) * 10) / 10; }
function warn(t){ const w = BOX.querySelector('[data-warn]'); if (!w) return; w.textContent = t; w.hidden = !t; }

/* ---- cambios que borran las respuestas: dos toques */
let armed = null;
function twoTap(btn, id, fn){
  if (!hasAns() || ST.done && id !== 'mode') { fn(); return; }
  if (armed === id) { armed = null; fn(); return; }
  armed = id; clearTimeout(armT); armT = setTimeout(() => { armed = null; warn(''); }, 4000);
  warn('Esto borra tus respuestas. Toca otra vez para confirmar.');
}
function fresh(mode, seed){ const H = ST.H, cc = ST.cc, mag = ST.mag; ST = blank(mode, seed); ST.H = H; ST.cc = cc; ST.mag = mag; save(); render(); }

/* ------------------------------------------------------------------ eventos */
function onClick(e){
  const b = e.target.closest('button, a[data-goq]'); if (!b || !BOX.contains(b)) return;
  const art = b.closest('.pp-q'), qn = art ? +art.dataset.q : 0, q = QQ && QQ.find(x => x.n === qn);
  if (b.dataset.goq) { e.preventDefault(); const t = d.getElementById('pp-q' + b.dataset.goq); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
  if (b.dataset.mode) { const m = b.dataset.mode; if (m === ST.mode && !ST.done) return;
    if (ST.done) { fresh(m, ST.seed); return; } twoTap(b, 'mode', () => fresh(m, ST.seed)); return; }
  if (b.dataset.seed != null) { const v = b.dataset.seed, s = v === '0' ? 0 : v === 'v' ? (ST.seed || newSeed()) : newSeed(); if (s === ST.seed && v !== 'n') return;
    twoTap(b, 'seed' + v, () => fresh(ST.mode, s)); return; }
  if (b.dataset.cc != null) { ST.cc = +b.dataset.cc; save(); render(); return; }
  if ('startx' in b.dataset) { ST.t0 = Date.now(); ST.el = 0; save(); render(); BOX.scrollIntoView({ block: 'start' }); return; }
  if ('sub' in b.dataset) { if (armed !== 'sub') { armed = 'sub'; const un = 8 - QQ.filter(q => q.items.some(it => Object.keys(ST.A).some(k => k.startsWith(q.n + ':' + it.k)))).length;
      d.querySelectorAll('[data-sub]').forEach(x => { x.textContent = '¿Entregar? Toca otra vez'; }); clearTimeout(armT);
      armT = setTimeout(() => { armed = null; d.querySelectorAll('[data-sub]').forEach(x => { x.textContent = x.closest('[data-xbar]') ? 'Entregar' : 'Entregar examen'; }); }, 4000);
      if (un) warn(`${un} pregunta${un > 1 ? 's' : ''} sin respuestas.`); return; }
    armed = null; submit(false); return; }
  if ('again' in b.dataset) { fresh('x', ST.seed); return; }
  if ('newv' in b.dataset) { fresh('x', newSeed()); return; }
  if ('reset' in b.dataset) { twoTap(b, 'reset', () => fresh('p', ST.seed)); return; }
  if ('chkall' in b.dataset) { QQ.forEach(x => { ST.chk[x.n] = 1; ST.ex[x.n] = 1; }); save(); rerenderAll(); return; }
  if ('epsins' in b.dataset) { const tb = b.closest('.pp-it'), i = lastIn && tb.contains(lastIn) ? lastIn : [...tb.querySelectorAll('input[data-ans]')].find(x => !x.value.trim());
    if (i && !i.readOnly) { const a = i.selectionStart ?? i.value.length, z = i.selectionEnd ?? a; i.value = i.value.slice(0, a) + 'ε' + i.value.slice(z); i.focus(); try { i.setSelectionRange(a + 1, a + 1); } catch (er) {} i.dispatchEvent(new Event('input', { bubbles: true })); } return; }
  if ('inf' in b.dataset) { const i = b.parentNode.querySelector('input'); if (i && !i.readOnly) { i.value = '∞'; i.dispatchEvent(new Event('input', { bubbles: true })); } return; }
  if (b.dataset.eqn) { const host = b.closest('.pp-it').querySelector('.en-pl'); const U = window.__lgdrCalcUI; if (U && host) { U.setTarget(host); U.use(c => c.poly(+b.dataset.eqn)); } return; }
  if (!q) return;
  if (b.dataset.op != null) { if (ST.done) return; const it = b.closest('[data-it]').dataset.it; ST.A[key(qn, it)] = +b.dataset.op; save();
    b.parentNode.querySelectorAll('.pp-op').forEach(x => x.setAttribute('aria-pressed', String(x === b))); clearQ(qn); updTotals(); return; }
  if ('chkq' in b.dataset) { ST.chk[qn] = 1; ST.ex[qn] = 1; save(); rerenderQ(q); return; }
  if ('solq' in b.dataset) { ST.sol[qn] = ST.sol[qn] ? 0 : 1; ST.ex[qn] = 1; save(); rerenderQ(q); return; }
  if ('clrq' in b.dataset) { Object.keys(ST.A).forEach(k => { if (k.startsWith(qn + ':')) delete ST.A[k]; }); delete ST.chk[qn]; delete ST.sol[qn]; delete ST.ex[qn]; save(); rerenderQ(q); return; }
}
function rerenderQ(q){
  const art = BOX.querySelector(`.pp-q[data-q="${q.n}"]`); if (!art) return;
  Object.keys(PL).forEach(k => { if (k.startsWith(q.n + ':')) { try { PL[k].destroy(); } catch (e) {} delete PL[k]; } });
  const t = d.createElement('div'); t.innerHTML = qHTML(q); art.replaceWith(t.firstElementChild);
  mountPlanesOf(q); rtQ(q);
  if (ST.chk[q.n] || ST.done) paintQ(q);
  previews(BOX.querySelector(`.pp-q[data-q="${q.n}"]`)); updTotals();
}
function mountPlanesOf(q){ const keep = PL; PL = {}; const all = QQ; QQ = [q]; mountPlanes(); QQ = all; PL = Object.assign(keep, PL); }
function rerenderAll(){ QQ.forEach(rerenderQ); }
function onInput(e){
  const t = e.target; if (!BOX.contains(t) || ST.done) return;
  const qn = +t.dataset.q; if (!qn) return;
  if (t.matches('input[data-ans]')) { ST.A[key(qn, t.dataset.k, t.dataset.c)] = t.value; prev1(t); }
  else if (t.matches('textarea')) ST.A[key(qn, t.dataset.k)] = t.value;
  else if (t.matches('select')) { if (t.value === '') delete ST.A[key(qn, t.dataset.k, t.dataset.c)]; else ST.A[key(qn, t.dataset.k, t.dataset.c)] = +t.value; }
  else if (t.matches('input[type=checkbox]')) { ST.A[key(qn, t.dataset.k, t.dataset.c)] = t.checked ? 1 : 0; save(); const q = QQ.find(x => x.n === qn); if (ST.done) { updHist(); save(); paintQ(q); const r = BOX.querySelector('.pp-res'); if (r) { const x = d.createElement('div'); x.innerHTML = resultsHTML(); r.replaceWith(x.firstElementChild); } updTotals(); } else if (ST.chk[qn]) { paintQ(q); updTotals(); } return; }
  save();
  if (!t.matches('input[type=checkbox]')) { clearQ(qn); updTotals(); }
}
/* Ans y memorias de la calculadora: al salir de la casilla se cambia la expresión por su valor */
function onChange(e){
  const t = e.target; if (!t.matches || !t.matches('input[data-ans]') || ST.done) return;
  if (/[kKε]|eps/i.test(t.value)) return;
  const p = pv(t.value, { inf: true }, [1]); if (p.ok && p.vars) { t.value = String(+p.v[0].toPrecision(10)); ST.A[key(+t.dataset.q, t.dataset.k, t.dataset.c)] = t.value; save(); prev1(t); }
}
function onKey(e){
  if (e.key !== 'Enter' || !e.target.matches || !e.target.matches('input[data-ans]')) return;
  e.preventDefault(); onChange(e);
  const all = [...BOX.querySelectorAll('input[data-ans]:not([readonly])')], i = all.indexOf(e.target);
  if (all[i + 1]) all[i + 1].focus();
}

/* ------------------------------------------------------------------ API */
let bound = false, lastIn = null;
export function init(section){
  SEC = section; BOX = section.querySelector('[data-pp]');
  if (!ST) ST = load() || blank('p', 0);
  if (window.__lgdrCalcUI) window.__lgdrCalcUI.load().then(() => { if (BOX && QQ) { previews(); } }).catch(() => {});
  if (!bound) { bound = true;
    BOX.addEventListener('click', onClick); BOX.addEventListener('input', onInput); BOX.addEventListener('change', e => { if (e.target.matches('select, input[type=checkbox]')) onInput(e); else onChange(e); });
    BOX.addEventListener('keydown', onKey);
    BOX.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input[data-ans]')) lastIn = e.target; });
    BOX.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-epsins]')) e.preventDefault(); });
    addEventListener('hashchange', () => { if (location.hash !== '#parcial1') { root.classList.remove('pp-cc'); clearInterval(tick); if (ST && ST.t0 && !ST.done) save(); } });
    d.addEventListener('visibilitychange', () => { if (d.hidden && ST) save(); });
  }
  render();
}
export const api = { get ST(){ return ST; }, QS, gen, gradeQ: q => gradeQ(q), routh, routhX, routhSym, RQ, roots, render: () => render(), get QQ(){ return QQ; } };
