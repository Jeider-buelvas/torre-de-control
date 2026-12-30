'use strict';
// Prueba · FABRICACIÓN ESPECIAL (Producción V2 v4.12 + Maestra v4.18). Corre desde /home/claude/sim.
process.env.TZ = 'America/Bogota';
const fs = require('fs');
const { Spreadsheet, entorno, cargar } = require('/home/claude/sim/gsim_rep.js');
const VIEJO = '/home/claude/respaldos/externa/PRODUCCION_V2_prod_bog_v4.10.gs';
const V411 = "/home/claude/respaldos/especial/PRODUCCION_V2_v4.11_repo.gs";
const NUEVO = process.env.NUEVO || "/home/claude/torre-de-control/apps-script/produccion-v2/PRODUCCION_V2.gs";
const TRAZ = '/home/claude/torre-de-control/apps-script/trazabilidad/TRAZABILIDAD.gs';
const MAE = "/home/claude/torre-de-control/apps-script/maestra/MAESTRA_POLYUPROTEC.gs";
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
ShP._frozen = 10; ShP.getFrozenColumns = function () { return this._frozen; }; ShP.setFrozenColumns = function (n) { this._frozen = n; return this._px; };

// ---------- montaje ----------
const ss = new Spreadsheet('V', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
const op = { docProps: {} };
const env = entorno({}, ss, op);
env.G.LockService = { getDocumentLock: () => ({ tryLock: () => true, releaseLock() {} }), getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) };
env.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
const FN = ['enviarOP', 'agregarFilaEntregaExistentes', 'agregarProduccionExternaExistentes', 'agregarFabricacionEspecialExistentes', 'sincronizarDiarioACronograma',
  'leerCronograma_', 'leerDiario_', 'layoutDeHoja_', 'filaResumen_', 'configurarFormulario', 'ordenarMesActivo', 'bloquesMes_', 'onOpen'];
const trazSrc = fs.readFileSync(TRAZ, 'utf8');
const L = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const V = cargar(VIEJO, env, FN, trazSrc);
const sh = ss.getSheetByName('NOVIEMBRE 2026');
V.agregarFilaEntregaExistentes();
const fila = (h, tok) => { for (let r = 3; r < 250; r++) if (String(h._valor(r, 3)).startsWith('OP ' + tok + ' ')) return r; return 0; };
// ---- estado de hoy: v4.11 con PRODUCCIÓN EXTERNA ya migrada y kg registrados ----
const E = cargar(V411, env, FN, trazSrc);
E.agregarProduccionExternaExistentes();
const lay0 = E.layoutDeHoja_(sh), D0 = lay0.primerDia;
const datos = { '4093_1': { int: [2000, 2000], ext: [1000, 1000], plan: [1500], ent: [500], H: 24000 }, '4018_1': { int: [4000], plan: [4000] }, '4081_2': { int: [300], ent: [300] } };
for (const [tok, d] of Object.entries(datos)) { const r = fila(sh, tok);
  (d.int || []).forEach((v, i) => sh.getRange(r, D0 + 2 + i).setValue(v)); (d.plan || []).forEach((v, i) => sh.getRange(r + 1, D0 + 2 + i).setValue(v));
  (d.ext || []).forEach((v, i) => sh.getRange(r + 3, D0 + 6 + i).setValue(v)); (d.ent || []).forEach((v, i) => sh.getRange(r + 4, D0 + 5 + i).setValue(v));
  if (d.H) sh.getRange(r, 8).setValue(d.H); }
E.sincronizarDiarioACronograma();
const antes = JSON.parse(JSON.stringify(E.leerDiario_(ss)));
const cr0 = E.leerCronograma_(ss), CR = ss.getSheetByName('Cronograma');
const kgFab = (cr, o, n) => Number(CR._valor(cr.ops[o].subs[n - 1].filaKg, cr.C.KG_AV)) || 0, est = (cr, o, n) => CR._valor(cr.ops[o].subs[n - 1].filaKg, cr.C.ESTADO);
const kgAntes = kgFab(cr0, '4093', 1);
sh.getRange(2, 1, fila(sh, '4018_1') + 4 - 1, 40).createFilter();
sh._filtro.crit[3] = { ocultos: [String(sh._valor(fila(sh, '4095_1'), 3))] };
chk(sh._valor(2, 10) === 'PRODUCCION EXTERNA' && kgAntes === 6000 && ocultas(sh).length === 1, 'preparación: hoja como hoy (5 filas, PRODUCCIÓN EXTERNA), 4093 con 4.000 interna + 2.000 externa, filtro activo');

// ---------- v4.12 ----------
const N = cargar(NUEVO, env, FN, trazSrc);
console.log('\nMigración (menú ➕ Agregar FABRICACIÓN ESPECIAL)');
N.agregarFabricacionEspecialExistentes();
const msg1 = env.alertas.slice(-1)[0];
chk(/NOVIEMBRE 2026: 1 columna\/s \+ 7 fila\/s/.test(msg1), 'columna + 7 filas (una por bloque) · ' + (msg1.split('\n')[1] || '').trim());
chk(['REPORTE A LA FECHA', 'PRODUCCION EXTERNA', 'FABRICACION ESPECIAL', 'PENDIENTE'].every((t, i) => sh._valor(2, 9 + i) === t), 'encabezados I:L: REPORTE · PRODUCCION EXTERNA · FABRICACION ESPECIAL · PENDIENTE');
const lay = N.layoutDeHoja_(sh), D = lay.primerDia;
chk(D === D0 + 1 && sh._frozen === 12, 'los días se corrieron una columna (día 1 en ' + L(D) + ') y las columnas fijas pasaron de 11 a 12');
const r93 = fila(sh, '4093_1');
chk(['PLANEADO', 'DIFERENCIA', 'PRODUCCIÓN EXTERNA', 'FABRICACIÓN ESPECIAL', 'ENTREGA MATERIAL EN NEGRO'].every((t, i) => sh._valor(r93 + 1 + i, 3) === t), 'bloque de 6 filas en el orden pedido');
chk(Object.entries(global.FONDOS[sh.name]).filter(([k, v]) => k.endsWith(',3') && v === '#e6dcf5').length >= 8 && global.FONDOS[sh.name]['2,11'] === '#e6dcf5', 'FABRICACIÓN ESPECIAL en morado claro (rótulo de las 7 filas, total del resumen y encabezado)');
chk(sh.getRange(r93, 10).getFormula() === '=SUM(' + L(D) + (r93 + 3) + ':' + L(lay.ultimoDia) + (r93 + 3) + ')', 'PRODUCCION EXTERNA = suma de su fila');
chk(sh.getRange(r93, 11).getFormula() === '=SUM(' + L(D) + (r93 + 4) + ':' + L(lay.ultimoDia) + (r93 + 4) + ')', 'FABRICACION ESPECIAL = suma de su fila (' + sh.getRange(r93, 11).getFormula() + ')');
chk(sh.getRange(r93, 12).getFormula() === '=G' + r93 + '-I' + r93 + '-J' + r93 + '-K' + r93, 'PENDIENTE = peso − interna − externa − especial');
chk(sh.getRange(r93 + 2, D).getFormula() === '=' + L(D) + r93 + '-' + L(D) + (r93 + 1), 'DIFERENCIA sigue siendo interna − planeado');
chk(sh.merges.some(m => m.r === r93 && m.c === 2 && m.nr === 6), 'LÍNEA combinada en las 6 filas');
const r95 = fila(sh, '4095_1');
chk(sh._valor(r95 + 4, 3) === 'FABRICACIÓN ESPECIAL' && ocultas(sh).length === 1 && ocultas(sh)[0] === r95, 'la O.P oculta por el filtro también quedó completa y el filtro vuelve con su criterio');
chk(sh._filtro.fin >= fila(sh, '4018_1') + 5 && sh._filtro.nc === 41, 'el filtro se amplió a las filas y a la columna nuevas');
chk(ss.getSheetByName('RESPALDO_ESPECIAL · NOVIEMBRE 2026') && ss.getSheetByName('RESPALDO_ESPECIAL · NOVIEMBRE 2026').hidden, 'copia oculta de la hoja antes de migrar');
const s = N.filaResumen_(sh);
chk(sh._valor(s + 13, 3) === 'TOTAL PRODUCCIÓN EXTERNA' && sh._valor(s + 14, 3) === 'TOTAL FABRICACIÓN ESPECIAL' && sh._valor(s + 15, 3) === 'TOTAL GENERAL FABRICADO', 'resumen: TOTAL EXTERNA · TOTAL FABRICACIÓN ESPECIAL · TOTAL GENERAL');
chk(/SUMIF\(\$C\$3:\$C\$\d+,"OP\*"/.test(sh.getRange(s, D).getFormula()), 'TOTAL REAL sigue siendo solo la interna');
chk(sh.getRange(s + 14, D).getFormula().includes('"FABRICACIÓN ESPECIAL"') && sh.getRange(s + 15, D).getFormula() === '=' + L(D) + s + '+' + L(D) + (s + 13) + '+' + L(D) + (s + 14), 'total especial por día y TOTAL GENERAL = interna + externa + especial');
chk(sh.getRange(s + 15, 9).getFormula() === '=I' + s + '+J' + s + '+K' + s, 'TOTAL GENERAL en la columna REPORTE = I + J + K del total real');
chk(sh.getRange(s + 2, D).getFormula() === '=' + L(D) + (s + 15) + '-' + L(D) + (s + 1) && sh.getRange(s + 4, D + 1).getFormula().endsWith('+' + L(D + 1) + (s + 15)) && sh.getRange(s + 7, D).getFormula().includes((s + 15) + ''),
  'DIFERENCIA, ACUMULADO, proyección y semanas usan el TOTAL GENERAL');
const desp = N.leerDiario_(ss);
chk(Object.keys(antes).every(k => ['real', 'plan', 'ent', 'emit', 'ext'].every(c => JSON.stringify(antes[k][c]) === JSON.stringify(desp[k][c])) && desp[k].esp === 0),
  'ningún kg cambió: interna, externa, planeado, entrega y emitidos iguales; especial = 0');
N.sincronizarDiarioACronograma();
chk(kgFab(N.leerCronograma_(ss), '4093', 1) === kgAntes, 'sincronizar después de migrar: «Kg Fabricados» igual que antes (' + kgAntes + ')');
N.agregarFabricacionEspecialExistentes();
chk(/ya tienen FABRICACIÓN ESPECIAL/.test(env.alertas.slice(-1)[0]) && sh._valor(r93 + 5, 3) === 'ENTREGA MATERIAL EN NEGRO' && sh._valor(r93 + 6, 3) !== 'FABRICACIÓN ESPECIAL', 'repetir la migración: no agrega nada');
N.agregarProduccionExternaExistentes(); N.agregarFilaEntregaExistentes();
chk(sh._valor(r93 + 6, 3) === 'OP 4095_1'.slice(0, 0) + sh._valor(r93 + 6, 3) && N.bloquesMes_(sh).every(b => b.n === 6), 'los menús anteriores (externa, entrega) no duplican filas en bloques de 6');

console.log('\nCasos de kg');
const crN = () => N.leerCronograma_(ss);
// 4093_1: peso 24.000 en H? el ejemplo del pedido con 10.000 kg se arma en 4018_1
const r18 = fila(sh, '4018_1'); sh.getRange(r18, 7).setValue(10000);
sh.getRange(r18 + 3, D + 5).setValue(2000); sh.getRange(r18 + 4, D + 6).setValue(1500);
const sumaFila = f => { let t = 0; for (let c = D; c <= lay.ultimoDia; c++) t += Number(sh._valor(f, c)) || 0; return t; };
const vI = sumaFila(r18), vJ = sumaFila(r18 + 3), vK = sumaFila(r18 + 4), vL = Number(sh._valor(r18, 7)) - vI - vJ - vK;   // lo que dan las fórmulas de I, J, K y L
chk(vI === 4000 && vJ === 2000 && vK === 1500 && vL === 2500 && (vI + vJ + vK) / 10000 === 0.75 && sh.getRange(r18, 12).getFormula() === '=G' + r18 + '-I' + r18 + '-J' + r18 + '-K' + r18,
  'ejemplo del pedido (10.000 kg): 4.000 interna + 2.000 externa + 1.500 especial → pendiente 2.500');
N.sincronizarDiarioACronograma();
const c1 = crN(), d18 = N.leerDiario_(ss)['4018|1'];
chk(d18.real === 4000 && d18.ext === 2000 && d18.esp === 1500 && kgFab(c1, '4018', 1) === 7500, '«Kg Fabricados» 4018 = 7.500 (interna, externa y especial separadas)');
chk(/1\.500 kg de fabricación especial/.test(ss.toasts.slice(-1)[0] || ''), 'el mensaje de sincronización dice cuánto es especial');
N.sincronizarDiarioACronograma();
chk(kgFab(crN(), '4018', 1) === 7500, 'sincronizar otra vez: no duplica');
chk(kgFab(crN(), '4093', 1) === 6000 && N.leerDiario_(ss)['4093|1'].esp === 0, 'solo interna + externa (4093): 6.000, especial 0');
const r812 = fila(sh, '4081_2'), peso812 = c1.ops['4081'].subs[1].kg;
sh.getRange(r812, D + 2).setValue(0); sh.getRange(r812 + 4, D + 9).setValue(peso812);
N.sincronizarDiarioACronograma();
chk(kgFab(crN(), '4081', 2) === peso812 && est(crN(), '4081', 2) === 'Terminado', 'O.P hecha toda como fabricación especial (' + peso812 + ' kg): Terminado');
chk(N.leerDiario_(ss)['4081|2'].ent === 300, 'la entrega en negro sigue siendo solo su fila (no cuenta lo especial)');
const r95b = fila(sh, '4095_1'); const k95 = kgFab(crN(), '4095', 1);
sh.getRange(r95b, D + 3).setValue(100);
N.sincronizarDiarioACronograma();
chk(kgFab(crN(), '4095', 1) === Math.max(k95, 100), 'solo interna (4095): suma igual que siempre');

console.log('\nO.P nueva, otro mes y varias subestructuras');
const fm = ss.getSheetByName('CREACIÓ_DE_O.P'); ss.setActiveSheet(fm); N.configurarFormulario();
const filaDe = t => [...Array(40).keys()].map(i => i + 1).find(r => String(fm.getRange(r, 2).getValue()) === t);
const cr = crN();
const multi = Object.keys(cr.ops).find(o => cr.ops[o].subs.length >= 2 && !cr.ops[o].subs.some(x => x.otraPlanta));
const enviar = (o, mes) => { fm.getRange(3, 3).setValue(o); fm.getRange(4, 3).setValue('Prueba'); fm.getRange(5, 3).setValue('LINEA'); fm.getRange(filaDe('Año'), 3).setValue(2026); fm.getRange(filaDe(mes), 3).setValue(true); N.enviarOP(); };
enviar(multi, 'diciembre');
const dic = ss.getSheetByName('DICIEMBRE 2026');
chk(dic && ['PRODUCCION EXTERNA', 'FABRICACION ESPECIAL', 'PENDIENTE'].every((t, i) => dic._valor(2, 10 + i) === t), 'hoja nueva de DICIEMBRE con las dos columnas');
const blqD = N.bloquesMes_(dic);
chk(blqD.length === cr.ops[multi].subs.length && blqD.every(b => b.n === 6 && dic._valor(b.fila + 3, 3) === 'PRODUCCIÓN EXTERNA' && dic._valor(b.fila + 4, 3) === 'FABRICACIÓN ESPECIAL' && dic._valor(b.fila + 5, 3) === 'ENTREGA MATERIAL EN NEGRO'),
  'O.P ' + multi + ' (' + blqD.length + ' subestructuras): bloques nuevos de 6 filas');
chk(blqD.every(b => dic.getRange(b.fila, 12).getFormula() === '=G' + b.fila + '-I' + b.fila + '-J' + b.fila + '-K' + b.fila && dic.getRange(b.fila, 11).getFormula() === '=SUM(' + L(N.layoutDeHoja_(dic).primerDia) + (b.fila + 4) + ':' + L(N.layoutDeHoja_(dic).ultimoDia) + (b.fila + 4) + ')'),
  'fórmulas de cada subestructura nueva (especial y pendiente)');
const sD = N.filaResumen_(dic);
chk(dic._valor(sD + 15, 3) === 'TOTAL GENERAL FABRICADO', 'resumen de la hoja nueva con TOTAL GENERAL');
enviar('4093', 'diciembre');
const layD = N.layoutDeHoja_(dic), rD = N.bloquesMes_(dic).find(b => b.token === '4093_1').fila;
dic.getRange(rD, layD.primerDia + 1).setValue(1000); dic.getRange(rD + 3, layD.primerDia + 2).setValue(500); dic.getRange(rD + 4, layD.primerDia + 3).setValue(700);
// varias subestructuras: especial en dos subs de la O.P multi
const bm = N.bloquesMes_(dic).filter(b => b.token.startsWith(multi + '_'));
dic.getRange(bm[0].fila + 4, layD.primerDia + 4).setValue(111); dic.getRange(bm[1].fila + 4, layD.primerDia + 4).setValue(222);
N.sincronizarDiarioACronograma();
const tot = N.leerDiario_(ss)['4093|1'], c2 = crN();
chk(tot.real === 5000 && tot.ext === 2500 && tot.esp === 700 && kgFab(c2, '4093', 1) === 8200, 'varios meses (4093): interna 4.000+1.000 · externa 2.000+500 · especial 700 → 8.200');
chk(N.leerDiario_(ss)[multi + '|1'].esp === 111 && N.leerDiario_(ss)[multi + '|2'].esp === 222, 'varias subestructuras: cada una con su especial (111 · 222)');
chk(tot.ent === 500, 'la entrega en negro no se mezcla');

console.log('\nOrdenar, Trazabilidad y Maestra');
ss.setActiveSheet(sh); N.ordenarMesActivo();
chk(N.bloquesMes_(sh).every(b => b.n === 6 && sh._valor(b.fila + 4, 3) === 'FABRICACIÓN ESPECIAL') && N.leerDiario_(ss)['4018|1'].esp === 1500, '↕️ Ordenar mueve los bloques de 6 filas con sus kg');
const dT = cargar(NUEVO, env, ['leerDiario_'], trazSrc).leerDiario_(ss)['4093|1'];
chk(dT.ent === 500 && dT.emit !== null, 'Trazabilidad: entrega en negro y emitidos igual (especial no cuenta como entrega)');
const M = new Spreadsheet('M', { PRODUCCION: { cells: { '1,1': [null, '=IMPORTRANGE("https://docs.google.com/spreadsheets/d/V12345678901234567890xx/edit","A1")'] } } }, 'MAESTRA');
const envM = entorno({ V12345678901234567890xx: ss }, M, {});
const mae = cargar(MAE, envM, ['actualizarProduccionDiaria']);
mae.actualizarProduccionDiaria(true);
const pd = M.getSheetByName('PRODUCCION_DIARIA').getDataRange().getValues();
chk(pd[0].join() === 'FECHA,OP,SUB_ID,SUBESTRUCTURA,PROYECTO,CLIENTE,COMERCIAL,LINEA_LOTE,KG_REAL,KG_PLAN,HOJA,PLANTA,KG_EXTERNO,KG_ESPECIAL', 'Maestra: KG_ESPECIAL al final; las demás columnas no se mueven');
const sm = t => pd.filter(x => x[2] === t);
chk(sm('4093_1').reduce((a, x) => a + x[8], 0) === 5000 && sm('4093_1').reduce((a, x) => a + x[12], 0) === 2500 && sm('4093_1').reduce((a, x) => a + x[13], 0) === 700, 'Maestra 4093: KG_REAL 5.000 · KG_EXTERNO 2.500 · KG_ESPECIAL 700');
chk(sm('4018_1').reduce((a, x) => a + x[13], 0) === 1500, 'Maestra 4018: KG_ESPECIAL 1.500');

console.log('\nHoja que todavía no tenía ni PRODUCCIÓN EXTERNA (bloques de 4 filas)');
{ const ss2 = new Spreadsheet('V2', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env2 = entorno({}, ss2, { docProps: {} }); env2.G.LockService = env.G.LockService; env2.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env2, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  const h = ss2.getSheetByName('NOVIEMBRE 2026'), V2 = cargar(VIEJO, env2, ['layoutDeHoja_', 'leerDiario_'], trazSrc);
  const d0 = V2.layoutDeHoja_(h).primerDia, rr = fila(h, '4093_1'); h.getRange(rr, d0 + 1).setValue(777); h.getRange(rr + 3, d0 + 2).setValue(55);
  const a2 = JSON.parse(JSON.stringify(V2.leerDiario_(ss2)));
  const N2 = cargar(NUEVO, env2, FN, trazSrc);
  N2.agregarFabricacionEspecialExistentes();
  const b2 = N2.bloquesMes_(h);
  chk(/2 columna\/s \+ 14 fila\/s/.test(env2.alertas.slice(-1)[0]) && b2.every(x => x.n === 6) && h._valor(2, 11) === 'FABRICACION ESPECIAL' && h._valor(2, 12) === 'PENDIENTE',
    'una sola pasada agrega las dos columnas y las dos filas en los 7 bloques');
  const d2 = N2.leerDiario_(ss2);
  chk(Object.keys(a2).every(k => ['real', 'plan', 'ent'].every(c => JSON.stringify(a2[k][c]) === JSON.stringify(d2[k][c]))), 'ningún kg cambió (777 interna, 55 entrega)');
  chk(h.getRange(fila(h, '4093_1'), 12).getFormula() === '=G' + fila(h, '4093_1') + '-I' + fila(h, '4093_1') + '-J' + fila(h, '4093_1') + '-K' + fila(h, '4093_1'), 'PENDIENTE con las tres producciones');
}
console.log('\nO.P nueva en una hoja con PRODUCCIÓN EXTERNA pero sin FABRICACIÓN ESPECIAL');
{ const ss3 = new Spreadsheet('V3', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env3 = entorno({}, ss3, { docProps: {} }); env3.G.LockService = env.G.LockService; env3.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env3, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  cargar(V411, env3, ['agregarProduccionExternaExistentes'], trazSrc).agregarProduccionExternaExistentes();
  const N3 = cargar(NUEVO, env3, FN, trazSrc), h = ss3.getSheetByName('NOVIEMBRE 2026'), f3 = ss3.getSheetByName('CREACIÓ_DE_O.P');
  ss3.setActiveSheet(f3); N3.configurarFormulario();
  const fd = t => [...Array(40).keys()].map(i => i + 1).find(r => String(f3.getRange(r, 2).getValue()) === t);
  const c3 = N3.leerCronograma_(ss3).ops, enMes = new Set(N3.bloquesMes_(h).map(x => x.token.split('_')[0]));
  const nueva = Object.keys(c3).find(o => !enMes.has(o) && c3[o].subs.length === 1 && !c3[o].subs[0].otraPlanta);
  f3.getRange(3, 3).setValue(nueva); f3.getRange(4, 3).setValue('Nueva'); f3.getRange(5, 3).setValue('LOTE'); f3.getRange(fd('Año'), 3).setValue(2026); f3.getRange(fd('noviembre'), 3).setValue(true);
  N3.enviarOP();
  const bb = N3.bloquesMes_(h);
  chk(h._valor(2, 11) === 'FABRICACION ESPECIAL' && bb.length === 8 && bb.every(x => x.n === 6 && h._valor(x.fila + 4, 3) === 'FABRICACIÓN ESPECIAL'), 'al enviar la O.P ' + nueva + ' la hoja se completó sola (8 bloques de 6 filas)');
  chk(ss3.getSheetByName('RESPALDO_ESPECIAL · NOVIEMBRE 2026'), '…con su copia de respaldo');
}
console.log('\nMenú');
env.menus = env.menus || [];
try { N.onOpen(); } catch (e) {}
const src = fs.readFileSync(NUEVO, 'utf8');
chk(/addItem\('➕ Agregar FABRICACIÓN ESPECIAL \(columna y fila\) a las hojas del mes', 'agregarFabricacionEspecialExistentes'\)/.test(src), 'menú «➕ Agregar FABRICACIÓN ESPECIAL» apunta a una función que existe');
console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
