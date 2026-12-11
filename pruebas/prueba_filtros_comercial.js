'use strict';
// Prueba v14.16 Macro Comercial: enviar / actualizar O.P. con filtros activos en los cronogramas.
// Se compara la versión publicada antes (respaldo v14.15) con la nueva, en un simulador de Sheets
// que reproduce las reglas de Google comprobadas en una hoja real (11-12-2026):
//  · no se puede combinar cruzando el borde de un filtro general ni de una vista de filtro guardada;
//  · no se puede combinar en filas ocultas por el filtro;
//  · no se puede crear un filtro que corte celdas combinadas;
//  · el error de combinar sale tarde (al siguiente flush / lectura), no en la línea que combina.
const path = require('path');
const SIM = process.env.SIM || '/home/claude/sim/gsim_rep.js';
const { Spreadsheet, entorno, cargar } = require(SIM);
const NUEVO = process.env.NUEVO || '/home/claude/gas/comercial/Código.js';
const VIEJO = process.env.VIEJO || '/home/claude/respaldos/filtros_comercial/Código.js';

// ---------- extensiones del simulador: filtros, vistas, flush, filas que mueven combinadas ----------
const ssTmp = new Spreadsheet('tmp', { H: { cells: {} } });
const ShP = ssTmp.getSheets()[0].constructor.prototype;
const RgP = ssTmp.getSheets()[0].getRange(1, 1).constructor.prototype;
ShP._filtro = null; ShP._vistas = null; Object.getPrototypeOf(ssTmp).constructor.prototype._pend = null;
function pend(sh) { const ss = sh.ss; if (ss._pend) { const e = ss._pend; ss._pend = null; throw e; } }
function filasOcultas(sh) {
  const f = sh._filtro; if (!f) return [];
  const out = [];
  for (let r = f.r0 + 1; r <= f.fin; r++) for (const c of Object.keys(f.crit)) {
    const h = (f.crit[c] || {}).ocultos || []; if (h.includes(String(sh._valor(r, +c)))) { out.push(r); break; } }
  return out;
}
Object.defineProperty(ShP, 'filtradas', { get() { return filasOcultas(this); }, set(_) {} });
const cruzaBorde = (r, nr, a, b) => (r < a && r + nr - 1 >= a) || (r <= b && r + nr - 1 > b);
const viejoMerge = RgP.mergeVertically;
RgP.mergeVertically = function () {
  const sh = this.sh, f = sh._filtro;
  const enCols = (c0, nc) => this.c >= c0 && this.c < c0 + nc;
  let err = null;
  if (f && enCols(f.c0, f.nc) && cruzaBorde(this.r, this.nr, f.r0, f.fin)) err = 'No puedes combinar celdas que crucen los bordes de un filtro existente.';
  for (const v of (sh._vistas || [])) if (enCols(v.c0, v.nc) && cruzaBorde(this.r, this.nr, v.r0, v.fin)) err = 'No puedes combinar celdas que crucen los bordes de un filtro existente.';
  if (err) { if (!sh.ss._pend) sh.ss._pend = new Error(err); return this._px; }   // sale tarde, como en Google
  return viejoMerge.call(this);
};
for (const m of ['getValues', 'getMergedRanges', 'getFormulas', 'getDisplayValues']) { const o = RgP[m]; RgP[m] = function (...a) { pend(this.sh); return o.apply(this, a); }; }
RgP.getLastRow = function () { return this.r + this.nr - 1; };
RgP.getLastColumn = function () { return this.c + this.nc - 1; };
RgP.createFilter = function () {
  const sh = this.sh; if (sh._filtro) throw new Error('ya hay filtro');
  for (const m of sh.merges) if (m.c >= this.c && m.c < this.c + this.nc && cruzaBorde(m.r, m.nr, this.r, this.r + this.nr - 1)) throw new Error('No puedes crear un filtro en un rango con combinaciones.');
  sh._filtro = { r0: this.r, c0: this.c, nc: this.nc, fin: this.r + this.nr - 1, crit: {} };
  return sh.getFilter();
};
ShP.getFilter = function () {
  const sh = this, f = sh._filtro; if (!f) return null;
  return { getRange: () => sh.getRange(f.r0, f.c0, f.fin - f.r0 + 1, f.nc),
    getColumnFilterCriteria: c => (f.crit[c] ? JSON.parse(JSON.stringify(f.crit[c])) : null),
    setColumnFilterCriteria: (c, k) => { f.crit[c] = JSON.parse(JSON.stringify(k)); },
    removeColumnFilterCriteria: c => { delete f.crit[c]; },
    remove: () => { sh._filtro = null; } };
};
const viejoMover = ShP._moverFilas;
ShP._moverFilas = function (desde, n) {
  viejoMover.call(this, desde, n);
  const fin = desde - n - 1;
  const mov = r => n > 0 ? (r >= desde ? r + n : r) : (r > fin ? r + n : (r >= desde ? null : r));
  this.merges = this.merges.map(m => { const a = mov(m.r), b = mov(m.r + m.nr - 1); if (a === null || b === null) return null; return Object.assign({}, m, { r: a, nr: b - a + 1 }); }).filter(Boolean);
  const ajusta = o => { if (!o) return; if (n > 0) { if (desde <= o.fin) o.fin += n; } else { const quitadas = Math.max(0, Math.min(o.fin, fin) - Math.max(desde, o.r0 + 1) + 1); if (desde <= o.fin) o.fin -= quitadas; } };
  ajusta(this._filtro); (this._vistas || []).forEach(ajusta);
};

// ---------- archivos ----------
const ENC = { 2: 'OP', 11: 'NOMBRE_SUB', 14: 'TAREA', 16: 'ESTADO', 29: 'OBSERVACIONES', 30: 'FECHA_INICIO_TAREA_PLANEADO', 37: 'FECHA_ENTREGA_CLIENTE' };
function cronograma() { const cells = {}; for (const [c, t] of Object.entries(ENC)) cells['5,' + c] = [t, null]; return { Cronograma: { cells, maxR: 2000, maxC: 60 } }; }
function montar(rutaCodigo) {
  const files = {}, src = require('fs').readFileSync(rutaCodigo, 'utf8');
  const ids = {}; for (const a of ['Dibujo', 'Compras', 'Galvanizado']) { const m = src.match(new RegExp("'" + a + "':\\s*'([^']+)'")); ids[a] = m[1]; files[m[1]] = new Spreadsheet(m[1], cronograma(), a); }
  const com = new Spreadsheet('COM', { 'OP': { cells: {} } }, 'Comercial');
  const env = entorno(files, com, {});
  env.G.SpreadsheetApp.flush = () => { for (const f of Object.values(files)) pend(f.getSheets()[0]); };
  const extra = `
    function _verificarPermisoAreas(){ return true; }
    function _leerMetaOP(ws){ return globalThis.META; }
    function _leerDatosHojaOP(ws){ return globalThis.DATOS; }
    function _leerMetaTareas(){ return { na: [], nom: {}, ant: {} }; }
    function _produccionAntiguaEnHojaOP(){ return false; }
    function _plantasSubOP(){ return []; }
    function _faltaPlantaProduccion(){ return ''; }
    var _cbOrig = _cerrarBloqueOP; _cerrarBloqueOP = function(t, ctx){ if (ctx.area === globalThis.FALLAR_EN) throw new Error('Fallo simulado en ' + ctx.area); return _cbOrig.apply(null, arguments); };`;
  const api = cargar(rutaCodigo, env, ['_sincronizarOPConAreas', 'TAREAS_AREA', '_bloqueOP'], extra);
  const crono = a => files[ids[a]].getSheetByName('Cronograma');
  const enviar = (op, numSubs, areas, extraMeta) => {
    globalThis.META = Object.assign({ op, areas, numSubs, nombreOp: 'Pedido ' + op, cliente: 'GEB', comercial: 'Ricardo', sede: 'BOGOTÁ', numAreas: areas.length, enviadas: areas.slice(), fecha: new Date(2027, 0, 15) }, extraMeta || {});
    const datos = []; for (const a of areas) { const T = api.TAREAS_AREA[a].length; for (let s = 0; s < numSubs; s++) for (let t = 0; t < T; t++) datos.push({ kgSub: 1000 * (s + 1), nombreSub: 'Sub ' + (s + 1), fechaIniPlan: new Date(2026, 11, 16 + t), durPlan: 1 }); }
    globalThis.DATOS = datos; env.alertas.length = 0;
    api._sincronizarOPConAreas(com, com.getSheetByName('OP'));
    return env.alertas.slice(-1)[0] || '';
  };
  return { files, ids, crono, enviar, api, com, env };
}

// ---------- utilidades de verificación ----------
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };
function bloque(S, area, op) { return S.api._bloqueOP(S.crono(area), op); }
function combinadoCompleto(sh, b, T) {   // A,I,J,K,L,M por sub y B..H por O.P.
  const esta = (r, c, nr) => sh.merges.some(m => m.r === r && m.c === c && m.nr === nr);
  for (let s = 0; s * T < b.len; s++) for (const c of [1, 9, 10, 11, 12, 13]) if (!esta(b.start + s * T, c, T)) return false;
  for (const c of [2, 3, 4, 5, 7, 8]) if (!esta(b.start, c, b.len)) return false;
  return true;
}
const filtro = sh => sh._filtro && { r0: sh._filtro.r0, fin: sh._filtro.fin, crit: JSON.stringify(sh._filtro.crit) };
const cuenta = (sh, op) => { let n = 0; for (let r = 6; r <= sh.getLastRow(); r++) if (String(sh._valor(r, 2)) === String(op)) n++; return n; };
function huella(sh, b) { const o = []; for (let r = b.start; r < b.start + b.len; r++) { const f = []; for (let c = 1; c <= 40; c++) { const x = sh.cells.get(r + ',' + c); f.push(x ? (x.f ? x.f.replace(/\d+/g, '#') : String(x.v)) : ''); } o.push(f.join('|')); } return o.join('\n'); }

function base(ruta) {   // 3 O.P. ya enviadas sin filtro (4100 con 1 sub, 4101 con 2 subs, 4102)
  const S = montar(ruta);
  S.enviar('4100', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  S.enviar('4101', 2, ['Dibujo', 'Compras', 'Galvanizado']);
  S.enviar('4102', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  return S;
}
function ponerFiltro(sh, fin, crit) { sh._filtro = { r0: 5, c0: 1, nc: 5, fin, crit: crit || {} }; }

for (const [nombre, ruta] of [['ANTES (v14.15)', VIEJO], ['AHORA (v14.16)', NUEVO]]) {
  const nuevo = ruta === NUEVO;
  console.log('\n=========== ' + nombre + ' ===========');
  ok = 0; mal = 0;

  console.log('1) O.P. nueva sin filtro');
  let S = base(ruta), D = S.crono('Dibujo');
  let msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  let b = bloque(S, 'Dibujo', '4157');
  chk(!/Falló/.test(msg) && b && combinadoCompleto(D, b, 8), 'se crea completa en Dibujo');
  const ref = huella(D, b);

  console.log('2) O.P. nueva con filtro general como el de Dibujo (termina en la primera fila del bloque nuevo)');
  S = base(ruta); D = S.crono('Dibujo');
  ponerFiltro(D, D.getLastRow() + 1, { 2: { ocultos: ['4100'] } });
  const G = S.crono('Galvanizado'); G._filtro = { r0: 5, c0: 1, nc: 40, fin: G.getLastRow(), crit: { 2: { ocultos: ['4100'] } } };   // otro criterio, otra área
  const filG0 = filtro(G);
  msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  b = bloque(S, 'Dibujo', '4157');
  chk(!/Falló/.test(msg), 'sin «Falló» en el mensaje' + (/Falló/.test(msg) ? ' → ' + msg.split('Falló')[1].split('\n').slice(0, 2).join(' ') : ''));
  chk(b && combinadoCompleto(D, b, 8), 'bloque de Dibujo combinado completo');
  chk(b && huella(D, b).replace(/4157|Pedido 4157/g, 'X') === ref.replace(/4157|Pedido 4157/g, 'X'), 'mismos datos y fórmulas que sin filtro');
  chk(cuenta(D, '4157') === 1, 'sin duplicar la O.P.');
  chk(D._filtro && D._filtro.crit[2] && D._filtro.crit[2].ocultos[0] === '4100' && filasOcultas(D).length === 1, 'el filtro de Dibujo sigue con su criterio (oculta la 4100)');
  chk(D._filtro && D._filtro.fin >= D.getLastRow(), 'el filtro de Dibujo cubre las filas nuevas (' + (D._filtro && D._filtro.fin) + ' ≥ ' + D.getLastRow() + ')');
  chk(G._filtro && G._filtro.crit[2] && G._filtro.crit[2].ocultos[0] === '4100' && G._filtro.fin >= G.getLastRow(), 'Galvanizado: mismo criterio (oculta 4100) y ampliado');
  chk(filasOcultas(G).length > 0 && filasOcultas(G).every(r => String(G._valor(r, 2)) === '4100'), 'Galvanizado vuelve a ocultar solo la 4100');

  console.log('3) Actualizar una O.P. visible con filtro activo');
  S = base(ruta); D = S.crono('Dibujo'); ponerFiltro(D, D.getLastRow(), { 2: { ocultos: ['4100'] } });
  D.getRange(bloque(S, 'Dibujo', '4101').start + 1, 16).setValue('En Proceso');   // dato del área
  globalThis.FALLAR_EN = null;
  msg = S.enviar('4101', 2, ['Dibujo', 'Compras', 'Galvanizado'], { cliente: 'GEB S.A.' });
  b = bloque(S, 'Dibujo', '4101');
  chk(!/Falló/.test(msg) && D._valor(b.start, 4) === 'GEB S.A.', 'actualizada (cliente nuevo)');
  chk(D._valor(b.start + 1, 16) === 'En Proceso', 'conserva el ESTADO que puso el área');
  chk(D._filtro && D._filtro.crit[2].ocultos[0] === '4100', 'filtro restaurado con su criterio');

  console.log('4) Actualizar una O.P. OCULTA por el filtro');
  S = base(ruta); D = S.crono('Dibujo'); ponerFiltro(D, D.getLastRow(), { 2: { ocultos: ['4101'] } });
  msg = S.enviar('4101', 2, ['Dibujo', 'Compras', 'Galvanizado'], { nombreOp: 'Pedido 4101 B' });
  b = bloque(S, 'Dibujo', '4101');
  chk(!/Falló/.test(msg) && D._valor(b.start, 3) === 'Pedido 4101 B', 'actualizada aunque estaba oculta');
  chk(filasOcultas(D).includes(b.start), 'sigue oculta para el usuario después');

  console.log('5) Varias subestructuras: agregar una (2 → 3) con filtro activo');
  S = base(ruta); D = S.crono('Dibujo'); ponerFiltro(D, D.getLastRow(), { 3: { ocultos: ['Pedido 4100'] } });
  const fin0 = D._filtro.fin;
  msg = S.enviar('4101', 3, ['Dibujo', 'Compras', 'Galvanizado']);
  b = bloque(S, 'Dibujo', '4101');
  chk(!/Falló/.test(msg) && b.len === 24 && combinadoCompleto(D, b, 8), '3 subestructuras completas en Dibujo');
  chk(D._filtro && D._filtro.fin === fin0 + 8, 'filtro ampliado en 8 filas (' + fin0 + ' → ' + (D._filtro && D._filtro.fin) + ')');
  chk(cuenta(D, '4102') === 1 && combinadoCompleto(D, bloque(S, 'Dibujo', '4102'), 8), 'la O.P. de abajo (4102) intacta');

  console.log('6) Vista de filtro guardada que cruza el bloque nuevo');
  S = base(ruta); D = S.crono('Dibujo'); D._vistas = [{ r0: 5, c0: 1, nc: 5, fin: D.getLastRow() + 2 }];
  msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  if (nuevo) {
    chk(/pendiente/i.test(msg) && /Dibujo/.test(msg.split(/pendiente/i)[1] || ''), 'avisa «pendiente» en Dibujo (vista de filtro)');
    chk(/Compras/.test(msg) && /Galvanizado/.test(msg), 'Compras y Galvanizado quedan bien');
    chk(D._vistas[0].fin === bloque(S, 'Dibujo', '4157').start + 1, 'no modifica la vista del usuario');
    D._vistas = [];   // el usuario ajusta la vista
    msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
    b = bloque(S, 'Dibujo', '4157');
    chk(!/Falló|pendiente/i.test(msg) && combinadoCompleto(D, b, 8) && cuenta(D, '4157') === 1, 'al volver a enviar se completa, sin duplicar');
  } else chk(!/Falló/.test(msg), 'sin «Falló» con vista de filtro');

  console.log('7) Recuperar una O.P. que quedó a medias (caso 4157)');
  S = montar(VIEJO); ['4100', '4101', '4102'].forEach((o, i) => S.enviar(o, i === 1 ? 2 : 1, ['Dibujo', 'Compras', 'Galvanizado']));
  D = S.crono('Dibujo'); ponerFiltro(D, D.getLastRow() + 1, {});
  S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);               // así quedó con la versión anterior
  const roto = bloque(S, 'Dibujo', '4157');
  D.getRange(roto.start + 2, 16).setValue('Terminado'); D.getRange(roto.start + 2, 29).setValue('obs del área');
  const S2 = montar(ruta); S2.files[S2.ids.Dibujo] = S.files[S.ids.Dibujo];   // mismo archivo, macro a probar
  for (const a of ['Compras', 'Galvanizado']) S2.files[S2.ids[a]] = S.files[S.ids[a]];
  msg = S2.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  b = bloque(S2, 'Dibujo', '4157');
  chk(b && combinadoCompleto(D, b, 8), 'bloque 4157 completado (combinadas)');
  chk(cuenta(D, '4157') === 1 && b.len === 8, 'sin duplicar (8 filas)');
  chk(b && D._valor(b.start + 2, 16) === 'Terminado' && D._valor(b.start + 2, 29) === 'obs del área', 'conserva ESTADO y OBSERVACIONES del área');
  chk(!/Falló/.test(msg), 'sin «Falló»');

  console.log('8) Error durante el envío (simulado en Compras)');
  S = base(ruta); D = S.crono('Dibujo'); const C = S.crono('Compras');
  ponerFiltro(C, C.getLastRow(), { 2: { ocultos: ['4100'] } }); const filC0 = filtro(C), ultC0 = C.getLastRow();
  globalThis.FALLAR_EN = 'Compras';
  S = (() => { const X = montar(ruta); for (const a of ['Dibujo', 'Compras', 'Galvanizado']) X.files[X.ids[a]] = S.files[S.ids[a]]; return X; })();
  msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
  globalThis.FALLAR_EN = null;
  chk(/Falló[\s\S]*Compras/.test(msg) && /Dibujo/.test(msg.split('Falló')[0]), 'informa: Dibujo y Galvanizado bien, Compras falló');
  chk(C._filtro && C._filtro.crit[2] && C._filtro.crit[2].ocultos[0] === '4100', 'el filtro de Compras queda restaurado');
  if (nuevo) {
    chk(cuenta(C, '4157') === 0 && C.getLastRow() === ultC0, 'Compras no queda con la O.P. a medias (se retiraron las filas)');
    const reg = S.com.getSheetByName('REGISTRO_CAMBIOS');
    chk(reg && JSON.stringify(reg.getDataRange().getValues()).includes('Fallo simulado'), 'el error queda en REGISTRO_CAMBIOS');
    msg = S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
    chk(!/Falló/.test(msg) && cuenta(C, '4157') === 1 && cuenta(D, '4157') === 1 && combinadoCompleto(C, bloque(S, 'Compras', '4157'), S.api.TAREAS_AREA.Compras.length), 'al volver a ejecutar: completa en Compras, sin duplicar');
  }
  if (nuevo) {
    console.log('9) Bloque a medias con un dato digitado debajo: no se pierde');
    S = montar(VIEJO); S.enviar('4100', 1, ['Dibujo']); D = S.crono('Dibujo'); ponerFiltro(D, D.getLastRow() + 1, {});
    S.enviar('4157', 1, ['Dibujo']); const bb = bloque(S, 'Dibujo', '4157');
    D.merges = D.merges.filter(m => m.r < bb.start);                // como en el archivo real: 0 combinadas
    D.getRange(bb.start + 3, 9).setValue('dato del área');          // algo escrito en una fila de abajo (col I)
    const S3 = montar(ruta); S3.files[S3.ids.Dibujo] = S.files[S.ids.Dibujo];
    msg = S3.enviar('4157', 1, ['Dibujo']);
    chk(D._valor(bb.start + 3, 9) === 'dato del área', 'el dato digitado se conserva');
    chk(!D.merges.some(m => m.r === bb.start && m.c === 9), 'esa columna no se combina (para no borrarlo)');
    chk([1, 10, 11, 12, 13].every(c => D.merges.some(m => m.r === bb.start && m.c === c && m.nr === 8)), 'las demás columnas sí se completan');
    console.log('10) Cronograma sin filtro: no se crea ninguno');
    S = base(ruta); D = S.crono('Dibujo'); S.enviar('4157', 1, ['Dibujo', 'Compras', 'Galvanizado']);
    chk(!D._filtro && !S.crono('Compras')._filtro, 'sigue sin filtro');
  }
  console.log('   → ' + ok + ' ok / ' + mal + ' fallas');
}
