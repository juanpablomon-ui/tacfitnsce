/* #NSCE — «¿Sabías que NSCE…?» cada 3 días y «Lo nuevo de NSCE» con cada versión (29-nov-2026, pedido del usuario: «al abrir mostrar nuevas
   características con las infografías… mostrar todas las cosas que hace la app»; maqueta aprobada y cambiada a «cada 3 días»).
   - Lo nuevo: la primera vez que se abre una versión con NOVEDADES (pref novVista). Quien recién instala no lo ve (se marca como visto).
   - ¿Sabías que…?: cada DESCUBRE_DIAS días, 3 infografías de la guía (guia.js), distintas cada vez hasta mostrar todas (pref descubreIdx).
   - Nunca encima de otra ventana ni de la frase del día: espera a que se cierren. Se apaga en Ajustes → Apariencia (pref descubre '0'). */
'use strict';
const DESCUBRE_DIAS = 3, DESCUBRE_N = 3;
const NOVEDADES = {
  '2.07':[['❤', 'Apple Salud', 'Guarda tus entrenamientos y trae tu sueño y tu pulso.', 'nativa'], ['⏱', 'El reloj en la pantalla bloqueada', 'Con pitidos aunque apagues la pantalla.', 'nativa'],
    ['🏋', 'Cuánto levantar hoy', '«Hoy prueba: 97,5 kg × 5», según la vez pasada.'], ['👥', 'Amigos con QR', 'Agrega a un amigo en dos toques y compitan cada semana.'],
    ['☀', 'Frase del día', 'Una frase cada mañana para empezar con todo.'], ['🖼', 'Fotos completas al compartir', 'Toda tu foto y todos tus ejercicios en la imagen.']],
};
/* 2.08 (29-nov-2026): las 5 imágenes nuevas para compartir; repite lo de la 2.07 para quien no la vio (la app de la tienda salta de versión) */
NOVEDADES['2.08'] = [['🖼', '5 imágenes nuevas para compartir', 'Foto y resultado, Foto + WOD, Pizarra NSCE, Sticker y Récord: todo tu entrenamiento y tu foto entera.']]
  .concat(NOVEDADES['2.07'].filter(x=>x[1]!=='Fotos completas al compartir'));
/* 2.09 (30-nov-2026): trote y carrera con GPS (la 1.5 de la tienda ya mostró lo de la 2.08) */
NOVEDADES['2.09'] = [['📍', 'Trote y carrera con GPS', 'Ritmo en grande, avisos por voz, tus metas y tu ruta en el mapa. Arriba → «Correr».'],
  ['🗺', 'Tu ruta en el Diario', 'Cada trote queda con su mapa; tus amigos lo ven sin el mapa. Con Plus: la imagen «Ruta» para compartir.'],
  ['🔁', 'Intervalos con voz', 'Noruego 4×4, 6 × 400 m o a tu gusto: la voz te dice cuándo apretar y cuándo soltar, y ves cada intervalo al terminar (Plus).'],
  ['⭐', 'Rutas guardadas', 'Guarda tu circuito y repítelo contra tu mejor vez: la voz te dice si vas adelante o atrás. Mientras corres, desliza para ver el mapa (Plus).']];
/* a qué pantalla lleva «Probar» de cada infografía */
const IR_GUIA = {semana:['hoy', 'Inicio'], analiza:['progreso', 'Analizar'], mide:['progreso', 'Analizar'], e2:['progreso', 'Analizar'], diario:['diario', 'Diario'],
  f1:['plan', 'Mi plan'], f2:['amigos', 'Amigos'], f3:['perfil', 'tu Perfil'], f4:['psf', 'Pruebas'], f5:['perfil', 'tu Perfil'], f7:['reloj', 'el Timer'], e1:['reloj', 'el Timer'], e3:['plan', 'Mi plan']};
function novedadesPendientes(){
  const v = typeof VERSION!=='undefined' ? VERSION : '', L = NOVEDADES[v];
  if(!L || pref('novVista')===v) return null;
  return L.filter(x=>x[3]!=='nativa' || (typeof esNativa==='function' && esNativa()));
}
function tandaDescubre(){ const n = GUIA_LISTA.length, i = (+pref('descubreIdx') || 0) % n; return Array.from({length:Math.min(DESCUBRE_N, n)}, (_, k)=>GUIA_LISTA[(i + k) % n]); }
function hayOtraVentana(){ return $('#dialogo').open || ($('#dlgPlus') && $('#dlgPlus').open) || !!document.querySelector('.frase-pant, .cel') || (typeof R!=='undefined' && R && R.corriendo); }
/* Se decide al abrir; si hay otra ventana, vuelve a mirar cada 2 s (hasta 2 min) */
function revisarDescubre(intento){
  if((navigator.webdriver && !window.__descubre) || pref('descubre')==='0') return;
  const hoy = hoyISO();
  if(!S.sesiones.length && !S.perfil.bienvenida){ pref('descubreUlt', hoy); if(typeof VERSION!=='undefined') pref('novVista', VERSION); return; }   // recién instalada: primero la bienvenida
  if(!pref('descubreUlt')){ pref('descubreUlt', hoy); if(!pref('novVista') && !S.sesiones.length && typeof VERSION!=='undefined') pref('novVista', VERSION); }
  const nov = novedadesPendientes(), toca = !nov && diasEntre(pref('descubreUlt'), hoy) >= DESCUBRE_DIAS;
  if(!nov && !toca) return;
  if(hayOtraVentana()){ if((intento || 0) < 60) setTimeout(()=>revisarDescubre((intento || 0) + 1), 2000); return; }
  if(nov) mostrarNovedades(nov); else mostrarDescubre();
}
function mostrarNovedades(L){
  pref('novVista', VERSION);
  dialogo(`<div class="desc-cab"><small>NUEVO EN NSCE</small><h2>Lo nuevo de NSCE</h2></div>
    <div class="nov-lista">${L.map(([e, t, d])=>`<div class="nov-it"><span class="nov-ic">${e}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></div>`).join('')}</div>
    <div class="btns"><button class="btn prim ancho" data-cerrar>¡Vamos!</button></div>`);
}
function mostrarDescubre(){
  const T = tandaDescubre(); let i = 0;
  pref('descubreUlt', hoyISO()); pref('descubreIdx', String(((+pref('descubreIdx') || 0) + T.length) % GUIA_LISTA.length));
  dialogo(`<div class="desc-cab"><small>CADA 3 DÍAS EN NSCE</small><h2>¿Sabías que NSCE…?</h2><p class="suave chico">${T.length} cosas que puedes hacer. Desliza para verlas.</p></div>
    <div class="guia-vista desc-fila" id="dsFila">${T.map(([k, t])=>`<div class="guia-pag"><img src="${srcGuia(k)}" alt="${esc(t)}"></div>`).join('')}</div>
    <div class="desc-puntos" id="dsPts">${T.map((_, k)=>`<i class="${k ? '' : 'on'}"></i>`).join('')}</div>
    <button class="btn prim ancho" id="dsIr" hidden></button>
    <div class="btns"><button class="btn" id="dsTodas">Ver las ${GUIA_LISTA.length}</button><button class="btn" data-cerrar>Cerrar</button></div>
    <button class="desc-no" id="dsNo">No mostrar cada 3 días</button>`, d=>{
    const F = $('#dsFila', d), pintar = ()=>{ $$('#dsPts i', d).forEach((p, k)=>p.classList.toggle('on', k===i)); const g = IR_GUIA[T[i][0]], b = $('#dsIr', d);
      b.hidden = !g; if(g) b.textContent = 'Probar en ' + g[1] + ' ›'; };
    F.addEventListener('scroll', ()=>{ const n = Math.round(F.scrollLeft / Math.max(1, F.clientWidth)); if(n!==i){ i = n; pintar(); } }, {passive:true}); pintar();
    $('#dsIr', d).onclick = ()=>{ const g = IR_GUIA[T[i][0]]; if(!g) return; cerrarDialogo();
      if(g[0]==='amigos'){ vistaDiario = 'amigos'; pref('vistaDiario', 'amigos'); ir('diario'); }
      else if(g[0]==='reloj'){ if(typeof abrirRelojEn==='function') abrirRelojEn('tiempo'); else ir('reloj'); }
      else if(g[0]==='plan'){ if(typeof vPlan==='function' && S.plan) ir('plan'); else if(typeof dialogoPlan==='function') dialogoPlan(); }
      else ir(g[0]); };
    $('#dsTodas', d).onclick = ()=>dialogoGuia();
    $('#dsNo', d).onclick = ()=>{ pref('descubre', '0'); cerrarDialogo(); aviso('Listo. Lo vuelves a activar en Ajustes → Apariencia', 3500); };
  });
}
function cerrarDialogo(){ const d = $('#dialogo'); if(d && d.open) d.close(); }
if(typeof document!=='undefined'){ window.addEventListener('load', ()=>setTimeout(revisarDescubre, 2500)); document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='visible') setTimeout(revisarDescubre, 2000); }); }
