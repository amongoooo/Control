/* ==== Comparar (v87): K·G(s) contra K·Gc(s)·G(s) con la misma K ====
   Se carga la primera vez que se abre #comparar. Usa window.__lib (roots, simulate, setupCanvas, axes, css, addScaled)
   y window.katex. Estado en localStorage['lgdr-comparar-v1'] (solo este dispositivo, no se sincroniza).
   Depuración: window.LGDRComparar.{state, design, parse}. */
(()=>{
'use strict';
const L=window.__lib, KX=window.katex, d=document;
const SKEY='lgdr-comparar-v1';

/* ---------- polinomios (coeficientes en orden descendente, como __lib) ---------- */
const trim=p=>{ const a=p.slice(); while(a.length>1&&Math.abs(a[0])<1e-13) a.shift(); return a; };
const padd=(a,b)=>{ const n=Math.max(a.length,b.length), o=new Array(n).fill(0); a.forEach((c,i)=>o[n-a.length+i]+=c); b.forEach((c,i)=>o[n-b.length+i]+=c); return trim(o); };
const pmul=(a,b)=>{ const o=new Array(a.length+b.length-1).fill(0); a.forEach((x,i)=>b.forEach((y,j)=>o[i+j]+=x*y)); return trim(o); };
const psc=(a,k)=>a.map(v=>v*k);
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const cev=(p,s)=>{ let r=0,i=0; for(const c of p){ const t=r*s[0]-i*s[1]+c; i=r*s[1]+i*s[0]; r=t; } return [r,i]; };
const tz=p=>{ let n=0; for(let i=p.length-1;i>0&&Math.abs(p[i])<1e-12;i--) n++; return n; };
const fromRoots=(rs,k)=>{ let p=[k]; rs.forEach(([re,im])=>{ if(Math.abs(im)<1e-9) p=pmul(p,[1,-re]); else if(im>0) p=pmul(p,[1,-2*re,re*re+im*im]); }); return p; };
const roots=p=>{ const a=trim(p); return a.length<2?[]:L.roots(a); };

/* ---------- lector de G(s): números, s, + − * / ^, paréntesis y multiplicación implícita ---------- */
function parse(str){
  const src=String(str).replace(/,/g,'.').replace(/[−–]/g,'-').replace(/[·×]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\s+/g,'');
  if(!src) throw new Error('Escribe la función de transferencia.');
  const tk=[]; let i=0;
  while(i<src.length){ const c=src[i];
    if(/[0-9.]/.test(c)){ let j=i; while(j<src.length&&/[0-9.]/.test(src[j])) j++; if(src[j]==='e'&&/[-+0-9]/.test(src[j+1]||'')){ j++; if(/[-+]/.test(src[j])) j++; while(j<src.length&&/[0-9]/.test(src[j])) j++; }
      const v=parseFloat(src.slice(i,j)); if(!isFinite(v)) throw new Error('Número mal escrito: '+src.slice(i,j)); tk.push({t:'n',v}); i=j; continue; }
    if(c==='s'||c==='S'){ tk.push({t:'s'}); i++; continue; }
    if('+-*/^()[]{}'.includes(c)){ tk.push({t:c==='['||c==='{'?'(':c===']'||c==='}'?')':c}); i++; continue; }
    throw new Error(`No entiendo «${c}». Usa números, s, + − * / ^ y paréntesis.`); }
  let k=0; const peek=()=>tk[k], eat=t=>{ if(tk[k]&&tk[k].t===t){ k++; return true; } return false; };
  const R=(n,dd)=>({n:trim(n),d:trim(dd||[1])});
  const add=(a,b,sg)=>{ const bn=sg<0?psc(b.n,-1):b.n; if(same(a.d,b.d)) return R(padd(a.n,bn),a.d); return R(padd(pmul(a.n,b.d),pmul(bn,a.d)),pmul(a.d,b.d)); };
  const mul=(a,b)=>R(pmul(a.n,b.n),pmul(a.d,b.d));
  const div=(a,b)=>{ if(b.n.every(v=>v===0)) throw new Error('División entre cero.'); return R(pmul(a.n,b.d),pmul(a.d,b.n)); };
  function expr(){ let v=term(); for(;;){ if(eat('+')) v=add(v,term(),1); else if(eat('-')) v=add(v,term(),-1); else return v; } }
  function term(){ let v=unary(); for(;;){ const p=peek(); if(!p) return v;
      if(p.t==='*'){ k++; v=mul(v,unary()); } else if(p.t==='/'){ k++; v=div(v,unary()); }
      else if(p.t==='n'||p.t==='s'||p.t==='(') v=mul(v,power()); else return v; } }
  function unary(){ if(eat('-')){ const v=unary(); return R(psc(v.n,-1),v.d); } if(eat('+')) return unary(); return power(); }
  function power(){ let v=atom(); if(eat('^')){ let neg=false; if(eat('-')) neg=true; const e=peek(); let n;
      if(e&&e.t==='n'){ n=e.v; k++; } else if(e&&e.t==='('){ k++; const x=expr(); if(!eat(')')) throw new Error('Falta un «)».'); if(x.n.length!==1||x.d.length!==1) throw new Error('El exponente debe ser un número entero.'); n=x.n[0]/x.d[0]; }
      else throw new Error('Falta el exponente después de «^».');
      if(!Number.isInteger(n)||n>12) throw new Error('El exponente debe ser un entero de 0 a 12.');
      let o=R([1]); for(let j=0;j<n;j++) o=mul(o,v); v=neg?R(o.d,o.n):o; } return v; }
  function atom(){ const p=peek(); if(!p) throw new Error('La expresión está incompleta.');
    if(p.t==='n'){ k++; return R([p.v]); } if(p.t==='s'){ k++; return R([1,0]); }
    if(p.t==='('){ k++; const v=expr(); if(!eat(')')) throw new Error('Falta un «)».'); return v; }
    throw new Error(`Sobra «${p.t}».`); }
  const v=expr(); if(k<tk.length) throw new Error(`Sobra «${tk[k].t}».`);
  let n=trim(v.n), dd=trim(v.d);
  if(n.every(c=>c===0)) throw new Error('G(s) no puede ser 0.');
  if(dd.length<2) throw new Error('G(s) necesita al menos un polo (denominador con s).');
  /* cancelación de raíces comunes (p. ej. s/(s(s+1))) */
  let rn=roots(n), rd=roots(dd), cut=false;
  for(let a=rn.length-1;a>=0;a--){ const b=rd.findIndex(r=>Math.hypot(r[0]-rn[a][0],r[1]-rn[a][1])<1e-6*Math.max(1,Math.hypot(...r))); if(b>=0){ rd.splice(b,1); rn.splice(a,1); cut=true; } }
  if(cut){ const g=n[0]/dd[0]; n=fromRoots(rn,g); dd=fromRoots(rd,1); }
  else { const g=dd[0]; n=psc(n,1/g); dd=psc(dd,1/g); }
  if(n.length>dd.length) throw new Error('G(s) es impropia (más ceros que polos).');
  return {n,d:dd,cut};
}

/* ---------- formato ---------- */
const fmt=(x,sig=4)=>{ if(!isFinite(x)) return '—'; if(Math.abs(x)<1e-12) return '0'; const a=Math.abs(x);
  if(a>=1e5||a<1e-3) return x.toExponential(2).replace('e',' × 10^').replace('^+','^'); return String(+x.toPrecision(sig)).replace('-','−'); };
const fmtT=(x,sig=4)=>{ if(Math.abs(x)<1e-12) return '0'; const a=Math.abs(x);
  if(a>=1e5||a<1e-3){ const [m,e]=x.toExponential(2).split('e'); return `${m}\\times10^{${+e}}`; } return String(+x.toPrecision(sig)); };
const cpx=([re,im])=>Math.abs(im)<1e-9?fmt(re):`${fmt(re)} ${im<0?'−':'+'} j${fmt(Math.abs(im))}`;
function factTeX(p){ /* polinomio → producto de factores */
  const g=p[0], rs=roots(p).slice(), parts=[], used=rs.map(()=>false);
  const key=r=>Math.abs(r[1])<1e-9?`r${r[0].toFixed(6)}`:`c${r[0].toFixed(6)},${Math.abs(r[1]).toFixed(6)}`;
  const groups=new Map();
  rs.forEach(r=>{ if(r[1]<-1e-9) return; const k=key(r); const e=groups.get(k); if(e) e.m++; else groups.set(k,{r,m:1}); });
  groups.forEach(({r,m})=>{ let f;
    if(Math.abs(r[1])<1e-9){ f=Math.abs(r[0])<1e-9?'s':`(s ${r[0]<0?'+':'-'} ${fmtT(Math.abs(r[0]))})`; }
    else { const b=-2*r[0], c=r[0]*r[0]+r[1]*r[1]; f=`(s^2 ${b<0?'-':'+'} ${fmtT(Math.abs(b))}s + ${fmtT(c)})`; }
    if(m>1) f=(f==='s'?'s':f)+`^{${m}}`; parts.push({f,s:f==='s'||f.startsWith('s^')&&!f.includes('(')}); });
  parts.sort((a,b)=>b.s-a.s);
  const body=parts.map(x=>x.f).join('');
  void used;
  return {g, body};
}
function tfTeX(n,dd){ const N=factTeX(n), D=factTeX(dd), g=N.g/D.g;
  const gs=Math.abs(g-1)<1e-12?'':fmtT(g);
  const num=N.body?(gs?gs+N.body:N.body.replace(/^\((.*)\)$/,'$1')):(gs||'1');
  const den=D.body.replace(/^\(([^()]*)\)$/,'$1');
  return `\\dfrac{${num}}{${den}}`; }
const sub=t=>String(t).replace(/([A-Za-zθσ])_\{?([A-Za-z]{1,3})\}?/g,'$1<sub>$2</sub>');
const tx=(t,disp)=>{ if(!KX) return t; try{ return KX.renderToString(t,{throwOnError:false,displayMode:!!disp}); }catch(e){ return t; } };

/* ---------- tipos de diseño ---------- */
const TYPES=[
  {k:'gan', n:'Ganancia', pr:1, par:[]},
  {k:'pi',  n:'PI ideal', pr:2, par:[{k:'zc',l:'z_c',h:'cero del PI'}]},
  {k:'atr', n:'Atraso', pr:3, par:[{k:'zc',l:'z_c',h:'cero',auto:1},{k:'pc',l:'p_c',h:'polo'}]},
  {k:'pd',  n:'PD ideal', pr:4, par:[{k:'zc',l:'z_c',h:'cero del PD',auto:1}]},
  {k:'ad',  n:'Adelanto', pr:5, par:[{k:'zc',l:'z_c',h:'cero'},{k:'pc',l:'p_c',h:'polo',auto:1}]},
  {k:'pid', n:'PID', pr:6, par:[{k:'zd',l:'z_{PD}',h:'cero del PD',auto:1},{k:'zi',l:'z_{PI}',h:'cero del PI'}]},
  {k:'aa',  n:'Adelanto‑atraso', pr:7, par:[{k:'za',l:'z_{ad}',h:'cero del adelanto'},{k:'pa',l:'p_{ad}',h:'polo del adelanto',auto:1},{k:'zt',l:'z_{at}',h:'cero del atraso',auto:1},{k:'pt',l:'p_{at}',h:'polo del atraso'}]}
];
const TY=Object.fromEntries(TYPES.map(t=>[t.k,t]));
/* compensador: num/den (descendentes) y su TeX simbólico y numérico */
function comp(k,p){ const f=(x)=>[1,x];
  switch(k){
    case 'pi':  return {n:f(p.zc), d:[1,0], s:'\\dfrac{s+z_c}{s}'};
    case 'atr': return {n:f(p.zc), d:f(p.pc), s:'\\dfrac{s+z_c}{s+p_c}'};
    case 'pd':  return {n:f(p.zc), d:[1], s:'s+z_c'};
    case 'ad':  return {n:f(p.zc), d:f(p.pc), s:'\\dfrac{s+z_c}{s+p_c}'};
    case 'pid': return {n:pmul(f(p.zd),f(p.zi)), d:[1,0], s:'\\dfrac{(s+z_{PD})(s+z_{PI})}{s}'};
    case 'aa':  return {n:pmul(f(p.za),f(p.zt)), d:pmul(f(p.pa),f(p.pt)), s:'\\dfrac{(s+z_{ad})(s+z_{at})}{(s+p_{ad})(s+p_{at})}'};
    default:    return {n:[1], d:[1], s:'1'}; } }
function compTeX(k,p){ const s=x=>`s + ${fmtT(x)}`;
  switch(k){
    case 'pi':  return `\\dfrac{${s(p.zc)}}{s}`;
    case 'atr': case 'ad': return `\\dfrac{${s(p.zc)}}{${s(p.pc)}}`;
    case 'pd':  return s(p.zc);
    case 'pid': return `\\dfrac{(${s(p.zd)})(${s(p.zi)})}{s}`;
    case 'aa':  return `\\dfrac{(${s(p.za)})(${s(p.zt)})}{(${s(p.pa)})(${s(p.pt)})}`;
    default: return '1'; } }

/* casos de las prácticas (plantas del libro y especificaciones) */
const PL={1:'1/((s+2)(s+4)(s+6))',2:'1/((s+1)(s+2)(s+10))',3:'1/(s(s+7))',4:'1/(s(s+4)(s+6))',5:'1/(s(s+7))',6:'(s+8)/((s+3)(s+6)(s+10))',7:'1/(s(s+7))'};
const CASE={
  gan:{os:10, par:{}},
  pi:{os:57.42, par:{zc:0.1}},
  atr:{os:15, F:20, par:{zc:0.2,pc:0.01}},
  pd:{os:16, n:3, par:{zc:3}},
  ad:{os:15, n:3, par:{zc:10,pc:25}},
  pid:{os:20, f:0.6667, par:{zd:56,zi:0.5}},
  aa:{os:20, n:2, F:10, par:{za:3,pa:9.6,zt:0.09,pt:0.01}}
};

/* ---------- análisis ---------- */
const deg=r=>r*180/Math.PI;
const argc=c=>Math.atan2(c[1],c[0]);
const wrap=a=>((a+180)%360+360)%360-180;
const angL=(n,dd,s)=>deg(argc(cev(n,s))-argc(cev(dd,s)));
const magL=(n,dd,s)=>Math.hypot(...cev(n,s))/Math.hypot(...cev(dd,s));
const zOS=os=>{ const l=Math.log(os/100); return -l/Math.sqrt(Math.PI*Math.PI+l*l); };
/* cruces de la recta de ζ con el LGDR (condición de ángulo) */
function zCross(n,dd,z){
  const rs=[...roots(n),...roots(dd)], S=Math.max(1,...rs.map(r=>Math.hypot(...r)));
  const c=-z, w=Math.sqrt(1-z*z), pt=r=>[c*r,w*r], f=r=>wrap(angL(n,dd,pt(r))+180);
  const out=[], N=3000, a=Math.log(S*1e-4), b=Math.log(S*60);
  let r0=Math.exp(a), f0=f(r0);
  for(let i=1;i<=N;i++){ const r1=Math.exp(a+(b-a)*i/N), f1=f(r1);
    if(isFinite(f0)&&isFinite(f1)&&Math.sign(f0)!==Math.sign(f1)&&Math.abs(f0)<90&&Math.abs(f1)<90){
      let lo=r0,hi=r1,fl=f0; for(let j=0;j<60;j++){ const m=(lo+hi)/2, fm=f(m); if(Math.sign(fm)===Math.sign(fl)){ lo=m; fl=fm; } else hi=m; }
      const s=pt((lo+hi)/2), K=1/magL(n,dd,s); if(K>0&&isFinite(K)) out.push({s,K}); }
    r0=r1; f0=f1; }
  return out; }
const nearest=(list,s)=>list.reduce((b,x)=>!b||Math.hypot(x.s[0]-s[0],x.s[1]-s[1])<Math.hypot(b.s[0]-s[0],b.s[1]-s[1])?x:b,null);
function kconst(n,dd,K){ const a=tz(dd), b=tz(n), N=n.slice(0,n.length-b), D=dd.slice(0,dd.length-a); return {type:a-b, k:K*N[N.length-1]/D[D.length-1]}; }
const ang0=a=>{ let x=wrap(a); return x; };
/* diseño automático (método del libro) */
function design(st){
  const T=st.type, P=st.plant, sp=st.spec, p={...st.by[T].par}, z=zOS(sp.os), msgs=[];
  if(!(sp.os>0&&sp.os<100)) throw new Error('El %OS debe estar entre 0 y 100.');
  const th=Math.acos(z), tn=Math.tan(th);
  const c0=zCross(P.n,P.d,z); if(!c0.length) throw new Error('La recta de ζ no cruza el LGDR de G(s): prueba otro %OS.');
  const s0=c0[0].s, K0=c0[0].K, kc0=kconst(P.n,P.d,K0);
  msgs.push(`Sin compensar: s₀ = ${cpx(s0)}, K = ${fmt(K0)} (ζ = ${fmt(z)}).`);
  const full=()=>{ const C=comp(T,p); return {n:pmul(C.n,P.n), d:pmul(C.d,P.d)}; };
  const research=(ref,what)=>{ const F=full(), cr=zCross(F.n,F.d,z); if(!cr.length) throw new Error('Con este compensador la recta de ζ ya no cruza el LGDR.');
    const b=nearest(cr,ref); msgs.push(`${what}: s₀ = ${cpx(b.s)}, K = ${fmt(b.K)}.`); return b.K; };
  const sdTs=()=>{ if(!(sp.n>0)) throw new Error('Escribe cuántas veces más rápido (Tₛ ÷ n).'); const sg=-s0[0]*sp.n; return [-sg, sg*tn]; };
  const zeroFor=(sd,ang)=>{ /* cero (o polo) en el eje real que aporta «ang» grados en sd */
    if(!(ang>0&&ang<180)) return NaN; return sd[1]/Math.tan(ang*Math.PI/180)-sd[0]; };
  let K;
  switch(T){
    case 'gan': K=K0; break;
    case 'pi': if(!(p.zc>0)) throw new Error('Escribe el cero del PI (z_c > 0, pequeño).');
      if(p.zc>-s0[0]/5) msgs.push(`Ojo: z_c = ${fmt(p.zc)} no es pequeño frente a σ = ${fmt(-s0[0])}; el punto se moverá.`);
      K=research(s0,'Con PI (re‑búsqueda)'); break;
    case 'atr': { if(!(p.pc>0)) throw new Error('Escribe el polo del atraso (p_c > 0, pequeño).'); if(!(sp.F>1)) throw new Error('La mejora del error debe ser > 1.');
      p.zc=sp.F*p.pc; msgs.push(`z_c = ${fmt(sp.F)} · p_c = ${fmt(p.zc)}.`); K=research(s0,'Con atraso (re‑búsqueda)'); break; }
    case 'pd': { const sd=sdTs(), th_=wrap(-180-angL(P.n,P.d,sd)); p.zc=zeroFor(sd,th_);
      msgs.push(`s_d = ${cpx(sd)}; el cero debe aportar θ = ${fmt(th_)}°.`);
      if(!(p.zc>0)) throw new Error('Con ese punto el cero quedaría en el semiplano derecho: pide menos rapidez.');
      K=1/magL(pmul([1,p.zc],P.n),P.d,sd); msgs.push(`z_c = ${fmt(p.zc)}, K = ${fmt(K)}.`); break; }
    case 'ad': { if(!(p.zc>0)) throw new Error('Escribe el cero del adelanto (z_c > 0).'); const sd=sdTs();
      const th_=wrap(angL(pmul([1,p.zc],P.n),P.d,sd)+180); p.pc=zeroFor(sd,th_);
      msgs.push(`s_d = ${cpx(sd)}; el polo debe restar θ_p = ${fmt(th_)}°.`);
      if(!(p.pc>0)) throw new Error('Con ese cero no se puede: el polo saldría negativo. Mueve el cero a la izquierda o pide menos rapidez.');
      K=1/magL(pmul([1,p.zc],P.n),pmul([1,p.pc],P.d),sd); msgs.push(`p_c = ${fmt(p.pc)}, K = ${fmt(K)}.`); break; }
    case 'pid': { if(!(p.zi>0)) throw new Error('Escribe el cero del PI (z_PI > 0, pequeño).'); if(!(sp.f>0)) throw new Error('Escribe el factor de T_p (p. ej. 0.667).');
      const wd=s0[1]/sp.f, sd=[-wd/tn,wd], th_=wrap(-180-angL(P.n,P.d,sd)); p.zd=zeroFor(sd,th_);
      msgs.push(`s_d = ${cpx(sd)} (T_p × ${fmt(sp.f)}); el cero del PD aporta θ = ${fmt(th_)}°.`);
      if(!(p.zd>0)) throw new Error('El cero del PD quedaría en el semiplano derecho: pide menos rapidez.');
      msgs.push(`z_PD = ${fmt(p.zd)}, K_PD = ${fmt(1/magL(pmul([1,p.zd],P.n),P.d,sd))}.`);
      K=research(sd,'Con el PI (re‑búsqueda)'); break; }
    case 'aa': { if(!(p.za>0)) throw new Error('Escribe el cero del adelanto (z_ad > 0).'); if(!(p.pt>0)) throw new Error('Escribe el polo del atraso (p_at > 0, pequeño).');
      if(!(sp.F>1)) throw new Error('La mejora del error debe ser > 1.');
      const sd=sdTs(), th_=wrap(angL(pmul([1,p.za],P.n),P.d,sd)+180); p.pa=zeroFor(sd,th_);
      if(!(p.pa>0)) throw new Error('Con ese cero no se puede: el polo del adelanto saldría negativo.');
      const Ln=pmul([1,p.za],P.n), Ld=pmul([1,p.pa],P.d), Kad=1/magL(Ln,Ld,sd), kad=kconst(Ln,Ld,Kad);
      msgs.push(`s_d = ${cpx(sd)}; adelanto: θ_p = ${fmt(th_)}°, p_ad = ${fmt(p.pa)}, K = ${fmt(Kad)}.`);
      if(kc0.type!==kad.type||!(kad.k>0)) throw new Error('No se puede comparar la constante de error (el tipo cambió).');
      const ratio=sp.F*kc0.k/kad.k; p.zt=p.pt*ratio; msgs.push(`Atraso: razón = ${fmt(sp.F)}·${fmt(kc0.k)}/${fmt(kad.k)} = ${fmt(ratio)} → z_at = ${fmt(p.zt)}.`);
      K=research(sd,'Adelanto‑atraso (re‑búsqueda)'); break; }
  }
  return {par:p, K, msgs, z};
}

/* respuesta: simulación con la misma K */
function closed(n,dd,K){ const num=psc(n,K), den=L.addScaled(dd,K,n); return {num:trim(num), den:trim(den)}; }
function sim(num,den,T,inp,nOut){
  let D=0, nn=num.slice();
  if(nn.length>den.length) return null;
  if(nn.length===den.length){ D=nn[0]/den[0]; nn=trim(padd(nn,psc(den,-D)).slice(1)); if(!nn.length) nn=[0]; }
  const P=roots(den), mx=Math.max(1,...P.map(r=>Math.hypot(...r)));
  const dtMax=Math.max(0.25/mx,T/120000);
  const r=L.simulate(nn,den,T,inp,nOut,dtMax);
  if(D) r.y=r.y.map((y,i)=>y+D*inp(r.t[i]));
  return r; }
function metrics(sys,K){
  const {num,den}=closed(sys.n,sys.d,K), P=roots(den), stable=P.length&&Math.max(...P.map(p=>p[0]))< -1e-9;
  const kc=kconst(sys.n,sys.d,K), m={K,P,stable,type:kc.type,kc:kc.k,num,den};
  m.eStep=kc.type===0?1/(1+kc.k):0; m.eRamp=kc.type===0?Infinity:kc.type===1?1/kc.k:0;
  if(!stable) return m;
  const slow=Math.min(...P.map(p=>-p[0])), T=Math.min(300,Math.max(4,10/slow));
  const r=sim(num,den,T,()=>1,6000); if(!r) { m.improper=1; return m; }
  const yf=kc.type>=1?1:num[num.length-1]/den[den.length-1];
  let ym=-1e9, ip=0; r.y.forEach((v,i)=>{ if(v>ym){ ym=v; ip=i; } });
  m.yf=yf; m.os=Math.max(0,(ym-yf)/Math.abs(yf)*100); m.tp=m.os>0.01?r.t[ip]:NaN;
  let last=-1; for(let i=r.y.length-1;i>=0;i--){ if(Math.abs(r.y[i]-yf)>0.02*Math.abs(yf)){ last=i; break; } }
  m.ts=last<0?0:(last+1<r.t.length?r.t[last+1]:NaN); return m; }

/* lugar geométrico (ramas con emparejamiento por cercanía) */
const PERM={}; const perms=n=>{ if(PERM[n]) return PERM[n]; const out=[]; const rec=(a,u)=>{ if(a.length===n){ out.push(a.slice()); return; } for(let i=0;i<n;i++) if(!u[i]){ u[i]=1; a.push(i); rec(a,u); a.pop(); u[i]=0; } }; rec([],[]); return PERM[n]=out; };
const LCACHE=new Map();
function locus(n,dd,Kc){
  const key=n.join(',')+'|'+dd.join(',')+'|'+Math.round(Math.log10(Kc)); if(LCACHE.has(key)) return LCACHE.get(key);
  const deg_=dd.length-1, lo=Math.log10(Kc)-6, hi=Math.log10(Kc)+4, N=700;
  let prev=roots(dd); const br=prev.map(p=>[p]);
  for(let i=0;i<=N;i++){ const K=Math.pow(10,lo+(hi-lo)*i/N), r=roots(L.addScaled(dd,K,n)); if(r.length!==deg_) continue;
    let nx;
    if(deg_<=7){ let best=null,bd=Infinity; for(const pm of perms(deg_)){ let s=0; for(let j=0;j<deg_;j++){ s+=Math.hypot(prev[j][0]-r[pm[j]][0],prev[j][1]-r[pm[j]][1]); if(s>=bd) break; } if(s<bd){ bd=s; best=pm; } } nx=best.map(k=>r[k]); }
    else { const left=r.slice(); nx=prev.map(p=>{ let b=0,bd=Infinity; left.forEach((q,j)=>{ const s=Math.hypot(p[0]-q[0],p[1]-q[1]); if(s<bd){ bd=s; b=j; } }); return left.splice(b,1)[0]; }); }
    nx.forEach((p,j)=>br[j].push(p)); prev=nx; }
  if(LCACHE.size>40) LCACHE.clear(); LCACHE.set(key,br); return br; }

/* ---------- estado ---------- */
function defaults(){ const by={}; TYPES.forEach(t=>{ by[t.k]={par:{...CASE[t.k].par}, K:null, Kr:null}; });
  return {v:1, type:'gan', plantTxt:PL[1], spec:{os:10,F:10,n:3,f:0.6667}, by, inp:'step', tf:''}; }
function load(){ try{ const o=JSON.parse(localStorage.getItem(SKEY)||'null'); if(o&&o.v===1&&o.by&&TY[o.type]){ const dfl=defaults(); TYPES.forEach(t=>{ o.by[t.k]=Object.assign({},dfl.by[t.k],o.by[t.k]); o.by[t.k].par=Object.assign({},dfl.by[t.k].par,o.by[t.k].par); }); o.spec=Object.assign(dfl.spec,o.spec); return o; } }catch(e){} return null; }
const save=st=>{ try{ const {plant,...o}=st; localStorage.setItem(SKEY,JSON.stringify(o)); }catch(e){} };

/* ---------- interfaz ---------- */
const CSS=`
.cmp{display:grid;gap:14px}
.cmp h3{margin:0 0 8px;font:600 15px var(--f-head,var(--f-body))}
.cmp-types{display:flex;flex-wrap:wrap;gap:6px}
.cmp-types button{font:500 13.5px var(--f-body);border:1px solid var(--line);background:var(--surface);color:var(--ink);border-radius:999px;padding:6px 13px;cursor:pointer}
.cmp-types button small{color:var(--muted);font:11px var(--f-mono);margin-left:5px}
.cmp-types button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:#fff}
:root[data-theme=dark] .cmp-types button[aria-pressed=true]{color:#1a1205}
.cmp-types button[aria-pressed=true] small{color:inherit;opacity:.8}
.cmp-in{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media (max-width:860px){.cmp-in{grid-template-columns:1fr}}
.cmp-row{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.cmp-g{display:flex;gap:8px;align-items:center}
.cmp-g input{flex:1;min-width:0;font:500 15px var(--f-mono);padding:7px 9px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink)}
.cmp-g input[aria-invalid=true]{border-color:var(--bad,#b42318)}
.cmp-pre{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
.cmp-pre button{font:500 12px var(--f-mono);border:1px solid var(--line);background:var(--surface);color:var(--muted);border-radius:6px;padding:3px 8px;cursor:pointer}
.cmp-pre button:hover{color:var(--ink);border-color:var(--muted)}
.cmp-tex{margin-top:8px;min-height:44px;overflow-x:auto;overflow-y:hidden}
.cmp-err{color:var(--bad,#b42318);font-size:13.5px;margin:6px 0 0}
.cmp-par{display:flex;flex-wrap:wrap;gap:8px 14px}
.cmp-par label{display:flex;align-items:center;gap:6px;font-size:13.5px;color:var(--muted)}
.cmp-par input{width:88px;font:500 14px var(--f-mono);padding:5px 7px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
.cmp-par .au{font:10.5px var(--f-body);color:var(--accent);border:1px solid currentColor;border-radius:4px;padding:0 4px}
.cmp-auto{border:1px solid var(--line);border-radius:9px;padding:8px 12px;margin-top:10px;background:var(--bg)}
.cmp-auto summary{cursor:pointer;font-weight:600;font-size:14px}
.cmp-auto .cmp-par{margin:10px 0 8px}
.cmp-msg{font-size:13px;color:var(--muted);margin:8px 0 0;padding-left:18px}
.cmp-msg li{margin:2px 0}
.cmp-msg.bad{color:var(--bad,#b42318);list-style:none;padding:0}
.cmp-bd{position:relative;overflow-x:auto;padding:4px 2px 2px}
.cmp-bdr{position:relative;display:flex;align-items:center;min-width:max-content;padding:6px 4px 44px}
.cmp-bdr .lb{font:13px var(--f-mono);color:var(--muted);padding:0 4px}
.cmp-bdr .ar{display:block;width:30px;height:2px;background:var(--ink);position:relative;flex:none}
.cmp-bdr .ar::after{content:"";position:absolute;right:-1px;top:-4px;border-left:7px solid var(--ink);border-top:5px solid transparent;border-bottom:5px solid transparent}
.cmp-bdr .ar.tap{width:44px}
.cmp-bdr .ar.tap::before{content:"";position:absolute;left:14px;top:-3px;width:8px;height:8px;border-radius:50%;background:var(--ink)}
.cmp-bdr .sum{flex:none;width:30px;height:30px;border:2px solid var(--ink);border-radius:50%;position:relative;font:600 11px var(--f-mono)}
.cmp-bdr .sum i{position:absolute;font-style:normal}
.cmp-bdr .sum .p{left:-12px;top:-14px}.cmp-bdr .sum .m{left:16px;top:26px}
.cmp-bdr .blk{flex:none;border:2px solid var(--ink);border-radius:6px;padding:6px 10px;background:var(--surface);position:relative;text-align:center;min-width:46px}
.cmp-bdr .blk>b{position:absolute;left:50%;translate:-50% 0;top:calc(100% + 4px);font:500 11px var(--f-body);color:var(--muted);white-space:nowrap}
.cmp-bdr .blk.c{border-color:var(--c2)}.cmp-bdr .blk.c>b{color:var(--c2)}
.cmp-bdr .blk.c.off{opacity:.35;border-style:dashed}
.cmp-bdr svg.fb{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.cmp-bdr svg.fb path{fill:none;stroke:var(--ink);stroke-width:2}
.cmp-bdr svg.fb polygon{fill:var(--ink)}
.cmp-bdr .katex{font-size:1.02em}
.cmp-lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:13px;color:var(--muted);margin:2px 0 0}
.cmp-lg span{display:inline-flex;align-items:center;gap:6px}
.cmp-lg i{display:inline-block;width:20px;height:3px;border-radius:2px}
.cmp-k{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.cmp-k .kctl{flex:1 1 360px}
.cmp-k .kctl input[type=range]{flex:1}
.cmp-k .btn{white-space:nowrap}
.cmp-plots{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}
@media (max-width:900px){.cmp-plots{grid-template-columns:1fr}}
.cmp-pl h4{margin:0 0 6px;font:600 14px var(--f-body);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px}
.cmp-pl canvas{display:block;width:100%;height:340px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}
@media (max-width:520px){.cmp-pl canvas{height:280px}}
.cmp-pl .seg button{padding:4px 10px}
.cmp-tf{display:inline-flex;align-items:center;gap:5px;font:12px var(--f-body);color:var(--muted)}
.cmp-tf input{width:62px;font:500 13px var(--f-mono);padding:3px 6px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
.cmp-tb{overflow-x:auto}
.cmp-tb table{border-collapse:collapse;width:100%;font-size:13.5px;min-width:440px}
.cmp-tb th,.cmp-tb td{border-bottom:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
.cmp-tb td{font-family:var(--f-mono);font-size:13px}
.cmp-tb th.u{color:var(--c1)}.cmp-tb th.c{color:var(--c2)}
.cmp-tb .ok{color:var(--ok,#157f3c)}.cmp-tb .no{color:var(--bad,#b42318)}
.cmp-note{font-size:13px;color:var(--muted);margin:0}
@media (pointer:coarse){.cmp-g input,.cmp-par input,.cmp-tf input{font-size:16px}.cmp-types button{padding:8px 14px}}
`;

function mount(root){
  if(root.__cmp) return root.__cmp;
  if(!d.getElementById('cmpCss')){ const s=d.createElement('style'); s.id='cmpCss'; s.textContent=CSS; d.head.appendChild(s); }
  const st=load()||defaults(); let plantErr='';
  const setPlant=t=>{ st.plantTxt=t; try{ st.plant=parse(t); plantErr=''; }catch(e){ plantErr=e.message; } };
  setPlant(st.plantTxt); if(plantErr){ st.plantTxt=PL[1]; setPlant(PL[1]); }
  root.innerHTML=`<div class="cmp">
  <div class="card"><h3>1 · Tipo de diseño</h3><div class="cmp-types" role="group" aria-label="Tipo de diseño">${TYPES.map(t=>`<button type="button" data-ty="${t.k}">${t.n}<small>P${t.pr}</small></button>`).join('')}</div></div>
  <div class="cmp-in">
    <div class="card"><h3>2 · Planta G(s)</h3>
      <div class="cmp-g"><input data-plant spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Función de transferencia G(s)" placeholder="1/((s+2)(s+4)(s+6))"><button type="button" class="btn" data-plok>Usar</button></div>
      <div class="cmp-pre" aria-label="Plantas de las prácticas">${Object.keys(PL).map(i=>`<button type="button" data-pl="${i}" title="${PL[i]}">P${i}</button>`).join('')}</div>
      <p class="cmp-err" data-perr hidden></p><div class="cmp-tex" data-gtex></div>
      <p class="cmp-note">Escríbela factorizada o con polinomios: <code>5(s+1)/(s^2+4s+13)</code>, <code>1/(s(s+7))</code>. La K va aparte (en el deslizador).</p></div>
    <div class="card"><h3>3 · Compensador G<sub>c</sub>(s)</h3>
      <div data-comp></div></div>
  </div>
  <div class="card"><h3>4 · Diagrama de bloques</h3><div class="cmp-bd" data-bd></div>
    <div class="cmp-lg" data-lg></div></div>
  <div class="card cmp-k"><div class="kctl"><label for="cmpK">K</label><input type="range" id="cmpK" min="0" max="1000" step="1" data-kr><input type="number" step="any" min="0" data-kn aria-label="Valor de K"></div>
    <button type="button" class="btn" data-kreset title="Volver a la K del diseño">↺ K del diseño</button>
    <p class="cmp-note" style="flex-basis:100%">La misma K multiplica a las dos funciones: <b style="color:var(--c1)">K·G(s)</b> y <b style="color:var(--c2)">K·G<sub>c</sub>(s)·G(s)</b>.</p></div>
  <div class="cmp-plots">
    <div class="card cmp-pl"><h4>Lugar geométrico de las raíces</h4><canvas data-cvl aria-label="Lugar geométrico de las raíces"></canvas></div>
    <div class="card cmp-pl"><h4><span>Respuesta en el tiempo</span><span class="cmp-row"><span class="seg" data-inp><button type="button" data-v="step">Escalón</button><button type="button" data-v="ramp">Rampa</button></span><label class="cmp-tf">t final <input type="number" min="0" step="any" data-tf placeholder="auto"></label></span></h4><canvas data-cvr aria-label="Respuesta en el tiempo"></canvas></div>
  </div>
  <div class="card cmp-tb" data-tb></div>
</div>`;
  const q=s=>root.querySelector(s);
  const inP=q('[data-plant]'), cvl=q('[data-cvl]'), cvr=q('[data-cvr]'), kr=q('[data-kr]'), kn=q('[data-kn]'), tfIn=q('[data-tf]');
  inP.value=st.plantTxt; tfIn.value=st.tf||'';
  let msgs=null, msgBad=false, autoOpen=matchMedia('(min-width:900px)').matches;
  root.addEventListener('toggle',e=>{ if(e.target.classList&&e.target.classList.contains('cmp-auto')) autoOpen=e.target.open; },true);
  const B=()=>st.by[st.type];
  const sysU=()=>st.plant;
  const sysC=()=>{ const C=comp(st.type,B().par); return {n:pmul(C.n,st.plant.n), d:pmul(C.d,st.plant.d)}; };
  const parsOk=()=>TY[st.type].par.every(p=>isFinite(B().par[p.k])&&B().par[p.k]>=0);
  const Krange=()=>{ const Kr=B().Kr||1; return [Kr/300,Kr*30]; };
  const toS=K=>{ const [a,b]=Krange(); return Math.round(1000*Math.log(K/a)/Math.log(b/a)); };
  const fromS=v=>{ const [a,b]=Krange(); return a*Math.pow(b/a,v/1000); };

  function autoDesign(silent){ try{ const r=design(st); Object.assign(B().par,r.par); B().K=B().Kr=r.K; msgs=r.msgs; msgBad=false; }
    catch(e){ msgs=[e.message]; msgBad=true; if(!B().K){ B().K=B().Kr=1; } if(silent) msgs=null; } }
  function loadCase(){ const t=TY[st.type], c=CASE[st.type]; st.plantTxt=PL[t.pr]; setPlant(st.plantTxt); inP.value=st.plantTxt;
    Object.assign(st.spec,{os:c.os}, c.F?{F:c.F}:{}, c.n?{n:c.n}:{}, c.f?{f:c.f}:{}); B().par={...c.par}; autoDesign(); }
  if(!B().K){ if(st.plantTxt===PL[TY[st.type].pr]) loadCase(); else autoDesign(true); }

  function renderComp(){ const t=TY[st.type], b=B(), box=q('[data-comp]');
    if(st.type==='gan'){ box.innerHTML=`<p class="cmp-note" style="margin-bottom:8px">Sin compensador: ${tx('G_c(s)=1')}. Las dos curvas coincidirían, así que se dibuja solo ${tx('K\\,G(s)')}.</p>${autoHTML(t)}`; }
    else box.innerHTML=`<div class="cmp-tex">${tx(`G_c(s)=${comp(st.type,b.par).s}`)}</div>
      <div class="cmp-par">${t.par.map(p=>`<label>${tx(p.l)} <input type="number" step="any" min="0" data-par="${p.k}" value="${+(+b.par[p.k]).toPrecision(6)}" title="${p.h}">${p.auto?'<span class="au" title="Lo calcula el diseño automático">auto</span>':''}</label>`).join('')}</div>
      <div class="cmp-tex" data-ctex></div>${autoHTML(t)}`;
    updCtex(); }
  function autoHTML(t){ const k=t.k, sp=st.spec, f=(key,l,h,step)=>`<label title="${h}">${l} <input type="number" step="${step||'any'}" min="0" data-sp="${key}" value="${+(+sp[key]).toPrecision(5)}"></label>`;
    const ex=[f('os','%OS','Sobrepaso deseado (fija ζ)')];
    if(k==='atr'||k==='aa') ex.push(f('F','Error ÷','Cuántas veces se reduce el error (mejora de K_p o K_v)'));
    if(k==='pd'||k==='ad'||k==='aa') ex.push(f('n','Tₛ ÷','Cuántas veces más rápido (σ_d = n·σ)'));
    if(k==='pid') ex.push(f('f','Tₚ ×','Factor del tiempo pico (p. ej. 0.667 = 2/3)'));
    const what={gan:'K sobre la recta de ζ.',pi:'Re‑busca K con el cero que escribiste.',atr:'z_c = (mejora)·p_c y re‑busca K.',pd:'s_d con Tₛ ÷ n, el cero por la condición de ángulo y K.',ad:'s_d con Tₛ ÷ n, el polo para el cero que escribiste y K.',pid:'s_d con Tₚ, el cero del PD, y re‑busca K con el PI.',aa:'Adelanto con Tₛ ÷ n, el cero del atraso con la mejora del error y re‑busca K.'}[k];
    return `<details class="cmp-auto" ${msgs||autoOpen?'open':''}><summary>Diseño automático (método del libro)</summary>
      <div class="cmp-par">${ex.join('')}</div><p class="cmp-note">${what}</p>
      <div class="cmp-row" style="margin-top:8px"><button type="button" class="btn" data-design>Diseñar</button><button type="button" class="btn" data-case>Caso del libro (P${t.pr})</button></div>
      ${msgs?`<ul class="cmp-msg${msgBad?' bad':''}">${msgs.map(m=>`<li>${sub(m)}</li>`).join('')}</ul>`:''}</details>`; }
  function updCtex(){ const e=q('[data-ctex]'); if(e) e.innerHTML=parsOk()?tx(`G_c(s)=${compTeX(st.type,B().par)}`):'<span class="cmp-err">Revisa los valores del compensador.</span>'; }
  function renderPlant(){ const e=q('[data-perr]'); e.hidden=!plantErr; e.textContent=plantErr; inP.setAttribute('aria-invalid',plantErr?'true':'false');
    q('[data-gtex]').innerHTML=plantErr?'':tx(`G(s)=${tfTeX(st.plant.n,st.plant.d)}`)+(st.plant.cut?' <span class="cmp-note">(se cancelaron polos y ceros iguales)</span>':''); }
  function renderBD(){ const g=st.type==='gan', K=B().K;
    q('[data-bd]').innerHTML=`<div class="cmp-bdr"><span class="lb">R(s)</span><i class="ar"></i><span class="sum"><i class="p">+</i><i class="m">−</i></span><i class="ar"></i>
      <div class="blk"><b>Ganancia</b>${tx('K='+fmtT(K))}</div><i class="ar"></i>
      <div class="blk c${g?' off':''}"><b>Compensador</b>${tx(g?'1':(parsOk()?compTeX(st.type,B().par):'G_c(s)'))}</div><i class="ar"></i>
      <div class="blk"><b>Planta</b>${plantErr?'G(s)':tx(tfTeX(st.plant.n,st.plant.d))}</div><i class="ar tap"></i><span class="lb">C(s)</span><svg class="fb" aria-hidden="true"><path/><polygon/></svg></div>`;
    q('[data-lg]').innerHTML=g?`<span><i style="background:var(--c1)"></i>${tx('K\\,G(s)')}</span>`:`<span><i style="background:var(--c1)"></i>Sin compensar ${tx('K\\,G(s)')}</span><span><i style="background:var(--c2)"></i>Compensado ${tx('K\\,G_c(s)\\,G(s)')}</span>`;
    fb(); }
  function fb(){ const r=q('.cmp-bdr'); if(!r) return; const sv=r.querySelector('svg.fb'), sm=r.querySelector('.sum'), tp=r.querySelector('.ar.tap'); const R0=r.getBoundingClientRect(), S=sm.getBoundingClientRect(), T=tp.getBoundingClientRect();
    const sx=S.left-R0.left+S.width/2, sb=S.bottom-R0.top, tx_=T.left-R0.left+18, ty=T.top-R0.top+1, yb=r.clientHeight-12;
    sv.querySelector('path').setAttribute('d',`M${tx_} ${ty} V${yb} H${sx} V${sb+7}`);
    sv.querySelector('polygon').setAttribute('points',`${sx-5},${sb+8} ${sx+5},${sb+8} ${sx},${sb+1}`); }
  new ResizeObserver(fb).observe(root);

  function syncK(){ kr.value=toS(B().K); kn.value=+(+B().K).toPrecision(5); }
  function syncTypes(){ root.querySelectorAll('[data-ty]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ty===st.type)); root.querySelectorAll('[data-inp] button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===st.inp)); }
  function all(){ syncTypes(); renderPlant(); renderComp(); renderBD(); syncK(); redraw(); save(st); }

  /* ---------- dibujo ---------- */
  let raf=0; function redraw(){ cancelAnimationFrame(raf); raf=requestAnimationFrame(()=>{ drawLocus(); drawResp(); }); }
  const pad={l:44,r:12,t:12,b:26};
  function mark(g,x,y,kind,col){ g.strokeStyle=col; g.fillStyle=col; g.lineWidth=2;
    if(kind==='x'){ g.beginPath(); g.moveTo(x-5,y-5); g.lineTo(x+5,y+5); g.moveTo(x+5,y-5); g.lineTo(x-5,y+5); g.stroke(); }
    else if(kind==='o'){ g.beginPath(); g.arc(x,y,5,0,7); g.fillStyle=L.css('--surface'); g.fill(); g.stroke(); }
    else { g.beginPath(); g.arc(x,y,4.5,0,7); g.fill(); g.lineWidth=1.5; g.strokeStyle=L.css('--surface'); g.stroke(); } }
  function drawLocus(){ const {g,w,h}=L.setupCanvas(cvl);
    if(plantErr||!parsOk()){ g.fillStyle=L.css('--muted'); g.font='13px '+L.css('--f-body'); g.fillText('Revisa G(s) y el compensador.',16,24); return; }
    const K=B().K, one=st.type==='gan', U=sysU(), C=sysC(), C0=comp(st.type,B().par);
    const sets=[{s:U,col:L.css('--c1')}]; if(!one) sets.push({s:C,col:L.css('--c2')});
    const cl=sets.map(o=>roots(L.addScaled(o.s.d,K,o.s.n)));
    const pU=roots(U.d), zU=roots(U.n), pC=one?[]:roots(C0.d), zC=one?[]:roots(C0.n);
    const core=[...pU,...zU,...cl.flat(),[0,0]];
    let x0=Math.min(...core.map(p=>p[0])), x1=Math.max(...core.map(p=>p[0]));
    const span0=Math.max(1,x1-x0); const extra=[...pC,...zC].filter(p=>p[0]>=x0-2*span0);
    x0=Math.min(x0,...extra.map(p=>p[0])); x1=Math.max(x1,...extra.map(p=>p[0]));
    const span=Math.max(1,x1-x0); x0-=span*.14; x1+=span*.14;
    let ym=Math.max(...[...core,...extra].map(p=>Math.abs(p[1])),0.5)*1.2;
    const pw=w-pad.l-pad.r, ph=h-pad.t-pad.b; let ys=(x1-x0)*ph/pw/2; if(ym>ys){ const k=ym/ys, c=(x0+x1)/2, hw=(x1-x0)/2*k; x0=c-hw; x1=c+hw; ys=ym; }
    const A=L.axes(g,w,h,x0,x1,-ys,ys,pad,'σ','jω'); const {sx,sy}=A;
    g.save(); g.beginPath(); g.rect(pad.l,pad.t,pw,ph); g.clip();
    /* recta de ζ */
    const z=zOS(st.spec.os); if(z>0&&z<1){ const R=Math.hypot(A.X0,A.Y1)*2, c=-z, s_=Math.sqrt(1-z*z); g.setLineDash([5,4]); g.strokeStyle=L.css('--muted'); g.lineWidth=1;
      g.beginPath(); g.moveTo(sx(c*R),sy(s_*R)); g.lineTo(sx(0),sy(0)); g.lineTo(sx(c*R),sy(-s_*R)); g.stroke(); g.setLineDash([]);
      const yl=Math.min(A.Y1*.8,-A.X0*.8*s_/z), xl=-yl*z/s_; g.fillStyle=L.css('--muted'); g.font='11.5px '+L.css('--f-mono'); g.textAlign='right'; g.fillText(`ζ = ${fmt(z,3)} (${fmt(st.spec.os,3)} %)`,sx(xl)-6,sy(yl)); }
    sets.forEach((o,i)=>{ const br=locus(o.s.n,o.s.d,K), jump=(A.X1-A.X0)*.25; g.strokeStyle=o.col; g.lineWidth=2.1; g.globalAlpha=i?1:(one?1:.85);
      br.forEach(b=>{ g.beginPath(); let pen=false; for(let j=0;j<b.length;j++){ const p=b[j]; if(j&&Math.hypot(p[0]-b[j-1][0],p[1]-b[j-1][1])>jump) pen=false; const X=sx(p[0]),Y=sy(p[1]); if(Math.abs(X)>1e5||Math.abs(Y)>1e5){ pen=false; continue; } if(pen) g.lineTo(X,Y); else { g.moveTo(X,Y); pen=true; } } g.stroke(); }); g.globalAlpha=1; });
    pU.forEach(p=>mark(g,sx(p[0]),sy(p[1]),'x',L.css('--c1'))); zU.forEach(p=>mark(g,sx(p[0]),sy(p[1]),'o',L.css('--c1')));
    pC.forEach(p=>mark(g,sx(p[0]),sy(p[1]),'x',L.css('--c2'))); zC.forEach(p=>mark(g,sx(p[0]),sy(p[1]),'o',L.css('--c2')));
    cl.forEach((r,i)=>r.forEach(p=>mark(g,sx(p[0]),sy(p[1]),'.',sets[i].col)));
    g.restore();
    const far=[...pC.map(p=>['polo',p]),...zC.map(p=>['cero',p])].filter(([,p])=>p[0]<A.X0);
    if(far.length){ g.fillStyle=L.css('--c2'); g.font='11.5px '+L.css('--f-body'); g.textAlign='left'; g.fillText('← '+far.map(([t,p])=>`${t} en ${fmt(p[0])}`).join(', '),pad.l+6,h-pad.b-8); }
    g.fillStyle=L.css('--muted'); g.font='11px '+L.css('--f-body'); g.textAlign='right'; g.fillText('× polo  ○ cero  ● lazo cerrado con K',w-pad.r-4,pad.t+12);
  }
  function drawResp(){ const {g,w,h}=L.setupCanvas(cvr);
    if(plantErr||!parsOk()){ g.fillStyle=L.css('--muted'); g.font='13px '+L.css('--f-body'); g.fillText('Revisa G(s) y el compensador.',16,24); renderTable(null); return; }
    const K=B().K, one=st.type==='gan', ramp=st.inp==='ramp';
    const S=[{s:sysU(),col:L.css('--c1'),n:'Sin compensar'}]; if(!one) S.push({s:sysC(),col:L.css('--c2'),n:'Compensado'});
    const M=S.map(o=>metrics(o.s,K));
    let T=+st.tf; if(!(T>0)){ const c=M.filter(m=>m.stable&&isFinite(m.ts)); T=c.length?Math.max(...c.map(m=>Math.max(m.ts*1.5,(m.tp||0)*3)),0.5):10; if(!isFinite(T)||T>300) T=300; T=+T.toPrecision(2); }
    const inp=ramp?(t=>t):(()=>1);
    const curves=S.map((o,i)=>{ const r=sim(M[i].num,M[i].den,T,inp,1200); return r; });
    const okY=curves.filter((c,i)=>c&&M[i].stable).flatMap(c=>c.y).filter(isFinite);
    let Y1=okY.length?Math.max(...okY):1.5, Y0=okY.length?Math.min(...okY):0; if(ramp) Y1=Math.max(Y1,T); Y1=Math.max(Y1,ramp?T:1.1)*1.08; Y0=Math.min(0,Y0)-0.04*(Y1-Y0);
    const A=L.axes(g,w,h,0,T,Y0,Y1,pad,'t (s)',ramp?'c(t)':'c(t)'), {sx,sy}=A;
    g.save(); g.beginPath(); g.rect(pad.l,pad.t,w-pad.l-pad.r,h-pad.t-pad.b); g.clip();
    g.setLineDash([5,4]); g.strokeStyle=L.css('--muted'); g.lineWidth=1.2; g.beginPath();
    if(ramp){ g.moveTo(sx(0),sy(0)); g.lineTo(sx(T),sy(T)); } else { g.moveTo(sx(0),sy(1)); g.lineTo(sx(T),sy(1)); } g.stroke(); g.setLineDash([]);
    curves.forEach((c,i)=>{ if(!c) return; g.strokeStyle=S[i].col; g.lineWidth=2.2; g.beginPath(); let pen=false;
      c.t.forEach((t,j)=>{ const y=c.y[j]; if(!isFinite(y)||Math.abs(y)>1e6){ pen=false; return; } const X=sx(t),Y=sy(y); if(pen) g.lineTo(X,Y); else { g.moveTo(X,Y); pen=true; } }); g.stroke(); });
    g.restore();
    g.font='11.5px '+L.css('--f-body'); g.textAlign='right';
    let yy=pad.t+14; S.forEach((o,i)=>{ if(!M[i].stable){ g.fillStyle=o.col; g.fillText(`${o.n}: inestable con esta K`,w-pad.r-6,yy); yy+=15; } else if(M[i].improper){ g.fillStyle=o.col; g.fillText(`${o.n}: impropia, no se simula`,w-pad.r-6,yy); yy+=15; } });
    g.fillStyle=L.css('--muted'); g.textAlign='left'; g.fillText(ramp?'– – entrada r(t) = t':'– – entrada r(t) = 1',pad.l+6,pad.t+14);
    renderTable(M,S); }
  function renderTable(M,S){ const tb=q('[data-tb]'); if(!M){ tb.innerHTML=''; return; }
    const one=M.length===1, row=(l,f)=>`<tr><th>${l}</th>${M.map(m=>`<td>${f(m)}</td>`).join('')}</tr>`;
    const yes=b=>b?'<span class="ok">Sí</span>':'<span class="no">No</span>', st_=f=>m=>m.stable&&!m.improper?f(m):'—';
    const kn_=['K_p','K_v','K_a'];
    tb.innerHTML=`<h3>Comparación con K = ${fmt(B().K,5)}</h3><table><thead><tr><th></th>${one?'<th class="u">K·G(s)</th>':'<th class="u">Sin compensar · K·G(s)</th><th class="c">Compensado · K·G<sub>c</sub>(s)·G(s)</th>'}</tr></thead><tbody>
      ${row('Polos de lazo cerrado',m=>m.P.map(cpx).join('<br>'))}
      ${row('¿Estable?',m=>yes(m.stable))}
      ${row('%OS',st_(m=>(m.os<0.005?'0':fmt(m.os))+' %'))}
      ${row('T<sub>p</sub> (s)',st_(m=>isFinite(m.tp)?fmt(m.tp):'sin pico'))}
      ${row('T<sub>s</sub> (s, 2 %)',st_(m=>fmt(m.ts)))}
      ${row('Tipo del sistema',m=>m.type)}
      ${row('Constante de error',m=>m.type<=2?`${sub(kn_[Math.max(0,m.type)])} = ${fmt(m.kc)}`:'—')}
      ${row('e(∞) al escalón',st_(m=>fmt(m.eStep)))}
      ${row('e(∞) a la rampa',st_(m=>isFinite(m.eRamp)?fmt(m.eRamp):'∞'))}
    </tbody></table>`; }

  /* ---------- eventos ---------- */
  root.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t) return;
    if(t.dataset.ty){ if(st.type===t.dataset.ty) return; st.type=t.dataset.ty; msgs=null; if(!B().K){ if(st.plantTxt===PL[TY[st.type].pr]) loadCase(); else autoDesign(true); } all(); }
    else if(t.dataset.pl){ inP.value=PL[t.dataset.pl]; applyPlant(); }
    else if('plok' in t.dataset) applyPlant();
    else if('design' in t.dataset){ readSpec(); autoDesign(); all(); }
    else if('case' in t.dataset){ msgs=null; loadCase(); all(); }
    else if('kreset' in t.dataset){ B().K=B().Kr; syncK(); renderBD(); redraw(); save(st); }
    else if(t.closest('[data-inp]')){ st.inp=t.dataset.v; syncTypes(); redraw(); save(st); } });
  function applyPlant(){ setPlant(inP.value.trim()); if(!plantErr){ msgs=null; TYPES.forEach(t=>{ st.by[t.k].K=null; }); autoDesign(true); if(!B().K) B().K=B().Kr=1; } all(); }
  inP.addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); applyPlant(); } });
  function readSpec(){ root.querySelectorAll('[data-sp]').forEach(i=>{ const v=parseFloat(String(i.value).replace(',','.')); if(isFinite(v)) st.spec[i.dataset.sp]=v; }); }
  root.addEventListener('input',e=>{ const t=e.target;
    if(t.dataset.par!=null){ const v=parseFloat(String(t.value).replace(',','.')); if(isFinite(v)&&v>=0){ B().par[t.dataset.par]=v; updCtex(); renderBD(); redraw(); save(st); } }
    else if(t.dataset.sp!=null){ readSpec(); save(st); if(t.dataset.sp==='os') redraw(); }
    else if(t===kr){ B().K=fromS(+kr.value); kn.value=+B().K.toPrecision(5); renderBD(); redraw(); }
    else if(t===tfIn){ st.tf=tfIn.value; redraw(); save(st); } });
  kn.addEventListener('change',()=>{ const v=parseFloat(String(kn.value).replace(',','.')); if(!(v>0)) { syncK(); return; } B().K=v; const [a,b]=Krange(); if(v<a||v>b) B().Kr=v; syncK(); renderBD(); redraw(); save(st); });
  kr.addEventListener('change',()=>save(st));
  cvl.__redraw=drawLocus; cvr.__redraw=drawResp;
  new ResizeObserver(redraw).observe(cvl);
  new MutationObserver(redraw).observe(d.documentElement,{attributes:true,attributeFilter:['data-theme']});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',redraw);
  all();
  const api={state:st, design:()=>design(st), parse, redraw, all, set:(o)=>{ Object.assign(st,o); all(); }};
  root.__cmp=api; return api;
}
window.LGDRComparar={mount, parse, zCross, design};
})();
