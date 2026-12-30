'use strict';
// Prueba · PLANEACIÓN EXTERNA y ESPECIAL (Producción V2 v4.13 + Maestra v4.19). Corre desde /home/claude/sim.
process.env.TZ = 'America/Bogota';
const fs = require('fs');
const { Spreadsheet, entorno, cargar } = require('/home/claude/sim/gsim_rep.js');
const VIEJO = '/home/claude/respaldos/externa/PRODUCCION_V2_prod_bog_v4.10.gs';
const V411 = "/home/claude/respaldos/especial/PRODUCCION_V2_v4.11_repo.gs";
const V412 = "/home/claude/respaldos/planeacion/PRODUCCION_V2_v4.12.gs";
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
const FN = ['enviarOP', 'agregarFilaEntregaExistentes', 'agregarProduccionExternaExistentes', 'agregarFabricacionEspecialExistentes', 'agregarPlaneacionesExistentes',
  'sincronizarDiarioACronograma', 'leerCronograma_', 'leerDiario_', 'layoutDeHoja_', 'filaResumen_', 'configurarFormulario', 'ordenarMesActivo', 'bloquesMes_',
  'onOpen', 'limpiarOPsSinComercial', 'capTraz', 'trazResumirProduccion_'];
const trazSrc = fs.readFileSync(TRAZ, 'utf8') + '\nvar __CAP = []; trazDesdeProduccion_ = function (p, f) { __CAP.push(f); return { filas: f.length, log: "" }; }; function capTraz() { return __CAP; }';
const L = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const fila = (h, tok) => { for (let r = 3; r < 300; r++) if (String(h._valor(r, 3)).startsWith('OP ' + tok + ' ')) return r; return 0; };
const fEtq = (h, r, etq) => { for (let k = 1; k <= 9; k++) { const t = String(h._valor(r + k, 3)); if (t.startsWith('OP ')) return 0; if (t === etq) return r + k; } return 0; };
const V = cargar(VIEJO, env, FN, trazSrc);
const sh = ss.getSheetByName('NOVIEMBRE 2026');
V.agregarFilaEntregaExistentes();
cargar(V411, env, FN, trazSrc).agregarProduccionExternaExistentes();
// ---- estado de hoy: v4.12 (6 filas) con kg registrados ----
const E = cargar(V412, env, FN, trazSrc);
E.agregarFabricacionEspecialExistentes();
const D0 = E.layoutDeHoja_(sh).primerDia;
const datos = { '4093_1': { int: [2000, 2000], ext: [1000, 1000], esp: [300], plan: [1500], ent: [500], H: 24000 }, '4018_1': { int: [4000], plan: [4000] }, '4081_2': { int: [300], ent: [300] } };
for (const [tok, d] of Object.entries(datos)) { const r = fila(sh, tok);
  (d.int || []).forEach((v, i) => sh.getRange(r, D0 + 2 + i).setValue(v)); (d.plan || []).forEach((v, i) => sh.getRange(r + 1, D0 + 2 + i).setValue(v));
  (d.ext || []).forEach((v, i) => sh.getRange(fEtq(sh, r, 'PRODUCCIÓN EXTERNA'), D0 + 6 + i).setValue(v));
  (d.esp || []).forEach((v, i) => sh.getRange(fEtq(sh, r, 'FABRICACIÓN ESPECIAL'), D0 + 8 + i).setValue(v));
  (d.ent || []).forEach((v, i) => sh.getRange(fEtq(sh, r, 'ENTREGA MATERIAL EN NEGRO'), D0 + 5 + i).setValue(v));
  if (d.H) sh.getRange(r, 8).setValue(d.H); }
E.sincronizarDiarioACronograma();
const antes = JSON.parse(JSON.stringify(E.leerDiario_(ss)));
const CR = ss.getSheetByName('Cronograma');
const kgFab = (cr, o, n) => Number(CR._valor(cr.ops[o].subs[n - 1].filaKg, cr.C.KG_AV)) || 0, est = (cr, o, n) => CR._valor(cr.ops[o].subs[n - 1].filaKg, cr.C.ESTADO);
const kgAntes = kgFab(E.leerCronograma_(ss), '4093', 1);
sh.getRange(2, 1, fila(sh, '4018_1') + 6 - 1, 41).createFilter();
sh._filtro.crit[3] = { ocultos: [String(sh._valor(fila(sh, '4095_1'), 3))] };
const sR0 = E.filaResumen_(sh);
sh.getRange(sR0 + 17, 4).setValue('Nota del supervisor: revisar cierre');   // una nota debajo del resumen (s+17)
chk(sh._valor(2, 11) === 'FABRICACION ESPECIAL' && kgAntes === 6300 && ocultas(sh).length === 1, 'preparación: hoja como hoy (6 filas), 4093 con 4.000 interna + 2.000 externa + 300 especial, filtro activo y una nota debajo del resumen');

const N = cargar(NUEVO, env, FN, trazSrc);
console.log('\nMigración (menú ➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL)');
N.agregarPlaneacionesExistentes();
const msg = env.alertas.slice(-1)[0];
chk(/NOVIEMBRE 2026: 14 fila\/s/.test(msg) && !/columna/.test(msg.split('\n')[1]), 'dos filas por bloque (7 bloques = 14), sin columnas nuevas · ' + (msg.split('\n')[1] || '').trim());
const ORDEN = ['PLANEADO', 'DIFERENCIA', 'PRODUCCIÓN EXTERNA', 'PLANEACIÓN EXTERNA', 'FABRICACIÓN ESPECIAL', 'PLANEACIÓN ESPECIAL', 'ENTREGA MATERIAL EN NEGRO'];
const blq = N.bloquesMes_(sh);
chk(blq.length === 7 && blq.every(b => b.n === 8 && ORDEN.every((t, i) => sh._valor(b.fila + 1 + i, 3) === t)), 'los 7 bloques quedan con 8 filas en el orden pedido');
chk(['REPORTE A LA FECHA', 'PRODUCCION EXTERNA', 'FABRICACION ESPECIAL', 'PENDIENTE'].every((t, i) => sh._valor(2, 9 + i) === t) && N.layoutDeHoja_(sh).primerDia === D0, 'columnas iguales (I:L) y los días no se corren');
const FON = global.FONDOS[sh.name], col3 = c => Object.entries(FON).filter(([k, v]) => k.endsWith(',3') && v === c).length;
chk(col3('#f0f6fc') >= 7 && col3('#f4effb') >= 7, 'PLANEACIÓN EXTERNA azul claro y PLANEACIÓN ESPECIAL morado claro (tonos más suaves que su fila real)');
const r93 = fila(sh, '4093_1'), lay = N.layoutDeHoja_(sh), D = lay.primerDia;
chk(sh.merges.some(m => m.r === r93 && m.c === 2 && m.nr === 8), 'LÍNEA combinada en las 8 filas');
chk(sh.getRange(r93, 10).getFormula() === '=SUM(' + L(D) + (r93 + 3) + ':' + L(lay.ultimoDia) + (r93 + 3) + ')' && sh.getRange(r93, 11).getFormula() === '=SUM(' + L(D) + (r93 + 5) + ':' + L(lay.ultimoDia) + (r93 + 5) + ')',
  'J y K siguen sumando solo sus filas reales (externa fila +3, especial fila +5)');
chk(sh.getRange(r93, 12).getFormula() === '=G' + r93 + '-I' + r93 + '-J' + r93 + '-K' + r93 && sh.getRange(r93 + 2, D).getFormula() === '=' + L(D) + r93 + '-' + L(D) + (r93 + 1), 'PENDIENTE y DIFERENCIA (interna − PLANEADO) sin cambio');
chk(sh.getRange(r93 + 4, lay.colTotal).getFormula() === '=SUM(' + L(D) + (r93 + 4) + ':' + L(lay.ultimoDia) + (r93 + 4) + ')' && Number(sh._valor(r93 + 4, D)) === 0, 'las filas nuevas empiezan en 0 con su total del mes');
const r95 = fila(sh, '4095_1');
chk(fEtq(sh, r95, 'PLANEACIÓN ESPECIAL') && ocultas(sh).length === 1 && ocultas(sh)[0] === r95, 'la O.P oculta por el filtro también quedó completa y el filtro vuelve con su criterio');
chk(sh._filtro.fin >= fila(sh, '4018_1') + 7, 'el filtro se amplió a las filas nuevas');
chk(ss.getSheetByName('RESPALDO_PLANEACION · NOVIEMBRE 2026') && ss.getSheetByName('RESPALDO_PLANEACION · NOVIEMBRE 2026').hidden, 'copia oculta RESPALDO_PLANEACION antes de migrar');
const s = N.filaResumen_(sh);
const etqR = ['TOTAL PRODUCCIÓN EXTERNA', 'TOTAL FABRICACIÓN ESPECIAL', 'TOTAL GENERAL FABRICADO', 'TOTAL PLANEACIÓN EXTERNA', 'TOTAL PLANEACIÓN ESPECIAL', 'TOTAL GENERAL PLANEADO', 'DIFERENCIA GENERAL', 'CUMPLIMIENTO GENERAL'];
chk(etqR.every((t, i) => sh._valor(s + 13 + i, 3) === t), 'resumen: externa, especial, general fabricado + planeación externa, especial, general planeado, diferencia y cumplimiento general');
chk(sh._valor(s, 3) === 'TOTAL REAL INF. PRODUCCION' && /"OP\*"/.test(sh.getRange(s, D).getFormula()) && /"PLANEADO"/.test(sh.getRange(s + 1, D).getFormula()), 'TOTAL REAL INF. PRODUCCION y TOTAL PLANEADO siguen siendo la interna');
const X = L(D);
chk(sh.getRange(s + 18, D).getFormula() === '=' + X + (s + 1) + '+' + X + (s + 16) + '+' + X + (s + 17) && sh.getRange(s + 19, D).getFormula() === '=' + X + (s + 15) + '-' + X + (s + 18)
  && sh.getRange(s + 20, D).getFormula() === '=IF(' + X + (s + 18) + '>0,' + X + (s + 15) + '/' + X + (s + 18) + ',"")', 'general planeado = interna + externa + especial · diferencia y cumplimiento (sin dividir entre 0)');
chk(sh.getRange(s + 2, D).getFormula() === '=' + X + (s + 15) + '-' + X + (s + 18) && sh.getRange(s + 3, D).getFormula().includes(X + (s + 18)) && sh.getRange(s + 8, D).getFormula().includes(X + (s + 18)) && sh.getRange(s + 7, D).getFormula().includes(X + (s + 15)),
  'DIFERENCIA, % DESVIACIÓN y semanas (real / planeado) comparan general contra general');
chk(String(sh._valor(s + 21, 4)).startsWith('Nota del supervisor') && !String(sh._valor(s + 17, 4)).startsWith('Nota'), 'la nota que estaba debajo del resumen bajó justo debajo de CUMPLIMIENTO GENERAL (no se escribió encima)');
const desp = N.leerDiario_(ss);
chk(Object.keys(antes).every(k => ['real', 'plan', 'ent', 'emit', 'ext', 'esp'].every(c => JSON.stringify(antes[k][c]) === JSON.stringify(desp[k][c])) && desp[k].planExt === 0 && desp[k].planEsp === 0),
  'ningún kg cambió (interna, planeado, externa, especial, entrega, emitidos); planeaciones nuevas en 0');
N.sincronizarDiarioACronograma();
chk(kgFab(N.leerCronograma_(ss), '4093', 1) === kgAntes, '«Kg Fabricados» igual después de migrar (' + kgAntes + ')');
N.agregarPlaneacionesExistentes();
chk(/ya tienen PLANEACIÓN/.test(env.alertas.slice(-1)[0]) && N.bloquesMes_(sh).every(b => b.n === 8), 'repetir la migración: no agrega nada');
N.agregarFabricacionEspecialExistentes(); N.agregarProduccionExternaExistentes(); N.agregarFilaEntregaExistentes();
chk(N.bloquesMes_(sh).every(b => b.n === 8) && etqR.every((t, i) => sh._valor(s + 13 + i, 3) === t), 'los menús anteriores (especial, externa, entrega) no duplican filas ni el resumen');

console.log('\nCasos de planeación');
const crN = () => N.leerCronograma_(ss), dia = (r, etq) => etq ? fEtq(sh, r, etq) : r;
const pon = (tok, etq, d, kg) => sh.getRange(etq === 'OP' ? fila(sh, tok) : (etq === 'PLANEADO' ? fila(sh, tok) + 1 : fEtq(sh, fila(sh, tok), etq)), D + d).setValue(kg);
// 4018_1: planeación en las tres categorías + real en las tres (una por encima del plan)
pon('4018_1', 'PLANEACIÓN EXTERNA', 5, 1500); pon('4018_1', 'PRODUCCIÓN EXTERNA', 5, 2000);
pon('4018_1', 'PLANEACIÓN ESPECIAL', 7, 1000); pon('4018_1', 'FABRICACIÓN ESPECIAL', 7, 500);
// 4095_1: solo planeación externa, sin real (planeación sin fabricación)
pon('4095_1', 'PLANEACIÓN EXTERNA', 3, 800);
// 4081_2: solo planeación especial (días 10 y 20) · real especial sin planear en otro día
pon('4081_2', 'PLANEACIÓN ESPECIAL', 10, 400); pon('4081_2', 'PLANEACIÓN ESPECIAL', 20, 600);
const k18 = kgFab(crN(), '4018', 1);
N.sincronizarDiarioACronograma();
const d2 = N.leerDiario_(ss), c2 = crN();
chk(d2['4018|1'].plan === 4000 && d2['4018|1'].planExt === 1500 && d2['4018|1'].planEsp === 1000, 'tres categorías: plan interno 4.000 · externo 1.500 · especial 1.000, cada uno por separado');
chk(d2['4018|1'].real === 4000 && d2['4018|1'].ext === 2000 && d2['4018|1'].esp === 500 && kgFab(c2, '4018', 1) === 6500, '«Kg Fabricados» 4018 = 4.000 + 2.000 + 500 = 6.500 (lo planeado no suma)');
chk(kgFab(c2, '4095', 1) === kgFab(E.leerCronograma_(ss), '4095', 1) && d2['4095|1'].planExt === 800 && d2['4095|1'].ext === 0, 'planeación sin fabricación (4095): no cambia el avance');
chk(d2['4081|2'].planEsp === 1000 && d2['4081|2'].plan === 0, 'solo planeación especial (4081_2): 1.000 kg');
chk(d2['4093|1'].plan === 1500 && d2['4093|1'].planExt === 0, 'solo planeación interna (4093): igual que antes');
N.sincronizarDiarioACronograma();
chk(kgFab(crN(), '4018', 1) === 6500, 'sincronizar otra vez: no duplica');
console.log('\nTrazabilidad (fechas previstas y KG_PLANEADOS)');
const traz = () => { op.docProps.PLANTA = 'BARRANQUILLA'; const NT = cargar(NUEVO, env, FN, trazSrc); NT.sincronizarDiarioACronograma(); delete op.docProps.PLANTA; const c = NT.capTraz(); return c[c.length - 1]; };
const ult = traz(), t = (o, n) => ult.find(x => x.op === o && x.n === n);
const res = N.trazResumirProduccion_([t('4081', 2)], new Date())[0], res18 = N.trazResumirProduccion_([t('4018', 1)], new Date())[0];
const fmt = d => d instanceof Date ? d.getDate() + '/' + (d.getMonth() + 1) : d;
chk(res[5] === 1000 && fmt(res[6]) === '11/11' && fmt(res[7]) === '21/11', 'solo especial (4081_2): KG_PLANEADOS 1.000, inicio 11/11 y fin 21/11 previstos desde PLANEACIÓN ESPECIAL');
chk(res18[5] === 6500 && fmt(res18[6]) === '3/11' && fmt(res18[7]) === '8/11', 'tres categorías (4018): KG_PLANEADOS 6.500 y fechas del primer al último día planeado en cualquiera (' + fmt(res18[6]) + ' – ' + fmt(res18[7]) + ')');
chk(t('4093', 1).ent === 500 && t('4081', 2).ent === 300, 'entrega en negro hacia Galvanizado / Logística sin cambio');

console.log('\nO.P nueva, varios meses / años, varias subestructuras');
const fm = ss.getSheetByName('CREACIÓ_DE_O.P'); ss.setActiveSheet(fm); N.configurarFormulario();
const filaDe = tx => [...Array(40).keys()].map(i => i + 1).find(r => String(fm.getRange(r, 2).getValue()) === tx);
const cr = crN();
const multi = Object.keys(cr.ops).find(o => cr.ops[o].subs.length >= 2 && !cr.ops[o].subs.some(x => x.otraPlanta));
const enviar = (o, mes, anio) => { fm.getRange(3, 3).setValue(o); fm.getRange(4, 3).setValue('Prueba'); fm.getRange(5, 3).setValue('LINEA'); fm.getRange(filaDe('Año'), 3).setValue(anio || 2026); fm.getRange(filaDe(mes), 3).setValue(true); N.enviarOP(); };
enviar(multi, 'diciembre');
const dic = ss.getSheetByName('DICIEMBRE 2026'), bD = N.bloquesMes_(dic);
chk(dic && bD.length === cr.ops[multi].subs.length && bD.every(b => b.n === 8 && ORDEN.every((tx, i) => dic._valor(b.fila + 1 + i, 3) === tx)), 'mes nuevo: O.P ' + multi + ' con ' + bD.length + ' subestructuras en bloques de 8 filas');
const sD = N.filaResumen_(dic);
chk(etqR.every((tx, i) => dic._valor(sD + 13 + i, 3) === tx), 'resumen completo en la hoja nueva');
enviar('4018', 'enero', 2027);
const ene = ss.getSheetByName('ENERO 2027'), layE = N.layoutDeHoja_(ene), rE = fila(ene, '4018_1');
chk(ene && N.bloquesMes_(ene).every(b => b.n === 8), 'otro año (ENERO 2027): bloque de 8 filas');
ene.getRange(fEtq(ene, rE, 'PLANEACIÓN EXTERNA'), layE.primerDia + 14).setValue(700);
ene.getRange(fEtq(ene, rE, 'PRODUCCIÓN EXTERNA'), layE.primerDia + 14).setValue(900);
const bm = N.bloquesMes_(dic).filter(b => b.token.startsWith(multi + '_')), layD = N.layoutDeHoja_(dic);
dic.getRange(fEtq(dic, bm[0].fila, 'PLANEACIÓN ESPECIAL'), layD.primerDia + 4).setValue(111); dic.getRange(fEtq(dic, bm[1].fila, 'PLANEACIÓN EXTERNA'), layD.primerDia + 4).setValue(222);
N.sincronizarDiarioACronograma();
const d3 = N.leerDiario_(ss), u3 = traz();
chk(d3['4018|1'].planExt === 2200 && d3['4018|1'].ext === 2900 && kgFab(crN(), '4018', 1) === 7400, 'varios meses y años (4018): planeación externa 1.500 + 700, real 2.000 + 900 → «Kg Fabricados» 7.400');
const r18b = N.trazResumirProduccion_([u3.find(x => x.op === '4018' && x.n === 1)], new Date())[0];
chk(fmt(r18b[7]) === '15/1' && r18b[7].getFullYear() === 2027, 'fecha fin prevista pasa a 15/01/2027 (planeación externa del otro año)');
chk(d3[multi + '|1'].planEsp === 111 && d3[multi + '|2'].planExt === 222, 'varias subestructuras: cada una con su propia planeación');
console.log('\nOrdenar, borrar y Maestra');
ss.setActiveSheet(sh); N.ordenarMesActivo();
chk(N.bloquesMes_(sh).every(b => b.n === 8) && N.leerDiario_(ss)['4018|1'].planEsp === 1000, '↕️ Ordenar mueve los bloques de 8 filas con sus planeaciones');
const M = new Spreadsheet('M', { PRODUCCION: { cells: { '1,1': [null, '=IMPORTRANGE("https://docs.google.com/spreadsheets/d/V12345678901234567890xx/edit","A1")'] } } }, 'MAESTRA');
const envM = entorno({ V12345678901234567890xx: ss }, M, {});
cargar(MAE, envM, ['actualizarProduccionDiaria']).actualizarProduccionDiaria(true);
const pd = M.getSheetByName('PRODUCCION_DIARIA').getDataRange().getValues(), sm = (tk, c) => pd.filter(x => x[2] === tk).reduce((a, x) => a + (Number(x[c]) || 0), 0);
chk(pd[0].join() === 'FECHA,OP,SUB_ID,SUBESTRUCTURA,PROYECTO,CLIENTE,COMERCIAL,LINEA_LOTE,KG_REAL,KG_PLAN,HOJA,PLANTA,KG_EXTERNO,KG_ESPECIAL,KG_PLAN_EXTERNO,KG_PLAN_ESPECIAL', 'Maestra: KG_PLAN_EXTERNO y KG_PLAN_ESPECIAL al final');
chk(sm('4018_1', 9) === 4000 && sm('4018_1', 14) === 2200 && sm('4018_1', 15) === 1000 && sm('4018_1', 12) === 2900 && sm('4018_1', 13) === 500, 'Maestra 4018: plan 4.000 / 2.200 / 1.000 · real externa 2.900 · especial 500');
chk(sm('4095_1', 14) === 800 && pd.some(x => x[2] === '4095_1' && x[14] === 800 && !x[8] && !x[12]), 'Maestra guarda días con solo planeación externa');

console.log('\nHoja de 4 filas (sin externa ni especial) y O.P nueva en hoja de 6 filas');
{ const ss2 = new Spreadsheet('V2', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env2 = entorno({}, ss2, { docProps: {} }); env2.G.LockService = env.G.LockService; env2.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env2, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  const h = ss2.getSheetByName('NOVIEMBRE 2026'), V2 = cargar(VIEJO, env2, ['layoutDeHoja_', 'leerDiario_'], trazSrc);
  const d0 = V2.layoutDeHoja_(h).primerDia, rr = fila(h, '4093_1'); h.getRange(rr, d0 + 1).setValue(777); h.getRange(rr + 1, d0 + 1).setValue(600); h.getRange(rr + 3, d0 + 2).setValue(55);
  const a2 = JSON.parse(JSON.stringify(V2.leerDiario_(ss2)));
  const N2 = cargar(NUEVO, env2, FN, trazSrc);
  N2.agregarPlaneacionesExistentes();
  chk(/2 columna\/s \+ 28 fila\/s/.test(env2.alertas.slice(-1)[0]) && N2.bloquesMes_(h).every(b => b.n === 8 && ORDEN.every((tx, i) => h._valor(b.fila + 1 + i, 3) === tx)), 'una sola pasada: 2 columnas y 4 filas por bloque, en orden');
  const d2b = N2.leerDiario_(ss2);
  chk(Object.keys(a2).every(k => ['real', 'plan', 'ent'].every(c => JSON.stringify(a2[k][c]) === JSON.stringify(d2b[k][c]))), 'ningún kg cambió (777 interna, 600 planeado, 55 entrega)'); }
{ const ss3 = new Spreadsheet('V3', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env3 = entorno({}, ss3, { docProps: {} }); env3.G.LockService = env.G.LockService; env3.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env3, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  cargar(V411, env3, ['agregarProduccionExternaExistentes'], trazSrc).agregarProduccionExternaExistentes();
  cargar(V412, env3, ['agregarFabricacionEspecialExistentes'], trazSrc).agregarFabricacionEspecialExistentes();
  const N3 = cargar(NUEVO, env3, FN, trazSrc), h = ss3.getSheetByName('NOVIEMBRE 2026'), f3 = ss3.getSheetByName('CREACIÓ_DE_O.P');
  ss3.setActiveSheet(f3); N3.configurarFormulario();
  const fd = tx => [...Array(40).keys()].map(i => i + 1).find(r => String(f3.getRange(r, 2).getValue()) === tx);
  const c3 = N3.leerCronograma_(ss3).ops, enMes = new Set(N3.bloquesMes_(h).map(x => x.token.split('_')[0]));
  const nueva = Object.keys(c3).find(o => !enMes.has(o) && c3[o].subs.length === 1 && !c3[o].subs[0].otraPlanta);
  f3.getRange(3, 3).setValue(nueva); f3.getRange(4, 3).setValue('Nueva'); f3.getRange(5, 3).setValue('LOTE'); f3.getRange(fd('Año'), 3).setValue(2026); f3.getRange(fd('noviembre'), 3).setValue(true);
  N3.enviarOP();
  const bb = N3.bloquesMes_(h);
  chk(bb.length === 8 && bb.every(x => x.n === 8) && ss3.getSheetByName('RESPALDO_PLANEACION · NOVIEMBRE 2026'), 'O.P nueva ' + nueva + ' en una hoja de 6 filas: la hoja se completa sola (8 bloques de 8) y deja su respaldo');
  // borrar O.P que no viene de comercial: debe quitar las 8 filas del bloque
  const sep0 = N3.filaResumen_(h); const rNueva = fila(h, nueva + '_1');
  h.getRange(rNueva, 3).setValue('OP 9999_1 · NO EXISTE'); const nAntes = N3.bloquesMes_(h).length;
  env3.respuestaUi = 'YES'; env3.G.SpreadsheetApp.getUi().alert = function (a, b, c) { env3.alertas.push(String(b || a)); return c ? env3.G.SpreadsheetApp.getUi().Button.YES : undefined; };
  try { N3.limpiarOPsSinComercial(); } catch (e) { console.log('   (limpiar: ' + e.message + ')'); }
  chk(N3.bloquesMes_(h).length === nAntes - 1 && N3.filaResumen_(h) === sep0 - 8 && N3.bloquesMes_(h).every(x => x.n === 8), '🧹 Borrar O.P que no viene de comercial quita el bloque completo de 8 filas (sin dejar filas sueltas)'); }
console.log('\nTiempo máximo de Google: la migración se corta en orden y sigue en la próxima ejecución');
{ const ss4 = new Spreadsheet('V4', JSON.parse(fs.readFileSync('/home/claude/sim/v2_base.json')), 'PLANTILLA_LOOKER_PRODUCCION_V2');
  const env4 = entorno({}, ss4, { docProps: {} }); env4.G.LockService = env.G.LockService; env4.G.SpreadsheetApp.CopyPasteType = { PASTE_FORMAT: 'f' };
  cargar(VIEJO, env4, ['agregarFilaEntregaExistentes'], trazSrc).agregarFilaEntregaExistentes();
  cargar(V412, env4, ['agregarFabricacionEspecialExistentes'], trazSrc).agregarFabricacionEspecialExistentes();
  const h = ss4.getSheetByName('NOVIEMBRE 2026');
  h.getRange(2, 1, 20, 41).createFilter(); h._filtro.crit[4] = { ocultos: ['XX'] };
  const N4 = cargar(NUEVO, env4, FN, trazSrc), realNow = Date.now; let llamadas = 0;
  Date.now = () => realNow() + (++llamadas > 6 ? 10 * 60 * 1000 : 0);   // el reloj "salta" después de los primeros bloques
  N4.agregarPlaneacionesExistentes(); Date.now = realNow;
  const m1 = env4.alertas.slice(-1)[0], b1 = N4.bloquesMes_(h);
  chk(/⏳ Se alcanzó el tiempo máximo/.test(m1) && b1.some(x => x.n === 8) && b1.some(x => x.n === 6) && h._filtro && h._filtro.crit[4], 'primera ejecución cortada a tiempo: parte de los bloques en 8 filas, el resto igual, y el filtro vuelve');
  N4.agregarPlaneacionesExistentes();
  chk(N4.bloquesMes_(h).every(x => x.n === 8) && !/⏳/.test(env4.alertas.slice(-1)[0]), 'segunda ejecución: termina el resto sin duplicar'); }
console.log('\nMenú');
chk(/addItem\('➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL \(filas\) a las hojas del mes', 'agregarPlaneacionesExistentes'\)/.test(fs.readFileSync(NUEVO, 'utf8')), 'menú «➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL» apunta a una función que existe');
console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
