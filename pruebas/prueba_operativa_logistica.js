'use strict';
// Prueba · GESTIÓN OPERATIVA DE LOGÍSTICA (Trazabilidad v1.5.2 + Botones Logística v1.3.2 + Maestra v4.16)
// Simulador de Sheets con un evaluador mínimo de las fórmulas que intervienen (espejo, fin real, inicio encadenado).
const SIM = '/home/claude/sim/gsim_rep.js';
const { Spreadsheet, entorno, cargar, colLet } = require(SIM);
const TRAZ = '/home/claude/torre-de-control/apps-script/trazabilidad/TRAZABILIDAD.gs';
const BOT = '/home/claude/torre-de-control/apps-script/logistica/BOTONES_LOGISTICA.gs';
const MAE = process.env.MAE || '/home/claude/gas/maestra/Código.js';
const COM = '/home/claude/gas/comercial/Código.js';
const ID_L = '1u4G64iP2NC79BvMoDmGbXuy4RV5TlW00gQ4_HAvodhE', ID_M = '1v55aTL923MTMVXU2iuxYMATP0LePk6tUFyYx1jMsLj4';

// ---------- evaluador mínimo de fórmulas ----------
const tmp = new Spreadsheet('t', { H: { cells: {} } }); const ShP = tmp.getSheets()[0].constructor.prototype;
const numC = s => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const habil = (d, n) => { d = new Date(d); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) k++; } return d; };
ShP.getProtections = function () { const sh = this; return (global.PROTECCIONES || []).filter(p => p.hoja === sh.name && !p.quitada).map(p => ({ getDescription: () => p.desc, getRange: () => sh.getRange(p.a1.split(':')[0]), remove: () => { p.quitada = true; } })); };
function reglaCF(sh, a1, nombre) {   // regla de formato condicional con la API de Apps Script
  const m = a1.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/); const rg = sh.getRange(+m[2], numC(m[1]), +m[4] - +m[2] + 1, numC(m[3]) - numC(m[1]) + 1);
  const mk = rangos => ({ nombre, rangos, getRanges: () => rangos, copy: () => { let r2 = rangos; const b = { setRanges: x => { r2 = x; return b; }, build: () => mk(r2) }; return b; } });
  return mk([rg]);
}
const valOrig = ShP._valor;
ShP._valor = function (r, c, prof) {
  const x = this.cells.get(r + ',' + c); if (!x || !x.f) return valOrig.call(this, r, c);
  if ((prof || 0) > 30) return '';
  const ref = a => { const m = a.match(/^\$?([A-Z]+)\$?(\d+)$/); return this._valor(+m[2], numC(m[1]), (prof || 0) + 1); };
  let m;
  if ((m = x.f.match(/^=IF\(([A-Z]+\d+)=""[;,]""[;,]\1\)$/))) return ref(m[1]);
  if ((m = x.f.match(/^=([A-Z]+\d+)$/))) return ref(m[1]);
  if ((m = x.f.match(/^=IF\(OR\(([A-Z]+\d+)=""[;,]([A-Z]+\d+)=0\)[;,]""[;,]WORKDAY\.INTL\(/))) { const u = ref(m[1]), v = ref(m[2]); return (u === '' || !v) ? '' : habil(u, v - 1); }
  if ((m = x.f.match(/^=IF\(([A-Z]+\d+)=""[;,]""[;,]WORKDAY\(\1[;,]1/))) { const w = ref(m[1]); return w === '' ? '' : habil(w, 1); }
  return valOrig.call(this, r, c);
};

// ---------- Cronograma de Logística (estructura real: A..AK + trazabilidad AL..AT + calendario) ----------
const ENC = ['MES','OP','NOMBRE_OP','CLIENTE','COMERCIAL','KG_TOTAL_PROYECTO','NUM_PROCESOS','%_PARTICIPACION_PROCESO','%_PESO_SUBESTRUCTURA_PESO','%_PROGRESO_POR_SUBESTRUCTURA','NOMBRE_SUBESTRUCTURA','PESO_KG_SUBESTRUCTURA','Sede','DESCRIPCION_TAREAS','Asignado','ESTADO','%_APORTE_TAREA','%_EJECUCION_SUBESTRUCTURA','KG_AVANCE_ACUMULADO','AVANCE_REAL_%','FECHA_INICIO_TAREA_REAL','DURACION_DIAS_TAREAS_REAL\nIndividual','FECHA_FIN_TAREA_REAL','DURACION_PROCESO_REAL_DIAS','% _TAREA_REAL','%_TAREAS_INDIVIDUALES_REAL','%_TAREAS_ACUMULADO_REAL','%_DE_CUMPLIMIENTO_VS_PLANEACION','OBSERVACIONES','FECHA_ENTREGA_CLIENTE','FECHA_INICIO_TAREA_PLANEADO','DURACION_DIAS_TAREAS_PLANEADO\nIndividual','FECHA_FIN_TAREA_PLANEADO','DURACION_PROCESO_PLANEADO_DIAS','% _TAREA_PLANEADO','%_TAREAS_INDIVIDUALES_PLANEADO','%_TAREAS_ACUMULADO_PLANEADO',
  'FECHA_INICIO_PRODUCCION_PREVISTA','FECHA_FIN_PRODUCCION_PREVISTA','KG_EMITIDOS_A_FABRICACION','KG_RECIBIDOS_EN_NEGRO','%_RECEPCION_EN_NEGRO','FECHA_INICIO_ENTREGA_GALVANIZADO','FECHA_FIN_ENTREGA_GALVANIZADO','KG_ENTREGADOS_POR_GALVANIZADO','%_ENTREGA_GALVANIZADO'];
const D = (d, m, y) => new Date(y || 2026, m - 1, d);
function cronograma() {
  const cells = {};
  ENC.forEach((h, i) => { cells['5,' + (i + 1)] = [h, null]; });
  cells['4,38'] = ['TRAZABILIDAD ▸', null];
  cells['4,47'] = [{ d: '2026-04-06T00:00:00' }, null];
  for (let c = 48; c <= 54; c++) cells['4,' + c] = [null, '=' + colLet(c - 1) + '4+1'];
  cells['5,47'] = ['L', null];
  return { Cronograma: { cells, maxR: 400, maxC: 60 } };
}
const T = ['Recepción de material', 'Embalaje', 'Cargue'];
function bloqueOP(sh, fila, op, subs, sede) {   // escribe como lo deja Comercial (U encadenada desde la 2.ª tarea, V = planeada, W fórmula)
  let f = fila;
  subs.forEach((s, si) => {
    const f0 = f;
    T.forEach((t, ti) => {
      const r = f0 + ti;
      if (si === 0 && ti === 0) { sh.getRange(r, 1).setValue('Diciembre'); sh.getRange(r, 2).setValue(op); sh.getRange(r, 3).setValue('Pedido ' + op); }
      if (ti === 0) { sh.getRange(r, 11).setValue(s.nombre); sh.getRange(r, 12).setValue(s.kg); sh.getRange(r, 13).setValue(sede); }
      sh.getRange(r, 14).setValue(t); sh.getRange(r, 15).setValue('Sup. Logistica'); sh.getRange(r, 16).setValue(s.estado || 'Abierto');
      if (ti === 0) sh.getRange(r, 21).setValue(s.ini || '');
      else sh.getRange(r, 21).setValue('=IF(W' + (r - 1) + '="";"";WORKDAY(W' + (r - 1) + ';1;DIAS_FESTIVOS!$A$3:$A$20))');
      sh.getRange(r, 22).setValue('=AF' + r);
      sh.getRange(r, 23).setValue('=IF(OR(U' + r + '="";V' + r + '=0);"";WORKDAY.INTL(U' + r + ';V' + r + '-1;1;DIAS_FESTIVOS!$A$3:$A$20))');
      sh.getRange(r, 32).setValue([5, 2, 1][ti]);
    });
    sh.merges.push({ r: f0, c: 12, nr: 3, nc: 1 }, { r: f0, c: 11, nr: 3, nc: 1 });
    f += 3;
  });
  return f;
}

// ---------- montaje ----------
function montar() {
  global.NOTAS = {}; global.PROTECCIONES = []; global.VALIDACIONES = {}; global.FONDOS = {};
  const L = new Spreadsheet(ID_L, cronograma(), 'LOGISTICA'), M = new Spreadsheet(ID_M, { HOJA: { cells: {} } }, 'MAESTRA');
  const sh = L.getSheetByName('Cronograma');
  let f = bloqueOP(sh, 6, '4085', [{ nombre: 'Columnas', kg: 8733, ini: D(4, 9), estado: 'Terminado' }], 'BOGOTÁ');
  f = bloqueOP(sh, f, '4027', [{ nombre: 'LA MINA', kg: 4981, ini: D(1, 7) }, { nombre: 'LA TABLA', kg: 1135, ini: D(8, 7) }], 'BOGOTÁ');
  f = bloqueOP(sh, f, '4157', [{ nombre: 'Pedido 83', kg: 28521 }], 'BARRANQUILLA');
  // 4085: la 1.ª tarea con fechas digitadas y Terminado
  sh.getRange(6, 22).setValue(5);
  const files = { [ID_L]: L, [ID_M]: M };
  const env = entorno(files, L, {});
  env.G.LockService.getScriptLock = () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} });
  env.G.PropertiesService.getScriptProperties = () => ({ getProperty: k => (k === 'AREAS_PROTEGIDAS' ? JSON.stringify({ [ID_L]: 'LOGISTICA' }) : null), setProperty() {} });
  env.G.SpreadsheetApp.flush = () => {}; env.G.SpreadsheetApp.ProtectionType = { RANGE: 'RANGE' };
  const tz = cargar(TRAZ, env, ['trazPrepararOperativa_', 'trazLlenarOperativa_', 'trazColsOperativa_', 'trazOperativaFaltantes_', 'TRAZ', 'trazLlenarLogistica_', 'onEdit'], require('fs').readFileSync(BOT, 'utf8'));
  const ma = cargar(MAE, env, ['_alEditarArea', '_columnasArea', '_identidadFilas', '_actualizarBaseFilas', '_leerLineaBase', 'AUTORIZADOS_FECHAS']);
  return { L, M, sh, env, tz, ma };
}
let ok = 0, mal = 0;
const chk = (c, m) => { if (c) { ok++; console.log('  ✔ ' + m); } else { mal++; console.log('  ✘ ' + m); } };
const txt = v => v instanceof Date ? v.toLocaleDateString('es-CO') : String(v);
function editar(S, r, c, valor, correo) {   // la persona digita una celda: Sheets borra la fórmula y deja el valor; luego corre el activador de la Maestra
  const rg = S.sh.getRange(r, c); const ant = rg.getValue(); rg.setValue(valor);
  S.ma._alEditarArea({ range: rg, source: S.L, oldValue: ant instanceof Date ? undefined : String(ant), value: valor, user: { getEmail: () => correo || 'despachoindustrialbq@polyuprotec.com' } });
}
function lineaBase(S) {   // la línea base que deja «Instalar protección» (la Maestra ya la tiene en producción)
  const cols = S.ma._columnasArea(S.sh), ids = S.ma._identidadFilas(S.sh, cols, 'LOGISTICA', S.sh.getLastRow());
  const filas = []; for (let r = 6; r <= S.sh.getLastRow(); r++) filas.push(r);
  S.ma._actualizarBaseFilas(S.M, S.sh, cols, 'LOGISTICA', ids, filas, {});
}
const hist = S => { const h = S.M.getSheetByName('HISTORIAL_CAMBIOS'); return h ? h.getDataRange().getValues().slice(1) : []; };

// ================= PRUEBAS =================
let S = montar(); const sh = S.sh;
lineaBase(S);
const antes = {}; for (const [k, x] of sh.cells) antes[k] = JSON.stringify(x);
const colsAntes = S.ma._columnasArea(sh);

console.log('Preparar el bloque (botón de Logística, una sola vez)');
sh.filtradas = [12, 13, 14];   // filtro activo ocultando filas
const cc = S.tz.trazPrepararOperativa_(sh);
sh.cf = [reglaCF(sh, 'AT6:AX400', 'semaforo verde'), reglaCF(sh, 'AY6:BB400', 'calendario')];   // como quedó en el archivo real: el semáforo de AT se extendió al bloque
chk(cc && cc.oper.DESCRIPCION_TAREAS_LOGISTICA === 47 && cc.oper.FECHA_FIN_REAL_LOGISTICA === 50, 'bloque en AU:AX, justo después de %_ENTREGA_GALVANIZADO (AT)');
chk(sh.getRange(4, 47).getValue() === 'GESTIÓN OPERATIVA DE LOGÍSTICA ▸', 'título del bloque en la fila 4');
chk(sh.getRange(4, 51).getFormula() === '' && sh.getRange(4, 51).getValue() instanceof Date && sh.getRange(4, 52).getFormula() === '=AY4+1', 'el calendario se corrió 4 columnas y sus fórmulas siguen bien');
const r1 = S.tz.trazLlenarOperativa_(sh);
chk(r1.filas === 12 && r1.rechazadas.length === 0 && !r1.errorFormato, '12 tareas con espejo (3 O.P., 4 subestructuras), también en filas ocultas por el filtro');
chk(sh.cf.length === 2 && sh.cf[0].getRanges().map(g => g.getA1Notation()).join() === 'AT6:AT400' && sh.cf[1].getRanges()[0].getA1Notation() === 'AY6:BB400', 'el semáforo vuelve a aplicar solo a AT (ya no pinta de verde el bloque); el calendario no cambia');
chk((global.BORDES || []).some(b => b.a1 === 'AU6:AX17') && (global.BORDES || []).some(b => b.a1 === 'AU9:AX11' && b.estilo === 'SOLID_MEDIUM'), 'bloque con bordes (finos por fila y gruesos por subestructura)');
chk(global.FONDOS.Cronograma['6,48'] === '#fff2cc' && global.FONDOS.Cronograma['6,50'] === '#fff2cc' && global.FONDOS.Cronograma['6,47'] === '#eeeeee', 'inicio, duración y fin en amarillo (se digitan); descripción en gris');
chk(!(global.PROTECCIONES || []).some(p => p.desc.startsWith('GESTIÓN') && !p.quitada && p.a1.startsWith('AX')), 'fin real sin protección de aviso (ahora se digita)');

console.log('1) O.P. existente con fechas y duraciones');
chk(txt(sh.getRange(6, 47).getValue()) === 'Recepción de material' && txt(sh.getRange(6, 48).getValue()) === txt(D(4, 9)) && sh.getRange(6, 49).getValue() === 5, '4085: descripción, inicio 4/9 y duración 5 visibles sin digitar nada');
chk(txt(sh.getRange(6, 50).getValue()) === txt(sh.getRange(6, 23).getValue()) && sh.getRange(6, 50).getValue() !== '', 'fin real del bloque = W (' + txt(sh.getRange(6, 23).getValue()) + ')');
let difs = 0; for (const [k, v] of Object.entries(antes)) { const [r, c] = k.split(',').map(Number); if (c >= 47) continue; const x = sh.cells.get(k); if (!x || JSON.stringify(x) !== v) difs++; }
chk(difs === 0, 'columnas A..AT sin ningún cambio (datos y fórmulas)');

console.log('3) Varias subestructuras');
chk(txt(sh.getRange(12, 48).getValue()) === txt(D(8, 7)) && sh.getRange(12, 47).getValue() === 'Recepción de material' && sh.getRange(13, 48).getFormula().includes('U13'), '4027 sub 2 (LA TABLA): cada fila refleja su propia fila');

console.log('4) y 5) Digitar en el bloque → pasa a la columna original');
editar(S, 15, 48, D(4, 9));   // 4157 Recepción: inicio
editar(S, 15, 49, 5);         // duración
chk(txt(sh.getRange(15, 21).getValue()) === txt(D(4, 9)) && sh.getRange(15, 22).getValue() === 5, 'U15 = 04/09/2026 y V15 = 5 (columnas originales)');
chk(sh.getRange(15, 48).getFormula() === '=IF(U15="";"";U15)' && sh.getRange(15, 49).getFormula() === '=IF(V15="";"";V15)', 'las celdas del bloque vuelven a ser espejo (no queda dato duplicado)');
chk(txt(sh.getRange(15, 50).getValue()) === txt(D(10, 9)), 'fin real calculado por W: 10/09/2026 (se ve en el bloque)');
editar(S, 16, 49, 2); editar(S, 17, 49, 1);
chk(txt(sh.getRange(16, 21).getValue()) === txt(D(11, 9)) && txt(sh.getRange(16, 50).getValue()) === txt(D(14, 9)) && txt(sh.getRange(17, 50).getValue()) === txt(D(15, 9)),
  'Embalaje y Cargue: el inicio encadenado sigue funcionando (11/09 → 14/09 → 15/09)');
let H = hist(S);
chk(H.some(h => h[10] === 'Cambio permitido' && h[12] === 'U15' && h[7] === 'Fecha inicio real' && /GESTIÓN OPERATIVA/.test(h[11])), 'historial: «Cambio permitido» anotado en U15 (como si se digitara ahí)');
chk(!H.some(h => h[12] === 'V15'), 'una duración igual a la que ya había no genera historial');
const base = S.ma._leerLineaBase(S.M); const b15 = Object.values(base).find(b => b.op === '4157' && b.tarea === 'Recepción de material');
chk(b15 && txt(b15.iniReal) === txt(D(4, 9)) && b15.durReal === 5, 'línea base actualizada');

console.log('6) Fórmulas de duración y fecha fin');
chk(sh.getRange(15, 23).getFormula().startsWith('=IF(OR(U15') && sh.getRange(16, 21).getFormula().startsWith('=IF(W15'), 'W15 sigue siendo fórmula y U16 sigue encadenada');
chk(sh.getRange(9, 22).getFormula() === '=AF9', 'V de las filas no digitadas conserva su fórmula');

console.log('7) Tarea Terminado con fechas protegidas');
const u6 = txt(sh.getRange(6, 21).getValue());
editar(S, 6, 48, D(1, 10));
chk(txt(sh.getRange(6, 21).getValue()) === u6 && sh.getRange(6, 48).getFormula() === '=IF(U6="";"";U6)', 'no cambia U6 y el bloque vuelve al espejo');
H = hist(S); chk(H.some(h => h[10] === 'Intento bloqueado' && /Terminado/.test(h[11]) && h[3] === '4085'), 'historial: «Intento bloqueado» (con aviso)');
const aut = 'autorizado.prueba@polyuprotec.com'; S.ma.AUTORIZADOS_FECHAS.push(aut);   // hoy la lista de la Maestra está vacía
editar(S, 6, 48, D(5, 9), aut);
chk(txt(sh.getRange(6, 21).getValue()) === txt(D(5, 9)) && hist(S).some(h => h[10] === 'Cambio autorizado'), 'un usuario autorizado sí puede corregirla (Cambio autorizado)');

console.log('Columnas automáticas y valores no válidos');
editar(S, 15, 50, D(30, 9)); editar(S, 15, 47, 'otra tarea');
chk(txt(sh.getRange(15, 23).getValue()) === txt(D(30, 9)) && sh.getRange(15, 23).getFormula() === '' && sh.getRange(15, 22).getValue() === 5 && txt(sh.getRange(15, 50).getValue()) === txt(D(30, 9)), 'Maestra: fin digitado 30/09 → va directo a W15 (V15 no cambia) y el bloque lo muestra');
chk(hist(S).some(h => h[12] === 'W15' && h[7] === 'Fecha fin real' && h[10] === 'Cambio permitido'), 'historial: cambio en W15');
editar(S, 15, 50, '');
chk(sh.getRange(15, 23).getFormula().startsWith('=IF(OR(U15=""') && txt(sh.getRange(15, 23).getValue()) === txt(D(10, 9)), 'al borrar el fin del bloque, W15 vuelve a su fórmula (10/09)');
chk(sh.getRange(15, 47).getFormula() === '=IF(N15="";"";N15)' && sh.getRange(15, 14).getValue() === 'Recepción de material', 'descripción digitada se restaura; N no cambia');
editar(S, 16, 49, 'dos');
chk(sh.getRange(16, 22).getValue() === 2 && sh.getRange(16, 49).getFormula() === '=IF(V16="";"";V16)', 'duración no numérica: se rechaza');
editar(S, 30, 48, D(1, 9));
chk(sh.getRange(30, 48).getValue() === '' && sh.getRange(30, 21).getValue() === '', 'fila sin tarea: no se guarda nada');

console.log('Bogotá y Barranquilla independientes');
chk(txt(sh.getRange(9, 21).getValue()) === txt(D(1, 7)) && txt(sh.getRange(12, 21).getValue()) === txt(D(8, 7)), 'lo digitado en la 4157 (Barranquilla) no tocó la 4027 (Bogotá)');

console.log('Digitado que no alcanzó a pasar (como AW6:AW9 en el archivo real): la sincronización lo aplica con las mismas reglas');
sh.getRange(16, 48).setValue(D(20, 9)); sh.getRange(7, 49).setValue(8);   // fila 16 abierta · fila 7 (4085) Terminado
let r2 = S.tz.trazLlenarOperativa_(sh);
chk(txt(sh.getRange(16, 21).getValue()) === txt(D(20, 9)) && sh.getRange(16, 48).getFormula() !== '', 'fila abierta: pasa a U16');
chk(sh.getRange(7, 22).getFormula() === '=AF7' && sh.getRange(7, 49).getFormula() === '=IF(V7="";"";V7)' && r2.rechazadas.some(x => /^AW7: .*Terminado/.test(x)), 'fila Terminado: no cambia V7, vuelve el espejo y se informa en el mensaje del botón');

console.log('2) y 9) O.P. nueva desde Comercial y actualización desde Comercial');
let f = 6; while (String(sh.getRange(f, 14).getValue()).trim()) f++;
bloqueOP(sh, f, '4160', [{ nombre: 'Sub 1', kg: 1000 }, { nombre: 'Sub 2', kg: 500 }], 'BOGOTÁ');
chk(sh.getRange(f, 47).getFormula() === '', 'antes de sincronizar, la O.P. nueva aún no tiene espejo');
r2 = S.tz.trazLlenarOperativa_(sh);
chk(r2.filas === 18 && sh.getRange(f + 5, 47).getValue() === 'Cargue' && sh.getRange(f + 5, 50).getFormula() === '=IF(W' + (f + 5) + '="";"";W' + (f + 5) + ')', 'con la sincronización: 6 filas nuevas con espejo, sin duplicar');
// Comercial actualiza: reescribe datos de su parte (no toca U/V digitados ni columnas > AK)
sh.getRange(15, 4).setValue('GEB S.A.');
r2 = S.tz.trazLlenarOperativa_(sh);
chk(txt(sh.getRange(15, 48).getValue()) === txt(D(4, 9)) && r2.escritas === 0, 'después de actualizar desde Comercial: se conservan las fechas y no hay que reescribir nada');

console.log('10) Maestra y App');
const colsDesp = S.ma._columnasArea(sh);
chk(JSON.stringify(colsAntes) === JSON.stringify(colsDesp), 'la Maestra sigue leyendo U, V y W en las mismas columnas (importa A5:AK; el bloque está en AU:AX)');

console.log('11) Sin referencias circulares ni duplicados');
let circ = 0; for (const [k, x] of sh.cells) { if (!x.f) continue; const c = +k.split(',')[1];
  if (c >= 47 && c <= 50 && !/^=IF\((N|U|V|W)(\d+)=""[;,]""[;,]\1\2\)$/.test(x.f)) circ++;
  if (c < 47 && /\b(AU|AV|AW|AX)\d+/.test(x.f)) circ++; }
chk(circ === 0, 'el bloque solo mira N/U/V/W de su fila y ninguna columna original mira el bloque');
const ops = []; for (let r = 6; r <= sh.getLastRow(); r++) if (sh.getRange(r, 2).getValue()) ops.push(String(sh.getRange(r, 2).getValue()));
chk(new Set(ops).size === ops.length, 'sin O.P. duplicadas');

console.log('Activador simple de la plantilla (onEdit): pasa al momento aunque la protección de la Maestra no esté activa');
const editarSimple = (r, c, valor) => { const rg = sh.getRange(r, c); rg.setValue(valor); S.tz.onEdit({ range: rg, source: S.L, value: valor }); };
const fNueva = f;   // 4160 sub 1
editarSimple(fNueva, 48, D(1, 12));
chk(txt(sh.getRange(fNueva, 21).getValue()) === txt(D(1, 12)) && sh.getRange(fNueva, 48).getFormula() === '=IF(U' + fNueva + '="";"";U' + fNueva + ')', 'inicio 01/12 → U y vuelve el espejo');
editarSimple(fNueva, 50, D(4, 12));
chk(txt(sh.getRange(fNueva, 23).getValue()) === txt(D(4, 12)) && sh.getRange(fNueva, 23).getFormula() === '' && sh.getRange(fNueva, 50).getFormula() !== '', 'fin 04/12 → va directo a W y vuelve el espejo');
editarSimple(fNueva + 1, 49, 3);
chk(sh.getRange(fNueva + 1, 22).getValue() === 3 && txt(sh.getRange(fNueva + 1, 21).getValue()) === txt(D(7, 12)) && txt(sh.getRange(fNueva + 1, 50).getValue()) === txt(D(9, 12)), 'duración 3 en Embalaje → V; inicio encadenado 07/12 y fin 09/12');
const nToast = S.L.toasts.length, u8 = txt(sh.getRange(8, 21).getValue());
editarSimple(8, 48, D(1, 10));
chk(txt(sh.getRange(8, 21).getValue()) === u8 && sh.getRange(8, 48).getFormula() !== '' && S.L.toasts.length === nToast + 1 && /Terminado/.test(S.L.toasts.slice(-1)[0]), 'tarea Terminado: no cambia y avisa en pantalla');
editarSimple(fNueva + 2, 50, D(1, 11));
chk(sh.getRange(fNueva + 2, 50).getFormula() !== '' && /anterior/.test(S.L.toasts.slice(-1)[0]), 'fin anterior al inicio: se rechaza con aviso');
editarSimple(fNueva, 50, '');
chk(sh.getRange(fNueva, 23).getFormula().startsWith('=IF(OR(U' + fNueva) , 'borrar el fin en el bloque: W vuelve a calcularse sola');
editarSimple(fNueva, 47, 'x');
chk(sh.getRange(fNueva, 47).getFormula() !== '' && sh.getRange(fNueva, 14).getValue() === 'Recepción de material', 'descripción: se restaura');
const rgMulti = sh.getRange(fNueva + 3, 49, 2, 1); rgMulti.setValues([[2], [1]]); S.tz.onEdit({ range: rgMulti, source: S.L });
chk(sh.getRange(fNueva + 3, 22).getValue() === 2 && sh.getRange(fNueva + 4, 22).getValue() === 1, 'pegar varias celdas a la vez: cada una pasa a su fila');
editarSimple(2, 48, 'x'); S.tz.onEdit({ range: sh.getRange(6, 16), source: S.L });
chk(sh.getRange(2, 48).getValue() === 'x', 'ediciones fuera del bloque o del área de datos no se tocan');

console.log('Repetir la sincronización');
r2 = S.tz.trazLlenarOperativa_(sh);
chk(r2.escritas === 0 && r2.rechazadas.length === 0 && r2.aplicadas === 0, 'repetirla no cambia nada');
console.log('\n→ ' + ok + ' ok / ' + mal + ' fallas');
