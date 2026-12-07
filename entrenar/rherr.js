/* =====================================================================================================
   entrenar/rherr.js · Entrenar · temas 18 (criterio de Routh‑Hurwitz) y 19 (error en estado estable) · v89
   ---------------------------------------------------------------------------------------------------
   Como el examen del 1.er parcial (pestaña #parcial1, entrenar/parcial.js), pero dentro del sistema de Entrenar: cada ejercicio
   tiene su caso base (los números del examen o de Nise) con semilla 0 y variantes aleatorias (semilla > 0), se califica con
   arrastre (entrenar/motor.js) y entra en el examen de varios ejercicios, en el repaso de errores y en la Ruta.
   Tipos de casilla que usa (motor v89): tabla de Routh {rt:{N, K?, eps?, zr?, ts?}}, casillas con K {K:true, ts}, con ∞ {inf:true},
   opciones {ch}, plano s {plane:true} y grupos que valen × un positivo (inc.scale).
   Los cálculos de Routh (routh, routhX con ε y fila de ceros, routhSym en ε) son los mismos de entrenar/parcial.js (copiados aquí
   para no cambiar esa pestaña).
   ===================================================================================================== */
import { TK, EPS } from './motor.js?v=6';

export const TEMAS_RH = [
  { n: 18, t: 'Criterio de Routh‑Hurwitz (estabilidad)', e: 8 },
  { n: 19, t: 'Error en estado estable (tipo, constantes y K)', e: 8 }
];

/* ------------------------------------------------------------------ números y polinomios */
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const frac = x => { if (!Number.isFinite(x) || Math.abs(x - Math.round(x)) < 1e-9) return null;
  for (let q = 2; q <= 60; q++) { const p = Math.round(x * q); if (Math.abs(p / q - x) < 1e-9) { const g = gcd(Math.abs(p), q); return [p / g, q / g]; } } return null; };
/* número para una celda (fracción exacta si la hay) */
const fr = (x, h) => { const f = frac(x); return f ? `${f[0] < 0 ? '-' : ''}\\tfrac{${Math.abs(f[0])}}{${f[1]}}` : h.n(x); };
const frA = (x, h) => { const f = frac(x); return f ? `${f[0] < 0 ? '-' : ''}\\tfrac{${Math.abs(f[0])}}{${f[1]}}\\approx${h.n(x)}` : h.n(x); };
const pmul = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
const padd = (a, b) => { const L = Math.max(a.length, b.length), r = Array(L).fill(0); a.forEach((x, i) => { r[L - a.length + i] += x; }); b.forEach((x, i) => { r[L - b.length + i] += x; }); return r; };
const denOf = p => p.reduce((acc, r) => pmul(acc, [1, r]), [1]);
const prod = a => a.reduce((x, y) => x * y, 1);
function polyTeX(c, h, v){
  v = v || 's'; const N = c.length - 1; let s = '';
  c.forEach((a, i) => { const p = N - i; if (Math.abs(a) < 1e-12) return;
    const sg = a < 0 ? '-' : '+', m = Math.abs(a), co = (Math.abs(m - 1) < 1e-12 && p > 0) ? '' : h.n(m), pw = p === 0 ? '' : p === 1 ? v : `${v}^{${p}}`;
    s += (s ? ` ${sg} ` : (a < 0 ? '-' : '')) + co + pw; });
  return s || '0';
}
const fac = a => a === 0 ? 's' : `(s ${a > 0 ? '+' : '-'} ${Math.abs(a)})`;
const sup = p => String(p).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');
const lbl = p => `s<sup>${p}</sup>`;
/* raíces (Durand–Kerner) */
function roots(c){
  c = c.slice(); while (c.length > 1 && Math.abs(c[0]) < 1e-14) c.shift();
  const N = c.length - 1; if (N < 1) return [];
  const a = c.map(x => x / c[0]);
  let z = Array.from({ length: N }, (_, k) => ({ re: Math.cos(2 * Math.PI * k / N + 0.4) * 1.3, im: Math.sin(2 * Math.PI * k / N + 0.4) * 1.3 }));
  const mul = (p, q) => ({ re: p.re * q.re - p.im * q.im, im: p.re * q.im + p.im * q.re });
  const div = (p, q) => { const m = q.re * q.re + q.im * q.im || 1e-300; return { re: (p.re * q.re + p.im * q.im) / m, im: (p.im * q.re - p.re * q.im) / m }; };
  for (let it = 0; it < 900; it++) {
    let mx = 0;
    z = z.map((zi, i) => { let pv = { re: 1, im: 0 }; for (let k = 1; k <= N; k++) { pv = mul(pv, zi); pv.re += a[k]; }
      let den = { re: 1, im: 0 }; z.forEach((zj, j) => { if (j !== i) den = mul(den, { re: zi.re - zj.re, im: zi.im - zj.im }); });
      const dz = div(pv, den); mx = Math.max(mx, Math.hypot(dz.re, dz.im)); return { re: zi.re - dz.re, im: zi.im - dz.im }; });
    if (mx < 1e-13) break;
  }
  return z.map(w => ({ re: Math.abs(w.re) < 1e-7 ? 0 : w.re, im: Math.abs(w.im) < 1e-7 ? 0 : w.im }));
}
const rootCount = c => { const rr = roots(c); return { rhp: rr.filter(w => w.re > 1e-5).length, jw: rr.filter(w => Math.abs(w.re) <= 1e-5).length, lhp: rr.filter(w => w.re < -1e-5).length }; };
const rootsTeX = (rr, h) => rr.filter(w => w.im >= -1e-12).sort((a, b) => b.re - a.re).map(w => w.im > 1e-9 ? (Math.abs(w.re) < 1e-6 ? `\\pm j${h.n(w.im)}` : `${h.n(w.re)}\\pm j${h.n(w.im)}`) : h.n(w.re)).join(',\\; ');

/* ------------------------------------------------------------------ Routh (los mismos cálculos de entrenar/parcial.js) */
const RL = (N, r) => Math.ceil((N + 1) / 2);   // v92: todas las filas con las mismas columnas (los ceros los escribe el alumno)
const g0 = (R, i) => i < R.length ? R[i] : 0;
function routh(c){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2 === 1)];
  while (T[1].length < RL(N, 1)) T[1].push(0);
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2];
    if (Math.abs(A[0]) < 1e-12) return null;
    T.push(Array.from({ length: RL(N, r) }, (_, j) => (A[0] * g0(B, j + 1) - B[0] * g0(A, j + 1)) / A[0])); }
  return T;
}
/* casos especiales: un cero solo en la primera columna → ε; una fila de ceros → derivada del polinomio auxiliar */
function routhX(c, eps){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0), c.filter((_, i) => i % 2 === 1)], er = []; let zr = -1;
  while (T[1].length < RL(N, 1)) T[1].push(0);
  const fix = r => { const R = T[r];
    if (R.every(x => Math.abs(x) < 1e-9)) { if (zr >= 0) return false; const p = N - (r - 1); T[r] = T[r - 1].slice(0, RL(N, r)).map((v, j) => v * (p - 2 * j)); zr = r; }
    else if (Math.abs(R[0]) < 1e-9) { if (eps == null) return false; R[0] = eps; er.push(r); }
    return true; };
  if (!fix(1)) return null;
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2];
    T.push(Array.from({ length: RL(N, r) }, (_, j) => (A[0] * g0(B, j + 1) - B[0] * g0(A, j + 1)) / A[0]));
    if (!fix(r)) return null; }
  return { T, zr, er };
}
function pdivm(a, b){ a = a.slice(); const q = []; while (a.length >= b.length) { const f = a[0] / b[0]; q.push(f); for (let i = 0; i < b.length; i++) a[i] -= f * b[i]; a.shift(); } return { q, r: a }; }
function pgcd(a, b){
  const cl = P => { const m = Math.max(...P.map(Math.abs)) || 1; P = P.map(x => Math.abs(x) < 1e-7 * m ? 0 : x / m); while (P.length > 1 && !P[0]) P.shift(); return P; };
  a = cl(a); b = cl(b); if (a.length < b.length) [a, b] = [b, a];
  for (let g = 0; g < 20 && b.length > 1; g++) { let d = pdivm(a, b).r; const ma = Math.max(...a.map(Math.abs)) || 1; d = d.map(x => Math.abs(x) < 1e-9 * ma ? 0 : x); const r = cl(d.length ? d : [0]); a = b; b = r; if (b.every(x => !x)) return a; }   // v92: el residuo se compara con a (antes nunca daba 0)
  return [1];
}
/* racionales en ε (para la tabla simbólica de la solución) */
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
    let L = 1; N.concat(D).forEach(x => { const f = frac(x); if (f) L = L * f[1] / gcd(L, f[1]); });
    if (L < 1e6) { N = N.map(x => Math.round(x * L)); D = D.map(x => Math.round(x * L)); const g = N.concat(D).reduce((u, v) => gcd(u, Math.abs(v)), 0) || 1; N = N.map(x => x / g); D = D.map(x => x / g); }
    if (D[0] < 0) { N = N.map(x => -x); D = D.map(x => -x); }
    if (D.length === 1 && D[0] !== 1) { N = N.map(x => x / D[0]); D = [1]; }
    return { n: N, d: D };
  },
  tex: (a, h) => a.d.length === 1 && a.d[0] === 1 ? polyTeX(a.n, h, '\\varepsilon') : `\\dfrac{${polyTeX(a.n, h, '\\varepsilon')}}{${polyTeX(a.d, h, '\\varepsilon')}}`
};
function routhSym(c){
  const N = c.length - 1, T = [c.filter((_, i) => i % 2 === 0).map(RQ.c), c.filter((_, i) => i % 2 === 1).map(RQ.c)];
  while (T[1].length < RL(N, 1)) T[1].push(RQ.c(0));
  const fix = r => { if (RQ.zero(T[r][0]) && !T[r].every(RQ.zero)) T[r][0] = RQ.eps(); };
  fix(1);
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2], g = (R, i) => i < R.length ? R[i] : RQ.c(0);
    T.push(Array.from({ length: RL(N, r) }, (_, j) => RQ.div(RQ.sub(RQ.mul(A[0], g(B, j + 1)), RQ.mul(B[0], g(A, j + 1))), A[0]))); fix(r); }
  return T;
}
const sgnCh = col => { let s = 0; for (let i = 1; i < col.length; i++) if (Math.sign(col[i]) !== Math.sign(col[i - 1])) s++; return s; };

/* tablas para la casilla rt del motor: T[fila][col] = arreglo con el valor en cada punto de prueba */
const cellsOf = per => per[0].map((R, r) => R.map((_, j) => per.map(T => T[r][j])));
const tab1 = c => { const T = routh(c); return T ? T.map(R => R.map(v => [v])) : null; };
const tabK = (cf, ts) => { const per = ts.map(K => routh(cf(K))); return per.every(Boolean) ? cellsOf(per) : null; };
const tabE = c => { const per = EPS.map(e => (routhX(c, e) || {}).T); return per.every(Boolean) ? cellsOf(per) : null; };
const tabZ = c => { const X = routhX(c, null); return X ? X.T.map(R => R.map(v => [v])) : null; };
const col0 = (T, i) => T.map(R => R[0][i || 0]);
/* raíz de una celda lineal en K (para el arrastre del rango): null si no es lineal */
function linRoot(v, ts){
  if (!Array.isArray(v) || v.some(x => !Number.isFinite(x))) return null;
  const m = (v[1] - v[0]) / (ts[1] - ts[0]), b = v[0] - m * ts[0];
  if (Math.abs(m) < 1e-12 || !v.every((x, i) => Math.abs(x - (m * ts[i] + b)) <= 1e-6 * Math.max(1, Math.abs(x)))) return null;
  return -b / m;
}

/* ------------------------------------------------------------------ dibujo de la solución */
function tabH(rows, N, h, o){
  o = o || {}; const mx = Math.max(...rows.map(R => R.length));
  return `<div class="en-rts"><table class="en-rtt"><tbody>${rows.map((R, r) => `<tr${o.zr === r ? ' class="zr"' : ''}${o.er && o.er.includes(r) ? ' class="er"' : ''}><th>${h.tx(`s^{${N - r}}`)}</th>${R.map(t => `<td>${h.tx(t)}</td>`).join('')}${'<td></td>'.repeat(mx - R.length)}${o.sg ? `<td class="sg">${o.sg[r] > 0 ? '+' : '−'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
/* tabla numérica paso a paso */
function solRouth(c, h){
  const T = routh(c), N = c.length - 1, L = [];
  for (let r = 2; r <= N; r++) { const A = T[r - 1], B = T[r - 2];
    T[r].forEach((v, j) => { if (r === N && j > 0) return; L.push(`s^{${N - r}}:\\ \\dfrac{(${h.n(A[0])})(${h.n(g0(B, j + 1))})-(${h.n(B[0])})(${h.n(g0(A, j + 1))})}{${h.n(A[0])}}=${frA(v, h)}`); }); }
  return `<p>Las dos primeras filas son los coeficientes alternados (${h.tx(`s^{${N}}`)}: ${c.filter((_, i) => i % 2 === 0).map(v => h.n(v)).join(', ')}; ${h.tx(`s^{${N - 1}}`)}: ${c.filter((_, i) => i % 2 === 1).map(v => h.n(v)).join(', ')}${(N + 1) % 2 ? ', 0' : ''}). Cada elemento nuevo sale de las dos filas de arriba:</p>`
    + h.tx(`b_j=\\dfrac{a_{1}\\,(\\text{arriba}_{j+1}) - (\\text{arriba}_1)\\,a_{j+1}}{a_1}`, true)
    + L.map(t => h.tx(t, true)).join('') + tabH(T.map(R => R.map(v => fr(v, h))), N, h)
    + `<p class="en-mut">Una fila se puede multiplicar o dividir entre un número positivo (para simplificar) sin cambiar los signos: también vale.</p>`;
}
const csTxt = (col, h) => { const cs = sgnCh(col); return `<p>Primera columna: ${col.map(v => h.tx(h.n(v))).join(', ')} → <b>${cs} ${cs === 1 ? 'cambio' : 'cambios'} de signo</b>.</p>`; };
const rz = k => k === 1 ? 'raíz' : 'raíces';
/* vista del plano s para unas raíces o polos */
const plView = pts => {
  const all = pts.concat([{ re: 0, im: 0 }]);
  const x0 = Math.floor(Math.min(...all.map(p => p.re), -1)) - 1, x1 = Math.max(1, Math.ceil(Math.max(...all.map(p => p.re))) + 1);
  const Y = Math.max(2, Math.ceil(Math.max(...all.map(p => Math.abs(p.im)))) + 1);
  return { x0, x1, y0: -Y, y1: Y };
};
const rootsPl = c => roots(c).map(w => ({ t: 'x', re: w.re, im: w.im }));
const shuffle = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* opciones */
const SN = [{ v: 1, l: 'Sí' }, { v: 0, l: 'No' }];
const EST = [{ v: 1, l: 'Estable' }, { v: 0, l: 'Inestable' }];
const EST3 = [{ v: 1, l: 'Estable' }, { v: 0, l: 'Inestable' }, { v: 2, l: 'Marginalmente estable' }];
const SG = [{ v: 1, l: '+' }, { v: -1, l: '−' }];
const TIPO = [0, 1, 2, 3].map(v => ({ v, l: String(v) })), TIPOL = [0, 1, 2, 3].map(v => ({ v, l: 'Tipo ' + v }));
const INP = [
  { nm: 'escalón', art: 'el escalón', R: '\\dfrac{1}{s}', e: 'posición', K: 'K_p', Kh: 'K<sub>p</sub>', f: 'e(\\infty)=\\dfrac{1}{1+K_p}', lim: 'K_p=\\lim_{s\\to0}G(s)' },
  { nm: 'rampa', art: 'la rampa', R: '\\dfrac{1}{s^2}', e: 'velocidad', K: 'K_v', Kh: 'K<sub>v</sub>', f: 'e(\\infty)=\\dfrac{1}{K_v}', lim: 'K_v=\\lim_{s\\to0}sG(s)' },
  { nm: 'parábola', art: 'la parábola', R: '\\dfrac{1}{s^3}', e: 'aceleración', K: 'K_a', Kh: 'K<sub>a</sub>', f: 'e(\\infty)=\\dfrac{1}{K_a}', lim: 'K_a=\\lim_{s\\to0}s^2G(s)' }];
const ERR = INP.map((x, v) => ({ v, l: `${x.nm[0].toUpperCase() + x.nm.slice(1)} → error de ${x.e} (${x.Kh})` }));

/* =====================================================================================================
   TEMA 18 · Routh‑Hurwitz
   ===================================================================================================== */
/* --- 1 · tabla de un polinomio */
function mkPol(c){ const T = routh(c), col = T.map(R => R[0]); return { c, N: c.length - 1, cs: sgnCh(col), rr: roots(c), view: plView(roots(c)) }; }
const rhpol = {
  id: 'rhpol', tema: 18, t: 'Tabla de Routh de un polinomio', d: 'Llena la tabla celda por celda, cuenta los cambios de signo y decide si es estable.',
  gen(r, tarea){
    if (tarea) return mkPol([1, 3, 5, 6, 2]);   // examen del 1.er parcial, pregunta 1
    const N = r() < 0.75 ? 4 : 3, want = r() < 0.5; let c, ok = null;
    for (let g = 0; g < 4000; g++) {
      c = N === 4 ? [1, r.int(1, 6), r.int(1, 12), r.int(1, 12), r.int(1, 10)] : [1, r.int(1, 8), r.int(1, 12), r.int(1, 30)];
      const T = routh(c); if (!T || T.some(R => Math.abs(R[0]) < 0.05) || rootCount(c).jw || c.join() === '1,3,5,6,2') continue;
      ok = c; if ((sgnCh(T.map(R => R[0])) === 0) === want) break;
    }
    return mkPol(ok);
  },
  enun: (P, h) => `<p>Dado el polinomio característico</p>${h.tx(`${polyTeX(P.c, h)} = 0`, true)}<p>usa el criterio de Routh‑Hurwitz para decidir si el sistema es estable.</p>`,
  inc: [
    { k: 'a', q: () => 'Construye la tabla de Routh‑Hurwitz (escribe números o expresiones como <code>(3*5-6)/3</code>).',
      f: P => [{ k: 'rt', l: 'Tabla de Routh', rt: { N: P.N, c: P.c } }],
      sol: P => ({ rt: tab1(P.c) }),
      how: (P, A, S, h) => solRouth(P.c, h) },
    { k: 'b', q: () => 'Lee la primera columna: ¿cuántos cambios de signo tiene?', f: [{ k: 'cs', l: 'Cambios de signo', abs: 0.01 }],
      sol: (P, A) => ({ cs: sgnCh(col0(A.rt)) }),
      how: (P, A, S, h) => csTxt(col0(A.rt), h) },
    { k: 'c', q: () => '¿Cuántas raíces hay en el semiplano derecho? ¿El sistema es estable?',
      f: [{ k: 'rhp', l: 'Raíces a la derecha', abs: 0.01 }, { k: 'est', l: '¿Es estable?', ch: EST }],
      sol: (P, A) => ({ rhp: A.cs, est: A.cs ? 0 : 1 }),
      how: (P, A, S, h) => `<p>El número de cambios de signo en la primera columna es el número de raíces con parte real positiva: <b>${S.rhp} ${rz(S.rhp)} en el semiplano derecho</b>. ${S.rhp ? 'Con una sola raíz a la derecha ya es <b>inestable</b>.' : 'Sin cambios de signo, todas están a la izquierda: <b>estable</b>.'}</p>` },
    { k: 'd', q: (P, h) => `Comprueba con la calculadora (Ecuación · grado ${P.N}): ubica las ${P.N} raíces en el plano s. Deben quedar ${P.cs} a la derecha del eje ${h.tx('j\\omega')}.`,
      tools: P => [{ app: 'eqn', n: P.N }],
      f: P => [{ k: 'pl', l: `Las ${P.N} raíces`, plane: true, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, view: P.view, max: P.N }],
      sol: P => ({ pl: rootsPl(P.c) }),
      how: (P, A, S, h) => `<p>Raíces: ${h.tx(rootsTeX(P.rr, h))}. ${P.cs ? `${P.cs} con parte real positiva, como dijo la tabla.` : 'Todas con parte real negativa, como dijo la tabla.'}</p>` }
  ]
};

/* --- 2 · lazo cerrado con 1 + G = 0 */
function mkLazo(o){
  const D = denOf(o.p), Nn = o.z != null ? [1, o.z] : [1], ch = padd(D, pmul([o.A], Nn)), T = routh(ch);
  return Object.assign(o, { D, Nn, ch, N: ch.length - 1, cs: T ? sgnCh(T.map(R => R[0])) : -1, rr: roots(ch), view: plView(roots(ch)) });
}
const rhlazo = {
  id: 'rhlazo', tema: 18, t: 'Estabilidad del lazo cerrado (1 + G = 0)', d: 'Coeficientes de la ecuación característica, tabla de Routh y raíces a la derecha.',
  gen(r, tarea){
    if (tarea) return mkLazo({ A: 10, p: [1, 2, 3], z: null, ex: 1 });   // examen, pregunta 2
    const want = r() < 0.5, k = r(); let last = null;
    for (let g = 0; g < 3000; g++) {
      const np = k < 0.8 ? 3 : 4, p = r.distinct(np, 0, 7).sort((a, b) => a - b), z = k > 0.55 && k < 0.8 ? r.int(1, 8) : null;
      if (z != null && p.includes(z)) continue;
      const o = mkLazo({ A: r.int(1, np === 4 ? 60 : 150), p, z, ex: r() < 0.5 ? 1 : 0 }), T = routh(o.ch);
      if (!T || T.some(R => Math.abs(R[0]) < 0.05) || rootCount(o.ch).jw) continue;
      last = o; if ((o.cs === 0) === want) break;
    }
    return last;
  },
  enun: (P, h) => `<p>Un sistema con retroalimentación unitaria negativa tiene</p>${h.tx(`G(s)=\\dfrac{${P.A}${P.z != null ? fac(P.z) : ''}}{${P.ex ? polyTeX(P.D, h) : P.p.map(fac).join('')}}`, true)}<p>Determina la estabilidad del lazo cerrado con el criterio de Routh‑Hurwitz.</p>`,
  inc: [
    { k: 'a', q: (P, h) => `Escribe la ecuación característica ${h.tx('1+G(s)=0')} como polinomio (denominador + numerador): ¿cuáles son sus coeficientes?`,
      f: P => P.ch.map((_, i) => ({ k: 'c' + i, l: lbl(P.N - i), abs: 0.01 })),
      sol: P => Object.fromEntries(P.ch.map((v, i) => ['c' + i, v])),
      how: (P, A, S, h) => `<p>${h.tx('1+G=0')} ⇒ ${h.tx('D(s)+N(s)=0')}:</p>${h.tx(`${P.ex ? polyTeX(P.D, h) : P.p.map(fac).join('')} + ${P.A}${P.z != null ? fac(P.z) : ''} = ${polyTeX(P.ch, h)} = 0`, true)}${P.ex ? '' : `<p class="en-mut">Multiplica los factores: ${h.tx(`${P.p.map(fac).join('')} = ${polyTeX(P.D, h)}`)}.</p>`}` },
    { k: 'b', q: () => 'Construye la tabla de Routh con esos coeficientes.',
      f: P => [{ k: 'rt', l: 'Tabla de Routh', rt: { N: P.N, c: P.ch } }],
      sol: (P, A) => { const c = P.ch.map((v, i) => (A['c' + i] != null ? A['c' + i] : v)); return { rt: tab1(c) || tab1(P.ch) }; },
      how: (P, A, S, h) => solRouth(P.ch, h) + (P.N === 3 ? `<p class="en-mut">Atajo para 3.<sup>er</sup> orden ${h.tx('s^3+a_2s^2+a_1s+a_0')}: es estable si todos los coeficientes son positivos y ${h.tx('a_2a_1>a_0')}: ${h.tx(`${h.n(P.ch[1])}\\cdot${h.n(P.ch[2])}=${h.n(P.ch[1] * P.ch[2])}\\ ${P.ch[1] * P.ch[2] > P.ch[3] ? '>' : '<'}\\ ${h.n(P.ch[3])}`)}.</p>` : '') },
    { k: 'c', q: () => 'Cambios de signo en la primera columna, raíces en el semiplano derecho y estabilidad.',
      f: [{ k: 'cs', l: 'Cambios de signo', abs: 0.01 }, { k: 'rhp', l: 'Raíces a la derecha', abs: 0.01 }, { k: 'est', l: '¿Es estable?', ch: EST }],
      sol: (P, A) => { const cs = sgnCh(col0(A.rt)); return { cs, rhp: cs, est: cs ? 0 : 1 }; },
      how: (P, A, S, h) => csTxt(col0(A.rt), h) + `<p>Hay <b>${S.rhp} ${rz(S.rhp)}</b> (polos de lazo cerrado) en el semiplano derecho: el lazo cerrado es <b>${S.est ? 'estable' : 'inestable'}</b>.</p>` },
    { k: 'd', q: (P, h) => `Comprueba: ubica los polos de lazo cerrado (raíces de ${h.tx('1+G=0')}) en el plano s.`,
      tools: P => P.N <= 4 ? [{ app: 'eqn', n: P.N }] : [],
      f: P => [{ k: 'pl', l: 'Polos de lazo cerrado', plane: true, marks: ['x'], sym: true, snap: 0.25, abs: 0.15, view: P.view, max: P.N }],
      sol: P => ({ pl: rootsPl(P.ch) }),
      how: (P, A, S, h) => `<p>Raíces: ${h.tx(rootsTeX(P.rr, h))}.</p>` }
  ]
};

/* --- 3 · rango de K */
function mkK(o){
  const a = o.a, b = o.b;
  if (o.f === 1) { o.cf = K => [1, a, b, K]; o.Kc = a * b; o.s2 = a; o.N = 3; }
  else { const c = o.c, s2 = (a * b - c) / a; o.cf = K => [1, a, b, c, K]; o.Kc = c * s2 / a; o.s2 = s2; o.N = 4; }
  o.w = Math.sqrt(o.Kc / o.s2);
  o.ts = TK.concat([o.Kt]);
  const T = routh(o.cf(o.Kt)); o.fc = T.map(R => R[0]); o.cs = sgnCh(o.fc); o.rr = roots(o.cf(o.Kt));
  return o;
}
const rhk = {
  id: 'rhk', tema: 18, t: 'Routh con K: rango de estabilidad', d: 'Tabla con K como letra, rango de K, K crítica y ω de oscilación, y qué pasa con una K fuera del rango.',
  gen(r, tarea){
    if (tarea) return mkK({ f: 1, a: 2, b: 1, Kt: -1, eq: 1 });   // examen, pregunta 3
    for (let g = 0; g < 2000; g++) {
      let o;
      if (r() < 0.65) { const fromG = r() < 0.6; let a, b, p = null;
        if (fromG) { p = r.distinct(2, 1, 6).sort((x, y) => x - y); a = p[0] + p[1]; b = p[0] * p[1]; } else { a = r.int(1, 6); b = r.int(1, 8); if (a * b < 2) continue; }
        o = { f: 1, a, b, p, eq: fromG ? 0 : 1 }; }
      else { const p = r.distinct(3, 1, 5).sort((x, y) => x - y); o = { f: 2, a: p[0] + p[1] + p[2], b: p[0] * p[1] + p[0] * p[2] + p[1] * p[2], c: prod(p), p, eq: 0 }; }
      const Kc = o.f === 1 ? o.a * o.b : o.c * (o.a * o.b - o.c) / (o.a * o.a);
      if (TK.some(t => Math.abs(t - Kc) < 0.02)) continue;
      const opts = [-1, -2, -3, Math.round(1.5 * Kc), Math.round(2 * Kc), Math.max(1, Math.round(Kc / 2)), Math.round(Kc) + r.int(1, 5)];
      o.Kt = r.pick(opts); if (!o.Kt || Math.abs(o.Kt - Kc) < 0.5) continue;
      return mkK(o);
    }
    return mkK({ f: 1, a: 3, b: 2, Kt: 12, eq: 1 });
  },
  enun: (P, h) => P.eq ? `<p>Considera el sistema con la ecuación característica</p>${h.tx(`${polyTeX(P.cf(0).slice(0, -1).concat(0), h)} + K = 0`, true)}<p>con la ganancia ${h.tx('K')} como incógnita.</p>`
    : `<p>Un sistema con retroalimentación unitaria negativa tiene</p>${h.tx(`G(s)=\\dfrac{K}{s${P.p.map(fac).join('')}}`, true)}<p>La ecuación característica ${h.tx('1+G(s)=0')} es ${h.tx(`${polyTeX(P.cf(0).slice(0, -1).concat(0), h)} + K = 0`)}.</p>`,
  inc: [
    { k: 'a', q: (P, h) => `Construye la tabla de Routh con ${h.tx('K')} como letra (por ejemplo <code>(${P.f === 1 ? P.a * P.b : 'b'}-K)/${P.f === 1 ? P.a : 'a'}</code>).`,
      f: P => [{ k: 'rt', l: 'Tabla de Routh con K', rt: { N: P.N, K: true, ts: P.ts, c: P.cf('K') } }],
      sol: P => ({ rt: tabK(P.cf, P.ts) }),
      how: (P, A, S, h) => solK(P, h) },
    { k: 'b', q: (P, h) => `Para que no haya cambios de signo, toda la primera columna debe ser positiva. Escribe el rango de ${h.tx('K')} para que el sistema sea estable.`,
      f: [{ k: 'kmin', l: 'K mayor que' }, { k: 'kmax', l: 'K menor que' }],
      sol: (P, A) => { const T = A.rt, a = T && linRoot(T[P.N][0], P.ts), b = T && linRoot(T[P.N - 1][0], P.ts);
        return { kmin: a != null ? a : 0, kmax: b != null ? b : P.Kc }; },
      how: (P, A, S, h) => `<p>Cada elemento de la primera columna que depende de ${h.tx('K')} debe ser mayor que cero:</p>${h.tx(P.f === 1
        ? `s^1:\\ \\dfrac{${P.a * P.b}-K}{${P.a}}>0\\ \\Rightarrow\\ K<${P.a * P.b},\\qquad s^0:\\ K>0`
        : `s^1:\\ ${h.n(P.c)}-\\dfrac{${P.a}K}{${fr(P.s2, h)}}>0\\ \\Rightarrow\\ K<${fr(P.Kc, h)},\\qquad s^0:\\ K>0`, true)}<p>Rango: ${h.tx(`\\boxed{${h.n(S.kmin)}<K<${h.n(S.kmax)}}`)}.</p>` },
    { k: 'c', q: (P, h) => `En el límite (${h.tx('K=K_{crít}')}) la fila ${h.tx('s^1')} es toda cero y el sistema oscila. Usa el polinomio auxiliar de la fila ${h.tx('s^2')} para hallar la frecuencia de oscilación.`,
      f: [{ k: 'kc', l: 'K<sub>crít</sub>' }, { k: 'w', l: 'ω', u: 'rad/s' }],
      sol: (P, A) => { const kc = A.kmax != null ? A.kmax : P.Kc; return { kc, w: Math.sqrt(Math.max(0, kc / P.s2)) }; },
      how: (P, A, S, h) => `<p>${h.tx(`K_{crít}=${h.n(S.kc)}`)}. La fila ${h.tx('s^2')} es ${h.tx(`[\\,${fr(P.s2, h)},\\ K\\,]`)}; su polinomio auxiliar con ${h.tx('K=K_{crít}')}:</p>${h.tx(`${fr(P.s2, h)}\\,s^2 + ${h.n(S.kc)} = 0\\ \\Rightarrow\\ s=\\pm j\\sqrt{\\dfrac{${h.n(S.kc)}}{${fr(P.s2, h)}}}=\\pm j\\,${h.n(S.w)}`, true)}<p>Oscila a ${h.tx(`\\omega=${h.n(S.w)}`)} rad/s (polos sobre el eje ${h.tx('j\\omega')}).</p>` },
    { k: 'd', q: (P, h) => `¿Qué sucede si ${h.tx(`K=${h.n(P.Kt)}`)}? Primero escribe la primera columna de la tabla con ese valor.`,
      f: P => Array.from({ length: P.N + 1 }, (_, r) => ({ k: 'fc' + r, l: lbl(P.N - r) })),
      sol: (P, A) => { const T = A.rt, i = P.ts.length - 1, ok = T && T.every(R => R[0] && Number.isFinite(R[0][i]));
        return Object.fromEntries(P.fc.map((v, r) => ['fc' + r, ok ? T[r][0][i] : v])); },
      how: (P, A, S, h) => `<p>Sustituye ${h.tx(`K=${h.n(P.Kt)}`)} en cada elemento de la primera columna:</p>${h.tx(Object.values(S).map((v, r) => `s^{${P.N - r}}:\\ ${frA(v, h)}`).join(',\\quad '), true)}` },
    { k: 'e', q: (P, h) => `Con ${h.tx(`K=${h.n(P.Kt)}`)}: cambios de signo, raíces a la derecha, ¿está dentro del rango? y ¿es estable?`,
      f: [{ k: 'cs', l: 'Cambios de signo', abs: 0.01 }, { k: 'rhp', l: 'Raíces a la derecha', abs: 0.01 }, { k: 'dentro', l: '¿Dentro del rango?', ch: SN }, { k: 'est', l: '¿Es estable?', ch: EST }],
      sol: (P, A) => { const col = Array.from({ length: P.N + 1 }, (_, r) => A['fc' + r]), cs = sgnCh(col), lo = A.kmin != null ? A.kmin : 0, hi = A.kmax != null ? A.kmax : P.Kc;
        return { cs, rhp: cs, dentro: P.Kt > lo && P.Kt < hi ? 1 : 0, est: cs ? 0 : 1 }; },
      how: (P, A, S, h) => `<p>Primera columna con ${h.tx(`K=${h.n(P.Kt)}`)}: ${Object.keys(A).filter(k => /^fc\d/.test(k)).map(k => h.tx(h.n(A[k]))).join(', ')} → <b>${S.cs} ${S.cs === 1 ? 'cambio' : 'cambios'} de signo</b>, ${S.rhp} ${rz(S.rhp)} en el semiplano derecho.</p><p>${S.dentro ? `${h.tx(`K=${h.n(P.Kt)}`)} está dentro del rango: el sistema <b>es estable</b>.` : `${h.tx(`K=${h.n(P.Kt)}`)} queda <b>fuera del rango</b> ${h.tx(`${h.n(A.kmin != null ? A.kmin : 0)}<K<${h.n(A.kmax != null ? A.kmax : P.Kc)}`)}: el sistema <b>es inestable</b>${P.Kt < 0 ? ' (con K negativa el último coeficiente es negativo: falla hasta la condición necesaria)' : ' (con K demasiado grande los polos cruzan al semiplano derecho)'}.`}</p><p class="en-mut">Raíces con ${h.tx(`K=${h.n(P.Kt)}`)}: ${h.tx(rootsTeX(P.rr, h))}.</p>` }
  ]
};
function solK(P, h){
  const a = P.a, b = P.b;
  if (P.f === 1) return `<p>Las dos primeras filas son los coeficientes (con ${h.tx('K')} en el último); luego:</p>${h.tx(`s^1:\\ \\dfrac{(${a})(${b})-(1)(K)}{${a}}=\\dfrac{${a * b}-K}{${a}},\\qquad s^0:\\ K`, true)}`
    + tabH([['1', h.n(b)], [h.n(a), 'K'], [`\\dfrac{${a * b}-K}{${a}}`], ['K']], 3, h)
    + `<p class="en-mut">Escrito como <code>(${a * b}-K)/${a}</code>. Multiplicar una fila por un positivo (por ejemplo, la fila ${h.tx('s^1')} por ${a}) también vale.</p>`;
  const c = P.c, s2 = P.s2;
  return `<p>Con ${h.tx('K')} en el último coeficiente:</p>${h.tx(`s^2:\\ \\dfrac{(${a})(${b})-(1)(${c})}{${a}}=${fr(s2, h)},\\qquad s^2\\text{ (2.ª)}:\\ \\dfrac{(${a})(K)-(1)(0)}{${a}}=K`, true)}${h.tx(`s^1:\\ \\dfrac{(${fr(s2, h)})(${c})-(${a})(K)}{${fr(s2, h)}}=${h.n(c)}-\\dfrac{${a}K}{${fr(s2, h)}},\\qquad s^0:\\ K`, true)}`
    + tabH([['1', h.n(b), 'K'], [h.n(a), h.n(c)], [fr(s2, h), 'K'], [`${h.n(c)}-\\dfrac{${a}K}{${fr(s2, h)}}`], ['K']], 4, h);
}

/* --- 4 · cero en la primera columna (ε) */
function mkEps(c){
  const X = routhX(c, 1e-7), N = c.length - 1, sg = routhX(c, EPS[3]).T.map(R => Math.sign(R[0])), rc = rootCount(c);
  return { c, N, er: X.er, sg, cs: sgnCh(sg), rc, rr: roots(c) };
}
const rheps = {
  id: 'rheps', tema: 18, t: 'Caso especial: cero en la primera columna (ε)', d: 'Cambia el cero por ε, sigue la tabla, signos con ε → 0⁺ y raíces a la derecha, sobre jω y a la izquierda.',
  gen(r, tarea){
    if (tarea) return mkEps([1, 2, 3, 6, 5, 3]);   // Nise, ejemplo 6.2
    for (let g = 0; g < 3000; g++) {
      const a = r.int(1, 5), b = r.int(1, 6), c = r.pick([[1, a, b, a * b, r.int(1, 9)], [1, a, b, a * b, r.int(1, 9), r.int(1, 9)]]);
      const X = routhX(c, 1e-7); if (!X || X.zr >= 0 || X.er.length !== 1) continue;
      if (EPS.some(e => { const Y = routhX(c, e); return !Y || Y.er.length !== 1 || Y.T.some(R => Math.abs(R[0]) < 1e-12); })) continue;
      const s0 = X.T.map(R => Math.sign(R[0])), s1 = routhX(c, EPS[3]).T.map(R => Math.sign(R[0]));
      if (s0.join() !== s1.join() || rootCount(c).jw || c.join() === '1,2,3,6,5,3') continue;
      return mkEps(c);
    }
    return mkEps([1, 2, 3, 6, 5, 3]);
  },
  enun: (P, h) => `<p>Analiza la estabilidad del sistema con la ecuación característica</p>${h.tx(`${polyTeX(P.c, h)} = 0`, true)}<p>Al hacer la tabla aparece un <b>cero solo en la primera columna</b> (el resto de esa fila no es cero): cámbialo por ${h.tx('\\varepsilon')}, un número positivo muy pequeño, y sigue con las mismas fórmulas.</p>`,
  inc: [
    { k: 'a', q: (P, h) => `Construye la tabla. Escribe ${h.tx('\\varepsilon')} con el botón «Escribir ε» o como <code>eps</code> (por ejemplo <code>(6ε-7)/ε</code>).`,
      f: P => [{ k: 'rt', l: 'Tabla de Routh con ε', rt: { N: P.N, eps: true, c: P.c } }],
      sol: P => ({ rt: tabE(P.c) }),
      how: (P, A, S, h) => { const T = routhSym(P.c);
        return `<p>Las filas salen como siempre hasta la fila ${h.tx(`s^{${P.N - P.er[0]}}`)}, cuyo primer elemento da 0 (y el resto no). Se cambia por ${h.tx('\\varepsilon')} y se sigue:</p>${tabH(T.map(R => R.map(v => RQ.tex(v, h))), P.N, h, { er: P.er, sg: P.sg })}<p class="en-mut">La última columna es el signo de cada elemento de la primera columna cuando ${h.tx('\\varepsilon\\to0^+')}.</p>`; } },
    { k: 'b', q: (P, h) => `Signo de cada elemento de la primera columna cuando ${h.tx('\\varepsilon\\to0^+')} (por ejemplo, ${h.tx('\\tfrac{6\\varepsilon-7}{\\varepsilon}\\to-\\infty')} es negativo).`,
      f: P => Array.from({ length: P.N + 1 }, (_, r) => ({ k: 'sg' + r, l: lbl(P.N - r), ch: SG })),
      sol: (P, A) => Object.fromEntries(Array.from({ length: P.N + 1 }, (_, r) => { const v = A.rt && A.rt[r] && A.rt[r][0] ? A.rt[r][0][3] : P.sg[r]; return ['sg' + r, v > 0 ? 1 : -1]; })),
      how: (P, A, S, h) => `<p>Con ${h.tx('\\varepsilon')} muy pequeño y positivo: ${Object.values(S).map((v, r) => `${h.tx(`s^{${P.N - r}}`)} ${v > 0 ? '+' : '−'}`).join(' · ')}.</p><p class="en-mut">Truco: evalúa cada expresión con un ${h.tx('\\varepsilon')} chico, por ejemplo 0.001.</p>` },
    { k: 'c', q: (P, h) => `Cuenta los cambios de signo y reparte las ${P.N} raíces: a la derecha, sobre el eje ${h.tx('j\\omega')} y a la izquierda. ¿Es estable?`,
      f: [{ k: 'cs', l: 'Cambios de signo', abs: 0.01 }, { k: 'rhp', l: 'A la derecha', abs: 0.01 }, { k: 'jw', l: 'Sobre jω', abs: 0.01 }, { k: 'lhp', l: 'A la izquierda', abs: 0.01 }, { k: 'est', l: '¿Es estable?', ch: EST3 }],
      sol: (P, A) => { const sg = Array.from({ length: P.N + 1 }, (_, r) => A['sg' + r]), cs = sgnCh(sg); return { cs, rhp: cs, jw: 0, lhp: P.N - cs, est: cs ? 0 : 1 }; },
      how: (P, A, S, h) => `<p><b>${S.cs} ${S.cs === 1 ? 'cambio' : 'cambios'} de signo</b> → ${S.rhp} ${rz(S.rhp)} a la derecha. No hubo fila de ceros, así que no hay raíces sobre ${h.tx('j\\omega')}; las otras ${S.lhp} están a la izquierda (${P.N} en total). El sistema es <b>${S.rhp ? 'inestable' : 'estable'}</b>.</p><p class="en-mut">Da lo mismo con ${h.tx('\\varepsilon\\to0^-')}: el número de cambios no depende del signo que elijas. Raíces: ${h.tx(rootsTeX(P.rr, h))}.</p>` }
  ]
};

/* --- 5 · fila de ceros */
function mkZero(c){
  const X = routhX(c, null), N = c.length - 1, zr = X.zr, pa = N - (zr - 1), aux = X.T[zr - 1].slice(), der = X.T[zr].slice(), rc = rootCount(c);
  return { c, N, zr, pa, aux, der, T: X.T, rc, rr: roots(c), cs: sgnCh(X.T.map(R => R[0])) };
}
const rhzero = {
  id: 'rhzero', tema: 18, t: 'Caso especial: fila de ceros', d: 'Polinomio auxiliar, su derivada en la fila de ceros y raíces a la derecha, sobre jω y a la izquierda.',
  gen(r, tarea){
    if (tarea) return mkZero([1, 7, 6, 42, 8, 56]);   // Nise, ejemplo 6.4
    for (let g = 0; g < 500; g++) {
      const c = r.int(1, 8), k = r.pick([0, 0, 1, 2, 2]); let aux;
      if (k === 0) aux = [1, 0, r.pick([1, 2, 3, 4, 5, 9])]; else if (k === 1) aux = [1, 0, -r.pick([1, 2, 4, 9])];
      else { const u = r.distinct(2, 1, 9).sort((x, y) => x - y); aux = pmul([1, 0, u[0]], [1, 0, u[1]]); }
      const cc = pmul([1, c], aux), X = routhX(cc, null);
      if (!X || X.zr < 2 || X.er.length || cc.join() === '1,7,6,42,8,56') continue;
      return mkZero(cc);
    }
    return mkZero([1, 7, 6, 42, 8, 56]);
  },
  enun: (P, h) => `<p>Analiza la estabilidad del sistema con la ecuación característica</p>${h.tx(`${polyTeX(P.c, h)} = 0`, true)}<p>Al hacer la tabla, una fila sale <b>toda de ceros</b>: se forma el polinomio auxiliar con la fila de arriba y se sigue con los coeficientes de su derivada.</p>`,
  inc: [
    { k: 'a', q: () => 'Haz la tabla con la fórmula de siempre: ¿qué fila sale toda de ceros?',
      f: P => [{ k: 'fz', l: 'Fila de ceros', ch: Array.from({ length: P.N - 1 }, (_, i) => P.N - 2 - i).filter(p => p >= 1).map(p => ({ v: p, l: 's' + sup(p) })) }],
      sol: P => ({ fz: P.N - P.zr }),
      how: (P, A, S, h) => `<p>Filas: ${P.T.slice(0, P.zr).map((R, r) => `${h.tx(`s^{${P.N - r}}`)}: ${R.map(v => h.tx(fr(v, h))).join(', ')}`).join(' · ')}. La siguiente, ${h.tx(`s^{${P.N - P.zr}}`)}, da ${P.der.map(() => '0').join(', ')}: <b>fila de ceros</b>.</p>` },
    { k: 'b', q: (P, h) => `Polinomio auxiliar ${h.tx('P(s)')} con la fila de arriba (${h.tx(`s^{${P.pa}}`)}), con potencias que bajan de 2 en 2: escribe sus coeficientes (vale multiplicado por un positivo).`,
      f: P => P.aux.map((_, j) => ({ k: 'p' + j, l: lbl(P.pa - 2 * j) })),
      scale: P => [P.aux.map((_, j) => 'p' + j)],
      sol: P => Object.fromEntries(P.aux.map((v, j) => ['p' + j, v])),
      how: (P, A, S, h) => h.tx(`P(s)=${polyTeX(auxP(P.aux, P.pa), h)}`, true) },
    { k: 'c', q: (P, h) => `Deriva: ${h.tx('dP/ds')}. Escribe sus coeficientes (van en lugar de la fila de ceros).`,
      f: P => P.der.map((_, j) => ({ k: 'd' + j, l: lbl(P.pa - 1 - 2 * j) })),
      scale: P => [P.der.map((_, j) => 'd' + j)],
      sol: (P, A) => Object.fromEntries(P.der.map((v, j) => ['d' + j, (A['p' + j] != null ? A['p' + j] : P.aux[j]) * (P.pa - 2 * j)])),
      how: (P, A, S, h) => { const a = P.aux.map((v, j) => (A['p' + j] != null ? A['p' + j] : v));
        return h.tx(`\\dfrac{dP}{ds}=${polyTeX(derP(a, P.pa), h)}`, true) + `<p>Coeficientes: ${Object.values(S).map(v => h.tx(h.n(v))).join(', ')}.</p>`; } },
    { k: 'd', q: (P, h) => `Tabla completa: en la fila ${h.tx(`s^{${P.N - P.zr}}`)} escribe los coeficientes de ${h.tx('dP/ds')} y sigue con las fórmulas.`,
      f: P => [{ k: 'rt', l: 'Tabla de Routh', rt: { N: P.N, zr: P.zr, c: P.c } }],
      sol: P => ({ rt: tabZ(P.c) }),
      how: (P, A, S, h) => `${tabH(P.T.map(R => R.map(v => fr(v, h))), P.N, h, { zr: P.zr })}<p class="en-mut">La fila marcada es la de ${h.tx('dP/ds')}. Puedes dividir una fila entre un positivo (por ejemplo, la de ${h.tx('P(s)')} entre ${h.n(P.aux[0])}) sin cambiar el resultado.</p>` },
    { k: 'e', q: (P, h) => `Reparte las ${P.N} raíces: a la derecha, sobre ${h.tx('j\\omega')} y a la izquierda. ¿Cómo es el sistema?`,
      f: [{ k: 'rhp', l: 'A la derecha', abs: 0.01 }, { k: 'jw', l: 'Sobre jω', abs: 0.01 }, { k: 'lhp', l: 'A la izquierda', abs: 0.01 }, { k: 'est', l: 'El sistema es', ch: EST3 }],
      sol: (P, A) => { const col = A.rt ? col0(A.rt) : P.T.map(R => R[0]), rhp = sgnCh(col), below = sgnCh(col.slice(P.zr - 1)), jw = Math.max(0, P.pa - 2 * below);
        return { rhp, jw, lhp: P.N - rhp - jw, est: rhp ? 0 : jw ? 2 : 1 }; },
      how: (P, A, S, h) => { const col = P.T.map(R => R[0]), below = sgnCh(col.slice(P.zr - 1)), ar = roots(auxP(P.aux, P.pa));
        return `<p>Cambios de signo en toda la primera columna: <b>${sgnCh(col)}</b> → raíces a la derecha. Las raíces de ${h.tx('P(s)')} (${P.pa}) son simétricas respecto al origen: los cambios de la fila ${h.tx(`s^{${P.pa}}`)} hacia abajo (${below}) son las de ${h.tx('P')} a la derecha, otras tantas están a la izquierda, y el resto, ${h.tx(`${P.pa}-2(${below})=${P.pa - 2 * below}`)}, están <b>sobre el eje ${h.tx('j\\omega')}</b>.</p><p>Raíces de ${h.tx('P(s)')}: ${h.tx(rootsTeX(ar, h))}. Total: ${S.rhp} a la derecha, ${S.jw} sobre ${h.tx('j\\omega')} y ${S.lhp} a la izquierda → <b>${S.est === 0 ? 'inestable' : S.est === 2 ? 'marginalmente estable (oscila sin crecer ni apagarse)' : 'estable'}</b>.</p>`; } }
  ]
};
const auxP = (aux, pa) => { const c = Array(pa + 1).fill(0); aux.forEach((v, j) => { c[2 * j] = v; }); return c; };
const derP = (aux, pa) => { const c = Array(pa).fill(0); aux.forEach((v, j) => { if (pa - 2 * j > 0) c[2 * j] = v * (pa - 2 * j); }); return c; };

/* --- 6 · concepto */
const CQ = {
  col: r => { let col, g = 0; do { col = [1, ...Array.from({ length: 4 }, () => r.pick([1, 1, -1]) * r.int(1, 9))]; } while (sgnCh(col) === 0 && g++ < 20); return { col }; },
  nec: r => { const k = r.int(1, 3), c = [1, r.int(1, 6), r.int(1, 9), r.int(1, 9)]; if (r() < 0.5) c[k] = -c[k]; else c[k] = 0; return { c }; }
};
const CPOOL = [
  { id: 'col', mk: (r, t) => (t ? { col: [1, 3, -2, 4, 5] } : CQ.col(r)),
    q: (d, h) => `La primera columna de una tabla de Routh es ${d.col.map(v => h.tx(h.n(v))).join(', ')}. ¿Cuántas raíces hay en el semiplano derecho?`,
    f: { k: 'n', l: 'Raíces a la derecha', abs: 0.01 }, ans: d => sgnCh(d.col),
    how: (d, h) => `<p>Se cuentan los cambios de signo al recorrer la columna de arriba abajo: ${d.col.map(v => (v > 0 ? '+' : '−')).join(' ')} → ${sgnCh(d.col)}.</p>` },
  { id: 'mis', q: () => 'Si todos los elementos de la primera columna tienen el mismo signo (y no hay ceros), el sistema es…',
    ch: [{ v: 0, l: 'Estable' }, { v: 1, l: 'Inestable' }, { v: 2, l: 'Siempre marginalmente estable' }, { v: 3, l: 'No se puede saber sin las raíces' }], ans: () => 0,
    how: () => '<p>Sin cambios de signo no hay raíces en el semiplano derecho: <b>estable</b>.</p>' },
  { id: 'cer', q: () => 'Una fila completa de ceros indica que…',
    ch: [{ v: 0, l: 'Hay raíces simétricas respecto al origen (p. ej. ±jω): se sigue con la derivada del polinomio auxiliar' }, { v: 1, l: 'El sistema es estable y la tabla termina ahí' }, { v: 2, l: 'Solo hay que cambiar el cero por ε y seguir' }], ans: () => 0,
    how: () => '<p>La fila de arriba es un polinomio par (auxiliar) que divide al característico; sus raíces son simétricas (pares ±a, ±jω…). Se reemplaza la fila de ceros por los coeficientes de <i>dP/ds</i>.</p>' },
  { id: 'nec', mk: (r, t) => (t ? { c: [1, 2, -1, 4] } : CQ.nec(r)),
    q: (d, h) => `${h.tx(`${polyTeX(d.c, h)}=0`)}: sin hacer la tabla, ¿puede ser estable?`,
    ch: [{ v: 0, l: 'No: falta un coeficiente o hay uno negativo (falla la condición necesaria)' }, { v: 1, l: 'Sí, si la primera columna sale positiva' }, { v: 2, l: 'No se sabe sin calcular las raíces' }], ans: () => 0,
    how: () => '<p>Condición necesaria: todos los coeficientes del polinomio deben existir y tener el mismo signo. Si falla, ya hay raíces a la derecha o sobre jω.</p>' },
  { id: 'rep', q: () => '¿Qué indica la tabla de Routh‑Hurwitz?',
    ch: [{ v: 0, l: 'Cuántas raíces de la ecuación característica (polos de lazo cerrado) están en el semiplano derecho, sin calcularlas' }, { v: 1, l: 'El valor exacto de las raíces' }, { v: 2, l: 'El sobrepaso y el tiempo de asentamiento' }, { v: 3, l: 'El error en estado estable' }], ans: () => 0,
    how: () => '<p>El número de cambios de signo en la primera columna es el número de raíces con parte real positiva. Por eso dice si el sistema es estable sin resolver el polinomio.</p>' },
  { id: 'eps', q: () => 'Si solo el primer elemento de una fila es cero (y el resto no)…',
    ch: [{ v: 0, l: 'Se cambia por ε (positivo muy pequeño) y se sigue; los signos se leen con ε → 0⁺' }, { v: 1, l: 'Se usa la derivada del polinomio auxiliar' }, { v: 2, l: 'El sistema es marginalmente estable' }], ans: () => 0,
    how: () => '<p>Es el caso del <b>cero en la primera columna</b>: se usa ε. La derivada del auxiliar es para una fila <i>toda</i> de ceros.</p>' },
  { id: 'kcr', q: () => 'Con K como incógnita, la K crítica es la que…',
    ch: [{ v: 0, l: 'Hace cero un elemento de la primera columna (una fila entera): ahí los polos cruzan el eje jω y el sistema oscila' }, { v: 1, l: 'Hace que el sobrepaso sea máximo' }, { v: 2, l: 'Hace cero el error en estado estable' }], ans: () => 0,
    how: () => '<p>En la K crítica una fila (normalmente la s¹) se anula: el polinomio auxiliar de la fila de arriba da los polos sobre jω y la frecuencia de oscilación.</p>' },
  { id: 'esc', q: () => '¿Se puede multiplicar una fila de la tabla por un número positivo?',
    ch: [{ v: 0, l: 'Sí: no cambia los signos de la primera columna' }, { v: 1, l: 'No: cambia el número de raíces a la derecha' }, { v: 2, l: 'Solo si el número es entero' }], ans: () => 0,
    how: () => '<p>Sí. Multiplicar (o dividir) una fila por un positivo no cambia ningún signo; sirve para simplificar fracciones.</p>' },
  { id: 'mar', q: () => 'Hubo una fila de ceros, el polinomio auxiliar tiene raíces sobre jω y no hay cambios de signo. El sistema es…',
    ch: [{ v: 0, l: 'Marginalmente estable (oscila sin crecer ni apagarse)' }, { v: 1, l: 'Estable' }, { v: 2, l: 'Inestable' }], ans: () => 0,
    how: () => '<p>Sin raíces a la derecha pero con raíces sobre jω: <b>marginalmente estable</b> (para control se considera no estable).</p>' }
];
const TAREA_C = ['col', 'mis', 'cer', 'nec', 'rep'];
const rhconc = {
  id: 'rhconc', tema: 18, t: 'Preguntas de concepto: Routh‑Hurwitz', d: 'Qué indica la tabla, condición necesaria, ε, fila de ceros y K crítica.',
  gen(r, tarea){
    const ids = tarea ? TAREA_C : ['col'].concat(shuffle(r, CPOOL.map(q => q.id).filter(i => i !== 'col')).slice(0, 4));
    return { qs: ids.map(id => { const Q = CPOOL.find(q => q.id === id), dt = Q.mk ? Q.mk(r, tarea) : {};
      return { id, dt, ch: Q.ch ? (tarea ? Q.ch : shuffle(r, Q.ch)) : null }; }) };
  },
  enun: () => '<p>Contesta sin calculadora: son las ideas que se preguntan en la parte de explicación del examen.</p>',
  inc: [],
  incOf: P => P.qs.map((x, i) => { const Q = CPOOL.find(q => q.id === x.id), k = 'abcdefg'[i];
    return { k, q: (PP, h) => Q.q(x.dt, h), f: [x.ch ? { k: 'q' + i, l: 'Respuesta', ch: x.ch } : Object.assign({}, Q.f, { k: 'q' + i })],
      sol: () => ({ ['q' + i]: Q.ans(x.dt) }), how: (PP, A, S, h) => Q.how(x.dt, h) }; })
};

/* =====================================================================================================
   TEMA 19 · Error en estado estable
   ===================================================================================================== */
const kConst = (A, zs, m, ps, i) => i < m ? Infinity : i > m ? 0 : A * prod(zs) / prod(ps);
const eOf = (i, K) => i === 0 ? 1 / (1 + K) : 1 / K;
const den19 = g => `${g.m === 0 ? '' : g.m === 1 ? 's' : 's^{' + g.m + '}'}${g.p.map(fac).join('')}`;
const G19 = (g, num) => `G(s)=\\dfrac{${num || g.A}${g.z.map(fac).join('')}}{${den19(g)}}`;
const pzOf = g => Array(g.m).fill(0).map(() => ({ t: 'x', re: 0, im: 0 })).concat(g.p.map(x => ({ t: 'x', re: -x, im: 0 })), g.z.map(x => ({ t: 'o', re: -x, im: 0 })));
const plF = g => ({ k: 'pl', l: `Polos (×) y ceros (○) de G(s)${g.m > 1 ? ' · el polo doble del origen se marca dos veces (+ Agregar, Re = 0)' : ''}`, plane: true, marks: ['x', 'o'], sym: true, snap: 0.5, abs: 0.2, view: plView(pzOf(g)), max: 8 });
const tipoPl = L => Array.isArray(L) ? L.filter(p => p.t === 'x' && Math.hypot(p.re, p.im) < 0.2).length : null;
const charOf = (g, A) => padd(pmul(Array(g.m + 1).fill(0).map((_, i) => (i ? 0 : 1)), denOf(g.p)), pmul([A], denOf(g.z)));
const stable = c => roots(c).every(w => w.re < -0.02);
/* desarrollo de K_i (howK) y de K_i + e(∞) (howErr) para una entrada i */
function howK(g, i, h){
  const I = INP[i], num = g.A + g.z.map(fac).join(''), dpp = g.p.map(fac).join(''), pw = i === 0 ? '' : i === 1 ? 's\\cdot' : 's^2\\cdot', sm = g.m === 0 ? '' : g.m === 1 ? 's' : 's^{' + g.m + '}';
  const Kc = kConst(g.A, g.z, g.m, g.p, i), val = Kc === Infinity ? '\\infty' : h.n(Kc), sp = k => (k === 1 ? 's' : 's^{' + k + '}');
  const sub = i === g.m ? `\\dfrac{${g.A}${g.z.map(x => '\\cdot' + x).join('')}}{${g.p.length ? g.p.join('\\cdot') : '1'}}` : i > g.m ? `\\lim_{s\\to0}\\dfrac{${sp(i - g.m)}\\,${num}}{${dpp || '1'}}` : `\\lim_{s\\to0}\\dfrac{${num}}{${sp(g.m - i)}${dpp}}`;
  return { Kc, val, html: `<p>Entrada ${I.nm} (${h.tx('R(s)=' + I.R)}) → error de ${I.e}: ${h.tx(I.f)}, con ${h.tx(I.lim)}.</p>` + h.tx(`${I.K}=\\lim_{s\\to0}${pw}\\dfrac{${num}}{${sm}${dpp}}=${sub}=${val}`, true) };
}
function howErr(g, i, h){
  const I = INP[i], k = howK(g, i, h), e = eOf(i, k.Kc);
  return k.html + h.tx(`e(\\infty)=${i === 0 ? `\\dfrac{1}{1+${k.val}}` : `\\dfrac{1}{${k.val}}`}=${e === Infinity ? '\\infty' : frA(e, h)}`, true)
    + `<p class="en-mut">${e === Infinity ? `Error infinito: un sistema tipo ${g.m} no puede seguir ${I.art} (haría falta tipo ${i} o más).` : e === 0 ? `Error cero: el tipo ${g.m} es mayor que lo que pide ${I.art}.` : `Error finito: el tipo ${g.m} es justo el que pide ${I.art}; subir la ganancia lo reduce.`}</p>`;
}
const tipoHow = (g, h) => `<p>G tiene ${g.m === 0 ? 'ningún polo' : g.m === 1 ? 'un polo' : g.m + ' polos'} en el origen (integradores ${h.tx('1/s')}) → <b>tipo ${g.m}</b>.</p>`;
const pzHow = (g, h) => `<p>Polos: ${pzOf(g).filter(p => p.t === 'x').map(p => h.tx(h.n(p.re))).join(', ')}${g.z.length ? ` · ceros: ${g.z.map(x => h.tx(h.n(-x))).join(', ')}` : ' · sin ceros finitos'}.</p>`;

/* --- 7 · tipo, constante y e(∞) */
function genG(r, o){
  o = o || {};
  for (let g = 0; g < 2000; g++) {
    const m = r.pick(o.ms || [0, 0, 1, 1, 2]), np = m === 2 ? 1 : r.int(1, 2), p = r.distinct(np, 1, 8).sort((a, b) => a - b);
    const z = m === 2 || r() < 0.35 ? [r.int(1, 6)] : [];
    if (z.some(v => p.includes(v))) continue;
    const A = r.int(2, 30), G = { A, z, m, p };
    if (!stable(charOf(G, A))) continue;
    return G;
  }
  return { A: 5, z: [], m: 0, p: [5] };
}
const errtipo = {
  id: 'errtipo', tema: 19, t: 'Tipo del sistema y error en estado estable', d: 'Polos y ceros en el plano s, tipo, qué error y qué constante usar, su valor (con ∞) y e(∞).',
  gen(r, tarea){
    if (tarea) return { g: { A: 5, z: [], m: 0, p: [5] }, inp: 0 };   // examen, pregunta 5
    const g = genG(r), inp = r.pick([0, 1, 2, g.m, g.m]);
    return { g, inp: Math.min(2, inp) };
  },
  enun: (P, h) => `<p>Para un sistema con retroalimentación unitaria negativa y</p>${h.tx(G19(P.g), true)}<p>calcula el error en estado estable ante una <b>${INP[P.inp].nm} unitaria</b> (${h.tx('R(s)=' + INP[P.inp].R)}). El lazo cerrado es estable.</p>`,
  inc: [
    { k: 'a', q: () => 'Ubica los polos (×) y ceros (○) de G(s) en el plano s.', f: P => [plF(P.g)], sol: P => ({ pl: pzOf(P.g) }), how: (P, A, S, h) => pzHow(P.g, h) },
    { k: 'b', q: () => 'Tipo del sistema (número de polos de G en el origen).', f: [{ k: 'tipo', l: 'Tipo', ch: TIPO }],
      sol: (P, A) => { const t = tipoPl(A.pl); return { tipo: t != null ? Math.min(3, t) : P.g.m }; }, how: (P, A, S, h) => tipoHow(P.g, h) },
    { k: 'c', q: P => `La entrada es una <b>${INP[P.inp].nm}</b>: ¿qué error y qué constante usas?`, f: [{ k: 'te', l: 'Error y constante', ch: ERR }],
      sol: P => ({ te: P.inp }), how: (P, A, S, h) => `<p>${h.tx('R(s)=' + INP[P.inp].R)} → error de ${INP[P.inp].e} con ${h.tx(INP[P.inp].K)}.</p>` },
    { k: 'd', q: () => 'Valor de esa constante (si no tiene límite finito, toca ∞).', f: [{ k: 'kc', l: 'Constante', inf: true }],
      sol: (P, A) => ({ kc: kConst(P.g.A, P.g.z, P.g.m, P.g.p, A.te != null ? Math.round(A.te) : P.inp) }),
      how: (P, A, S, h) => howK(P.g, P.inp, h).html },
    { k: 'e', q: () => 'Error en estado estable e(∞) (puede ser 0, un número o ∞).', f: [{ k: 'e', l: 'e(∞)', inf: true }],
      sol: (P, A) => ({ e: eOf(A.te != null ? Math.round(A.te) : P.inp, A.kc != null ? A.kc : kConst(P.g.A, P.g.z, P.g.m, P.g.p, P.inp)) }),
      how: (P, A, S, h) => howErr(P.g, P.inp, h) }
  ]
};

/* --- 8 · error con K como letra */
function mkErrK(o){
  const g = o.g, c0 = prod(g.z) / prod(g.p);
  o.c0 = c0; o.ts = TK.concat([o.Kx]);
  o.eK = K => (g.m === 0 ? 1 / (1 + c0 * K) : 1 / (c0 * K));
  o.Kt = g.m === 0 ? (1 / o.et - 1) / c0 : 1 / (o.et * c0);
  /* ¿hay K máxima por estabilidad? (solo con 3 polos y tipo 1, o en general: barrido) */
  const st = K => stable(charOf(g, K)); o.lim = [0.5, 2, 10, 50, 200, 1000, 1e4].every(st) ? 0 : 1;
  return o;
}
const errk = {
  id: 'errk', tema: 19, t: 'Error en estado estable con K como letra', d: 'Constante y e(∞) en términos de K (p. ej. e = 2/K), con un valor de K y la K para un error dado.',
  gen(r, tarea){
    if (tarea) return mkErrK({ g: { A: 1, z: [], m: 1, p: [2] }, Kx: 10, et: 0.05 });   // examen, pregunta 6
    const m = r.pick([0, 1, 1, 2]); let g;
    if (m === 0) g = { A: 1, z: [], m: 0, p: r.distinct(2, 1, 6).sort((a, b) => a - b) };
    else if (m === 1) g = r() < 0.55 ? { A: 1, z: [], m: 1, p: [r.int(1, 8)] } : { A: 1, z: [], m: 1, p: r.distinct(2, 1, 6).sort((a, b) => a - b) };
    else { const p = r.int(3, 9); g = { A: 1, z: [r.int(1, p - 1)], m: 2, p: [p] }; }
    return mkErrK({ g, Kx: r.pick([4, 5, 8, 10, 20, 25, 40]), et: r.pick(m === 0 ? [0.2, 0.1, 0.05] : [0.1, 0.05, 0.02]) });
  },
  enun: (P, h) => `<p>Un sistema con retroalimentación unitaria negativa tiene</p>${h.tx(G19(P.g, 'K'), true)}<p>con la ganancia ${h.tx('K>0')} sin fijar. La entrada es una <b>${INP[P.g.m].nm} unitaria</b>. En las casillas puedes escribir ${h.tx('K')} (por ejemplo <code>2/K</code>, <code>K/6</code>, <code>6/(6+K)</code>).</p>`,
  inc: [
    { k: 'a', q: () => 'Ubica los polos (×) y ceros (○) de G(s).', f: P => [plF(P.g)], sol: P => ({ pl: pzOf(P.g) }), how: (P, A, S, h) => pzHow(P.g, h) },
    { k: 'b', q: () => 'Tipo del sistema y qué error/constante corresponde a la entrada.', f: [{ k: 'tipo', l: 'Tipo', ch: TIPO }, { k: 'te', l: 'Error y constante', ch: ERR }],
      sol: (P, A) => { const t = tipoPl(A.pl); return { tipo: t != null ? Math.min(3, t) : P.g.m, te: P.g.m }; },
      how: (P, A, S, h) => tipoHow(P.g, h) + `<p>${INP[P.g.m].nm[0].toUpperCase() + INP[P.g.m].nm.slice(1)} → error de ${INP[P.g.m].e} con ${h.tx(INP[P.g.m].K)}.</p>` },
    { k: 'c', q: (P, h) => `Valor de la constante en términos de ${h.tx('K')}, y ${h.tx('e(\\infty)')} en términos de ${h.tx('K')}.`,
      f: P => [{ k: 'kc', l: 'Constante', K: true, inf: true, ts: P.ts }, { k: 'e', l: 'e(∞)', K: true, inf: true, ts: P.ts }],
      sol: (P, A) => { const i = A.te != null ? Math.round(A.te) : P.g.m, kc = K => kConst(K, P.g.z, P.g.m, P.g.p, i);
        const ka = Array.isArray(A.kc) ? A.kc : null;
        return { kc, e: ka ? ka.map(v => eOf(i, v)) : K => eOf(i, kc(K)) }; },
      how: (P, A, S, h) => { const I = INP[P.g.m], g = P.g, cD = prod(g.p), cN = prod(g.z), dpp = g.p.map(fac).join(''), sm = g.m === 0 ? '' : g.m === 1 ? 's' : 's^{2}';
        const kT = cN === cD ? 'K' : cN === 1 ? `\\dfrac{K}{${h.n(cD)}}` : `\\dfrac{${h.n(cN)}K}{${h.n(cD)}}`, eT = g.m === 0 ? `\\dfrac{1}{1+${kT}}=\\dfrac{${h.n(cD)}}{${h.n(cD)}+${cN === 1 ? '' : h.n(cN)}K}` : `\\dfrac{1}{${kT}}=\\dfrac{${h.n(cD)}}{${cN === 1 ? '' : h.n(cN)}K}`;
        return h.tx(`${I.K}=\\lim_{s\\to0}${g.m === 0 ? '' : g.m === 1 ? 's\\cdot' : 's^2\\cdot'}\\dfrac{K${g.z.map(fac).join('')}}{${sm}${dpp}}=${kT}`, true) + h.tx(`e(\\infty)=${I.f.replace('e(\\infty)=', '')}=${eT}`, true); } },
    { k: 'd', q: (P, h) => `¿Cuánto vale el error con ${h.tx(`K=${P.Kx}`)}? ¿Qué ${h.tx('K')} hace que ${h.tx(`e(\\infty)=${P.et}`)}?`,
      f: P => [{ k: 'ex', l: `e(∞) con K = ${P.Kx}` }, { k: 'kn', l: `K para e = ${P.et}` }],
      sol: (P, A) => ({ ex: Array.isArray(A.e) ? A.e[P.ts.length - 1] : P.eK(P.Kx), kn: P.Kt }),
      how: (P, A, S, h) => { const cD = prod(P.g.p), cN = prod(P.g.z);
        return h.tx(P.g.m === 0 ? `e=\\dfrac{${h.n(cD)}}{${h.n(cD)}+${cN === 1 ? '' : h.n(cN) + '\\cdot'}${P.Kx}}=${h.n(S.ex)}` : `e=\\dfrac{${h.n(cD)}}{${cN === 1 ? '' : h.n(cN) + '\\cdot'}${P.Kx}}=${h.n(S.ex)}`, true)
          + h.tx(P.g.m === 0 ? `${P.et}=\\dfrac{1}{1+${h.n(P.c0)}K}\\ \\Rightarrow\\ K=\\dfrac{1/${P.et}-1}{${h.n(P.c0)}}=${h.n(S.kn)}` : `${P.et}=\\dfrac{1}{${h.n(P.c0)}K}\\ \\Rightarrow\\ K=\\dfrac{1}{${P.et}\\cdot${h.n(P.c0)}}=${h.n(S.kn)}`, true); } },
    { k: 'e', q: () => '¿Cómo afecta K al error? ¿Hay un límite para subirla?',
      f: [{ k: 'ef', l: 'Al aumentar K…', ch: [{ v: 0, l: 'El error disminuye (es inversamente proporcional a K), pero no llega a cero' }, { v: 1, l: 'El error aumenta' }, { v: 2, l: 'K no afecta el error' }, { v: 3, l: 'Con K suficientemente grande el error es exactamente cero' }] },
        { k: 'lim', l: '¿K máxima por estabilidad?', ch: [{ v: 0, l: 'No: es estable para todo K > 0' }, { v: 1, l: 'Sí: Routh da una K máxima' }] }],
      sol: P => ({ ef: 0, lim: P.lim }),
      how: (P, A, S, h) => `<p>El error baja al subir ${h.tx('K')}, pero mientras el tipo no cambie nunca llega a cero. Además hay que revisar la estabilidad con la ecuación ${h.tx(`${polyTeX(pmul(Array(P.g.m + 1).fill(0).map((_, i) => (i ? 0 : 1)), denOf(P.g.p)), h)} + K${P.g.z.map(fac).join('')} = 0`)}: ${P.lim ? 'con Routh sale una <b>K máxima</b>; arriba de ella el lazo cerrado es inestable y el error ya no vale.' : 'es <b>estable para todo K &gt; 0</b> (aunque con K grande sube el sobrepaso).'}</p>` }
  ]
};

/* --- 9 · tabla de errores de un sistema: escalón, rampa y parábola */
const errtab = {
  id: 'errtab', tema: 19, t: 'Errores ante escalón, rampa y parábola', d: 'K_p, K_v y K_a de un sistema (con ∞) y el error de cada entrada.',
  gen(r, tarea){
    if (tarea) return { g: { A: 10, z: [1], m: 1, p: [2, 3] } };   // examen, pregunta 7
    return { g: genG(r, { ms: [0, 1, 1, 2] }) };
  },
  enun: (P, h) => `<p>Sistema con retroalimentación unitaria negativa:</p>${h.tx(G19(P.g), true)}<p>Llena su tabla de errores en estado estable.</p>`,
  inc: [
    { k: 'a', q: (P, h) => `Tipo del sistema y, con Routh de ${h.tx('1+G=0')}, ¿el lazo cerrado es estable? (si no lo fuera, el error no tendría sentido).`,
      f: [{ k: 'tipo', l: 'Tipo', ch: TIPO }, { k: 'est', l: '¿Lazo cerrado estable?', ch: SN }],
      sol: P => ({ tipo: P.g.m, est: stable(charOf(P.g, P.g.A)) ? 1 : 0 }),
      how: (P, A, S, h) => { const c = charOf(P.g, P.g.A); return tipoHow(P.g, h) + `<p>Ecuación característica: ${h.tx(`${polyTeX(c, h)}=0`)}.</p>${routh(c) ? `<p>Primera columna de Routh: ${routh(c).map(R => h.tx(fr(R[0], h))).join(', ')} → ${sgnCh(routh(c).map(R => R[0])) ? 'hay cambios de signo: inestable' : 'sin cambios de signo: <b>estable</b>'}.</p>` : ''}`; } },
    { k: 'b', q: () => 'Constantes de error (toca ∞ si el límite no es finito).',
      f: [{ k: 'kp', l: 'K<sub>p</sub>', inf: true }, { k: 'kv', l: 'K<sub>v</sub>', inf: true }, { k: 'ka', l: 'K<sub>a</sub>', inf: true }],
      sol: P => ({ kp: kConst(P.g.A, P.g.z, P.g.m, P.g.p, 0), kv: kConst(P.g.A, P.g.z, P.g.m, P.g.p, 1), ka: kConst(P.g.A, P.g.z, P.g.m, P.g.p, 2) }),
      how: (P, A, S, h) => `<p>Con ${h.tx('G(s)\\approx c/s^{N}')} cerca de ${h.tx('s=0')} (tipo ${P.g.m}): la constante del mismo orden que el tipo es finita; las de orden menor son ∞ y las de orden mayor son 0.</p>`
        + h.tx(`K_p=${h.n(S.kp)},\\qquad K_v=${h.n(S.kv)},\\qquad K_a=${h.n(S.ka)}`, true) + `<p class="en-mut">La finita: ${h.tx(`\\dfrac{${P.g.A}${P.g.z.map(x => '\\cdot' + x).join('')}}{${P.g.p.join('\\cdot') || '1'}}=${h.n(kConst(P.g.A, P.g.z, P.g.m, P.g.p, P.g.m))}`)}.</p>` },
    { k: 'c', q: () => 'Error en estado estable ante cada entrada unitaria.',
      f: [{ k: 'e0', l: 'Escalón', inf: true }, { k: 'e1', l: 'Rampa', inf: true }, { k: 'e2', l: 'Parábola', inf: true }],
      sol: (P, A) => ({ e0: eOf(0, A.kp), e1: eOf(1, A.kv), e2: eOf(2, A.ka) }),
      how: (P, A, S, h) => h.tx(`e_{esc}=\\dfrac{1}{1+K_p}=${h.n(S.e0)},\\qquad e_{ramp}=\\dfrac{1}{K_v}=${h.n(S.e1)},\\qquad e_{par}=\\dfrac{1}{K_a}=${h.n(S.e2)}`, true)
        + `<p class="en-mut">Tipo ${P.g.m}: error 0 en las entradas «menos exigentes» que el tipo, finito en la de su mismo orden e ∞ en las más exigentes.</p>` }
  ]
};

/* --- 10 · concepto: tabla tipo × entrada */
const LV = [{ v: 0, l: '0' }, { v: 1, l: 'Finito' }, { v: 2, l: '∞' }];
const EPOOL = [
  { id: 'tipo2', q: () => 'Para seguir una rampa con error cero, G debe ser al menos…', ch: TIPOL, ans: 2, how: '<p>Error cero a la rampa ⇒ ' + 'K<sub>v</sub> = ∞ ⇒ al menos dos integradores: <b>tipo 2</b>.</p>' },
  { id: 'subk', q: () => 'Si el error es finito, al aumentar la ganancia…', ch: [{ v: 0, l: 'Disminuye, sin llegar a cero (cuidando la estabilidad)' }, { v: 1, l: 'Aumenta' }, { v: 2, l: 'Se vuelve cero' }, { v: 3, l: 'No cambia' }], ans: 0, how: '<p>La constante es proporcional a la ganancia: el error (1/(1+K<sub>p</sub>) o 1/K) baja, pero no llega a cero sin cambiar el tipo.</p>' },
  { id: 'esta', q: () => 'Antes de calcular e(∞) con las constantes de error hay que verificar que…', ch: [{ v: 0, l: 'El lazo cerrado sea estable (si no, no existe estado estable)' }, { v: 1, l: 'G tenga ceros' }, { v: 2, l: 'La entrada sea un escalón' }], ans: 0, how: '<p>El teorema del valor final solo vale si el lazo cerrado es estable.</p>' },
  { id: 'rpar', q: () => 'La transformada de una parábola unitaria es…', ch: [{ v: 0, l: '1/s³' }, { v: 1, l: '1/s²' }, { v: 2, l: '1/s' }, { v: 3, l: 's' }], ans: 0, how: '<p>r(t) = t²/2 ⇒ R(s) = 1/s³ (escalón 1/s, rampa 1/s²).</p>' },
  { id: 'deft', q: () => 'El tipo del sistema es…', ch: [{ v: 0, l: 'El número de polos de G(s) en el origen (integradores puros)' }, { v: 1, l: 'El orden del denominador de G' }, { v: 2, l: 'El número de ceros de G' }], ans: 0, how: '<p>Tipo = número de factores 1/s en G(s) (polos en s = 0).</p>' },
  { id: 'fesc', q: () => 'e(∞) = 1/(1 + K<sub>p</sub>) es el error ante…', ch: [{ v: 0, l: 'El escalón (posición)' }, { v: 1, l: 'La rampa (velocidad)' }, { v: 2, l: 'La parábola (aceleración)' }], ans: 0, how: '<p>Escalón → K<sub>p</sub> = lím G(s); rampa → 1/K<sub>v</sub>; parábola → 1/K<sub>a</sub>.</p>' },
  { id: 'ee', q: () => 'Con retroalimentación unitaria, E(s) =', ch: [{ v: 0, l: 'R(s)/(1 + G(s))' }, { v: 1, l: 'G(s)R(s)/(1 + G(s))' }, { v: 2, l: 'R(s)·(1 + G(s))' }], ans: 0, how: '<p>E = R − C y C = G·E ⇒ E = R/(1 + G); luego e(∞) = lím sE(s).</p>' }
];
const errconc = {
  id: 'errconc', tema: 19, t: 'Concepto: tabla tipo × entrada', d: 'Cuándo el error es 0, finito o ∞ según el tipo y la entrada, y las ideas del error en estado estable.',
  gen(r, tarea){
    const ids = tarea ? ['tipo2', 'esta', 'fesc'] : shuffle(r, EPOOL.map(q => q.id)).slice(0, 3);
    return { qs: ids.map(id => ({ id, ch: tarea ? null : shuffle(r, EPOOL.find(q => q.id === id).ch) })) };
  },
  enun: (P, h) => `<p>Con retroalimentación unitaria y el lazo cerrado estable, ${h.tx('e(\\infty)=\\lim_{s\\to0}sE(s)')}. Escalón ${h.tx('R=1/s')}, rampa ${h.tx('R=1/s^2')}, parábola ${h.tx('R=1/s^3')}.</p>`,
  inc: [],
  incOf: P => [0, 1, 2].map(t => ({ k: 'abc'[t], q: () => `Sistema <b>tipo ${t}</b>: ¿el error en estado estable es 0, finito o ∞?`,
      f: [0, 1, 2].map(i => ({ k: `t${t}i${i}`, l: INP[i].nm[0].toUpperCase() + INP[i].nm.slice(1), ch: LV })),
      sol: () => Object.fromEntries([0, 1, 2].map(i => [`t${t}i${i}`, i < t ? 0 : i === t ? 1 : 2])),
      how: (PP, A, S, h) => `<p>Tipo ${t}: ${[0, 1, 2].map(i => `${INP[i].nm} → ${i < t ? '0' : i === t ? `finito (${h.tx(INP[i].f)})` : '∞'}`).join('; ')}.</p>` }))
    .concat(P.qs.map((x, j) => { const Q = EPOOL.find(q => q.id === x.id), k = 'def'[j];
      return { k, q: () => Q.q(), f: [{ k: 'c' + j, l: 'Respuesta', ch: x.ch || Q.ch }], sol: () => ({ ['c' + j]: Q.ans }), how: () => Q.how }; }))
};

export const EJ_RH = [rhpol, rhlazo, rhk, rheps, rhzero, rhconc, errtipo, errk, errtab, errconc];
/* utilidades para pruebas */
export const RHX = { routh, routhX, routhSym, roots, tabK, tabE, tabZ, tab1, linRoot };
