'use strict';
// Prueba · PRODUCCIÓN EXTERNA (Producción V2 v4.11 + Maestra v4.17). Corre desde /home/claude/sim (v2_base.json).
process.env.TZ = 'America/Bogota';
const fs = require('fs');
const { Spreadsheet, entorno, cargar } = require('/home/claude/sim/gsim_rep.js');
const VIEJO = '/home/claude/respaldos/externa/PRODUCCION_V2_prod_bog_v4.10.gs';
const NUEVO = process.env.NUEVO || '/home/claude/torre-de-control/apps-script/produccion-v2/PRODUCCION_V2.gs';
const TRAZ = '/home/claude/torre-de-control/apps-script/trazabilidad/TRAZABILIDAD.gs';
const MAE = '/home/claude/gas/maestra/Código.js';
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };

// ---------- simulador: merge(), filtro con criterios, filas ocultas ----------
const t0 = new Spreadsheet('t', { H: { cells: {} } });
const ShP = t0.getSheets()[0].constructor.prototype, RgP = t0.getSheets()[0].getRange(1, 1).constructor.prototype;
ShP._filtro = null;
const colN = t => { let n = 0; for (const ch of t) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const valO = ShP._valor;
ShP._valor = function (r, c) {   // días de la fila 2 de una hoja nueva: =DATE(a,m,d) y =X2+1
  const x = this.cells.get(r + ',' + c);
  if (x && x.f && (x.v === undefined || x.v === null)) {
    let m = x.f.match(/^=DATE\((\d+),(\d+),(\d+)\)$/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = x.f.match(/^=([A-Z]+)2\+1$/); if (m && r === 2) { const p = this._valor(2, colN(m[1])); if (p instanceof Date) return new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1); }
  }
  return valO.call(this, r, c);
};
const ocultas = sh => { const f = sh._filtro; if (!f) return []; const o = [];
  for (let r = f.r0 + 1; r <= f.fin; r++) for (const c of Object.keys(f.crit)) { const h = f.crit[c].ocultos || []; if (h.includes(String(sh._valor(r, +c)))) { o.push(r); break; } } return o; };
Object.defineProperty(ShP, 'filtradas', { get() { return ocultas(this); }, set(_) {} });
RgP.merge = function () {
  const sh = this.sh; if (ocultas(sh).some(r => r >= this.r && r < this.r + this.nr)) throw new Error('No se pueden combinar celdas en una fila filtrada.');
  sh.merges = sh.merges.filter(m => !this._cruza(m)); sh.merges.push({ r: this.r, c: this.c, nr: this.nr, nc: this.nc }); return this._px;
};
const brOrig = RgP.breakApart;
RgP.breakApart = function () {   // como Sheets: no deja separar solo una parte de una celda combinada
  const parcial = this.sh.merges.some(m => this._cruza(m) && !(m.r >= this.r && m.r + m.nr <= this.r + this.nr && m.c >= this.c && m.c + m.nc <= this.c + this.nc));
  if (parcial) throw new Error('Debes seleccionar todas las celdas de un rango combinado para combinarlas o separarlas.');
  return brOrig.call(this);
};
RgP.getLastRow = function () { return this.r + this.nr - 1; }; RgP.getLastColumn = function () { return this.c + this.nc - 1; };
RgP.getCell = function (i, j) { return this.sh.getRange(this.r + i - 1, this.c + j - 1); };
RgP.createFilter = function () { const sh = this.sh; sh._filtro = { r0: this.r, c0: this.c, nc: this.nc, fin: this.r + this.nr - 1, crit: {} }; return sh.getFilter(); };
ShP.getFilter = function () { const sh = this, f = sh._filtro; if (!f) return null;
  return { getRange: () => sh.getRange(f.r0, f.c0, f.fin - f.r0 + 1, f.nc), getColumnFilterCriteria: c => (f.crit[c] ? JSON.parse(JSON.stringify(f.crit[c])) : null),
    setColumnFilterCriteria: (c, k) => { f.crit[c] = JSON.parse(JSON.stringify(k)); }, remove: () => { sh._filtro = null; } }; };
const movOrig = ShP._moverFilas;
ShP._moverFilas = function (desde, n) { movOrig.call(this, desde, n);
  if (n > 0) this.merges.forEach(m => { if (m.r >= desde) m.r += n; else if (m.r + m.nr - 1 >= desde) m.nr += n; });
  if (this._filtro && n > 0 && desde <= this._filtro.fin) this._filtro.fin += n; };
ShP.getFrozenColumns = function () { return this._frozen || 10; }; ShP.setFrozenColumns = function (n) { this._frozen = n; return this._px; };

// ---------- montaje ----------
const ss = new Spreadsheet('V', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
const op = { docProps: {} };
const env = entorno({}, ss, op);
env.G.LockService = { getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }), getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) };
env.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
const FN = ['enviarOP', 'agregarFilaEntregaExistentes', 'agregarProduccionExternaExistentes', 'sincronizarDiarioACronograma', 'leerCronograma_', 'leerDiario_',
  'layoutDeHoja_', 'filaResumen_', 'configurarFormulario', 'ordenarMesActivo', 'bloquesMes_'];
const trazSrc = fs.readFileSync(TRAZ, 'utf8');
const V = cargar(VIEJO, env, FN, trazSrc);
const sh = ss.getSheetByName('NOVIEMBRE 2026');
V.agregarFilaEntregaExistentes();    // así están hoy los archivos: bloques de 4 filas
const fila = tok => { for (let r = 3; r < 200; r++) if (String(sh._valor(r, 3)).startsWith('OP ' + tok + ' ')) return r; return 0; };
const layV = V.layoutDeHoja_(sh), D0 = layV.primerDia;   // K (día 1) antes de migrar
// kg digitados por Producción (interna, planeado, entrega, emitidos) antes del cambio
const datos = { '4093_1': { int: [2000, 1000], ent: [500], plan: [1500], H: 24000 }, '4018_1': { int: [4000], ent: [], plan: [4000] }, '4081_2': { int: [300], ent: [300] } };
for (const [tok, d] of Object.entries(datos)) { const r = fila(tok);
  (d.int || []).forEach((v, i) => sh.getRange(r, D0 + 2 + i).setValue(v)); (d.plan || []).forEach((v, i) => sh.getRange(r + 1, D0 + 2 + i).setValue(v));
  (d.ent || []).forEach((v, i) => sh.getRange(r + 3, D0 + 5 + i).setValue(v)); if (d.H) sh.getRange(r, 8).setValue(d.H); }
const antes = JSON.parse(JSON.stringify(V.leerDiario_(ss)));
const filasAntes = sh.getLastRow(), cronoAntes = V.leerCronograma_(ss);
// filtro activo: oculta la O.P 4095 (como los filtros que usan en las plantillas)
sh.getRange(2, 1, fila('4018_1') + 3 - 1, 40).createFilter();
sh._filtro.crit[3] = { ocultos: [String(sh._valor(fila('4095_1'), 3))] };
chk(ocultas(sh).length === 1, 'preparación: hoja con bloques de 4 filas, kg registrados y un filtro que oculta una O.P');

// ---------- versión nueva ----------
const N = cargar(NUEVO, env, FN, trazSrc);
console.log('\nMigración (menú ➕ Agregar PRODUCCIÓN EXTERNA)');
N.agregarProduccionExternaExistentes();
const msg1 = env.alertas.slice(-1)[0];
chk(/NOVIEMBRE 2026: columna \+ 7 fila\/s/.test(msg1), 'columna + 7 filas (una por bloque) · ' + msg1.split('\n')[1].trim());
chk(sh._valor(2, 9) === 'REPORTE A LA FECHA' && sh._valor(2, 10) === 'PRODUCCION EXTERNA' && sh._valor(2, 11) === 'PENDIENTE', 'encabezados: REPORTE A LA FECHA · PRODUCCION EXTERNA · PENDIENTE');
const lay = N.layoutDeHoja_(sh);
chk(lay.primerDia === D0 + 1, 'los días se corrieron una columna (día 1 en ' + lay.primerDia + ')');
const r93 = fila('4093_1');
chk(['PLANEADO', 'DIFERENCIA', 'PRODUCCIÓN EXTERNA', 'ENTREGA MATERIAL EN NEGRO'].every((t, i) => sh._valor(r93 + 1 + i, 3) === t), 'bloque de 5 filas: O.P · PLANEADO · DIFERENCIA · PRODUCCIÓN EXTERNA · ENTREGA');
const L = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
chk(sh.getRange(r93, 10).getFormula() === '=SUM(' + L(lay.primerDia) + (r93 + 3) + ':' + L(lay.ultimoDia) + (r93 + 3) + ')', 'columna PRODUCCION EXTERNA = suma de la fila externa (' + sh.getRange(r93, 10).getFormula() + ')');
chk(sh.getRange(r93, 11).getFormula() === '=G' + r93 + '-I' + r93 + '-J' + r93, 'PENDIENTE = peso − interna − externa');
chk(sh.getRange(r93, 9).getFormula() === '=SUM(' + L(lay.primerDia) + r93 + ':' + L(lay.ultimoDia) + r93 + ')', 'REPORTE A LA FECHA sigue siendo solo la fila de la O.P (interna)');
chk(sh.getRange(r93 + 2, lay.primerDia).getFormula() === '=' + L(lay.primerDia) + r93 + '-' + L(lay.primerDia) + (r93 + 1), 'DIFERENCIA sigue siendo interna − planeado');
chk(sh.merges.some(m => m.r === r93 && m.c === 2 && m.nr === 5), 'LÍNEA combinada en las 5 filas del bloque');
const r95 = fila('4095_1');
chk(sh._valor(r95 + 3, 3) === 'PRODUCCIÓN EXTERNA' && sh.merges.some(m => m.r === r95 && m.c === 2 && m.nr === 5), 'la O.P que estaba oculta por el filtro también quedó completa');
chk(sh._filtro && sh._filtro.crit[3] && ocultas(sh).length === 1 && ocultas(sh)[0] === r95, 'el filtro vuelve con su criterio (sigue ocultando la misma O.P)');
chk(sh._filtro.fin >= fila('4018_1') + 4, 'el filtro se amplió a las filas nuevas');
chk(ss.getSheetByName('RESPALDO_EXTERNA · NOVIEMBRE 2026') && ss.getSheetByName('RESPALDO_EXTERNA · NOVIEMBRE 2026').hidden, 'copia oculta de la hoja antes de migrar');
const s = N.filaResumen_(sh);
chk(sh._valor(s + 13, 3) === 'TOTAL PRODUCCIÓN EXTERNA' && sh._valor(s + 14, 3) === 'TOTAL PRODUCCIÓN INTERNA + EXTERNA', 'resumen: TOTAL PRODUCCIÓN EXTERNA y TOTAL INTERNA + EXTERNA');
chk(/SUMIF\(\$C\$3:\$C\$\d+,"OP\*"/.test(sh.getRange(s, lay.primerDia).getFormula()), 'TOTAL REAL INF. PRODUCCION sigue sumando solo las filas OP (interna)');
chk(sh.getRange(s + 13, lay.primerDia).getFormula().includes('"PRODUCCIÓN EXTERNA"') && sh.getRange(s + 14, lay.primerDia).getFormula() === '=' + L(lay.primerDia) + s + '+' + L(lay.primerDia) + (s + 13), 'total externo por día y total interna + externa = real + externa');
chk(sh.getRange(s + 2, lay.primerDia).getFormula() === '=' + L(lay.primerDia) + (s + 14) + '-' + L(lay.primerDia) + (s + 1) && sh.getRange(s + 4, lay.primerDia + 1).getFormula().endsWith('+' + L(lay.primerDia + 1) + (s + 14)), 'DIFERENCIA, ACUMULADO (y proyección) del resumen usan interna + externa');
chk(sh.getRange(s + 7, lay.primerDia).getFormula().includes((s + 14) + ''), 'REAL SEMANA usa interna + externa');
chk(sh.merges.some(m => m.r === s + 7 && m.c === 9 && m.nc === 2), 'rótulos de semana vuelven a ocupar I:J');
const desp = N.leerDiario_(ss);
const igual = Object.keys(antes).every(k => ['real', 'plan', 'ent', 'emit'].every(c => JSON.stringify(antes[k][c]) === JSON.stringify(desp[k][c])) && desp[k].ext === 0);
chk(igual, 'ningún kg registrado cambió: interna, planeado, entrega en negro y emitidos se leen igual que antes; externa = 0');
N.agregarProduccionExternaExistentes();
chk(/ya tienen PRODUCCIÓN EXTERNA/.test(env.alertas.slice(-1)[0]) && sh._valor(r93 + 4, 3) === 'ENTREGA MATERIAL EN NEGRO' && sh._valor(r93 + 5, 3) !== 'PRODUCCIÓN EXTERNA', 'repetir la migración: no agrega nada');
N.agregarFilaEntregaExistentes();
chk(/ya tienen la fila/.test(env.alertas.slice(-1)[0]), '«Agregar fila ENTREGA» ya no duplica la entrega en bloques de 5 filas');

console.log('\nKg de producción externa y sincronización');
// 4093_1: 3.000 interna + 3.000 externa (peso de la sub en el Cronograma)
const cr = N.leerCronograma_(ss), C = cr.C, CR = ss.getSheetByName('Cronograma');
const kgFab = (o, n) => Number(CR._valor(cr.ops[o].subs[n - 1].filaKg, C.KG_AV)) || 0, est = (o, n) => CR._valor(cr.ops[o].subs[n - 1].filaKg, C.ESTADO);
const D = lay.primerDia;
sh.getRange(r93 + 3, D + 4).setValue(1000); sh.getRange(r93 + 3, D + 6).setValue(2000);
N.sincronizarDiarioACronograma();
chk(kgFab('4093', 1) === 6000, 'interna + externa: «Kg Fabricados» 4093 = 3.000 + 3.000 = ' + kgFab('4093', 1));
chk(/incluye 3\.000 kg de producción externa|incluye 3000 kg/.test(ss.toasts.slice(-1)[0] || ''), 'el mensaje dice cuánto es externo');
const d2 = N.leerDiario_(ss)['4093|1'];
chk(d2.real === 3000 && d2.ext === 3000 && d2.ent === 500, 'interna, externa y entrega en negro separadas (3.000 · 3.000 · 500)');
N.sincronizarDiarioACronograma();
chk(kgFab('4093', 1) === 6000, 'sincronizar otra vez: no duplica');
// O.P fabricada toda afuera: 4081_2 → externa = su peso
const peso812 = cr.ops['4081'].subs[1].kg, r812 = fila('4081_2');
sh.getRange(r812, D + 2).setValue(0); sh.getRange(r812 + 3, D + 8).setValue(peso812);
N.sincronizarDiarioACronograma();
chk(kgFab('4081', 2) === peso812 && est('4081', 2) === 'Terminado', 'O.P fabricada toda afuera (' + peso812 + ' kg): Terminado');
chk(N.leerDiario_(ss)['4081|2'].ent === 300, 'su entrega en negro sigue siendo solo su fila (300)');
// corrección de un registro diario
sh.getRange(r93 + 3, D + 6).setValue(2500);
N.sincronizarDiarioACronograma();
chk(kgFab('4093', 1) === 6500 && N.leerDiario_(ss)['4093|1'].ext === 3500, 'corrección (2.000 → 2.500): la hoja y «Kg Fabricados» se actualizan (6.500)');

chk(kgFab('4018', 1) === 4000 && N.leerDiario_(ss)['4018|1'].ext === 0, 'O.P fabricada toda adentro: «Kg Fabricados» = interna (4.000), externa 0');
sh.getRange(r812 + 3, D + 8).setValue(peso812 - 1000); N.sincronizarDiarioACronograma();
chk(est('4081', 2) === 'Terminado' && kgFab('4081', 2) === peso812, 'O.P terminada: si se corrige hacia abajo no se baja «Kg Fabricados» ni el Terminado (regla de siempre: solo sube)');
sh.getRange(r812 + 3, D + 8).setValue(peso812);
console.log('\nO.P nueva, otro mes y varias subestructuras');
const fm = ss.getSheetByName('CREACIÓ_DE_O.P'); ss.setActiveSheet(fm); N.configurarFormulario();
const filaDe = t => [...Array(40).keys()].map(i => i + 1).find(r => String(fm.getRange(r, 2).getValue()) === t);
const multi = Object.keys(cr.ops).find(o => cr.ops[o].subs.length >= 2 && !cr.ops[o].subs.some(x => x.otraPlanta));
fm.getRange(3, 3).setValue(multi); fm.getRange(4, 3).setValue('Prueba'); fm.getRange(5, 3).setValue('LINEA'); fm.getRange(filaDe('Año'), 3).setValue(2026);
fm.getRange(filaDe('diciembre'), 3).setValue(true);
N.enviarOP();
const dic = ss.getSheetByName('DICIEMBRE 2026');
chk(dic && dic._valor(2, 10) === 'PRODUCCION EXTERNA' && dic._valor(2, 11) === 'PENDIENTE', 'hoja nueva de DICIEMBRE con la columna PRODUCCION EXTERNA');
const blqD = N.bloquesMes_(dic);
chk(blqD.length === cr.ops[multi].subs.length && blqD.every(b => b.n === 5 && dic._valor(b.fila + 3, 3) === 'PRODUCCIÓN EXTERNA' && dic._valor(b.fila + 4, 3) === 'ENTREGA MATERIAL EN NEGRO'),
  'O.P ' + multi + ' (' + blqD.length + ' subestructuras): bloques nuevos de 5 filas');
chk(blqD.every(b => dic.getRange(b.fila, 11).getFormula() === '=G' + b.fila + '-I' + b.fila + '-J' + b.fila), 'PENDIENTE de cada subestructura = peso − interna − externa');
// la misma O.P 4093 en diciembre (O.P en varios meses)
fm.getRange(3, 3).setValue('4093'); fm.getRange(4, 3).setValue('Hangar'); fm.getRange(5, 3).setValue('LINEA'); fm.getRange(filaDe('Año'), 3).setValue(2026); fm.getRange(filaDe('diciembre'), 3).setValue(true); N.enviarOP();
const rD = N.bloquesMes_(dic).find(b => b.token === '4093_1').fila, layD = N.layoutDeHoja_(dic);
dic.getRange(rD, layD.primerDia + 1).setValue(2000); dic.getRange(rD + 3, layD.primerDia + 2).setValue(2000);
N.sincronizarDiarioACronograma();
const tot = N.leerDiario_(ss)['4093|1'];
chk(tot.real === 5000 && tot.ext === 5500 && kgFab('4093', 1) === 10500, 'varios meses: interna 3.000 + 2.000 y externa 3.500 + 2.000 → «Kg Fabricados» 10.500');
chk(tot.ent === 500, 'la entrega en negro no se mezcla con la producción externa');

console.log('\nOtras funciones con bloques de 5 filas');
ss.setActiveSheet(sh); N.ordenarMesActivo();
const bl = N.bloquesMes_(sh);
chk(bl.every(b => b.n === 5 && sh._valor(b.fila + 3, 3) === 'PRODUCCIÓN EXTERNA'), '↕️ Ordenar el mes mueve los bloques completos (5 filas)');
chk(N.leerDiario_(ss)['4093|1'].ext === 5500, '…y los kg externos se movieron con su O.P');

console.log('\nTrazabilidad (Galvanizado y Logística)');
const filasT = []; const trz = cargar(NUEVO, env, ['leerDiario_'], trazSrc);
const dT = trz.leerDiario_(ss)['4093|1'];
chk(dT.ent === 500 && JSON.stringify(dT.planDias) === JSON.stringify(N.leerDiario_(ss)['4093|1'].planDias), 'a Galvanizado y Logística les llega lo mismo: entrega en negro y planeación (las fechas previstas no cambian)');
chk(dT.emit !== null && dT.emit >= 0, 'kg emitidos siguen calculándose (lo externo también descuenta lo emitido pendiente)');

console.log('\nMaestra · PRODUCCION_DIARIA');
const M = new Spreadsheet('M', { PRODUCCION: { cells: { '1,1': [null, '=IMPORTRANGE("https://docs.google.com/spreadsheets/d/V12345678901234567890xx/edit","A1")'] } } }, 'MAESTRA');
const envM = entorno({ V12345678901234567890xx: ss }, M, {});
const mae = cargar(MAE, envM, ['actualizarProduccionDiaria']);
mae.actualizarProduccionDiaria(true);
const pd = M.getSheetByName('PRODUCCION_DIARIA').getDataRange().getValues();
chk(pd[0][12] === 'KG_EXTERNO' && pd[0].slice(0, 12).join() === 'FECHA,OP,SUB_ID,SUBESTRUCTURA,PROYECTO,CLIENTE,COMERCIAL,LINEA_LOTE,KG_REAL,KG_PLAN,HOJA,PLANTA', 'KG_EXTERNO al final; las demás columnas no se mueven');
const s93 = pd.filter(x => x[2] === '4093_1');
chk(s93.reduce((a, x) => a + x[8], 0) === 5000 && s93.reduce((a, x) => a + x[12], 0) === 5500, 'O.P 4093: KG_REAL (interna) 5.000 · KG_EXTERNO 5.500');
console.log('\nO.P nueva en una hoja que todavía no se migró');
{ const ss2 = new Spreadsheet('V2', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env2 = entorno({}, ss2, { docProps: {} }); env2.G.LockService = env.G.LockService; env2.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env2, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  const N2 = cargar(NUEVO, env2, FN, trazSrc), h = ss2.getSheetByName('NOVIEMBRE 2026'), f2 = ss2.getSheetByName('CREACIÓ_DE_O.P');
  ss2.setActiveSheet(f2); N2.configurarFormulario();
  const fd = t => [...Array(40).keys()].map(i => i + 1).find(r => String(f2.getRange(r, 2).getValue()) === t);
  const cr2 = N2.leerCronograma_(ss2).ops, enMes = new Set(N2.bloquesMes_(h).map(x => x.token.split('_')[0]));
  const nueva = Object.keys(cr2).find(o => !enMes.has(o) && cr2[o].subs.length === 1 && !cr2[o].subs[0].otraPlanta);
  f2.getRange(3, 3).setValue(nueva); f2.getRange(4, 3).setValue('Nueva'); f2.getRange(5, 3).setValue('LOTE'); f2.getRange(fd('Año'), 3).setValue(2026); f2.getRange(fd('noviembre'), 3).setValue(true);
  N2.enviarOP();
  const bb = N2.bloquesMes_(h);
  chk(h._valor(2, 10) === 'PRODUCCION EXTERNA' && bb.length === 8 && bb.every(x => x.n === 5 && h._valor(x.fila + 3, 3) === 'PRODUCCIÓN EXTERNA'),
    'al enviar la O.P ' + nueva + ' la hoja se completó sola: columna y fila externa en los 8 bloques');
  chk(ss2.getSheetByName('RESPALDO_EXTERNA · NOVIEMBRE 2026'), '…con su copia de respaldo');
}
console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
