/* #NSCE — Trote y carrera con GPS (30-nov-2026, v2.09; maquetas aprobadas por el usuario: propuestas/correr_maqueta.png, correr_metas_maqueta.png,
   correr_3mapas_maqueta.png y correr_flujo_maqueta.png). SIN marcha (el usuario: «para no restar a Ruck Planner»). Mapa de Apple en el iPhone
   (foto del mapa hecha en el teléfono por el complemento NSCECorrer, Correr.swift; sin clave) y OpenStreetMap en la web (teselas en un lienzo).
   Pantalla 'correr' (VISTAS.correr): metas → permiso (1.ª vez) → señal GPS y 3-2-1 → corriendo (ritmo grande, metas, voz, pausa automática,
   «Terminar» se mantiene apretado) → al terminar (mapa, ✓/✗ de cada meta, esfuerzo, foto) → Diario.
   Gratis: trote, UNA meta de distancia o de tiempo y aviso cada km, mapa de un color. Plus: carrera, todas las metas juntas, avisos de ritmo,
   favoritas, ruta pintada por ritmo, parciales por km e imagen «Ruta» (plantillas_nsce.js).
   La ruta queda en s.ruta (FUERA de s.w): los amigos no la reciben (misPublicaciones solo manda s.w), para no mostrar dónde vive la persona.
   El GPS con la pantalla apagada: @capacitor-community/background-geolocation en la app del iPhone (como Ruck Planner); en la web, con la app abierta. */
const CR_TIPOS = {trote:{n:'Trote', ic:'🏃', mov:'trote_z2', d:'Suave, a tu paso'}, carrera:{n:'Carrera', ic:'⚡', mov:'carrera', d:'Con ritmo meta y avisos'},
  intervalos:{n:'Intervalos', ic:'🔁', mov:'carrera', d:'Fuerte y suave, con voz'}};   // 2-dic-2026 (maqueta aprobada)
const CR_IV = {noruego:{n:'Noruego 4×4', d:'4 min fuerte / 3 suave', reps:4, med:'tiempo', v:240, pausa:180}, m400:{n:'6 × 400 m', d:'pausa 1:30', reps:6, med:'dist', v:400, pausa:90},
  km1:{n:'5 × 1 km', d:'pausa 2:00', reps:5, med:'dist', v:1000, pausa:120}, propio:{n:'A tu gusto', d:'tiempo o distancia'}};
const CR_COL = ['#4cc3ff', '#d7ff3a', '#ffb24a'];   // más rápido, en ritmo, más lento
const CR_METAS = [['dist', '🗺', 'Distancia'], ['tiempo', '⏱', 'Tiempo'], ['ritmo', '⚡', 'Ritmo'], ['ultimo', '🏁', 'Último km'], ['subida', '⛰', 'Subida'], ['kcal', '🔥', 'Calorías']];
const CR_GRATIS = ['dist', 'tiempo'];
const CR_MOVS = new Set(['carrera', 'trote_z2', 'trail', 'carrera_cerro', 'carrera_tenida']);
let CR = null;   // la actividad en curso (se guarda en pref crVivo para no perderla si el teléfono cierra la app)
const crT = s=>s==null || !isFinite(s) ? '--:--' : PSF.verTiempo(s);
const crKm = m=>(Math.round(m / 10) / 100).toFixed(2).replace('.', ',');
const crKm1 = m=>String(Math.round(m / 100) / 10).replace('.', ',');
const crNat = ()=>{ const C = window.Capacitor; return C && C.isNativePlatform && C.isNativePlatform() && C.Plugins ? C.Plugins : null; };

/* ---------- Metas guardadas (pref crCfg) ---------- */
function crCfg(){
  let c = {}; try{ c = JSON.parse(pref('crCfg') || '{}') || {}; }catch(e){}
  const r = typeof ritmos==='function' ? ritmos() : null, tp = r ? r.tempo : 330, mm = x=>PSF.verTiempo(Math.round(x / 5) * 5), M = c.metas || {};
  const d = {dist:{on:true, v:'5'}, tiempo:{on:false, v:'30:00'}, ritmo:{on:false, a:mm(tp - 10), b:mm(tp + 10)}, ultimo:{on:false, v:mm(tp - 15)}, subida:{on:false, v:'50'}, kcal:{on:false, v:'400'}};
  Object.keys(d).forEach(k=>{ M[k] = Object.assign(d[k], M[k] || {}); });
  return crGratis({tipo:['carrera', 'intervalos'].includes(c.tipo) ? c.tipo : 'trote', metas:M, avisos:Object.assign({km:true, ritmo:true, mitad:true}, c.avisos || {}),
    iv:Object.assign({k:'noruego', cal:'600', reps:'4', med:'tiempo', v:'4:00', vd:'400', pausa:'3:00'}, c.iv || {}), rid:c.rid || null});
}
function crGratis(c){
  if(esPlus()) return c;
  c.tipo = 'trote'; Object.keys(c.metas).forEach(k=>{ if(!CR_GRATIS.includes(k)) c.metas[k].on = false; });
  if(c.metas.dist.on && c.metas.tiempo.on) c.metas.tiempo.on = false;
  return c;
}
const crGuardarCfg = c=>pref('crCfg', JSON.stringify(c));
function crFavs(){ try{ return JSON.parse(pref('crFavs') || '[]') || []; }catch(e){ return []; } }
/* De textos a números: distancia en metros, tiempos en segundos, ritmo [rápido, lento] en s/km */
function crMetasNum(c){
  const M = c.metas, o = {}, t = v=>PSF.leerTiempo(v) || null;
  if(M.dist.on && num(M.dist.v) > 0) o.dist = Math.round(num(M.dist.v) * 1000);
  if(M.tiempo.on && t(M.tiempo.v)) o.tiempo = t(M.tiempo.v);
  if(M.ritmo.on && t(M.ritmo.a) && t(M.ritmo.b)) o.ritmo = [Math.min(t(M.ritmo.a), t(M.ritmo.b)), Math.max(t(M.ritmo.a), t(M.ritmo.b))];
  if(M.ultimo.on && t(M.ultimo.v) && o.dist >= 2000) o.ultimo = t(M.ultimo.v);
  if(M.subida.on && ent(M.subida.v) > 0) o.subida = ent(M.subida.v);
  if(M.kcal.on && ent(M.kcal.v) > 0) o.kcal = ent(M.kcal.v);
  return o;
}
const crTitulo = (tipo, mn)=>CR_TIPOS[tipo].n + (mn.dist ? ' ' + String(mn.dist / 1000).replace('.', ',') + ' km' : '');

/* ---------- Voz y vibración ---------- */
function crHablar(txt){
  if(!txt) return; if(CR){ CR.voz = txt; (CR.dichosTxt = CR.dichosTxt || []).push(txt); }
  (window.__vozCorrer = window.__vozCorrer || []).push(txt);
  if(navigator.webdriver && !window.__hablar) return;   // en las pruebas automáticas no suena
  const N = crNat();
  if(N && N.NSCECorrer){ N.NSCECorrer.hablar({texto:txt, idioma:'es-CL'}).catch(()=>{}); return; }
  try{ const S_ = window.speechSynthesis; if(!S_) return; const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-CL'; S_.speak(u); }catch(e){}
}
function crVibrar(tipo){
  const N = crNat(); if(N && N.NSCECorrer){ N.NSCECorrer.vibrar({tipo:tipo || 'aviso'}).catch(()=>{}); return; }
  try{ if(navigator.vibrate) navigator.vibrate(tipo==='suave' ? 60 : 200); }catch(e){}
}
const crDecirT = s=>{ s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return (h ? h + (h===1 ? ' hora ' : ' horas ') : '') + (m || h ? m + (m===1 ? ' minuto' : ' minutos') : '') + (x ? (m || h ? ' ' : '') + x + (m || h ? '' : ' segundos') : ''); };
const crDecirR = s=>{ s = Math.round(s); const m = Math.floor(s / 60), x = s % 60; return x ? m + ' y ' + x : m + ' minutos'; };
const crDecirKm = m=>{ const k = Math.round(m / 100) / 10; return (Number.isInteger(k) ? k : String(k).replace('.', ',')) + (k===1 ? ' kilómetro' : ' kilómetros'); };

/* ---------- Tiempo en movimiento (sin pausas) y ritmo ---------- */
function crTMov(at){
  const C = CR; if(!C || !C.ini) return 0;
  at = Math.min(at || Date.now(), C.fin || Infinity); let p = 0;
  C.pausas.forEach(([a, b])=>{ if(a < at) p += Math.min(b, at) - a; });
  const ab = C.pausa || C.auto; if(ab && ab < at) p += at - ab;
  return Math.max(0, (at - C.ini - p) / 1000);
}
/* ritmo (s/km) de los últimos «seg» segundos en movimiento */
function crRitmoVentana(seg){
  const P = CR.pts, n = P.length; if(n < 2) return null;
  const u = P[n - 1], tu = crTMov(u[2]); let j = n - 1;
  while(j > 0 && tu - crTMov(P[j - 1][2]) <= seg) j--;
  const dm = u[4] - P[j][4], dt = tu - crTMov(P[j][2]);
  return dm >= 25 && dt > 0 ? dt / dm * 1000 : null;
}
function crRitmoAhora(){
  const C = CR; if(!C || C.fase!=='corre' || C.pausa || C.auto) return null;
  const u = C.pts[C.pts.length - 1]; if(!u || Date.now() - u[2] > 12000) return null;
  return crRitmoVentana(20);
}
/* ¿en meta? 0 rápido · 1 en meta · 2 lento (5 s de margen) */
const crZona = (r, R)=>r==null || !R ? 1 : r < R[0] - 5 ? 0 : r > R[1] + 5 ? 2 : 1;
function crKcal(m, seg){
  if(typeof kcalSesion!=='function' || m < 50 || seg < 60) return 0;
  const k = kcalSesion({w:{modo:'uno', uno:{mov:CR_TIPOS[(CR && CR.tipo) || 'trote'].mov, dist:String(m / 1000), distU:'km', tiempo:PSF.verTiempo(seg)}}, dur:Math.round(seg / 60)});
  return k ? k.v : 0;
}

/* ---------- GPS ---------- */
let crWatch = null, crWatchNat = null, crTic = null, crGuard = 0;
const crBG = ()=>{ const N = crNat(); return N && N.BackgroundGeolocation ? N.BackgroundGeolocation : null; };
function crGpsIniciar(){
  if(crWatch!==null) return;
  const G = crBG(), fallo = e=>{ if(CR){ CR.gps = e && e.code===1 ? 'sin permiso' : 'sin señal'; crPintarVivo(); } };
  if(G){ crWatch = 'nativo';
    // 4-dic-2026: en el iPhone addWatcher devolvió algo sin .then (error «then is not a function» en la prueba del usuario): sin el id el GPS no se apagaba al terminar
    let crIdNat; try{ crIdNat = G.addWatcher({backgroundTitle:'NSCE', backgroundMessage:'Midiendo tu ' + (CR && CR.tipo==='carrera' ? 'carrera' : 'trote'), requestPermissions:true, stale:false, distanceFilter:0}, (l, e)=>{
      if(e) return fallo({code:e.code==='NOT_AUTHORIZED' ? 1 : 2});
      if(l) crLectura({lat:l.latitude, lon:l.longitude, acc:l.accuracy, alt:l.altitude, t:l.time || Date.now()}); });
    }catch(e){ crWatch = null; fallo({code:2}); return; }
    Promise.resolve(crIdNat).then(id=>{ if(crWatch==='nativo') crWatchNat = id; else if(id) G.removeWatcher({id}); }).catch(()=>{ crWatch = null; });
    return; }
  if(!hayGPS()){ fallo({code:2}); return; }
  crWatch = navigator.geolocation.watchPosition(p=>crLectura({lat:p.coords.latitude, lon:p.coords.longitude, acc:p.coords.accuracy, alt:p.coords.altitude, t:p.timestamp || Date.now()}),
    fallo, {enableHighAccuracy:true, maximumAge:0, timeout:30000});
}
function crGpsParar(){
  if(crWatch==='nativo'){ const G = crBG(); if(G && crWatchNat) G.removeWatcher({id:crWatchNat}); crWatchNat = null; }
  else if(crWatch!==null && navigator.geolocation) navigator.geolocation.clearWatch(crWatch);
  crWatch = null;
}
/* Cada lectura del GPS: filtra lo impreciso y los saltos, suma metros, subida, kilómetros, pausa automática y avisos.
   Todo pasa aquí (no en un reloj): con la pantalla apagada el teléfono solo despierta la app con cada lectura. */
function crLectura(p){
  const C = CR; if(!C || C.fase==='fin') return;
  C.acc = Math.round(p.acc || 0); C.gps = p.acc <= 35 ? 'bueno' : 'débil';
  if(C.fase==='senal'){ if(p.acc <= 35) C.ult = [p.lat, p.lon, p.alt]; if(p.acc <= 25 && !C.cuenta) crCuenta(); crPintarVivo(); return; }
  if(C.fase!=='corre') return;
  if(p.acc > 35){ C.malas = (C.malas || 0) + 1; if(C.malas < 5) return; }
  C.malas = 0;
  const t = p.t, P = C.pts, u = P[P.length - 1];
  if(C.pausa){ return; }
  if(!u || C.saltar){ C.saltar = false; P.push([p.lat, p.lon, t, p.alt, u ? u[4] : 0]); C.ultMov = C.ultMov || t; crGuardarVivo(); return; }
  const d = distGPS({lat:u[0], lon:u[1]}, p), dt = (t - u[2]) / 1000;
  if(dt <= 0) return;
  if(d / dt > 12) return;   // salto imposible
  if(d < 3){ if(!C.iv && !C.auto && t - C.ultMov > 10000 && C.m > 20){ C.auto = C.ultMov; crPintarVivo(); } if(C.iv){ crIvPaso(t); crGuardarVivo(); } return; }
  const vel = d / dt;
  if(vel >= 1.0){ if(C.auto){ C.pausas.push([C.auto, u[2]]); C.auto = null; } C.ultMov = t; }
  else if(!C.iv && !C.auto && t - C.ultMov > 10000){ C.auto = C.ultMov; }
  const m0 = C.m; C.m += d; P.push([p.lat, p.lon, t, p.alt, Math.round(C.m)]);
  // subida: altura del GPS con 4 m de histéresis (la altura del GPS baila)
  if(p.alt!=null && isFinite(p.alt) && p.acc <= 25){ if(C.altRef==null) C.altRef = p.alt; else if(p.alt - C.altRef > 4){ C.subida += p.alt - C.altRef; C.altRef = p.alt; } else if(C.altRef - p.alt > 4) C.altRef = p.alt; }
  // kilómetros (con la hora exacta del cruce)
  while(C.m >= (C.kms.length + 1) * 1000){
    const k = C.kms.length + 1, f = (k * 1000 - m0) / d, tk = u[2] + f * (t - u[2]), seg = crTMov(tk); C.kms.push(Math.round(seg));
    crAvisoKm(k);
  }
  crIvPaso(t); crAvisos(t);
  crGuardarVivo(); crPintarVivo();
}
function crAvisoKm(k){
  const C = CR, s = C.kms[k - 1], par = s - (C.kms[k - 2] || 0);
  if(!C.avisos.km || (C.iv && (C.iv.fase==='f' || C.iv.fase==='p'))) return;   // en los intervalos manda la voz de los intervalos
  let x = 'Kilómetro ' + k + '. Tiempo ' + crDecirT(s) + '. Ritmo ' + crDecirR(par) + '.';
  if(C.plus && C.mn.ritmo){ const z = crZona(par, C.mn.ritmo); x += z===1 ? ' Vas bien.' : z===2 ? ' Vas lento.' : ' Vas rápido.'; }
  const df = crDifFan(C, s); if(df!=null){ const a = Math.abs(Math.round(df)); x += a < 3 ? ' Vas igual que tu mejor vez.' : ' Vas ' + crDecirT(a) + (df < 0 ? ' adelante' : ' atrás') + ' de tu mejor vez.'; }
  crHablar(x); crVibrar('suave'); C.kmT = C.pts.length ? C.pts[C.pts.length - 1][2] : Date.now();
}
/* Mitad, llegada, último km, tiempo cumplido, subida y calorías (cada uno una vez) y ritmo (con pausa entre avisos) */
function crAvisos(t){
  const C = CR, M = C.mn, D = C.dichos, seg = crTMov(t), di = (k, txt, tipo)=>{ if(D[k]) return; D[k] = 1; crHablar(txt); crVibrar(tipo || 'aviso'); };
  if(M.dist){
    if(C.avisos.mitad && C.m >= M.dist / 2 && C.m < M.dist) di('mitad', 'Mitad de camino: ' + crDecirKm(M.dist / 2) + ' en ' + crDecirT(seg) + '.');
    if(C.plus && M.ultimo && C.m >= M.dist - 1000 && C.m < M.dist) di('ultimo', 'Último kilómetro. Meta: ' + crDecirR(M.ultimo) + ' o más rápido.');
    if(C.m >= M.dist && !D.llego){ C.tDist = Math.round(seg); const fx = M.tiempo ? (seg <= M.tiempo ? ' Dentro de tu tiempo.' : ' ' + crDecirT(seg - M.tiempo) + ' sobre tu tiempo.') : '';
      di('llego', '¡Meta cumplida! ' + crDecirKm(M.dist) + ' en ' + crDecirT(seg) + '.' + fx, 'exito'); }
  } else if(M.tiempo){
    if(C.avisos.mitad && seg >= M.tiempo / 2 && seg < M.tiempo) di('mitad', 'Mitad del tiempo. Llevas ' + crDecirKm(C.m) + '.');
    if(seg >= M.tiempo) di('tiempo', 'Se cumplió el tiempo: ' + crDecirT(M.tiempo) + '. Llevas ' + crDecirKm(C.m) + '.', 'exito');
  }
  if(!C.plus) return;
  if(M.subida && C.subida >= M.subida) di('subida', 'Subida cumplida: ' + M.subida + ' metros.');
  if(M.kcal && crKcal(C.m, seg) >= M.kcal) di('kcal', 'Llegaste a ' + M.kcal + ' calorías.');
  // avisos de ritmo como estaban (4-dic-2026: el usuario los encontró bien: iba más rápido que la meta)
  if(M.ritmo && C.avisos.ritmo && C.m >= 400 && !C.pausa && !C.auto){
    const r = crRitmoVentana(60), z = crZona(r, M.ritmo), ah = Date.now();
    if(r==null) return;
    if(z!==1 && (z!==C.rEst || ah - C.rT > 90000) && ah - C.rT > 45000){
      crHablar(z===2 ? 'Vas lento: ' + crDecirR(r) + '. Sube un poco, a ' + crDecirR((M.ritmo[0] + M.ritmo[1]) / 2) + '.' : 'Vas rápido: ' + crDecirR(r) + '. Baja un poco, a ' + crDecirR((M.ritmo[0] + M.ritmo[1]) / 2) + '.');
      crVibrar(); C.rEst = z; C.rT = ah;
    } else if(z===1 && C.rEst!=null && C.rEst!==1){ crHablar('Volviste a tu ritmo.'); C.rEst = 1; C.rT = ah; }
  }
}
/* La actividad en curso se guarda para no perderla si el teléfono cierra la app (4-dic-2026: cada 10 s y por trozos de 300 puntos; solo se reescribe
   el último trozo. Antes se guardaba todo cada 4 s —264 KB— y en la prueba de 8 km el archivo de datos del teléfono llegó a 101 MB) */
const CR_TROZO = 300;
const crPtGuardar = p=>[+(+p[0]).toFixed(6), +(+p[1]).toFixed(6), p[2], p[3]==null || !isFinite(p[3]) ? null : Math.round(p[3] * 10) / 10, p[4]];
function crGuardarVivo(forzar){
  const ah = Date.now(); if(!forzar && ah - crGuard < 10000) return; crGuard = ah;
  try{
    if(!CR){ let n = 0; try{ n = (JSON.parse(pref('crVivo') || 'null') || {})._trozos || 0; }catch(e){} for(let k = 0; k < n; k++) localStorage.removeItem('newen_crVivoP' + k); pref('crVivo', ''); return; }
    const P = CR.pts || [], n = Math.ceil(P.length / CR_TROZO), ya = CR._trozos || 0;
    for(let k = Math.max(0, ya - 1); k < n; k++) pref('crVivoP' + k, JSON.stringify(P.slice(k * CR_TROZO, (k + 1) * CR_TROZO).map(crPtGuardar)));
    CR._trozos = n; pref('crVivo', JSON.stringify(Object.assign({}, CR, {pts:null})));
  }catch(e){}
}
function crLeerVivo(){
  try{ const g = JSON.parse(pref('crVivo') || 'null'); if(!g || !g.fase) return null;
    if(!Array.isArray(g.pts)){ g.pts = []; for(let k = 0; k < (g._trozos || 0); k++) g.pts.push(...JSON.parse(pref('crVivoP' + k) || '[]')); }
    return g; }catch(e){ return null; }
}

/* ---------- Partir, pausa, terminar ---------- */
function crNuevo(c){
  const iv = c.tipo==='intervalos' ? crIvPlan(c) : null, mn = iv ? {} : crMetasNum(c);
  return {fase:'senal', tipo:c.tipo, mn, cfg:JSON.parse(JSON.stringify(c.metas)), avisos:c.avisos, plus:esPlus(), titulo:iv ? iv.n : crTitulo(c.tipo, mn), ini:null, fin:null,
    iv:iv ? {plan:iv, fase:iv.cal ? 'cal' : 'f', n:1, t0:0, m0:0, seg:[]} : null, rid:null, fan:null,
    t0:Date.now(), pts:[], m:0, pausas:[], pausa:null, auto:null, ultMov:0, subida:0, altRef:null, kms:[], dichos:{}, rEst:null, rT:0, voz:'', gps:'buscando', acc:null, desde:c.desde || null};
}
function crEmpezar(){
  const c = crCfg(), mn = crMetasNum(c);
  if(c.rid && !crRutaPorId(c.rid)) c.rid = null;
  if(c.tipo==='intervalos'){ const P = crIvPlan(c); if(!P.reps || !P.v) return aviso('Revisa tus intervalos: cuántos y cuánto dura cada uno'); }
  else if(c.metas.dist.on && !mn.dist) return aviso('Revisa la distancia (en km, por ejemplo 5 o 2,4)');
  if(c.metas.tiempo.on && !mn.tiempo) return aviso('Revisa el tiempo (por ejemplo 30:00)');
  crGuardarCfg(c); CR = crNuevo(c); if(c.tipo!=='intervalos' && c.rid && esPlus()) crPonerRuta(CR, c.rid); crGuardarVivo(true);
  const seguir = ()=>{ crGpsIniciar(); crRelojOn(); pantallaEncendida(true); vCorrer(); };
  if(pref('crPermiso')!=='1' && !navigator.webdriver) return crPermiso(()=>{ pref('crPermiso', '1'); seguir(); });
  seguir();
}
function crPermiso(listo){
  dialogo(`<div class="cab"><h2>📍 NSCE usará tu ubicación</h2></div>
    <p>Para medir tu distancia y tu ritmo y dibujar tu ruta. <b>Solo mientras haces la actividad</b>; no se comparte con nadie.</p>
    <div class="cr-ahora">👉 Ahora: en el aviso del teléfono toca <b>«Permitir al usarse la app»</b>.${crBG() ? ' Así sigue midiendo aunque apagues la pantalla (verás un ícono azul arriba).' : ' Deja la app abierta y la pantalla encendida mientras corres.'}</div>
    <p class="nota">🔔 La voz suena sobre tu música: la baja un momento y vuelve.</p>
    <div class="btns"><button class="btn prim ancho" id="crPerOk">Entendido</button></div>`, d=>{ let ya = false; const una = ()=>{ if(ya) return; ya = true; listo(); };
      $('#crPerOk', d).onclick = ()=>{ d.close(); una(); }; d.addEventListener('close', una, {once:true}); });
}
function crCuenta(){
  const C = CR; if(!C || C.cuenta) return; C.cuenta = 3; crPintarVivo();
  const paso = ()=>{ if(!CR || CR.fase!=='senal') return; if(CR.cuenta > 1){ sonido(660, 0.15); CR.cuenta--; crPintarVivo(); setTimeout(paso, 1000); } else { sonido(990, 0.4); crPartir(); } };
  sonido(660, 0.15); setTimeout(paso, 1000);
}
function crPartir(){
  const C = CR; if(!C || C.fase!=='senal') return;
  C.fase = 'corre'; C.ini = Date.now(); C.ultMov = C.ini; C.cuenta = 0;
  if(C.ult){ C.pts.push([C.ult[0], C.ult[1], C.ini, C.ult[2], 0]); delete C.ult; }   // parte desde donde se tuvo la señal
  const M = C.mn, partes = [M.dist ? crDecirKm(M.dist) : '', M.tiempo && !M.dist ? crDecirT(M.tiempo) : '', C.plus && M.ritmo ? 'a ' + crDecirR(M.ritmo[0]) + ' a ' + crDecirR(M.ritmo[1]) + ' por kilómetro' : ''].filter(Boolean);
  if(C.iv){ const P = C.iv.plan; if(C.iv.fase==='cal') crHablar('Empezamos: ' + P.n + '. Calienta' + (P.cal > 0 ? ' ' + crDecirT(P.cal) : '') + '. Cuando estés listo, toca «Empezar el primero».'); else crIvDecirFuerte(); }
  else crHablar('Empezamos.' + (partes.length ? ' Meta: ' + partes.join(', ') + '.' : '')); crVibrar('suave');
  crGuardarVivo(true); vCorrer();
}
function crPausa(){
  const C = CR; if(!C || C.fase!=='corre') return; const ah = Date.now();
  if(C.pausa){ C.pausas.push([C.pausa, ah]); C.pausa = null; C.saltar = true; C.ultMov = ah; crHablar('Seguimos.'); }
  else { if(C.auto){ C.pausas.push([C.auto, ah]); C.auto = null; } C.pausa = ah; crHablar('Pausa.'); }
  crGuardarVivo(true); vCorrer();
}
function crTerminar(){
  const C = CR; if(!C) return; const ah = Date.now();
  if(C.fase==='senal'){ crCancelar(); return; }
  if(C.pausa){ C.pausas.push([C.pausa, ah]); C.pausa = null; }
  if(C.auto){ C.pausas.push([C.auto, ah]); C.auto = null; }
  C.fin = ah; if(C.iv && C.fase==='corre') crIvCerrarTramo(ah); C.fase = 'fin'; crGpsParar(); crRelojOn(false); pantallaEncendida(false);
  const R = crResumen(); C.res = R.res; C.esf = C.esf || null;
  if(!C.iv && C.plus && !C.rid){ const rr = crRutaDe(crRutaGuardar(C), C.m); if(rr) C.rid = rr.id; }
  crHablar('Terminaste: ' + crDecirKm(C.m) + ' en ' + crDecirT(R.seg) + '.'); crVibrar('exito');
  crGuardarVivo(true); vCorrer(); crHacerMapa();
}
function crCancelar(){ crGpsParar(); crRelojOn(false); pantallaEncendida(false); CR = null; crGuardarVivo(true); ir('correr'); }
function crRelojOn(on){
  clearInterval(crTic); crTic = null; if(on===false) return;
  crTic = setInterval(()=>{ const C = CR; if(!C){ crRelojOn(false); return; }
    if(C.fase==='corre'){ const ah = Date.now(); if(!C.iv && !C.pausa && !C.auto && C.pts.length > 1 && ah - C.ultMov > 10000 && C.m > 20) C.auto = C.ultMov; if(C.mn.tiempo && !C.mn.dist) crAvisos(ah); crIvPaso(ah); if(!C.iv){ crMapaVivo(false); crPulsoVivo(); } }
    if(C.fase==='senal' && !C.ini && C.t0 && Date.now() - C.t0 > 1000 * 90 && !C.cuenta && C.gps==='buscando') C.gps = 'sin señal';
    crPintarVivo(); }, 1000);
}

/* ---------- Resumen ---------- */
function crResumen(C){
  C = C || CR; const seg = crTMov(C.fin), m = C.m, M = C.mn, res = {}, k = C.kms;
  const par = k.map((v, i)=>v - (k[i - 1] || 0)), resto = m - k.length * 1000;
  const parciales = par.map((s, i)=>({km:i + 1, m:1000, s})).concat(resto >= 100 ? [{km:Math.round(resto / 100) / 10, m:resto, s:Math.round(seg - (k[k.length - 1] || 0)), parcial:true}] : []);
  const ritmo = m >= 50 ? seg / m * 1000 : null, kcal = crKcal(m, seg);
  if(M.dist) res.dist = [m >= M.dist * 0.99, 'Distancia ' + crKm1(M.dist) + ' km' + (m >= M.dist * 0.99 ? '' : ' (hiciste ' + crKm(m) + ')')];
  if(M.tiempo) res.tiempo = M.dist ? [!!C.tDist && C.tDist <= M.tiempo, 'Tiempo ' + crT(M.tiempo) + (C.tDist ? ' (' + crT(C.tDist) + ')' : ' (no llegaste)')]
    : [seg >= M.tiempo, 'Tiempo ' + crT(M.tiempo) + (seg >= M.tiempo ? '' : ' (hiciste ' + crT(seg) + ')')];
  if(M.ritmo) res.ritmo = crResRitmo(par, M.ritmo, ritmo);
  if(M.ultimo){ const i = Math.floor(M.dist / 1000) - 1, s = par[i]; res.ultimo = [s!=null && s <= M.ultimo, 'Último km ' + crT(M.ultimo) + (s!=null ? ' (' + crT(s) + ')' : ' (no llegaste)')]; }
  if(M.subida) res.subida = [C.subida >= M.subida, 'Subida +' + M.subida + ' m (+' + Math.round(C.subida) + ')'];
  if(M.kcal) res.kcal = [kcal >= M.kcal, 'Calorías ' + M.kcal + ' (' + kcal + ')'];
  return {seg, m, ritmo, kcal, parciales, res, subida:Math.round(C.subida)};
}
/* Meta de ritmo (4-dic-2026, pedido del usuario): ir MÁS RÁPIDO que la meta cuenta como cumplido: «✓ 8 de 8 km en meta (3 más rápidos)» */
function crResRitmo(par, R, ritmo){
  const txt = 'Ritmo ' + crT(R[0]) + '–' + crT(R[1]), N = par.length;
  if(!N) return [crZona(ritmo, R)!==2, txt + ' (' + crT(ritmo) + ')'];
  const rap = par.filter(s=>crZona(s, R)===0).length, ok = par.filter(s=>crZona(s, R)!==2).length;
  return [ok / N >= 0.75, txt + ' · ' + ok + ' de ' + N + ' km en meta' + (rap ? ' (' + rap + (rap===1 ? ' más rápido' : ' más rápidos') + ')' : '')];
}
/* Color de cada punto según su ritmo (±50 m): con meta de ritmo, contra la meta; sin meta, contra tu promedio (±4 %) */
function crColores(pts, mn, plus){
  if(!plus || pts.length < 3) return pts.map(()=>1);
  const tot = pts[pts.length - 1], prom = tot[3] > 0 ? tot[2] / tot[3] * 1000 : null;
  return pts.map((p, i)=>{ let a = i, b = i; while(a > 0 && p[3] - pts[a - 1][3] <= 50) a--; while(b < pts.length - 1 && pts[b + 1][3] - p[3] <= 50) b++;
    const dm = pts[b][3] - pts[a][3], r = dm >= 30 ? (pts[b][2] - pts[a][2]) / dm * 1000 : null;
    if(r==null) return 1; if(mn && mn.ritmo) return crZona(r, mn.ritmo); return !prom ? 1 : r < prom * 0.96 ? 0 : r > prom * 1.04 ? 2 : 1; });
}
/* La ruta para guardar: un punto cada ≥ 12 m, [lat, lon, segundos en movimiento, metros] */
function crRutaGuardar(C){
  const out = []; let ult = -99;
  C.pts.forEach((p, i)=>{ if(p[4] - ult >= 12 || i===C.pts.length - 1){ out.push([+p[0].toFixed(6), +p[1].toFixed(6), Math.round(crTMov(p[2])), p[4]]); ult = p[4]; } });
  return out;
}

/* ---------- El mapa (foto): Apple en el iPhone, OpenStreetMap en la web ---------- */
async function crMapaBlob(pts, cols, ancho, alto, rel, actual){
  if(pts.length < 2) return null;
  const N = crNat();
  if(N && N.NSCECorrer){ try{ const r = await N.NSCECorrer.mapa({puntos:pts.map((p, i)=>[p[0], p[1], cols[i]]), colores:CR_COL, ancho, alto, relleno:rel || [0, 0, 0, 0], actual:!!actual, tipo:crVista()}); return await (await fetch(r.datos)).blob(); }catch(e){} }
  return crMapaWeb(pts, cols, ancho, alto, rel, actual);
}
async function crMapaWeb(pts, cols, ancho, alto, rel, actual){
  rel = rel || [0, 0, 0, 0]; const iw = Math.max(40, ancho - rel[1] - rel[3]), ih = Math.max(40, alto - rel[0] - rel[2]);
  const c = document.createElement('canvas'), k = 2; c.width = ancho * k; c.height = alto * k; const x = c.getContext('2d'); x.scale(k, k);
  const merc = (la, lo, z)=>{ const s = 256 * Math.pow(2, z), sn = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * s, (0.5 - Math.log((1 + sn) / (1 - sn)) / (4 * Math.PI)) * s]; };
  const la = pts.map(p=>p[0]), lo = pts.map(p=>p[1]), la0 = Math.min(...la), la1 = Math.max(...la), lo0 = Math.min(...lo), lo1 = Math.max(...lo);
  let z = 17; for(; z > 3; z--){ const a = merc(la1, lo0, z), b = merc(la0, lo1, z); if(b[0] - a[0] <= iw * 0.76 && b[1] - a[1] <= ih * 0.76) break; }
  const cen = merc((la0 + la1) / 2, (lo0 + lo1) / 2, z), ox = cen[0] - (rel[3] + iw / 2), oy = cen[1] - (rel[0] + ih / 2);
  x.fillStyle = '#1b1f25'; x.fillRect(0, 0, ancho, alto);
  const tiles = [], n = Math.pow(2, z);
  for(let tx = Math.floor(ox / 256); tx <= Math.floor((ox + ancho) / 256); tx++) for(let ty = Math.floor(oy / 256); ty <= Math.floor((oy + alto) / 256); ty++){ if(ty < 0 || ty >= n) continue;
    tiles.push(new Promise(ok=>{ const im = new Image(); im.crossOrigin = 'anonymous'; const t = setTimeout(()=>ok(), 5000);
      im.onload = ()=>{ clearTimeout(t); try{ x.drawImage(im, tx * 256 - ox, ty * 256 - oy, 256, 256); }catch(e){} ok(); }; im.onerror = ()=>{ clearTimeout(t); ok(); };
      im.src = 'https://tile.openstreetmap.org/' + z + '/' + (((tx % n) + n) % n) + '/' + ty + '.png'; })); }
  if(!navigator.webdriver) await Promise.all(tiles);
  const P = pts.map(p=>{ const q = merc(p[0], p[1], z); return [q[0] - ox, q[1] - oy]; });
  x.lineCap = 'round'; x.lineJoin = 'round';
  x.strokeStyle = 'rgba(14,16,20,.55)'; x.lineWidth = 9; x.beginPath(); P.forEach((p, i)=>i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
  x.lineWidth = 5.5; for(let i = 1; i < P.length; i++){ x.strokeStyle = CR_COL[cols[i]] || CR_COL[1]; x.beginPath(); x.moveTo(P[i - 1][0], P[i - 1][1]); x.lineTo(P[i][0], P[i][1]); x.stroke(); }
  x.fillStyle = '#fff'; x.strokeStyle = '#0e1014'; x.lineWidth = 3; x.beginPath(); x.arc(P[0][0], P[0][1], 7, 0, 7); x.fill(); x.stroke();
  if(actual){ const u = P[P.length - 1]; x.fillStyle = '#0a84ff'; x.strokeStyle = '#fff'; x.lineWidth = 3.5; x.beginPath(); x.arc(u[0], u[1], 9, 0, 7); x.fill(); x.stroke(); }
  x.font = '10px -apple-system, Arial'; const at = '© OpenStreetMap'; const w = x.measureText(at).width; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(ancho - w - 8, alto - 15, w + 8, 15); x.fillStyle = '#333'; x.fillText(at, ancho - w - 4, alto - 4);
  return new Promise(ok=>c.toBlob(ok, 'image/jpeg', 0.88));
}
/* Al terminar se hace la foto del mapa y se guarda con las fotos (id «m…»; no es una foto del usuario, va aparte en s.ruta.mapa) */
async function crHacerMapa(){
  const C = CR; if(!C || C.fase!=='fin') return; const pts = crRutaGuardar(C); if(pts.length < 2) return;
  const b = await crMapaBlob(pts, crColores(pts, C.mn, C.plus), 640, 520).catch(()=>null); if(!b || CR!==C) return;
  const id = 'm' + uid(); try{ await fotoGuardar(id, b); }catch(e){ return; }
  C.mapa = id; crGuardarVivo(true); const im = $('#crMapaImg'); if(im){ const u = await fotoUrl(id); if(u){ im.src = u; im.hidden = false; } const e = $('#crMapaEsp'); if(e) e.hidden = true; }
}

/* ---------- Guardar en el Diario ---------- */
async function crGuardarSesion(){
  const C = CR; if(!C || C.fase!=='fin') return;
  const R = crResumen(C), T = CR_TIPOS[C.tipo];
  if(R.m < 50){ return confirmar('Recorriste menos de 50 m: no hay nada que guardar. ¿Descartarlo?', ()=>crDescartar(true), 'Descartar'); }
  const antes = typeof antesDeGuardar==='function' ? antesDeGuardar() : null;
  const w = nuevoW({});
  if(C.iv) crIvAW(C, w); else { w.modo = 'uno'; w.uno = unoNuevo(movDe(T.mov), {dist:crKm(R.m), distU:'km'}); w.uno.tiempo = PSF.verTiempo(R.seg); }
  w.fecha = isoLocal(new Date(C.ini)); w.titulo = C.titulo; w.notas = ''; w.rpe = C.esf ? String(C.esf) : '';
  const W0 = W; let s; W = w; try{ s = aSesion(w); } finally { W = W0; }   // aSesion lee también la variable W del registro
  s.id = uid(); s.creado = C.ini; s.dur = Math.max(1, Math.round(R.seg / 60));
  s.ruta = {v:1, tipo:C.tipo, pts:crRutaGuardar(C), kms:C.kms.slice(), mn:C.mn, res:R.res, subida:R.subida, plus:C.plus, mapa:C.mapa || null, ini:C.ini, fin:C.fin};
  if(C.iv) s.ruta.iv = {plan:C.iv.plan, seg:C.iv.seg};
  if(C.rid && crRutaPorId(C.rid)) s.ruta.rid = C.rid;
  (s.recs || []).forEach(r=>avisarRecord(r.ej, r.valor, s.id, r));
  S.sesiones.push(s);
  if((C.fotos || []).length) await agregarFotosA(s, C.fotos);
  guardar(); CR = null; crGuardarVivo(true);
  if($('#aviso').hidden || !($('#aviso').dataset.t || '').startsWith('🏆')) aviso('Guardado en tu Diario');
  ir('diario');
  if(antes && typeof celebrarGuardado==='function') celebrarGuardado(s, antes);
  if(typeof guardarEnSalud==='function') guardarEnSalud(s);
  crPulso(s);
  return s;
}
/* El pulso del reloj (Apple Watch o Garmin) llega a Apple Salud: se trae al terminar si Salud está activa */
async function crPulso(s){
  try{ const N = crNat(); if(!N || !N.NSCESalud || typeof saludActiva!=='function' || !saludActiva()) return;
    const r = await N.NSCESalud.pulso({desde:s.ruta.ini, hasta:s.ruta.fin}); const x = S.sesiones.find(y=>y.id===s.id);
    if(x && r && r.prom){ x.fc = r.prom; x.ruta.fcMax = r.max || null; guardar(); } }catch(e){}
}
function crDescartar(ya){
  const fin = ()=>{ const C = CR; if(C && C.mapa) fotoBorrar(C.mapa).catch(()=>{}); crGpsParar(); crRelojOn(false); pantallaEncendida(false); CR = null; crGuardarVivo(true); ir('correr'); };
  if(ya) return fin(); confirmar('¿Descartar esta actividad? No se guarda en tu Diario.', fin, 'Descartar');
}

/* ---------- Pantallas ---------- */
function vCorrer(){
  if(!CR){ const g = crLeerVivo(); if(g) CR = g; }
  const v = $('#vista');
  if(!CR){ crMarcar(); v.innerHTML = crHtmlMetas(); crEnlazarMetas(); return; }
  if(CR.fase==='fin'){ crMarcar(); v.innerHTML = crHtmlFin(); crEnlazarFin(); crSoltarCola(); return; }
  if(crWatch===null) crGpsIniciar(); if(!crTic) crRelojOn();
  v.innerHTML = CR.fase==='senal' ? crHtmlSenal() : crHtmlCorre(); crEnlazarVivo(); crMarcar();
}
/* 2 · Tus metas */
function crHtmlMetas(){
  const c = crCfg(), P = esPlus(), favs = crFavs(), plusM = `<span class="plus-mini">PLUS</span>`;
  const fila = ([k, ic, n])=>{ const M = c.metas[k], lib = P || CR_GRATIS.includes(k);
    const campos = {dist:`<input data-cm="dist" data-x="v" inputmode="decimal" value="${esc(M.v)}"> km`, tiempo:`<input data-cm="tiempo" data-x="v" data-tiempo inputmode="numeric" value="${esc(M.v)}"> ${c.metas.dist.on && P ? 'máximo' : ''}`,
      ritmo:`<input data-cm="ritmo" data-x="a" data-tiempo inputmode="numeric" value="${esc(M.a)}"> a <input data-cm="ritmo" data-x="b" data-tiempo inputmode="numeric" value="${esc(M.b)}"> /km`,
      ultimo:`<input data-cm="ultimo" data-x="v" data-tiempo inputmode="numeric" value="${esc(M.v)}"> /km o menos`, subida:`+<input data-cm="subida" data-x="v" inputmode="numeric" value="${esc(M.v)}"> m`,
      kcal:`<input data-cm="kcal" data-x="v" inputmode="numeric" value="${esc(M.v)}"> kcal`}[k];
    return `<div class="cr-meta ${M.on ? 'on' : ''}"><label class="cr-meta-n"><input type="checkbox" data-con="${k}" ${M.on ? 'checked' : ''}><span>${ic} ${n}${lib ? '' : ' ' + plusM}</span></label>
      ${M.on ? `<div class="cr-meta-v num">${campos}</div>` : ''}</div>`; };
  const r = typeof ritmos==='function' ? ritmos() : null;
  return `<h2 class="cr-tit">¿Qué vas a hacer?</h2>
    <div class="cr-tipos">${Object.entries(CR_TIPOS).map(([k, T])=>`<button data-tipo="${k}" class="${c.tipo===k ? 'activa' : ''}"><b>${T.ic} ${T.n}${k!=='trote' && !P ? ' ' + plusM : ''}</b><span>${T.d}</span></button>`).join('')}</div>
    ${c.tipo!=='intervalos' && P ? crHtmlRepetir(c) : ''}
    ${c.tipo==='intervalos' ? crHtmlIvElegir(c) : `    ${P && favs.length ? `<div class="etiqueta cr-et">Favoritas</div><div class="cr-favs">${favs.map((f, i)=>`<button data-fav="${i}">★ ${esc(f.n)}</button>`).join('')}</div>` : ''}
    <div class="entre cr-et"><span class="etiqueta">Tus metas</span><span class="suave chico">${P ? 'prende las que quieras' : 'elige una: distancia o tiempo'}</span></div>
    ${CR_METAS.map(fila).join('')}
    ${c.metas.ritmo.on && P ? `<p class="nota">${r ? 'Tu ritmo de referencia sale de tu mejor 2.400 (' + PSF.verTiempo(r.pk) + ' /km).' : 'Registra tu 2.400 para que la app te sugiera el ritmo.'}</p>` : ''}
    <div class="etiqueta cr-et">Avisos por voz</div>
    <label class="check"><input type="checkbox" data-av="km" ${c.avisos.km ? 'checked' : ''}>Cada kilómetro: tiempo y ritmo</label>
    <label class="check"><input type="checkbox" data-av="mitad" ${c.avisos.mitad ? 'checked' : ''}>A mitad de camino y al llegar</label>
    <label class="check"><input type="checkbox" data-av="ritmo" ${c.avisos.ritmo ? 'checked' : ''} ${P ? '' : 'disabled'}>Si vas muy rápido o muy lento ${P ? '' : plusM}</label>`}
    <div class="cr-ahora">👉 Ahora: ${c.tipo==='intervalos' ? 'elige tus intervalos y toca «Empezar». La voz te dice cuándo apretar y cuándo soltar.' : c.metas.dist.on || c.metas.tiempo.on ? 'revisa tus metas y toca «Empezar».' : 'prende una meta (o ninguna, para correr libre) y toca «Empezar».'} ${crBG() ? 'Puedes apagar la pantalla y guardar el teléfono: igual te avisa.' : 'En la web deja la app abierta y la pantalla encendida.'}</div>
    <details class="tc-como"><summary>❔ ¿Qué es?</summary><p>El teléfono mide con el GPS tu distancia, tu ritmo (minutos por kilómetro) y tu ruta. La voz te dice cómo vas y al terminar ves tu ruta en el mapa y se guarda en tu Diario. Ejemplo: meta 5 km a 6:00 /km → cada kilómetro escuchas tu tiempo y si vas bien.</p></details>
    ${P && c.tipo!=='intervalos' ? '<button class="btn ancho" id="crFav" style="margin-top:10px">★ Guardar como favorita</button>' : ''}
    <button class="btn prim ancho cr-empezar" id="crIr">▶ Empezar</button>`;
}
function crEnlazarMetas(){
  const c = crCfg(), re = ()=>{ crGuardarCfg(c); const y = window.scrollY; vCorrer(); window.scrollTo(0, y); };
  $$('[data-tipo]').forEach(b=>b.onclick = ()=>{ const k = b.dataset.tipo; if(k!=='trote' && !esPlus()) return pantallaPlus('gps', ()=>{ c.tipo = k; re(); }); c.tipo = k; re(); });
  $$('[name="crIv"]').forEach(i=>i.onchange = ()=>{ c.iv.k = i.value; re(); });
  $$('[data-crrid]').forEach(b=>b.onclick = ()=>{ const id = b.dataset.crrid, r = crRutaPorId(id); if(!id || c.rid===id){ c.rid = null; re(); return; }
    if(!r) return; c.rid = id; c.metas.dist = {on:true, v:String(Math.round(r.m / 100) / 10).replace('.', ',')}; re(); });
  $$('[data-iv]').forEach(i=>{ const k = i.dataset.iv; if(i.tagName==='SELECT') i.onchange = ()=>{ c.iv[k] = i.value; re(); }; else i.oninput = ()=>{ c.iv[k] = i.value; crGuardarCfg(c); }; });
  $$('[data-con]').forEach(i=>i.onchange = ()=>{ const k = i.dataset.con;
    if(!esPlus() && !CR_GRATIS.includes(k)){ i.checked = false; return pantallaPlus('gps', ()=>{ c.metas[k].on = true; re(); }); }
    c.metas[k].on = i.checked; if(!esPlus() && i.checked) CR_GRATIS.filter(x=>x!==k).forEach(x=>c.metas[x].on = false); re(); });
  $$('[data-cm]').forEach(i=>i.oninput = ()=>{ c.metas[i.dataset.cm][i.dataset.x] = i.value; crGuardarCfg(c); });
  $$('[data-av]').forEach(i=>i.onchange = ()=>{ c.avisos[i.dataset.av] = i.checked; crGuardarCfg(c); });
  $$('[data-fav]').forEach(b=>b.onclick = ()=>{ const f = crFavs()[+b.dataset.fav]; if(!f) return; c.tipo = f.tipo; c.metas = JSON.parse(JSON.stringify(f.metas)); crGuardarCfg(c); re(); aviso('★ ' + f.n); });
  if($('#crFav')) $('#crFav').onclick = ()=>{ const mn = crMetasNum(c), sug = crTitulo(c.tipo, mn);
    dialogo(`<div class="cab"><h2>★ Guardar como favorita</h2><button class="btn chico-btn" data-cerrar>✕</button></div><label>Nombre</label><input id="crFn" value="${esc('Mi ' + sug.toLowerCase())}" maxlength="40">
      <div class="btns"><button class="btn prim ancho" id="crFok">Guardar</button></div>`, d=>{ $('#crFok', d).onclick = ()=>{ const n = $('#crFn', d).value.trim() || sug;
        const L = crFavs().filter(f=>f.n!==n).concat({n, tipo:c.tipo, metas:JSON.parse(JSON.stringify(c.metas))}).slice(-8); pref('crFavs', JSON.stringify(L)); d.close(); aviso('★ Favorita guardada'); re(); }; }); };
  $('#crIr').onclick = crEmpezar;
}
/* 4 · Esperando la señal */
function crHtmlSenal(){
  const C = CR, T = CR_TIPOS[C.tipo], lista = C.cuenta > 0;
  return `<div class="cr-vivo"><div class="cr-barra"><span>${T.ic} ${esc(C.titulo.toUpperCase())}</span><span>📍 ${lista ? 'GPS listo' : esc(C.gps || 'buscando')}…</span></div>
    <div class="cr-anillo ${lista ? 'lista' : ''}"><div class="cr-num" id="crCuenta">${lista ? C.cuenta : '📍'}</div></div>
    <div class="cr-senal-t">${lista ? 'Señal GPS lista ✓' : C.gps==='sin permiso' ? 'Sin permiso de ubicación' : 'Buscando señal GPS…'}</div>
    <div class="suave chico" style="text-align:center">${C.acc!=null ? 'precisión ±' + C.acc + ' m' : 'sal a un lugar abierto'}${lista ? ' · parte en ' + C.cuenta + '…' : ''}</div>
    ${C.gps==='sin permiso' ? '<p class="cr-ahora">👉 Ahora: abre Ajustes del teléfono → NSCE → Ubicación y elige «Al usar la app».</p>' : '<p class="nota" style="margin-top:18px">Si la señal tarda (edificios, árboles) puedes partir igual: la distancia empieza a contar cuando llega.</p>'}
    <div class="cr-ctrl"><button class="btn" id="crCanc">✕ Cancelar</button><button class="btn prim" id="crYa">Partir ya</button></div></div>`;
}
/* 5 · Mientras corres */
function crHtmlCorre(){
  if(CR.iv) return crHtmlCorreIv();
  return crHtmlCorre2();
}

function crPintarVivo(){
  if(typeof vistaActual==='undefined' || vistaActual!=='correr' || !CR || CR.fase==='fin' || !$('#vista')) return;
  if($('#crFin') && $('#crFin').classList.contains('apretado')) return;   // no se redibuja mientras se mantiene apretado
  const y = window.scrollY; $('#vista').innerHTML = CR.fase==='senal' ? crHtmlSenal() : crHtmlCorre(); crEnlazarVivo(); window.scrollTo(0, y);
}
function crEnlazarVivo(){
  if($('#crCanc')) $('#crCanc').onclick = crCancelar;
  if($('#crYa')) $('#crYa').onclick = crPartir;
  if($('#crPausa')) $('#crPausa').onclick = crPausa;
  crEnlazarPags();
  if($('#crIvYa')) $('#crIvYa').onclick = ()=>{ if(CR && CR.iv && CR.iv.fase==='cal') crIvCambio('f', Date.now()); };
  const f = $('#crFin'); if(!f) return; let t = null;
  const soltar = ()=>{ clearTimeout(t); f.classList.remove('apretado'); };
  f.onpointerdown = e=>{ e.preventDefault(); f.classList.add('apretado'); t = setTimeout(()=>{ f.classList.remove('apretado'); crTerminar(); }, 900); };
  f.onpointerup = f.onpointerleave = f.onpointercancel = soltar;
  f.onclick = ()=>{ if(!f.classList.contains('apretado')) aviso('Mantén apretado para terminar'); };
}
/* 6 · Al terminar */
function crHtmlFin(){
  const C = CR, R = crResumen(C), T = CR_TIPOS[C.tipo], hora = new Date(C.ini || Date.now()), P = C.plus;
  const metas = Object.values(R.res);
  const maxS = Math.max(...R.parciales.map(p=>p.s / p.m * 1000), 1);
  return `<div class="cr-fin-v"><div class="cr-cab"><button class="link" id="crDesc">Descartar</button></div>
    <h2 class="cr-tit">${C.rid ? '🔁' : T.ic} ${C.iv || C.rid ? esc(C.titulo) : T.n} · ${crKm(R.m)} km <span class="suave chico">· ${hora.getHours()}:${String(hora.getMinutes()).padStart(2, '0')}</span></h2>
    <div class="cr-mapa"><img id="crMapaImg" alt="Tu ruta en el mapa" ${C.mapa ? `data-foto="${C.mapa}"` : 'hidden'}><div id="crMapaEsp" class="cr-mapa-esp" ${C.mapa ? 'hidden' : ''}>${C.pts.length > 1 ? 'Dibujando tu ruta…' : 'Sin recorrido GPS'}</div></div>
    ${P ? `<div class="cr-ley"><span><b style="color:${CR_COL[0]}">●</b> más rápido</span><span><b style="color:${CR_COL[1]}">●</b> en ritmo</span><span><b style="color:${CR_COL[2]}">●</b> más lento</span></div>` : ''}
    <div class="cr-g3"><div><b class="num">${crKm(R.m)}</b><small>km</small></div><div><b class="num">${crT(R.seg)}</b><small>tiempo</small></div><div><b class="num">${crT(R.ritmo)}</b><small>/km</small></div></div>
    ${metas.length ? `<div class="cr-metas-r">${metas.map(([ok, t])=>`<div><span class="${ok ? 'cr-ok' : 'cr-no'}">${ok ? '✓' : '✗'}</span> ${esc(t)}</div>`).join('')}</div>` : ''}
    ${C.rid ? crHtmlRutaFin(C, R) : ''}
    ${C.iv && P ? crHtmlIvBloque({seg:C.iv.seg, plan:C.iv.plan, real:true}, crRutaGuardar(C), false) : ''}
    <div class="etiqueta cr-et">¿Cómo te sentiste?</div>
    <div class="cr-esf">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n=>`<button data-esf="${n}" class="${C.esf===n ? 'activa' : ''}">${n}</button>`).join('')}</div>
    <p class="suave chico" id="crEsfT">${C.esf && typeof ESFUERZO!=='undefined' && ESFUERZO[C.esf] ? esc(ESFUERZO[C.esf].n || ESFUERZO[C.esf][0] || '') : 'Toca un número: 1 muy suave · 10 máximo'}</p>
    ${P ? `<div class="etiqueta cr-et">Por kilómetro</div>${R.parciales.length ? R.parciales.map(p=>{ const rr = p.s / p.m * 1000, zc = C.mn.ritmo ? crZona(rr, C.mn.ritmo) : (R.ritmo ? (rr < R.ritmo * 0.96 ? 0 : rr > R.ritmo * 1.04 ? 2 : 1) : 1);
      return `<div class="cr-km"><span>${String(p.km).replace('.', ',')}</span><i style="width:${Math.round(rr / maxS * 70)}%;background:${CR_COL[zc]}"></i><b class="num">${crT(rr)}</b></div>`; }).join('') : '<p class="suave chico">Menos de 1 km.</p>'}`
      : `<div class="cr-plus"><b>🔒 Con Plus</b> <span class="plus-mini">PLUS</span><div class="suave chico">Ruta pintada por ritmo · parciales por km · todas las metas · avisos de ritmo · carrera · imagen «Ruta»</div></div>`}
    <p class="nota">${crNat() && crNat().NSCESalud ? 'Si tu reloj anotó el pulso en Apple Salud, se agrega solo al guardar.' : ''}</p>
    <div class="cr-ctrl"><button class="btn" id="crFoto" aria-label="Agregar foto">📷${(C.fotos || []).length ? ' ' + C.fotos.length : ''}</button><button class="btn prim" id="crGuardar" style="flex:3">✓ Guardar en el Diario</button></div></div>`;
}
function crEnlazarFin(){
  cargarFotos($('#vista'));
  $('#crDesc').onclick = ()=>crDescartar();
  $$('[data-esf]').forEach(b=>b.onclick = ()=>{ CR.esf = +b.dataset.esf; crGuardarVivo(true); const y = window.scrollY; vCorrer(); window.scrollTo(0, y); });
  $('#crFoto').onclick = ()=>elegirFotos(bs=>{ if(!bs.length) return; CR.fotos = (CR.fotos || []).concat(bs); aviso('📷 Foto lista: se guarda con la actividad'); const y = window.scrollY; vCorrer(); window.scrollTo(0, y); });
  $('#crGuardar').onclick = crGuardarSesion;
  if(!CR.mapa && CR.pts.length > 1) crHacerMapa();
}

/* ---------- Entradas: Reloj, Registrar e Inicio ---------- */
function abrirCorrer(t, rid){
  if(CR && CR.fase!=='fin'){ ir('correr'); return; }
  if(rid){ const c = crCfg(), r = crRutaPorId(rid); if(r && esPlus()){ if(c.tipo==='intervalos') c.tipo = 'trote'; c.rid = rid; c.metas.dist = {on:true, v:String(Math.round(r.m / 100) / 10).replace('.', ',')}; crGuardarCfg(c); } ir('correr'); return; }
  if(t && esIvCorrible(t) && esPlus()){ const c = crCfg(), p = t.params || {}, nor = t.titulo==='Noruego 4×4';
    c.tipo = 'intervalos'; c.iv = Object.assign(c.iv, nor ? {k:'noruego'} : {k:'propio', reps:String(ent(p.rondas) || 4), med:'tiempo', v:PSF.verTiempo(num(p.trabajo) || 240), pausa:PSF.verTiempo(num(p.descanso) || 0)}); crGuardarCfg(c); }
  else if(t && t.uno && t.uno.dist){ const c = crCfg(), km = num(t.uno.dist) * (t.uno.distU==='m' ? 0.001 : 1);
    if(km > 0){ c.metas.dist = {on:true, v:String(Math.round(km * 10) / 10).replace('.', ',')}; if(!esPlus()) c.metas.tiempo.on = false; crGuardarCfg(c); } }
  ir('correr');
}
const esIvCorrible = t=>!!(t && !t.uno && t.estilo==='intervalos' && (t.main || []).some(m=>m && CR_MOVS.has(m.mov)) && num((t.params || {}).trabajo) > 0);
const esCorrible = t=>!!(t && t.uno && CR_MOVS.has(t.uno.mov) && !(t.uno.tramos && t.uno.tramos.length)) || esIvCorrible(t);
/* 1-dic-2026 (pedido del usuario, maqueta A): «Correr» tiene su botón arriba (#bCorrer, junto al Timer); ya no va como tarjeta dentro del Timer */

/* ---------- En el Diario: la ruta del entrenamiento ---------- */
function htmlRutaSesion(s){
  const R = s && s.ruta; if(!R) return '';
  const P = esPlus(), res = Object.values(R.res || {}), k = R.kms || [], par = k.map((v, i)=>v - (k[i - 1] || 0)), mx = Math.max(...par, 1), pm = par.length ? par.reduce((a, b)=>a + b, 0) / par.length : 0;
  const zk = x=>R.mn && R.mn.ritmo ? crZona(x, R.mn.ritmo) : !pm ? 1 : x < pm * 0.96 ? 0 : x > pm * 1.04 ? 2 : 1;   // 2-dic-2026: sin meta de ritmo, contra tu promedio (antes todas del mismo color)
  const X = P ? crIvDeSesion(s) : null;
  return `<div class="cr-ses">${X ? crHtmlIvBloque(X, R.pts, true) : ''}${P ? crHtmlRutaSes(s) : ''}${R.mapa ? `<div class="cr-mapa ${(R.pts || []).length > 1 ? 'cr-mapa-toca' : ''}" ${(R.pts || []).length > 1 ? `data-mgrande="${s.id}" role="button" aria-label="Agrandar el mapa"` : ''}><img data-foto="${R.mapa}" alt="Tu ruta en el mapa">${(R.pts || []).length > 1 ? `<span class="cr-mg-tag">⤢ Toca para agrandar${P ? '' : ' <span class="plus-mini">PLUS</span>'}</span>` : ''}</div>` : ''}
    ${res.length ? `<div class="cr-metas-r">${res.map(([ok, t])=>`<div><span class="${ok ? 'cr-ok' : 'cr-no'}">${ok ? '✓' : '✗'}</span> ${esc(t)}</div>`).join('')}</div>` : ''}
    ${P && par.length ? `<div class="etiqueta cr-et">Por kilómetro</div>${pm ? `<div class="cr-ley"><span><b style="color:${CR_COL[0]}">●</b> más rápido</span><span><b style="color:${CR_COL[1]}">●</b> tu promedio</span><span><b style="color:${CR_COL[2]}">●</b> más lento</span></div>` : ''}${par.map((x, i)=>`<div class="cr-km"><span>${i + 1}</span><i style="width:${Math.round(x / mx * 70)}%;background:${CR_COL[zk(x)]}"></i><b class="num">${crT(x)}</b></div>`).join('')}` : ''}
    ${R.subida ? `<p class="suave chico">⛰ Subida +${R.subida} m${R.fcMax ? ' · pulso máx. ' + R.fcMax : ''}</p>` : ''}</div>`;
}

/* Si el teléfono cerró la app en plena actividad, al volver se sigue donde quedó */
function crRetomar(){
  try{ crRepararTiempos(); crRepararGuardadas(); }catch(e){}
  crMarcar();
  try{ const g = crLeerVivo(); if(!g) return; CR = g;
    if(CR.fase==='corre' || CR.fase==='senal'){ crGpsIniciar(); crRelojOn(); }
  }catch(e){}
}
if(typeof document!=='undefined') document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible' && CR && CR.fase==='corre'){ pantallaEncendida(true); crPintarVivo(); } });

/* ---------- Intervalos (2-dic-2026, maqueta aprobada por el usuario: «las dos, prográmalas») ----------
   (1) Guiados en «Correr»: calentar (10 o 5 min, o cuando toque «Empezar el 1.º») → fuerte / pausa × N con voz → soltar libre. Sin pausa
   automática (en la pausa uno puede quedarse quieto). Cada tramo queda en CR.iv.seg [{f:'cal'|'f'|'p'|'s', n, a, b (s en movimiento), m0, m1}] y al guardar
   en s.ruta.iv; el entrenamiento se guarda como el WOD (intervalos por tiempo → metros de cada uno; por distancia → «cada ronda por tiempo»).
   (2) En el detalle de un entrenamiento de intervalos por tiempo con ruta (ej. Noruego 4×4 hecho con «Correr» libre), la app busca sola los N tramos
   más rápidos de esa duración en el GPS (crIvDetectar) y muestra ritmo minuto a minuto + cada intervalo y pausa. Plus. */
function crIvPlan(c){
  const I = c.iv || {}, k = CR_IV[I.k] ? I.k : 'noruego', cal = I.cal==='yo' ? -1 : ent(I.cal) || 0;
  if(k!=='propio') return Object.assign({k, cal}, CR_IV[k], {d:undefined});
  const reps = Math.max(0, Math.min(30, ent(I.reps) || 0)), med = I.med==='dist' ? 'dist' : 'tiempo', v = med==='tiempo' ? PSF.leerTiempo(I.v) || 0 : Math.round(num(I.vd) || 0), pausa = PSF.leerTiempo(I.pausa) || 0;
  return {k, cal, reps, med, v, pausa, n:reps + ' × ' + (med==='tiempo' ? PSF.verTiempo(v) : v >= 1000 ? String(v / 1000).replace('.', ',') + ' km' : v + ' m')};
}
const crDecirM = m=>m >= 1000 ? crDecirKm(m) : Math.round(m) + ' metros';
const crIvRitmo = x=>x && x.m1 - x.m0 >= 50 && x.b > x.a ? (x.b - x.a) / (x.m1 - x.m0) * 1000 : null;
function crHtmlIvElegir(c){
  const I = c.iv, sel = (k, ops)=>`<select data-iv="${k}">${ops.map(([v, n])=>`<option value="${v}" ${String(I[k])===v ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  return `<div class="etiqueta cr-et">Elige</div>
    <div class="cr-iv-ops">${Object.entries(CR_IV).map(([k, x])=>`<label class="cr-iv-op"><input type="radio" name="crIv" value="${k}" ${I.k===k ? 'checked' : ''}><b>${x.n}</b> <span class="suave chico">${x.d}</span></label>`).join('')}</div>
    ${I.k==='propio' ? `<div class="cr-iv-propio">
      <div class="fila"><div><label>Cuántos</label><input data-iv="reps" type="number" inputmode="numeric" min="1" max="30" value="${esc(I.reps)}"></div><div><label>Cada uno por</label>${sel('med', [['tiempo', 'tiempo'], ['dist', 'distancia']])}</div></div>
      <div class="fila"><div>${I.med==='dist' ? `<label>Distancia (m)</label><input data-iv="vd" inputmode="numeric" value="${esc(I.vd)}">` : `<label>Fuerte (min:seg)</label><input data-iv="v" data-tiempo inputmode="numeric" value="${esc(I.v)}">`}</div>
        <div><label>Pausa (min:seg)</label><input data-iv="pausa" data-tiempo inputmode="numeric" value="${esc(I.pausa)}"></div></div></div>` : ''}
    <label style="margin-top:12px">Calentar antes</label>${sel('cal', [['600', '10 minutos'], ['300', '5 minutos'], ['yo', 'Hasta que toque «Empezar el 1.º»'], ['0', 'Sin calentar']])}
    <p class="nota">Después del último intervalo, trota suave para soltar y termina cuando quieras. Sin pausa automática: en la pausa puedes caminar o quedarte quieto.</p>`;
}
function crIvDecirFuerte(){
  const C = CR, I = C.iv, P = I.plan;
  crHablar('¡Fuerte! ' + (P.reps > 1 ? 'Intervalo ' + I.n + ' de ' + P.reps + '. ' : '') + (P.med==='tiempo' ? crDecirT(P.v) : crDecirM(P.v)) + '.');
  crVibrar('exito'); try{ sonido(990, 0.35); }catch(e){}
}
function crIvCerrarTramo(at){
  const C = CR, I = C.iv, seg = crTMov(at);
  I.seg.push({f:I.fase, n:I.n, a:Math.round(I.t0), b:Math.round(seg), m0:Math.round(I.m0), m1:Math.round(C.m)});
  I.t0 = seg; I.m0 = C.m;
}
function crIvCambio(f, at){
  const C = CR, I = C.iv, P = I.plan; if(!I) return;
  crIvCerrarTramo(at); const ult = I.seg[I.seg.length - 1];
  if(f==='f' && (I.fase==='p' || I.fase==='f')) I.n++;
  I.fase = f;
  if(f==='f') crIvDecirFuerte();
  else if(f==='p'){ const r = crIvRitmo(ult); crHablar('¡Suave! Pausa de ' + crDecirT(P.pausa) + '.' + (r ? ' Ritmo del intervalo: ' + crDecirR(r) + '.' : '')); crVibrar('aviso'); try{ sonido(660, 0.3); }catch(e){} }
  else if(f==='s'){ const rs = I.seg.filter(x=>x.f==='f').map(crIvRitmo).filter(Boolean), pr = rs.length ? rs.reduce((a, b)=>a + b, 0) / rs.length : null;
    crHablar('¡Terminaste los ' + P.reps + '!' + (pr ? ' Ritmo medio ' + crDecirR(pr) + '.' : '') + ' Ahora suelta: trota suave y termina cuando quieras.'); crVibrar('exito'); }
  crGuardarVivo(true); crPintarVivo();
}
/* Cada lectura del GPS y cada segundo: ¿toca cambiar de tramo? (por tiempo en movimiento o por metros) */
function crIvPaso(at){
  const C = CR, I = C && C.iv; if(!I || C.fase!=='corre' || C.pausa) return;
  const P = I.plan, dt = crTMov(at) - I.t0, dm = C.m - I.m0, D = C.dichos, di = (k, txt)=>{ if(D[k]) return; D[k] = 1; crHablar(txt); crVibrar('suave'); };
  if(I.fase==='cal'){ if(P.cal > 30 && dt >= P.cal - 30) di('ivc', '30 segundos para el primer intervalo.'); if(P.cal > 0 && dt >= P.cal) crIvCambio('f', at); return; }
  if(I.fase==='f'){ const fin = ()=>crIvCambio(I.n >= P.reps ? 's' : P.pausa > 0 ? 'p' : 'f', at);
    if(P.med==='tiempo'){ const r = P.v - dt; if(P.v >= 120 && r <= 60 && r > 30) di('iv1m' + I.n, 'Queda un minuto.'); if(P.v >= 60 && r <= 30 && r > 0) di('iv30' + I.n, '30 segundos.'); if(r <= 0) fin(); }
    else { const r = P.v - dm; if(P.v >= 300 && r <= 100 && r > 0) di('iv100' + I.n, 'Faltan 100 metros.'); if(r <= 0) fin(); }
    return; }
  if(I.fase==='p'){ const r = P.pausa - dt; if(P.pausa >= 30 && r <= 10 && r > 0) di('ivp' + I.n, '10 segundos. Prepárate.'); if(r <= 0) crIvCambio('f', at); }
}
function crHtmlCorreIv(){
  const C = CR, I = C.iv, P = I.plan, T = CR_TIPOS[C.tipo], seg = crTMov(), dt = seg - I.t0, dm = C.m - I.m0, r = crRitmoAhora();
  const F = I.seg.filter(x=>x.f==='f');
  let et, big, sig = '';
  if(I.fase==='cal'){ et = 'CALENTAR'; big = crT(P.cal > 0 ? Math.max(0, P.cal - dt) : dt); sig = P.cal > 0 ? 'Parte sola al llegar a 0 · o empieza cuando quieras' : 'A tu paso · empieza cuando quieras'; }
  else if(I.fase==='f'){ et = 'FUERTE · ' + I.n + ' DE ' + P.reps; big = P.med==='tiempo' ? crT(Math.max(0, P.v - dt)) : Math.max(0, Math.round(P.v - dm)) + ' m'; sig = I.n < P.reps ? (P.pausa ? 'Sigue: pausa ' + crT(P.pausa) : 'Sigue: el ' + (I.n + 1) + '.º') : 'Es el último'; }
  else if(I.fase==='p'){ et = 'PAUSA · SIGUE ' + (I.n + 1) + ' DE ' + P.reps; big = crT(Math.max(0, P.pausa - dt)); sig = 'Trota suave o camina'; }
  else { et = 'SOLTAR · TROTA SUAVE'; big = crT(dt); sig = 'Termina cuando quieras'; }
  return `<div class="cr-vivo cr-vivo-iv"><div class="cr-barra"><span>${T.ic} ${esc(C.titulo.toUpperCase())}</span><span>📍 GPS ${esc(C.gps || '')}</span></div>
    <div class="cr-iv-vivo cr-iv-${I.fase}"><div class="cr-iv-fase">${et}</div><div class="cr-iv-big num" id="crIvBig">${big}</div>
      <div class="cr-iv-rit num">${C.pausa ? '⏸ en pausa' : crT(r) + ' /km'}</div><div class="cr-iv-sig">${esc(sig)}</div></div>
    ${I.fase==='cal' ? '<button class="btn prim ancho" id="crIvYa" style="margin-top:10px">▶ Empezar el 1.º</button>' : ''}
    ${F.length ? `<div class="cr-iv-hechos">${F.map(x=>`<span><b>${x.n}</b> ${crT(crIvRitmo(x))}</span>`).join('')}</div>` : ''}
    <div class="cr-fila"><div class="entre"><span>🗺 Distancia</span><b class="num">${crKm(C.m)} km</b></div></div>
    <div class="cr-fila"><div class="entre"><span>⏱ Tiempo</span><b class="num">${crT(seg)}</b></div></div>
    ${C.voz ? `<div class="cr-voz">🔔 «${esc(C.voz)}»</div>` : ''}
    <div class="cr-ctrl"><button class="btn" id="crPausa">${C.pausa ? '▶ Seguir' : '⏸ Pausa'}</button><button class="btn cr-fin" id="crFin"><i></i><span>■ Mantén para terminar</span></button></div></div>`;
}
/* El entrenamiento que se guarda: el WOD de intervalos con el resultado de cada uno */
function crIvAW(C, w){
  const P = C.iv.plan, F = C.iv.seg.filter(x=>x.f==='f'), t = P.k==='noruego' ? POPULARES.find(x=>x.titulo==='Noruego 4×4' && x.estilo==='intervalos') : null;
  w.modo = 'multi'; w.uno = null; w.usaIn = w.usaOut = false;
  if(P.med==='tiempo'){ w.estilo = 'intervalos'; w.params = paramsDe('intervalos', {rondas:String(P.reps), trabajo:String(P.v), descanso:String(P.pausa)});
    w.secc = t ? {in:clon(t.in || []), main:clon(t.main || []), out:clon(t.out || [])} : {in:[], main:[Mv('carrera')], out:[]}; w.res = {pr:F.map(x=>String(x.m1 - x.m0))}; }
  else { w.estilo = 'cada_ronda'; w.params = paramsDe('cada_ronda', {rondas:String(P.reps)});
    w.secc = {in:[], main:[Mv('carrera', {dist:String(P.v), distU:'m'})].concat(P.pausa ? [{descanso:true, tiempo:PSF.verTiempo(P.pausa)}] : []), out:[]}; w.res = {ts:F.map(x=>PSF.verTiempo(x.b - x.a))}; }
}
/* Metros recorridos al segundo «t» en movimiento, de la ruta guardada [lat, lon, seg, m] */
function crMEn(pts, t){
  if(!pts.length) return 0; if(t <= pts[0][2]) return pts[0][3]; const u = pts[pts.length - 1]; if(t >= u[2]) return u[3];
  let a = 0, b = pts.length - 1; while(b - a > 1){ const c = (a + b) >> 1; if(pts[c][2] <= t) a = c; else b = c; }
  const A = pts[a], B = pts[b]; return B[2]===A[2] ? B[3] : A[3] + (B[3] - A[3]) * (t - A[2]) / (B[2] - A[2]);
}
/* Busca los N tramos más rápidos de «tr» segundos, separados por al menos media pausa */
function crIvDetectar(pts, n, tr, pausa){
  const T = pts.length ? pts[pts.length - 1][2] : 0; if(!n || !tr || T < n * tr) return null;
  const cand = []; for(let t = 0; t + tr <= T; t += 5) cand.push([t, crMEn(pts, t + tr) - crMEn(pts, t)]);
  cand.sort((x, y)=>y[1] - x[1]); const elegidos = [], sep = tr + pausa * 0.5;
  for(const c of cand){ if(elegidos.length >= n) break; if(elegidos.every(e=>Math.abs(e[0] - c[0]) >= sep)) elegidos.push(c); }
  if(elegidos.length < n) return null;
  elegidos.sort((x, y)=>x[0] - y[0]);
  const prom = T / (pts[pts.length - 1][3] || 1), rF = elegidos.reduce((a, e)=>a + tr / e[1], 0) / n;
  if(!(rF < prom * 0.97)) return null;   // no se distinguen de lo demás
  const seg = [], tramo = (f, k, a, b)=>{ if(b - a >= 5) seg.push({f, n:k, a:Math.round(a), b:Math.round(b), m0:Math.round(crMEn(pts, a)), m1:Math.round(crMEn(pts, b))}); };
  tramo('cal', 1, 0, elegidos[0][0]);
  elegidos.forEach((e, i)=>{ tramo('f', i + 1, e[0], e[0] + tr); if(i < n - 1) tramo('p', i + 1, e[0] + tr, elegidos[i + 1][0]); });
  tramo('s', n, elegidos[n - 1][0] + tr, T);
  return seg;
}
function crIvDeSesion(s){
  const R = s && s.ruta, pts = R && R.pts || []; if(pts.length < 3) return null;
  if(R.iv && R.iv.seg && R.iv.seg.some(x=>x.f==='f')) return {seg:R.iv.seg, plan:R.iv.plan, real:true};
  const w = s.w; if(!w || w.modo==='uno' || w.estilo!=='intervalos' || !w.params) return null;
  const n = ent(w.params.rondas), tr = num(w.params.trabajo), pausa = num(w.params.descanso) || 0; if(!n || n > 30 || !tr) return null;
  const seg = crIvDetectar(pts, n, tr, pausa); return seg ? {seg, plan:{reps:n, med:'tiempo', v:tr, pausa}, real:false} : null;
}
/* Ritmo minuto a minuto (más alto = más rápido; los fuertes con el color principal) + cada intervalo y pausa */
function crHtmlIvBloque(X, pts, conCifras){
  const F = X.seg.filter(x=>x.f==='f'); if(!F.length || !pts || pts.length < 2) return '';
  const T = pts[pts.length - 1][2], M = pts[pts.length - 1][3], N = Math.max(1, Math.ceil(T / 60));
  const mins = Array.from({length:N}, (_, i)=>{ const a = i * 60, b = Math.min(T, a + 60), m = crMEn(pts, b) - crMEn(pts, a), dur = b - a;
    const fu = F.some(x=>Math.min(b, x.b) - Math.max(a, x.a) >= dur / 2); return {v:dur > 0 ? m / dur : 0, fu}; });
  const mx = Math.max(...mins.map(x=>x.v), 0.1), rs = F.map(crIvRitmo), ok = rs.filter(Boolean), pr = ok.length ? ok.reduce((a, b)=>a + b, 0) / ok.length : null;
  const mejor = ok.length ? Math.min(...ok) : null, peor = ok.length ? Math.max(...ok) : null, dif = ok.length > 1 ? Math.round(peor - mejor) : 0;
  const frase = ok.length < 2 ? '' : dif <= 10 ? `✓ Parejo: entre el mejor y el peor hay solo ${dif} s/km. 👉 La próxima, intenta todos a ${crT(mejor)} /km.`
    : rs[rs.length - 1]===peor ? `El último fue el más lento (${dif} s/km más que el mejor). 👉 La próxima, parte el 1.º un poco más suave.` : `Entre el mejor y el peor hay ${dif} s/km. 👉 Busca ir más parejo.`;
  const durTxt = x=>X.plan && X.plan.med==='dist' ? crT(x.b - x.a) : crT(x.b - x.a);
  return `<div class="cr-ivr">
    ${conCifras ? `<div class="cr-g3"><div><b class="num">${crKm(M)}</b><small>km</small></div><div><b class="num">${crT(T)}</b><small>tiempo</small></div><div><b class="num">${crT(pr)}</b><small>ritmo fuerte</small></div></div>` : ''}
    <div class="etiqueta cr-et">Ritmo minuto a minuto</div>
    <div class="cr-ivg" role="img" aria-label="Ritmo de cada minuto; los intervalos fuertes destacados">${mins.map(x=>`<i class="${x.fu ? 'fu' : ''}" style="height:${Math.round(8 + x.v / mx * 92)}%"></i>`).join('')}</div>
    <div class="cr-ley cr-ley-iv"><span><b class="cr-ivc fu">■</b> fuerte</span><span><b class="cr-ivc">■</b> calentar, pausas y soltar</span></div><p class="suave chico">Más alto = más rápido.</p>
    <div class="etiqueta cr-et">Tu salida completa · ${F.length} intervalos</div>
    <table class="cr-ivt">${X.seg.filter(x=>x.b - x.a >= 5).map(x=>x.f==='f'
      ? `<tr><td class="n">${x.n}</td><td>${durTxt(x)} · ${crKm(x.m1 - x.m0)} km</td><td class="r num">${crT(crIvRitmo(x))} /km</td></tr>`
      : x.f==='p' ? `<tr class="p"><td></td><td>pausa ${crT(x.b - x.a)}</td><td class="r num">${crIvRitmo(x) ? crT(crIvRitmo(x)) + ' /km' : '—'}</td></tr>`
      : `<tr class="cs"><td colspan="2">${x.f==='cal' ? 'Calentar' : 'Soltar'} · ${crT(x.b - x.a)} · ${crKm(x.m1 - x.m0)} km</td><td class="r num">${crIvRitmo(x) ? crT(crIvRitmo(x)) + ' /km' : '—'}</td></tr>`).join('')}
      <tr class="tot"><td colspan="2">Total · ${crT(T)} · ${crKm(M)} km</td><td class="r num">${crT(M > 0 ? T / M * 1000 : null)} /km</td></tr></table>
    ${frase ? `<div class="cr-ivfrase">${frase}</div>` : ''}
    ${X.real ? '' : `<p class="suave chico">La app encontró sola en tu GPS tus ${F.length} tramos más rápidos de ${crT(X.plan.v)}.</p>`}</div>`;
}

/* ---------- Pantalla en carrera con 2 páginas: Datos y Mapa (2-dic-2026, maqueta aprobada: propuestas/correr_mejoras_maqueta.png) ----------
   Se pasa deslizando el dedo o tocando los puntos (pref crPag). El mapa en vivo es una foto del mapa (Apple en el iPhone, OpenStreetMap en la web)
   que se rehace cada 20 s o 80 m mientras esa página está a la vista, con tu punto azul. El pulso sale de Apple Salud si un reloj lo anota. */
let crMapaVivoUrl = null, crMapaVivoEn = {t:0, m:-999, n:0}, crMapaVivoHaciendo = false, crPulsoEn = 0;
const crPag = ()=>pref('crPag')==='1' ? 1 : 0;
function crHtmlCorre2(){
  const C = CR, T = CR_TIPOS[C.tipo], M = C.mn, seg = crTMov(), r = crRitmoAhora(), z = C.plus && M.ritmo ? crZona(r, M.ritmo) : 1, pg = crPag();
  const prom = C.m >= 50 ? seg / C.m * 1000 : null, k = C.kms, ult = k.length ? k[k.length - 1] - (k[k.length - 2] || 0) : null;
  const llegada = M.dist && prom && C.m < M.dist ? seg + (M.dist - C.m) / 1000 * prom : null, df = crDifFan(C);
  const barra = pct=>`<div class="cr-pb"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
  const fanPct = C.fan && M.dist ? crMFan(C.fan, seg) / M.dist * 100 : null;
  const celda = (v, n)=>`<div><b class="num">${v}</b><span>${n}</span></div>`;
  const celdas = [celda(crT(seg) + (M.tiempo && !M.dist ? ' / ' + crT(M.tiempo) : ''), 'TIEMPO'), celda(crT(prom), 'RITMO MEDIO'),
    df!=null ? celda(crT(r), 'RITMO AHORA') : celda(ult!=null ? crT(ult) : '--:--', 'ÚLTIMO KM'),
    celda(crKm(C.m - k.length * 1000), 'KM ' + (k.length + 1) + ' · VA EN'),
    llegada ? celda(crT(llegada), 'LLEGAS') : celda('+' + Math.round(C.subida) + ' m', 'SUBIDA'),
    C.fc ? celda(C.fc, 'PULSO') : M.kcal && C.plus ? celda(crKcal(C.m, seg) + ' / ' + M.kcal, 'CALORÍAS') : llegada ? celda('+' + Math.round(C.subida) + ' m', 'SUBIDA') : celda(String(C.kms.length), 'KM HECHOS')];
  const grande = df!=null
    ? `<div class="cr-et-r">${C.pausa ? 'EN PAUSA' : C.auto ? 'PAUSA AUTOMÁTICA' : 'CONTRA TU MEJOR VEZ'}</div><div class="cr-grande num ${df <= 0 ? 'cr-adel' : 'cr-atras'}" id="crRitmo">${C.pausa || C.auto ? '⏸' : (df <= 0 ? '−' : '+') + crT(Math.abs(Math.round(df)))}</div><div class="cr-sub">${Math.abs(df) < 3 ? 'igual que tu mejor vez' : 'vas ' + crDecirT(Math.abs(Math.round(df))).replace(' segundos', ' s') + (df < 0 ? ' adelante' : ' atrás')}</div>`
    : `<div class="cr-et-r">${C.pausa ? 'EN PAUSA' : C.auto ? 'PAUSA AUTOMÁTICA' : 'RITMO AHORA'}</div><div class="cr-grande num cr-zz${z}" id="crRitmo">${C.pausa || C.auto ? '⏸' : crT(r)}</div><div class="cr-sub">min/km${M.ritmo && C.plus ? ' · meta ' + crT(M.ritmo[0]) + '–' + crT(M.ritmo[1]) : ''}</div>`;
  const pDatos = `${grande}
    <div class="cr-fila"><div class="entre"><span>🗺 Distancia</span><b class="num">${crKm(C.m)}${M.dist ? ' / ' + crKm1(M.dist) : ''} km</b></div>${M.dist ? `<div class="cr-pb cr-pbf"><i style="width:${Math.max(0, Math.min(100, C.m / M.dist * 100))}%"></i>${fanPct!=null ? `<em style="left:${Math.max(0, Math.min(100, fanPct))}%"></em>` : ''}</div>${fanPct!=null ? '<div class="suave chico"><span class="cr-fanm">▍</span> tu mejor vez iba aquí</div>' : ''}` : ''}</div>
    <div class="cr-g6">${celdas.join('')}</div>`;
  /* 4-dic-2026 (maqueta aprobada: propuestas/correr_horizontal2_maqueta.png y correr_vertical2_maqueta.png): la página del mapa con 6 datos y «Agrandar» encima del mapa */
  const pMapa = `<div class="cr-mapa cr-mapa-vivo">${crMapaVivoUrl ? `<img src="${crMapaVivoUrl}" alt="Tu ruta hasta ahora">` : `<div class="cr-mapa-esp">${C.pts.length > 1 ? 'Dibujando el mapa…' : 'El mapa aparece al empezar a moverte'}</div>`}</div>
    ${crMapaVivoUrl ? '<button class="cr-mg-chip" data-mgrande="" aria-label="Agrandar el mapa">⤢ Agrandar</button>' : ''}
    <div class="cr-g6 cr-g2">${celda(C.pausa || C.auto ? '⏸' : crT(r), 'RITMO AHORA')}${celda(crKm(C.m) + ' km', M.dist ? 'DE ' + crKm1(M.dist) : 'DISTANCIA')}${celdas[0]}${celdas[1]}${celdas[2]}${celdas[4]}</div>`;
  return `<div class="cr-vivo"><div class="cr-barra"><span>${C.rid ? '🔁' : T.ic} ${esc(C.titulo.toUpperCase())}</span><span>📍 GPS ${esc(C.gps || '')}</span></div>
    <div class="cr-pags" id="crPags">${pg ? pMapa : pDatos}</div>
    <div class="cr-puntos"><button data-pag="0" class="${pg ? '' : 'on'}" aria-label="Datos"></button><button data-pag="1" class="${pg ? 'on' : ''}" aria-label="Mapa"></button></div>
    ${C.auto ? '<div class="cr-aviso-p">⏸ Te detuviste: pausa automática. Sigue sola cuando vuelvas a correr.</div>' : C.voz ? `<div class="cr-voz">🔔 «${esc(C.voz)}»</div>` : ''}
    <div class="cr-ctrl"><button class="btn" id="crPausa">${C.pausa ? '▶ Seguir' : '⏸ Pausa'}</button><button class="btn cr-fin" id="crFin"><i></i><span>■ Mantén para terminar</span></button></div></div>`;
}
function crIrPag(n){ pref('crPag', String(n)); if(n===1) crMapaVivo(true); crPintarVivo(); }
function crEnlazarPags(){
  $$('[data-pag]').forEach(b=>b.onclick = ()=>crIrPag(+b.dataset.pag));
  const z = $('#crPags'); if(!z) return; let x0 = null, y0 = null;
  z.onpointerdown = e=>{ x0 = e.clientX; y0 = e.clientY; };
  z.onpointerup = e=>{ if(x0==null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if(Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) crIrPag(dx < 0 ? 1 : 0); };
  if(crPag()===1) crMapaVivo(false);
  crPulsoVivo();
}
/* foto del mapa en vivo (solo con la página del mapa a la vista y la pantalla encendida) */
async function crMapaVivo(forzar){
  const C = CR; if(!C || C.fase!=='corre' || crPag()!==1 || document.visibilityState==='hidden' || crMapaVivoHaciendo) return;
  const ah = Date.now(); if(!forzar && ah - crMapaVivoEn.t < 20000 && C.m - crMapaVivoEn.m < 80) return;
  const pts = crRutaGuardar(C); if(pts.length < 2) return;
  crMapaVivoHaciendo = true; crMapaVivoEn = {t:ah, m:C.m};
  try{ const b = await crMapaBlob(pts, crColores(pts, C.mn, C.plus), 340, 360, [20, 20, 20, 20], true);
    if(b && CR===C){ const u = URL.createObjectURL(b); if(crMapaVivoUrl) URL.revokeObjectURL(crMapaVivoUrl); crMapaVivoUrl = u; crPintarVivo(); } }catch(e){}
  crMapaVivoHaciendo = false;
}
/* pulso de los últimos 2 minutos desde Apple Salud (si un reloj lo anota), cada 30 s */
async function crPulsoVivo(){
  const C = CR, N = crNat(); if(!C || C.fase!=='corre' || !N || !N.NSCESalud || typeof saludActiva!=='function' || !saludActiva()) return;
  const ah = Date.now(); if(ah - crPulsoEn < 30000) return; crPulsoEn = ah;
  try{ const r = await N.NSCESalud.pulso({desde:ah - 120000, hasta:ah}); if(CR===C && r && r.prom) C.fc = Math.round(r.prom); }catch(e){}
}

/* ---------- Rutas guardadas (2-dic-2026, maqueta aprobada): repetir tu circuito y compararte con tu mejor vez. Plus ----------
   S.rutas = [{id, n, pts:[[lat, lon]] (60 puntos), m, ini:[lat, lon], creado}]; cada entrenamiento de esa ruta lleva s.ruta.rid.
   Se reconoce sola (misma partida ±200 m, distancia ±10 % y misma forma: 40 puntos a menos de 150 m en promedio).
   Al correrla: «contra tu mejor vez» (C.fan: [seg, m] de la mejor) en la pantalla y por voz en cada km. Solo en el teléfono y el respaldo; los amigos no la ven. */
const crRutaPorId = id=>(S.rutas || []).find(r=>r.id===id) || null;
function crMuestras(pts, n){
  const M = pts.length ? pts[pts.length - 1][3] || 0 : 0; if(pts.length < 2 || !M) return [];
  const out = []; let j = 0;
  for(let i = 0; i < n; i++){ const m = M * i / (n - 1); while(j < pts.length - 2 && pts[j + 1][3] < m) j++;
    const A = pts[j], B = pts[j + 1], f = B[3] > A[3] ? Math.min(1, Math.max(0, (m - A[3]) / (B[3] - A[3]))) : 0;
    out.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); }
  return out;
}
function crRutaDe(pts, m){
  if(!pts || pts.length < 3) return null;
  const a = crMuestras(pts, 40);
  return (S.rutas || []).find(r=>{ if(!r.m || Math.abs(m - r.m) / r.m > 0.1) return false;
    if(distGPS({lat:pts[0][0], lon:pts[0][1]}, {lat:r.ini[0], lon:r.ini[1]}) > 200) return false;
    const b = crMuestras(r.pts.map((p, i)=>[p[0], p[1], 0, r.m * i / (r.pts.length - 1)]), 40);
    const d = a.reduce((t, p, i)=>t + distGPS({lat:p[0], lon:p[1]}, {lat:b[i][0], lon:b[i][1]}), 0) / a.length;
    return d < 150; }) || null;
}
const crTotRuta = s=>{ const P = s.ruta.pts, u = P[P.length - 1]; return u ? {seg:u[2], m:u[3]} : {seg:0, m:0}; };
function crVecesRuta(rid){
  const r = crRutaPorId(rid); if(!r) return [];
  return S.sesiones.filter(s=>s.ruta && s.ruta.rid===rid && (s.ruta.pts || []).length > 1).map(s=>Object.assign({s}, crTotRuta(s)))
    .filter(v=>v.m >= r.m * 0.97).sort((a, b)=>a.s.fecha < b.s.fecha ? 1 : a.s.fecha > b.s.fecha ? -1 : (b.s.creado || 0) - (a.s.creado || 0));
}
function crMejorRuta(rid, sinId){ const V = crVecesRuta(rid).filter(v=>v.s.id!==sinId); return V.length ? V.reduce((a, b)=>b.seg < a.seg ? b : a) : null; }
function crPonerRuta(C, rid){
  const r = crRutaPorId(rid); if(!r) return; C.rid = rid; C.titulo = r.n;
  const b = crMejorRuta(rid); if(b) C.fan = {sm:b.s.ruta.pts.map(p=>[p[2], p[3]]), seg:b.seg, fecha:b.s.fecha};
}
/* tiempo de la mejor vez al llegar a «m» metros, y metros de la mejor vez a los «seg» segundos */
function crTFan(F, m){ const P = F.sm; if(!P.length || m > P[P.length - 1][1]) return null; let a = 0, b = P.length - 1; while(b - a > 1){ const c = (a + b) >> 1; if(P[c][1] <= m) a = c; else b = c; } const A = P[a], B = P[b]; return B[1]===A[1] ? A[0] : A[0] + (B[0] - A[0]) * (m - A[1]) / (B[1] - A[1]); }
function crMFan(F, seg){ const P = F.sm; if(!P.length) return 0; if(seg >= P[P.length - 1][0]) return P[P.length - 1][1]; let a = 0, b = P.length - 1; while(b - a > 1){ const c = (a + b) >> 1; if(P[c][0] <= seg) a = c; else b = c; } const A = P[a], B = P[b]; return B[0]===A[0] ? A[1] : A[1] + (B[1] - A[1]) * (seg - A[0]) / (B[0] - A[0]); }
/* + atrás / − adelante (segundos) */
function crDifFan(C, segAhora){ if(!C || !C.fan || C.m < 100) return null; const t = crTFan(C.fan, C.m); if(t==null) return null; return (segAhora!=null ? segAhora : crTMov()) - t; }
function crHtmlRepetir(c){
  const L = (S.rutas || []).slice().sort((a, b)=>(b.creado || 0) - (a.creado || 0)); if(!L.length) return '';
  return `<div class="etiqueta cr-et">🔁 Repetir una ruta</div><div class="cr-rutas">${L.map(r=>{ const V = crVecesRuta(r.id), b = V.length ? V.reduce((a, x)=>x.seg < a.seg ? x : a) : null;
    return `<button data-crrid="${r.id}" class="${c.rid===r.id ? 'activa' : ''}"><span><b>${esc(r.n)}</b><small>${crKm1(r.m)} km · ${V.length} ${V.length===1 ? 'vez' : 'veces'}${b ? ' · mejor ' + crT(b.seg) : ''}</small></span>${crSvgRuta(r, 38)}</button>`; }).join('')}
    ${c.rid ? '<button data-crrid="" class="cr-rutas-no">✕ Correr sin ruta</button>' : ''}</div>`;
}
function crSvgRuta(r, z){
  const P = r.pts, kx = Math.cos(P[0][0] * Math.PI / 180), xs = P.map(p=>p[1] * kx), ys = P.map(p=>-p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const k = (z - 6) / Math.max(1e-9, x1 - x0, y1 - y0), ox = (z - (x1 - x0) * k) / 2, oy = (z - (y1 - y0) * k) / 2;
  return `<svg width="${z}" height="${z}" viewBox="0 0 ${z} ${z}" aria-hidden="true"><polyline points="${xs.map((x, i)=>(ox + (x - x0) * k).toFixed(1) + ',' + (oy + (ys[i] - y0) * k).toFixed(1)).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const crFechaC = f=>verFecha(f).replace(/^\S+ /, '');
function crHtmlRutaFin(C, R){
  const r = crRutaPorId(C.rid); if(!r) return '';
  const n = crVecesRuta(r.id).length + 1, b = crMejorRuta(r.id), full = R.m >= r.m * 0.97;
  let t;
  if(!full) t = `<div class="cr-rfin"><b>🔁 ${esc(r.n)}</b><small>No completaste la ruta (${crKm(R.m)} de ${crKm1(r.m)} km): no se compara.</small></div>`;
  else if(!b) t = `<div class="cr-rfin"><b>🔁 ${esc(r.n)} · primera vez</b><small>La próxima corres contra este tiempo: ${crT(R.seg)}.</small></div>`;
  else if(R.seg < b.seg) t = `<div class="cr-rfin ok"><b>🏆 ¡Tu mejor vez! ${crT(R.seg)}</b><small>${crDecirT(Math.round(b.seg - R.seg))} menos que el ${crFechaC(b.s.fecha)} · ${n}.ª vez en ${esc(r.n)}</small></div>`;
  else t = `<div class="cr-rfin"><b>🔁 ${esc(r.n)} · ${crT(R.seg)}</b><small>+${crT(Math.round(R.seg - b.seg))} sobre tu mejor vez (${crT(b.seg)}, ${crFechaC(b.s.fecha)}) · ${n}.ª vez</small></div>`;
  return t;
}
/* en el detalle: «⭐ Guardar esta ruta» o la tarjeta de su ruta */
function crHtmlRutaSes(s){
  const R = s.ruta; if(!R || (R.pts || []).length < 3 || R.iv) return '';
  const r = R.rid && crRutaPorId(R.rid);
  if(r){ const V = crVecesRuta(r.id), b = V.length ? V.reduce((a, x)=>x.seg < a.seg ? x : a) : null, i = V.findIndex(v=>v.s.id===s.id), esM = b && b.s.id===s.id;
    return `<button class="cr-rses" data-rver="${r.id}"><span><b>🔁 ${esc(r.n)}</b><small>${i >= 0 ? (V.length - i) + '.ª vez · ' : ''}${esM ? '🏆 tu mejor vez' : b ? 'mejor ' + crT(b.seg) : ''}</small></span>${crSvgRuta(r, 34)}<em>›</em></button>`; }
  return `<button class="btn ancho cr-rguardar" data-rguardar="${s.id}">⭐ Guardar esta ruta</button>`;
}
function crGuardarRuta(sid){
  const s = S.sesiones.find(x=>x.id===sid); if(!s || !s.ruta) return;
  dialogo(`<div class="cab"><h2>⭐ Guardar esta ruta</h2><button class="btn chico-btn" data-cerrar>✕</button></div>
    <p class="suave">Ponle nombre para repetirla y compararte con tu mejor vez.</p><label>Nombre</label><input id="crRn" maxlength="40" placeholder="Ej.: Circuito del parque" value="">
    <div class="btns"><button class="btn prim ancho" id="crRok">Guardar</button></div>`, d=>{ setTimeout(()=>{ try{ $('#crRn', d).focus(); }catch(e){} }, 200);
    $('#crRok', d).onclick = ()=>{ const n = $('#crRn', d).value.trim(); if(!n) return aviso('Escribe un nombre');
      const P = s.ruta.pts, tot = crTotRuta(s), r = {id:'r' + uid(), n, pts:crMuestras(P, 60).map(p=>[+p[0].toFixed(6), +p[1].toFixed(6)]), m:tot.m, ini:[P[0][0], P[0][1]], creado:Date.now()};
      (S.rutas = S.rutas || []).push(r); s.ruta.rid = r.id;
      let otras = 0; S.sesiones.forEach(x=>{ if(x!==s && x.ruta && !x.ruta.rid && !x.ruta.iv && (x.ruta.pts || []).length > 2 && crRutaDe(x.ruta.pts, crTotRuta(x).m)===r){ x.ruta.rid = r.id; otras++; } });
      guardar(); d.close(); aviso('⭐ Ruta guardada' + (otras ? ' · encontré ' + otras + ' ' + (otras===1 ? 'vez anterior' : 'veces anteriores') : ''));
      if(typeof verSesion==='function') verSesion(s); }; });
}
function crVerRuta(rid){
  const r = crRutaPorId(rid); if(!r) return; const V = crVecesRuta(rid), b = V.length ? V.reduce((a, x)=>x.seg < a.seg ? x : a) : null;
  dialogo(`<div class="cab"><h2>🔁 ${esc(r.n)}</h2><button class="btn chico-btn" data-cerrar>✕</button></div>
    <div class="entre"><span class="suave">${crKm1(r.m)} km · ${V.length} ${V.length===1 ? 'vez' : 'veces'}${b ? ' · mejor ' + crT(b.seg) : ''}</span><span class="cr-rsvg">${crSvgRuta(r, 52)}</span></div>
    <div class="etiqueta cr-et">Tus veces</div>
    <div class="cr-veces">${V.length ? V.map(v=>`<button data-rses="${v.s.id}" class="${b && v.s.id===b.s.id ? 'mejor' : ''}"><span>${esc(verFecha(v.s.fecha))}</span><b class="num">${crT(v.seg)}${b && v.s.id===b.s.id ? ' 🏆' : ''}</b></button>`).join('') : '<p class="suave chico">Aún ninguna completa.</p>'}</div>
    <div class="btns"><button class="btn prim ancho" id="crRrep">▶ Repetirla ahora</button></div>
    <div class="acciones"><button class="link" id="crRnom">✎ Cambiar nombre</button><button class="link cr-rojo" id="crRqui">Quitar ruta</button></div>`, d=>{
    $$('[data-rses]', d).forEach(x=>x.onclick = ()=>{ const s = S.sesiones.find(y=>y.id===x.dataset.rses); d.close(); if(s) verSesion(s); });
    $('#crRrep', d).onclick = ()=>{ d.close(); abrirCorrer(null, rid); };
    $('#crRnom', d).onclick = ()=>{ const n = prompt('Nuevo nombre', r.n); if(n && n.trim()){ r.n = n.trim().slice(0, 40); guardar(); d.close(); crVerRuta(rid); } };
    $('#crRqui', d).onclick = ()=>confirmar('¿Quitar la ruta «' + r.n + '»? Tus entrenamientos quedan igual.', ()=>{ S.rutas = (S.rutas || []).filter(x=>x.id!==rid); S.sesiones.forEach(s=>{ if(s.ruta && s.ruta.rid===rid) delete s.ruta.rid; }); const c = crCfg(); if(c.rid===rid){ c.rid = null; crGuardarCfg(c); } guardar(); aviso('Ruta quitada'); }, 'Quitar'); });
}
if(typeof document!=='undefined') document.addEventListener('click', e=>{
  const g = e.target.closest && e.target.closest('[data-rguardar]'); if(g){ e.preventDefault(); crGuardarRuta(g.dataset.rguardar); return; }
  const v = e.target.closest && e.target.closest('[data-rver]'); if(v){ e.preventDefault(); crVerRuta(v.dataset.rver); return; }
  const m = e.target.closest && e.target.closest('[data-mgrande]'); if(m){ e.preventDefault(); crMapaGrande(m.dataset.mgrande || null); }
});

/* ---------- Satélite y mapa a pantalla completa (2-dic-2026, maquetas aprobadas: propuestas/correr_satelite_maqueta.png y correr_mapa_grande_maqueta.png; Plus) ----------
   pref crVista: 'mapa' | 'satelite' | 'hibrido' (satélite + calles). Solo en la app del iPhone (Apple Maps); en la web siempre el mapa (OpenStreetMap no tiene satélite).
   Se usa en la foto «Ruta en el mapa», en el mapa en vivo y al abrir el mapa grande (ahí también se cambia y queda guardada). */
const crHaySatelite = ()=>{ const N = crNat(); return !!(N && N.NSCECorrer); };
const crVista = ()=>esPlus() && crHaySatelite() && ['satelite', 'hibrido'].includes(pref('crVista')) ? pref('crVista') : 'mapa';
/* el mapa grande: de un entrenamiento guardado (sid) o de la actividad en curso (sin sid) */
async function crMapaGrande(sid){
  if(!esPlus()) return pantallaPlus('gps');
  let pts, cols, titulo, datos;
  if(sid){ const s = S.sesiones.find(x=>x.id===sid); if(!s || !s.ruta || (s.ruta.pts || []).length < 2) return; const R = s.ruta, u = R.pts[R.pts.length - 1];
    pts = R.pts; cols = crColores(pts, R.mn, R.plus); titulo = (typeof tituloRuta==='function' ? tituloRuta(s) : CR_TIPOS[R.tipo || 'trote'].n) + ' · ' + crKm(u[3]) + ' km';
    datos = [[crKm(u[3]), 'km'], [crT(u[2]), 'tiempo'], [u[3] >= 50 ? crT(u[2] / u[3] * 1000) : '--:--', 'min/km']]; }
  else { const C = CR; if(!C) return; pts = crRutaGuardar(C); if(pts.length < 2) return aviso('El mapa aparece al empezar a moverte'); cols = crColores(pts, C.mn, C.plus);
    const seg = crTMov(); titulo = C.titulo + ' · ' + crKm(C.m) + ' km'; datos = [[crKm(C.m), 'km'], [crT(seg), 'tiempo'], [C.m >= 50 ? crT(seg / C.m * 1000) : '--:--', 'min/km']]; }
  const N = crNat();
  if(N && N.NSCECorrer && N.NSCECorrer.abrirMapa){
    try{ const r = await N.NSCECorrer.abrirMapa({puntos:pts.map((p, i)=>[p[0], p[1], cols[i]]), colores:CR_COL, tipo:crVista(), titulo, datos, leyenda:true});
      if(r && r.tipo && r.tipo!==crVista()){ pref('crVista', r.tipo); crMapaVivoEn = {t:0, m:-999}; if(typeof mapasCompartir!=='undefined') mapasCompartir.clear(); } }catch(e){ aviso('No se pudo abrir el mapa'); }
    return; }
  crMapaGrandeWeb(pts, cols, titulo, datos);
}
/* En la web: mapa de OpenStreetMap que se agranda y se mueve (Leaflet 1.9.4, BSD-2, se descarga la primera vez de cdn.jsdelivr.net) */
let crLeaflet = null;
function crCargarLeaflet(){
  if(window.L) return Promise.resolve(window.L); if(crLeaflet) return crLeaflet;
  crLeaflet = new Promise((ok, mal)=>{ const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(c);
    const j = document.createElement('script'); j.src = 'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js'; j.onload = ()=>ok(window.L); j.onerror = ()=>{ crLeaflet = null; mal(); }; document.head.appendChild(j); });
  return crLeaflet;
}
function crMapaGrandeWeb(pts, cols, titulo, datos){
  const viejo = $('#crMg'); if(viejo) viejo.remove();
  // un <dialog> propio (showModal): así queda encima del detalle, que también es un <dialog>
  document.body.insertAdjacentHTML('beforeend', `<dialog id="crMg" class="cr-mg" aria-label="Mapa grande"><div id="crMgMapa" class="cr-mg-mapa"><p class="cr-mg-esp">Cargando el mapa…</p></div>
    <div class="cr-mg-arriba"><button id="crMgX" aria-label="Cerrar el mapa">✕</button><b>${esc(titulo)}</b></div>
    <div class="cr-mg-abajo"><div class="cr-mg-datos">${datos.map(([v, k])=>`<div><b class="num">${esc(v)}</b><span>${esc(k.toUpperCase())}</span></div>`).join('')}</div>
      <div class="cr-ley"><span><b style="color:${CR_COL[0]}">●</b> más rápido</span><span><b style="color:${CR_COL[1]}">●</b> tu promedio</span><span><b style="color:${CR_COL[2]}">●</b> más lento</span></div></div></dialog>`);
  const dl = $('#crMg'); dl.addEventListener('close', ()=>dl.remove()); dl.showModal();
  $('#crMgX').onclick = ()=>dl.close();
  crCargarLeaflet().then(L=>{ const caja = $('#crMgMapa'); if(!caja) return; caja.innerHTML = '';
    const m = L.map(caja, {zoomControl:false, attributionControl:true}); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap'}).addTo(m);
    const ll = pts.map(p=>[p[0], p[1]]); L.polyline(ll, {color:'#0e1014', weight:9, opacity:0.55}).addTo(m);
    for(let i = 1; i < ll.length; i++) L.polyline([ll[i - 1], ll[i]], {color:CR_COL[cols[i]] || CR_COL[1], weight:5.5, opacity:1, lineCap:'round'}).addTo(m);
    L.circleMarker(ll[0], {radius:7, color:'#0e1014', weight:3, fillColor:'#fff', fillOpacity:1}).addTo(m);
    m.fitBounds(L.latLngBounds(ll), {paddingTopLeft:[30, 90], paddingBottomRight:[30, 150]});
  }).catch(()=>{ const caja = $('#crMgMapa'); if(caja) caja.innerHTML = '<p class="cr-mg-esp">Sin internet: el mapa grande necesita conexión.</p>'; });
}

/* 4-dic-2026: salidas de «Correr» que, al editarlas, quedaron sin el tiempo del GPS (la del usuario: «Carrera con tenida de combate» 8 km): se repone una vez al abrir */
function crRepararTiempos(){
  let n = 0;
  (S.sesiones || []).forEach(s=>{ const R = s.ruta, U = s.w && s.w.uno; if(!R || !U || (R.pts || []).length < 2 || PSF.leerTiempo(U.tiempo)) return;
    if((U.c || (movDe(U.mov) || {}).c)!=='dist') return;
    const u = R.pts[R.pts.length - 1]; U.tiempo = PSF.verTiempo(Math.round(u[2])); if(!(num(U.dist) > 0)){ U.dist = crKm(u[3]); U.distU = 'km'; }
    const w = clon(s.w); w.id = s.id; w.fecha = s.fecha; w.titulo = s.titulo; const W0 = W; let t; W = w; try{ t = aSesion(w); }catch(e){ t = null; } finally{ W = W0; }
    if(t){ ['valor', 'txt', 'u', 'recs', 'desc', 'metodo'].forEach(k=>{ if(t[k]!==undefined) s[k] = t[k]; }); n++; } });
  if(n) guardar();
  return n;
}

/* Lo ya guardado se pone al día al abrir (4-dic-2026): la meta de ritmo con la regla nueva y la carga en la unidad del perfil (antes «22 lb» y «10 kg» juntos) */
function crRepararGuardadas(){
  let n = 0;
  (S.sesiones || []).forEach(s=>{
    const R = s.ruta; if(R && R.mn && R.mn.ritmo && (R.kms || []).length && R.res && R.res.ritmo){ const k = R.kms, par = k.map((v, i)=>v - (k[i - 1] || 0)), nv = crResRitmo(par, R.mn.ritmo, null);
      if(nv[1]!==R.res.ritmo[1]){ R.res.ritmo = nv; n++; } }
    const U = s.w && s.w.uno; if(U && U.peso && s.txt && (U.c || (movDe(U.mov) || {}).c)==='dist' && typeof verPeso==='function'){
      const t = s.txt.replace(/ · [\d.,]+ (kg|lb|pood)(?: \([^)]*\))?$/, ' · ' + verPeso(U.peso, U.pesoU || 'kg', U.mov)); if(t!==s.txt){ s.txt = t; n++; } } });
  /* 4-dic-2026, pedido del usuario: «Carrera con tenida de combate» pasa a llamarse «Carrera con equipo de combate» (sesiones y favoritos ya guardados) */
  const viejo = /carrera con tenida de combate/gi, nuevo = 'Carrera con equipo de combate', cambiar = o=>{ const j = JSON.stringify(o); return /carrera con tenida de combate/i.test(j) ? JSON.parse(j.replace(viejo, nuevo)) : null; };
  (S.sesiones || []).forEach(s=>{ const c = cambiar(s); if(c){ Object.assign(s, c); n++; } });
  if(Array.isArray(S.favoritos)) S.favoritos.forEach(f=>{ const c = cambiar(f); if(c){ Object.assign(f, c); n++; } });
  if(n) guardar();
  return n;
}
/* c · Mientras corres no salen avisos encima de los botones (p. ej. «Nueva insignia»): se guardan y salen al terminar */
const crCorriendo = ()=>!!(CR && CR.fase==='corre' && typeof vistaActual!=='undefined' && vistaActual==='correr');
let crCola = [];
function crSoltarCola(){ const L = crCola; crCola = []; L.forEach(([t, ms], i)=>setTimeout(()=>aviso(t, ms), 600 + i * 2600)); }
/* a · En horizontal, mientras corres, la pantalla es solo de la actividad (sin barras de arriba ni de abajo): html.corriendo + estilos.css */
function crMarcar(){ try{ const on = !!(CR && (CR.fase==='corre' || CR.fase==='senal') && typeof vistaActual!=='undefined' && vistaActual==='correr'); document.documentElement.classList.toggle('corriendo', on);
  if(on && matchMedia('(orientation: landscape) and (max-height: 520px)').matches && window.scrollY) window.scrollTo(0, 0); }catch(e){} }
