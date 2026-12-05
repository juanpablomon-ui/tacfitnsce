/* #NSCE — Las 5 imágenes para compartir (29-nov-2026, maqueta aprobada por el usuario: «no me gusta ninguna… pueden ser más pero deben verse
   bien»; propuestas/compartir_5_propuestas.png). Reemplazan a las 11 de antes en la pantalla Compartir (su código queda en compartir.js y
   comparar.js porque lo usan los generadores de Instagram).
   1 «Foto y resultado» (resultado): tu foto grande y limpia; abajo, el resultado enorme y 3 datos.
   2 «Foto + WOD» (tarjeta): tu foto y una tarjeta oscura con el resultado y TODOS los ejercicios.
   3 «Pizarra NSCE» (tablero): el entrenamiento es lo principal, como la pizarra del box; tu foto chica como polaroid.
   4 «Sticker» (sticker_p): la Pizarra sin fondo (PNG transparente, letras con sombra) para pegarla sobre tu foto o video (pedido del usuario: «que siga el modelo del 3»).
   5 «Récord / Mejoraste» (mejora): foto arriba y franja del color principal con cuánto mejoraste y el antes y ahora.
   Los ejercicios van con un nombre corto (nomCorto). Letra grande: Saira Stencil One (iconos/saira_stencil.woff2, SIL OFL). Carga después de comparar.js. */
'use strict';
const PLANT_NSCE = [['resultado', 'Foto y resultado', 'image'], ['tarjeta', 'Foto + WOD', 'clipboard-text'], ['tablero', 'Pizarra NSCE', 'chalkboard-simple'],
  ['sticker_p', 'Sticker', 'sticker'], ['mejora', 'Récord / Mejoraste', 'trophy']];
/* Lo elegido antes de las nuevas (pref plantillaComp) pasa a la más parecida */
const PLANT_ANTES = {logro:'resultado', logro_claro:'resultado', logro_color:'resultado', clasico:'resultado', numero:'resultado', foto:'resultado', emblema:'tablero',
  wod:'tarjeta', pizarra:'tablero', sticker:'sticker_p', antes:'mejora'};
/* 6 y 7 «Ruta» y «Ruta sticker» (30-nov-2026, trote y carrera con GPS, Plus): solo la FORMA del recorrido (sin calles, para no mostrar dónde
   vives), los km grandes y 3 datos; aparecen primero si el entrenamiento tiene ruta (s.ruta, correr.js) */
const PLANT_RUTA = [['ruta_m', 'Ruta en el mapa', 'map-pin'], ['ruta', 'Ruta', 'map-trifold'], ['ruta_s', 'Ruta sticker', 'sticker']];   // ruta_m: 2-dic-2026 (maqueta A aprobada)
const plantasDe = s=>s && s.ruta && (s.ruta.pts || []).length > 1 ? PLANT_RUTA.concat(PLANT_NSCE) : PLANT_NSCE;
const esPlantNSCE = k=>PLANT_NSCE.some(p=>p[0]===k) || PLANT_RUTA.some(p=>p[0]===k);
const esSticker = k=>k==='sticker' || k==='sticker_p' || k==='ruta_s';
const STEN = "'Saira Stencil One', 'Arial Black', sans-serif";
/* Nombre corto del ejercicio: en español (o en inglés si eligió «Solo inglés»), sin lo que va entre paréntesis */
function nomCorto(m){
  if(!m) return '';
  const mv = m.c && m.al!==undefined ? m : movDe(m.mov || m.id);
  if(!mv) return nombreEs(m.n);
  if(m!==mv && m.n && m.n!==mv.n && nombreEs(m.n)!==nombreEs(mv.n) && !(NOMBRES_ANTES[mv.id] || []).includes(m.n)) return m.n;
  const modo = (typeof S!=='undefined' && S.perfil && S.perfil.idiomaMov) || 'ambos';
  return modo==='en' ? String(mv.en || nombreEs(mv.n)).split(' (')[0] : nombreEs(mv.n);
}
/* Todas las filas del entrenamiento (con el nombre corto) */
const filasNSCE = D=>[].concat(...(D.bloques || []).map(b=>b.filas)).map(f=>Object.assign({}, f, {nom:f.corto || f.nom}));
const granTxt = D=>D.grande + (D.unidad ? (D.unidad.startsWith('/') ? '' : ' ') + D.unidad : '') + (D.extra ? ' ' + D.extra : '');
function stn(x, px){ x.font = Math.round(px) + 'px ' + STEN; }
function stnAjustar(x, t, maxW, px, min){ let f = px; stn(x, f); while(f > (min || 40) && x.measureText(t).width > maxW){ f -= 6; stn(x, f); } return f; }
function espaciado(x, px){ try{ x.letterSpacing = px + 'px'; }catch(e){} }
/* Logo NSCE en letra de estarcido con la raya del color principal */
function logoNSCE(x, X, Y, px, color){
  x.save(); stn(x, px); x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = color || '#fff'; x.fillText('NSCE', X, Y);
  const w = x.measureText('NSCE').width; x.fillStyle = colorApp(); x.fillRect(X, Y + px * 0.12, w, Math.max(4, px * 0.13)); x.restore(); return w;
}
function chipNSCE(x, X, Y, t, px, fondo, color){
  x.save(); fnt(x, 800, px); espaciado(x, px * 0.08); const W = x.measureText(t).width + px * 1.2, H = px * 1.75;
  x.fillStyle = fondo || colorApp(); redondo(x, X, Y, W, H, px * 0.45); x.fill(); x.fillStyle = color || '#111'; x.textBaseline = 'middle'; x.fillText(t, X + px * 0.6, Y + H / 2 + 1);
  espaciado(x, 0); x.restore(); return H;
}
/* Fila de 3 datos: valor grande arriba, etiqueta chica abajo */
function datosNSCE(x, datos, X, Y, Wd, px, color, colorEt){
  if(!datos.length) return; const col = Wd / datos.length;
  datos.forEach(([k, v], i)=>{ const cx = X + col * i; x.save(); x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillStyle = color || '#fff'; ajustar(x, String(v), col - 18, px, 800, false, px * 0.5); x.fillText(String(v), cx, Y);
    fnt(x, 700, px * 0.45); espaciado(x, px * 0.05); x.fillStyle = colorEt || 'rgba(255,255,255,0.65)'; x.fillText(String(k).toUpperCase(), cx, Y + px * 0.95); espaciado(x, 0); x.restore(); });
}
/* El subtítulo: nombre del WOD (si no es el mismo tipo) y cuántos ejercicios */
function subNSCE(D){
  const n = D.uno ? 0 : filasNSCE(D).filter(f=>!f.desc).length, tit = D.titulo && !D.tipo.includes(String(D.titulo).toUpperCase()) ? D.titulo : '';
  return [tit, n > 1 ? n + ' ejercicios' : '', D.rx && D.wod ? 'RX' : ''].filter(Boolean).join(' · ');
}
/* Lista tipo pizarra (plantillas 3 y 4): cantidad en estarcido del color, nombre, carga a la derecha y raya punteada; devuelve el alto usado */
function listaPizarra(x, F, X, Y, Wd, hDisp, o){
  if(!F.length) return 0;
  const sombraT = o && o.sombra, n = F.length;
  let hf = Math.min(110, Math.max(44, Math.floor(hDisp / n))), col = 1;
  if(hf < 54 && n > 8){ col = 2; hf = Math.min(100, Math.max(44, Math.floor(hDisp / Math.ceil(n / 2)))); }
  const porCol = Math.ceil(n / col), anc = (Wd - (col - 1) * 40) / col, tn = Math.min(46, Math.round(hf * 0.52)), tc = Math.round(tn * 1.25);
  F.forEach((f, i)=>{ const X0 = X + Math.floor(i / porCol) * (anc + 40), y = Y + (i % porCol) * hf, yb = y + hf * 0.62;
    x.save(); if(sombraT){ x.shadowColor = 'rgba(0,0,0,0.75)'; x.shadowBlur = 14; x.shadowOffsetY = 3; }
    x.textBaseline = 'alphabetic'; let xx = X0;
    stn(x, tc); const c = f.desc ? '' : recortar(x, f.cant || '', anc * 0.34), wc = Math.max(anc * (col===2 ? 0.2 : 0.17), x.measureText(c).width + tn * 0.5);
    if(c){ x.fillStyle = colorApp(); x.fillText(c, xx, yb + 2); } xx += c ? wc : 0;
    let wkg = 0; if(f.kg){ fnt(x, 700, tn * 0.82); wkg = x.measureText(f.kg).width + 18; x.fillStyle = 'rgba(255,255,255,0.7)'; x.textAlign = 'right'; x.fillText(f.kg, X0 + anc, yb); x.textAlign = 'left'; }
    fnt(x, 700, tn); x.fillStyle = f.desc ? 'rgba(255,255,255,0.7)' : '#fff'; x.fillText(recortar(x, f.desc ? 'Descanso ' + (f.cant || '') : f.nom, X0 + anc - wkg - xx), xx, yb);
    x.restore();
    x.save(); x.strokeStyle = 'rgba(255,255,255,0.22)'; x.lineWidth = 2; x.setLineDash([9, 8]); x.beginPath(); x.moveTo(X0, y + hf - 1); x.lineTo(X0 + anc, y + hf - 1); x.stroke(); x.restore(); });
  return porCol * hf;
}
/* Polaroid de la foto (plantilla 3) */
function polaroid(x, img, X, Y, w, h, ang){
  x.save(); x.translate(X + w / 2, Y + h / 2); x.rotate(ang); x.shadowColor = 'rgba(0,0,0,0.55)'; x.shadowBlur = 40; x.shadowOffsetY = 18;
  x.fillStyle = '#fff'; redondo(x, -w / 2, -h / 2, w, h, 26); x.fill(); x.shadowBlur = 0;
  x.save(); redondo(x, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 18); x.clip(); cubrir(x, img, -w / 2 + 12, -h / 2 + 12, w - 24, h - 24); x.restore(); x.restore();
}
/* Pizarra (3) y sticker (4): mismo dibujo; el sticker sin fondo, con sombra en las letras y sin polaroid */
function dibujarPizarra(x, D, img, W, H, sticker){
  const M = 72, sh = ()=>{ if(sticker){ x.shadowColor = 'rgba(0,0,0,0.75)'; x.shadowBlur = 16; x.shadowOffsetY = 3; } };
  if(!sticker){ x.fillStyle = '#101216'; x.fillRect(0, 0, W, H); }
  const F = filasNSCE(D), post = H < 1600;
  let y = post ? 104 : 140;
  x.save(); sh(); fnt(x, 800, 36); espaciado(x, 6); x.fillStyle = colorApp(); x.textBaseline = 'alphabetic'; x.fillText(recortar(x, D.tipo, W - M * 2), M, y); espaciado(x, 0); x.restore();
  const g = granTxt(D), pxG = stnAjustar(x, g, W - M * 2, post ? 210 : 330, 110);
  y += pxG * 0.86 + 8; x.save(); sh(); stn(x, pxG); x.fillStyle = '#fff'; x.fillText(g, M - 6, y); x.restore();
  const det = [D.rx && D.wod ? 'RX' : '', D.fecha.split(' · ')[0]].concat(D.stats.filter(([k])=>k!=='Nivel').map(s=>s[1])).filter(Boolean).join(' · ');
  y += Math.round(pxG * 0.16) + 48; x.save(); sh(); fnt(x, 700, 40); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillText(recortar(x, det, W - M * 2), M, y); x.restore();
  const conPol = img && !sticker, pw = post ? 210 : 300, ph = Math.round(pw * 1.25);
  const hPie = Math.max(230 + (D.musica ? 90 : 0), conPol ? ph + 110 : 0), y0 = y + 50, hDisp = H - hPie - y0 - 30;
  const hL = listaPizarra(x, F, M, y0, W - M * 2, hDisp, {sombra:sticker});
  // pie: canción, NSCE y el lema; la polaroid a la derecha
  let yp = H - 96;
  x.save(); sh(); fnt(x, 800, 26); espaciado(x, 5); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillText('NO SER COMO ELLOS', M, yp); espaciado(x, 0); x.restore();
  x.save(); sh(); logoNSCE(x, M, yp - 58, 104); x.restore();
  if(D.musica) chipMusica(x, M, yp - 250, D.musica, 28, false, null, W - M * 2 - (conPol ? pw + 40 : 0));
  if(conPol) polaroid(x, img, W - M - pw + 10, H - ph - 70, pw, ph, 0.07);
}
/* 1 «Foto y resultado» */
function dibujarResultado(x, D, o, img, W, H){
  const M = 64;
  img ? ponerFoto(x, img, o, 0, 0, W, H) : fondoSinFoto(x, 0, 0, W, H, D.color);
  const g0 = H * 0.36, gr = x.createLinearGradient(0, g0, 0, H);
  gr.addColorStop(0, 'rgba(8,9,12,0)'); gr.addColorStop(0.32, 'rgba(8,9,12,0.78)'); gr.addColorStop(0.55, 'rgba(8,9,12,0.96)'); gr.addColorStop(1, 'rgba(8,9,12,0.98)');
  x.fillStyle = gr; x.fillRect(0, g0, W, H - g0);
  const s0 = x.createLinearGradient(0, 0, 0, 200); s0.addColorStop(0, 'rgba(0,0,0,0.45)'); s0.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = s0; x.fillRect(0, 0, W, 200);
  logoNSCE(x, M, 112, 62);
  if(D.record){ x.save(); fnt(x, 800, 30); const t = '▲ RÉCORD', w = x.measureText(t).width + 44; x.fillStyle = colorApp(); redondo(x, W - M - w, 62, w, 58, 29); x.fill();
    x.fillStyle = '#111'; x.textBaseline = 'middle'; x.fillText(t, W - M - w + 22, 92); x.restore(); }
  // de abajo hacia arriba
  let y = H - 64;
  if(D.musica) chipMusica(x, M, y - 54, D.musica, 28, false, null, W - M * 2 - 180);
  x.save(); marcaCompartir(x, W - M, y - 50, 32, '#fff', 'der'); x.restore();
  y -= 120;
  const datos = D.stats.slice(0, 3);
  if(datos.length){ y -= 46; datosNSCE(x, datos, M, y, W - M * 2, 58); x.fillStyle = 'rgba(255,255,255,0.18)'; x.fillRect(M, y - 92, W - M * 2, 2); y -= 130; }
  const sub = subNSCE(D);
  if(sub){ x.save(); fnt(x, 700, 46); x.fillStyle = 'rgba(255,255,255,0.92)'; x.fillText(recortar(x, sub, W - M * 2), M, y); x.restore(); y -= 64; }
  if(D.honor){ x.save(); fnt(x, 700, 32); x.fillStyle = colorApp(); x.fillText(recortar(x, D.honor, W - M * 2), M, y); x.restore(); y -= 50; }
  const g = granTxt(D), pxG = stnAjustar(x, g, W - M * 2, 290, 110); x.save(); stn(x, pxG); x.fillStyle = '#fff'; x.fillText(g, M - 6, y); x.restore();
  y -= pxG * 0.86 + 28;
  chipNSCE(x, M, y - 56, D.tipo + (D.rx && D.wod && !D.tipo.includes('RX') ? ' · RX' : ''), 32);
}
/* 2 «Foto + WOD»: tarjeta oscura abajo con todos los ejercicios */
function dibujarTarjeta(x, D, o, img, W, H){
  const M = 64, CX = 42, CW = W - 84, P = 48;
  img ? ponerFoto(x, img, o, 0, 0, W, H) : fondoSinFoto(x, 0, 0, W, H, D.color);
  const s0 = x.createLinearGradient(0, 0, 0, 200); s0.addColorStop(0, 'rgba(0,0,0,0.45)'); s0.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = s0; x.fillRect(0, 0, W, 200);
  logoNSCE(x, M, 112, 62);
  const F = filasNSCE(D), n = F.length, maxCard = H - 220;
  const fijo = P + 56 + 190 + 30 + 100 + P;   // chip + dato grande + espacio + pie
  let col = 1, hf = n ? Math.min(62, Math.floor((maxCard - fijo) / n)) : 0;
  if(n && hf < 44){ col = 2; hf = Math.min(62, Math.floor((maxCard - fijo) / Math.ceil(n / 2))); }
  hf = Math.max(34, hf); const porCol = Math.ceil(n / col), hLista = porCol * hf, CH = fijo + hLista, CY = H - 42 - CH;
  x.save(); x.shadowColor = 'rgba(0,0,0,0.4)'; x.shadowBlur = 40; x.shadowOffsetY = 12; x.fillStyle = 'rgba(12,14,18,0.86)'; redondo(x, CX, CY, CW, CH, 54); x.fill(); x.restore();
  x.save(); x.strokeStyle = 'rgba(255,255,255,0.09)'; x.lineWidth = 3; redondo(x, CX, CY, CW, CH, 54); x.stroke(); x.restore();
  const X = CX + P, Wd = CW - P * 2; let y = CY + P;
  chipNSCE(x, X, y, D.tipo + (D.rx && D.wod && !D.tipo.includes('RX') ? ' · RX' : ''), 30);
  y += 56 + 150;
  const der = [D.fecha.split(' · ')[0], D.stats.filter(([k])=>k!=='Nivel').map(s=>s[1]).slice(0, 2).join(' · ')].filter(Boolean);
  x.save(); fnt(x, 800, 34); const wDer = Math.min(Wd * 0.48, Math.max(...der.map(t=>x.measureText(t).width))); x.restore();
  const g = granTxt(D), pxG = stnAjustar(x, g, Wd - wDer - 30, 170, 80); x.save(); stn(x, pxG); x.fillStyle = '#fff'; x.fillText(g, X - 4, y); x.restore();
  x.save(); x.textAlign = 'right'; fnt(x, 800, 34); x.fillStyle = '#fff'; if(der[0]) x.fillText(recortar(x, der[0], wDer), X + Wd, y - 52); x.fillStyle = colorApp(); if(der[1]) x.fillText(recortar(x, der[1], wDer), X + Wd, y - 6); x.restore();
  y += 30;
  const anc = (Wd - (col - 1) * 30) / col, tn = Math.min(38, Math.round(hf * 0.6));
  F.forEach((f, i)=>{ const X0 = X + Math.floor(i / porCol) * (anc + 30), yc = y + (i % porCol) * hf + hf / 2;
    x.save(); x.textBaseline = 'middle'; x.fillStyle = f.color || COLOR_G[f.g] || colorApp(); redondo(x, X0, yc - tn * 0.55, 9, tn * 1.1, 4); x.fill();
    let xx = X0 + 26; if(f.cant && !f.desc){ fnt(x, 800, tn); x.fillStyle = colorApp(); const t = recortar(x, f.cant, anc * 0.3), wc = Math.max(anc * 0.16, x.measureText(t).width + 16); x.fillText(t, xx, yc); xx += wc; }
    let wkg = 0; if(f.kg){ fnt(x, 700, tn * 0.86); wkg = x.measureText(f.kg).width + 16; x.fillStyle = 'rgba(255,255,255,0.7)'; x.textAlign = 'right'; x.fillText(f.kg, X0 + anc, yc); x.textAlign = 'left'; }
    fnt(x, 600, tn); x.fillStyle = f.desc ? 'rgba(255,255,255,0.65)' : '#fff'; x.fillText(recortar(x, f.desc ? 'Descanso ' + (f.cant || '') : f.nom, X0 + anc - wkg - xx), xx, yc); x.restore(); });
  y += hLista + 30;
  if(D.musica) chipMusica(x, X, y + 6, D.musica, 26, false, null, Wd - 400);
  x.save(); fnt(x, 800, 30); x.fillStyle = '#fff'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText('Entrena conmigo en NSCE', X + Wd, y + 31); x.restore();
}
/* 5 «Récord / Mejoraste»: foto arriba y franja del color principal */
async function dibujarMejora(x, s, D, o, img, W, H){
  const M = 64, C = comparacionSesion(s), conAntes = !!(C && C.prev), ac = colorApp();
  const g = granTxt(D), pxG = stnAjustar(x, g, W - M * 2, H < 1600 ? 200 : 240, 100), hNec = 110 + pxG * 1.04 + 80 + (conAntes ? 210 : 0) + 130;
  const hP = Math.round(Math.max(hNec, H * (conAntes ? 0.42 : 0.34))), yP = H - hP;
  if(img) ponerFoto(x, img, o, 0, 0, W, yP + 2); else fondoSinFoto(x, 0, 0, W, yP + 2, D.color);
  const s0 = x.createLinearGradient(0, 0, 0, 200); s0.addColorStop(0, 'rgba(0,0,0,0.45)'); s0.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = s0; x.fillRect(0, 0, W, 200);
  logoNSCE(x, M, 112, 62);
  x.fillStyle = ac; x.fillRect(0, yP, W, hP);
  const sello = C && C.record ? '▲ RÉCORD PERSONAL' : D.record ? '▲ NUEVO RÉCORD' : C && C.mejor ? '▲ MEJORASTE' : !conAntes ? 'PRIMERA VEZ' : '';
  if(sello){ x.save(); fnt(x, 800, 38); espaciado(x, 3); const w = x.measureText(sello).width + 60; x.translate(M, yP); x.rotate(-0.05);
    x.fillStyle = '#111'; redondo(x, 0, -44, w, 84, 18); x.fill(); x.fillStyle = ac; x.textBaseline = 'middle'; x.fillText(sello, 30, -1); espaciado(x, 0); x.restore(); }
  let y = yP + 110;
  const n = D.uno ? 0 : filasNSCE(D).filter(f=>!f.desc).length, tipo = (D.tipo + (n > 1 ? ' · ' + n + ' EJERCICIOS' : '')).replace(/^WOD · /, '');
  x.save(); fnt(x, 800, 36); espaciado(x, 3); x.fillStyle = '#111'; x.fillText(recortar(x, tipo, W - M * 2), M, y); espaciado(x, 0); x.restore();
  y += pxG * 0.86 + 14; x.save(); stn(x, pxG); x.fillStyle = '#111'; x.fillText(g, M - 6, y); x.restore();
  const frase = conAntes ? (C.mejor===null ? 'Igual que la vez pasada' : String(C.txt || '').replace(/^[▲▼] /, '').replace(' que la anterior', ' que la vez pasada')) : 'La próxima, a superarla';
  y += Math.round(pxG * 0.18) + 66; x.save(); fnt(x, 800, 50); x.fillStyle = '#111'; x.fillText(recortar(x, frase, W - M * 2), M, y); x.restore();
  if(conAntes){ y += 50; const cajas = [['ANTES · ' + verFecha(C.prev.s.fecha).replace(/^\S+ /, '').toUpperCase(), C.prev.V.k==='ritmo' ? verRitmo(C.prev.V.v) : C.prev.V.txt],
      ['AHORA', C.V.k==='ritmo' ? verRitmo(C.V.v) : C.V.txt], ['VECES', String((C.n || 0) + 1)]];
    const cw = (W - M * 2 - 2 * 36) / 3;
    cajas.forEach(([k, v], i)=>{ const cx = M + i * (cw + 36); x.save(); x.fillStyle = 'rgba(0,0,0,0.09)'; redondo(x, cx, y, cw, 160, 30); x.fill();
      fnt(x, 700, 28); x.fillStyle = 'rgba(17,17,17,0.7)'; x.fillText(recortar(x, k, cw - 60), cx + 30, y + 54); x.fillStyle = '#111'; ajustar(x, String(v), cw - 60, 56, 800, false, 30); x.fillText(String(v), cx + 30, y + 124); x.restore(); }); }
  x.save(); fnt(x, 800, 32); x.fillStyle = '#111'; x.fillText('#NSCE', M, H - 48); x.textAlign = 'right'; x.fillText('Entrena conmigo en NSCE', W - M, H - 48); x.restore();
}
/* Dibuja una de las 5; devuelve el Blob (PNG el sticker, JPG las demás) */
async function lienzoNSCE(x, c, s, D, o, img, W, H){
  try{ await document.fonts.load('100px ' + STEN); }catch(e){}
  const P = o.plantilla; D.uno = !!(s.w && s.w.uno);   // un solo ejercicio (carrera…): no se cuentan «ejercicios»
  if(P==='resultado') dibujarResultado(x, D, o, img, W, H);
  else if(P==='tarjeta') dibujarTarjeta(x, D, o, img, W, H);
  else if(P==='tablero') dibujarPizarra(x, D, img, W, H, false);
  else if(P==='sticker_p'){ x.clearRect(0, 0, W, H); dibujarPizarra(x, D, null, W, H, true); return new Promise(ok=>c.toBlob(ok, 'image/png')); }
  else if(P==='mejora') await dibujarMejora(x, s, D, o, img, W, H);
  else if(P==='ruta') dibujarRuta(x, s, W, H, false);
  else if(P==='ruta_m') await dibujarRutaMapa(x, s, W, H);
  else if(P==='ruta_s'){ x.clearRect(0, 0, W, H); dibujarRuta(x, s, W, H, true); return new Promise(ok=>c.toBlob(ok, 'image/png')); }
  return new Promise(ok=>c.toBlob(ok, 'image/jpeg', 0.9));
}

/* «Ruta»: fecha y tipo, km grandes, la forma del recorrido (pintada por ritmo si se hizo con Plus), tiempo · min/km · subida, mejora y logo */
function dibujarRuta(x, s, W, H, sticker, enMapa){
  const R = s.ruta || {}, P = R.pts || [], ac = colorApp(), post = H < W * 1.5, m = (P[P.length - 1] || [])[3] || 0, seg = (P[P.length - 1] || [])[2] || 0;
  if(!sticker && !enMapa){ const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#14171c'); g.addColorStop(1, '#0e1014'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.save(); if(sticker){ x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 14; x.shadowOffsetY = 3; }
  const M = 80, d = new Date((R.ini || Date.now())), dias = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'], meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  /* 4-dic-2026 (maqueta A, pedido del usuario): el nombre completo (letra más chica o en 2 líneas si es largo), la fecha en su línea y, si llevó carga, «CON 10 KG DE EQUIPO» */
  let y = post ? 110 : 200;
  const U = s.w && s.w.uno, carga = U && U.peso && parseFloat(String(U.peso).replace(',', '.')) > 0 && typeof verPeso==='function' ? verPeso(U.peso, U.pesoU || 'kg', U.mov) : '';
  const tit = tituloRuta(s, true).toUpperCase(), fecha = (dias[d.getDay()] + ' ' + d.getDate() + ' ' + meses[d.getMonth()]).toUpperCase(), ancho = W - 2 * M;
  let px = 40; fnt(x, 800, px); espaciado(x, 4);
  while(px > 30 && x.measureText(tit).width > ancho){ px -= 2; fnt(x, 800, px); espaciado(x, 4); }
  let lineas = [tit];
  if(x.measureText(tit).width > ancho){ let l1 = ''; for(const w of tit.split(' ')){ const t = l1 ? l1 + ' ' + w : w; if(l1 && x.measureText(t).width > ancho) break; l1 = t; } let l2 = tit.slice(l1.length).trim(); while(l2.length > 1 && x.measureText(l2).width > ancho) l2 = l2.slice(0, -2) + '…'; lineas = [l1, l2]; }
  x.fillStyle = ac; x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  lineas.forEach((l, i)=>x.fillText(l, M, y + i * px * 1.15)); y += (lineas.length - 1) * px * 1.15;
  espaciado(x, 3); fnt(x, 700, 28); x.fillStyle = 'rgba(255,255,255,.72)'; y += 46; x.fillText(fecha, M, y);
  if(carga){ const wf = x.measureText(fecha).width; espaciado(x, 0); chipNSCE(x, M + wf + 22, y - 34, 'CON ' + carga.toUpperCase() + ' DE EQUIPO', 24, ac, '#111'); }
  espaciado(x, 0);
  y += post ? 165 : 205; stn(x, post ? 150 : 190); x.fillStyle = '#fff'; const km = (Math.round(m / 10) / 100).toFixed(2).replace('.', ','); x.fillText(km, M, y);
  const wk = x.measureText(km).width; stn(x, post ? 70 : 88); x.fillText(' KM', M + wk, y);
  // la forma de la ruta
  const top = y + (post ? 50 : 80), bot = H - (post ? 360 : 560), aw = W - 2 * M, ah = Math.max(120, bot - top);
  if(P.length > 1 && !enMapa){
    const kx = Math.cos(P[0][0] * Math.PI / 180), xs = P.map(p=>p[1] * kx), ys = P.map(p=>-p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const k = Math.min(aw / Math.max(1e-9, x1 - x0), ah / Math.max(1e-9, y1 - y0)), ox = M + (aw - (x1 - x0) * k) / 2, oy = top + (ah - (y1 - y0) * k) / 2;
    const Q = P.map((p, i)=>[ox + (xs[i] - x0) * k, oy + (ys[i] - y0) * k]), cols = typeof crColores==='function' ? crColores(P, R.mn, R.plus) : P.map(()=>1);
    x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = post ? 16 : 20;
    if(R.plus) for(let i = 1; i < Q.length; i++){ x.strokeStyle = cols[i]===1 ? ac : CR_COL[cols[i]]; x.beginPath(); x.moveTo(Q[i - 1][0], Q[i - 1][1]); x.lineTo(Q[i][0], Q[i][1]); x.stroke(); }
    else { x.strokeStyle = ac; x.beginPath(); Q.forEach((q, i)=>i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(Q[0][0], Q[0][1], post ? 16 : 20, 0, 7); x.fill();
  }
  // datos
  let yd = H - (post ? 250 : 420);
  datosNSCE(x, [['Tiempo', PSF.verTiempo(seg)], ['min/km', m >= 50 ? PSF.verTiempo(seg / m * 1000) : '--'], ['m subida', '+' + (R.subida || 0)]], M, yd, W - 2 * M, post ? 76 : 92, '#fff', 'rgba(255,255,255,.65)');
  const C = typeof comparacionSesion==='function' ? comparacionSesion(s) : null;
  if(C && C.mejor && C.txt){ x.shadowColor = 'transparent'; chipNSCE(x, M, yd + (post ? 80 : 110), '▲ ' + C.txt.replace(/^▲ /, ''), post ? 30 : 36, ac, '#111'); }
  x.restore();
  logoNSCE(x, M, H - (post ? 60 : 110), post ? 56 : 66, '#fff');
}

/* Arriba dice lo que fue: el nombre del entrenamiento (ej. «Noruego 4×4», o la ruta guardada) y si es el de siempre («Trote 10 km»), «Trote» (2-dic-2026, pedido del usuario) */
function tituloRuta(s, entero){
  const R = s.ruta || {}, tipo = (CR_TIPOS[R.tipo] || CR_TIPOS.trote).n, t = String(s.titulo || '').trim(), r = R.rid && typeof crRutaPorId==='function' ? crRutaPorId(R.rid) : null;
  if(r) return r.n; if(!t || new RegExp('^(' + Object.values(CR_TIPOS).map(x=>x.n).join('|') + ')( [\\d,.]+ km)?$', 'i').test(t)) return tipo;
  return entero || t.length <= 26 ? t : t.slice(0, 25) + '…';
}
/* «Ruta en el mapa» (maqueta A): la ruta pintada por ritmo sobre el mapa de verdad (Apple en el iPhone, OpenStreetMap en la web), con sombra arriba y abajo para los textos */
const mapasCompartir = new Map();
async function dibujarRutaMapa(x, s, W, H){
  const R = s.ruta || {}, P = R.pts || [], post = H < W * 1.5, rel = post ? [560, 50, 380, 50] : [760, 60, 620, 60], clave = s.id + ':' + W + 'x' + H + ':' + (typeof crVista==='function' ? crVista() : 'mapa');
  let im = mapasCompartir.get(clave);
  if(!im && P.length > 1 && typeof crMapaBlob==='function'){ try{ const b = await crMapaBlob(P, crColores(P, R.mn, R.plus), W / 2, H / 2, rel.map(v=>v / 2)); if(b){ im = await createImageBitmap(b); mapasCompartir.set(clave, im); } }catch(e){} }
  if(im) x.drawImage(im, 0, 0, W, H); else { x.fillStyle = '#1b1f25'; x.fillRect(0, 0, W, H); }
  const a = x.createLinearGradient(0, 0, 0, rel[0] + 60); a.addColorStop(0, 'rgba(14,16,20,.94)'); a.addColorStop(0.7, 'rgba(14,16,20,.75)'); a.addColorStop(1, 'rgba(14,16,20,0)'); x.fillStyle = a; x.fillRect(0, 0, W, rel[0] + 60);
  const yb = H - rel[2] - 80, b2 = x.createLinearGradient(0, yb, 0, H); b2.addColorStop(0, 'rgba(14,16,20,0)'); b2.addColorStop(0.35, 'rgba(14,16,20,.8)'); b2.addColorStop(1, 'rgba(14,16,20,.96)'); x.fillStyle = b2; x.fillRect(0, yb, W, H - yb);
  dibujarRuta(x, s, W, H, false, true);
  if(typeof crNat==='function' && crNat() && crNat().NSCECorrer){ x.save(); fnt(x, 600, post ? 22 : 26); x.fillStyle = 'rgba(255,255,255,.6)'; x.textAlign = 'right'; x.fillText(typeof crVista==='function' && crVista()!=='mapa' ? 'Mapas de Apple · satélite' : 'Mapas de Apple', W - 80, H - (post ? 66 : 116)); x.restore(); }   // en la web el mapa ya trae «© OpenStreetMap»
}
