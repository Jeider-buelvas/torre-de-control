// ════════════════════════════════════════════════════════════════════════════
//  TRAZABILIDAD — Producción → Galvanizado → Logística   (v1.5.2 · 15-12-2026)
//  Mismo archivo en 4 proyectos: Producción V2 Bogotá, Producción V2 Barranquilla,
//  Galvanizado y Logística. No cambia nada de lo que ya existe en esos archivos.
//
//  Unidad de seguimiento: O.P. + subestructura + planta (nunca solo la O.P.).
//
//  PRODUCCIÓN (cada hora y con 🔄 Sincronizar diario → Cronograma):
//    calcula por subestructura de su planta: fecha de inicio PREVISTA (primer día con
//    PLANEADO > 0), fecha de fin PREVISTA (v1.4: ÚLTIMO día con PLANEADO > 0, en todas las
//    hojas mensuales) y kg ENTREGADOS EN NEGRO (suma de la fila
//    ENTREGA MATERIAL EN NEGRO; no se mezcla con TOTAL REAL INF. PRODUCCION).
//    Deja ese resumen en una hoja oculta TRAZ_PRODUCCION_<PLANTA> dentro de Galvanizado
//    y de Logística, y actualiza sus columnas.
//  GALVANIZADO: columnas nuevas después de %_TAREAS_ACUMULADO_PLANEADO. Las de Producción
//    las llena la sincronización (protegidas con aviso); las de entrega a Logística las
//    digita Galvanizado. Semáforos de recepción y de entrega.
//  LOGÍSTICA: columnas nuevas con las 4 fechas y el avance de la entrega de Galvanizado
//    (todas de sincronización, protegidas con aviso).
//  v1.5.2 (15-12-2026): la fecha fin digitada en el bloque va DIRECTO a FECHA_FIN_TAREA_REAL (W), como si se
//    digitara ahí (la fórmula de esa fila se reemplaza por el valor). Si se borra, W vuelve a su fórmula.
//  v1.5.1 (15-12-2026): GESTIÓN OPERATIVA · se digita inicio, duración y FIN (la fecha fin calcula la duración
//    en días hábiles para que W siga siendo fórmula). Lo digitado pasa al momento a U / V con onEdit de la propia
//    plantilla (no depende de activadores), con la regla de fechas protegidas (Terminado con fin real).
//    Validaciones sin bloqueo estricto (antes impedían escribir el espejo de la duración y del fin), bordes y
//    colores del bloque, y el semáforo de %_ENTREGA_GALVANIZADO vuelve a aplicarse solo a su columna.
//  v1.5 (14-12-2026): LOGÍSTICA · bloque «GESTIÓN OPERATIVA DE LOGÍSTICA» después de la trazabilidad de
//    Galvanizado: DESCRIPCION_TAREAS_LOGISTICA, FECHA_INICIO_REAL_LOGISTICA, DURACION_DIAS_REAL_LOGISTICA y
//    FECHA_FIN_REAL_LOGISTICA. Cada celda es un ESPEJO (fórmula) de N, U, V y W de su misma fila: no es una
//    segunda base de datos. Inicio y duración se pueden digitar ahí: la protección de la Maestra (la misma que
//    vigila U, V y W) pasa el valor a U o V, aplica las reglas de fechas protegidas, lo anota en el historial y
//    vuelve a poner el espejo. Descripción y fin real son automáticas. La sincronización llena el espejo en las
//    O.P. nuevas y nunca borra un valor digitado que la Maestra aún no haya pasado (lo informa).
//  v1.4 (09-12-2026, Fase 1 de la reunión):
//    R1 · las fechas se escriben al mediodía: los archivos están en hora de Los Ángeles y los scripts
//         en la de Bogotá, y una fecha a medianoche se veía un día antes (4125: 24/11 en vez de 25/11).
//    R2 · fecha fin prevista = último día con kilos planeados (ya no "Pendiente").
//    R3-A · %_RECEPCION_EN_NEGRO y % de entrega a Logística se calculan contra KG_EMITIDOS_A_FABRICACION;
//         si no hay kg emitidos, contra el peso de siempre. Si se supera, se conserva el % real y se avisa.
//  v1.3 (09-12-2026): KG_EMITIDOS_A_FABRICACION (columna H de Producción, sin duplicar entre meses) en
//    Galvanizado y Logística; Logística ve además KG_RECIBIDOS_EN_NEGRO y %_RECEPCION_EN_NEGRO (mismo
//    valor y semáforo que Galvanizado). Las columnas que falten se insertan con el botón de cada área,
//    sin tocar las que ya existen; mientras tanto la sincronización sigue llenando las que hay.
//  Siempre se ESCRIBEN valores (no se suman): repetir la sincronización da el mismo resultado.
// ════════════════════════════════════════════════════════════════════════════
var TRAZ = {
  VERSION: '1.5.2',
  IDS: {
    PROD_BOGOTA:       '1g-xblOWHioFZbxpwlFZFHb60Hwa85q5X3jRSHHYk_X8',
    PROD_BARRANQUILLA: '1hjd1v3L7rfJhK3Nu5LsRXoN5WTNnoigepwZis0Gh0Mc',
    GALVANIZADO:       '1Pem1XZmjV7tBFf1T-sKTV0EynxZSUSRPly2F52ZXrzQ',
    LOGISTICA:         '1u4G64iP2NC79BvMoDmGbXuy4RV5TlW00gQ4_HAvodhE'
  },
  HOJA: 'Cronograma', FILA_ENC: 5, FILA_INI: 6,
  ANCLA: '%_TAREAS_ACUMULADO_PLANEADO',
  HOJA_PROD: 'TRAZ_PRODUCCION_',          // + BOGOTA / BARRANQUILLA (oculta, en Galvanizado y Logística)
  HOJA_GALV: 'TRAZ_GALVANIZADO',          // copia oculta en Logística de lo que registra Galvanizado
  ENC_PROD: ['OP', 'SUB_N', 'SUBESTRUCTURA', 'PLANTA', 'PESO_KG_PRODUCCION', 'KG_PLANEADOS',
             'FECHA_INICIO_PREVISTA', 'FECHA_FIN_PREVISTA', 'KG_ENTREGADOS_EN_NEGRO',
             'PRIMERA_ENTREGA_EN_NEGRO', 'ULTIMA_ENTREGA_EN_NEGRO', 'KG_FABRICADOS', 'ACTUALIZADO',
             'KG_EMITIDOS_A_FABRICACION'],   // v1.3: al final para no correr las demás
  GALV: [ // [encabezado, origen]   'S' = sincronización · 'G' = lo digita Galvanizado · 'F' = fórmula
    ['FECHA_INICIO_PRODUCCION_PREVISTA', 'S'],
    ['FECHA_FIN_PRODUCCION_PREVISTA', 'S'],
    ['KG_EMITIDOS_A_FABRICACION', 'S'],          // v1.3
    ['KG_RECIBIDOS_EN_NEGRO', 'S'],
    ['%_RECEPCION_EN_NEGRO', 'F'],
    ['FECHA_INICIO_ENTREGA_LOGISTICA', 'G'],
    ['FECHA_FIN_ENTREGA_LOGISTICA', 'G'],
    ['KG_ENTREGADOS_A_LOGISTICA', 'G'],
    ['%_ENTREGA_A_LOGISTICA', 'F']
  ],
  LOG: [
    ['FECHA_INICIO_PRODUCCION_PREVISTA', 'S'],
    ['FECHA_FIN_PRODUCCION_PREVISTA', 'S'],
    ['KG_EMITIDOS_A_FABRICACION', 'S'],          // v1.3
    ['KG_RECIBIDOS_EN_NEGRO', 'S'],              // v1.3
    ['%_RECEPCION_EN_NEGRO', 'S'],               // v1.3: el mismo valor que calcula Galvanizado
    ['FECHA_INICIO_ENTREGA_GALVANIZADO', 'S'],
    ['FECHA_FIN_ENTREGA_GALVANIZADO', 'S'],
    ['KG_ENTREGADOS_POR_GALVANIZADO', 'S'],
    ['%_ENTREGA_GALVANIZADO', 'S']
  ],
  // v1.5 · GESTIÓN OPERATIVA DE LOGÍSTICA: [encabezado, columna original que refleja, 'E' editable | 'A' automática]
  OPER: [
    ['DESCRIPCION_TAREAS_LOGISTICA', 'DESCRIPCION_TAREAS', 'A'],
    ['FECHA_INICIO_REAL_LOGISTICA', 'FECHA_INICIO_TAREA_REAL', 'E'],
    ['DURACION_DIAS_REAL_LOGISTICA', 'DURACION_DIAS_TAREAS_REAL', 'E'],
    ['FECHA_FIN_REAL_LOGISTICA', 'FECHA_FIN_TAREA_REAL', 'E']   // v1.5.2: se digita y va a W
  ],
  OPER_TITULO: 'GESTIÓN OPERATIVA DE LOGÍSTICA ▸',
  OPER_DESPUES: '%_ENTREGA_GALVANIZADO',
  OPER_MARCA: 'OPER formato v1.5.2',
  OPER_PROTECCION: 'GESTIÓN OPERATIVA: columna automática (no se digita)',
  ENC_OPER: '#4a2a6b', COLOR_EDIT: '#fff2cc', COLOR_INFO: '#eeeeee',
  TOL: 0.0005,
  TOL_KG: 1,                              // v1.2: el planeado se da por completo si le falta 1 kg o menos (redondeos)
  MARCA_FORMATO: 'TRAZ formato v1.3.1',     // nota en la etiqueta «TRAZABILIDAD ▸»: formato ya aplicado
  PROTECCION: 'TRAZABILIDAD: lo llena la sincronización',
  COLOR_SYNC: '#dbe9f6', COLOR_MANUAL: '#fff2cc', COLOR_FX: '#e8f0e4',
  // Encabezados oscuros para que se lea la letra blanca (v1.1)
  ENC_SYNC: '#1f4e79', ENC_MANUAL: '#b45f06', ENC_FX: '#38761d', ENC_LETRA: '#ffffff'
};

// ───────────────────────── utilidades ─────────────────────────
function trazNorm_(t) {
  return String(t === null || t === undefined ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toUpperCase().replace(/\s+/g, ' ').trim();
}
function trazPlanta_(sede) {
  var s = trazNorm_(sede).replace(/[^A-Z]/g, '');
  return s === 'BOGOTA' ? 'BOGOTA' : s === 'BARRANQUILLA' ? 'BARRANQUILLA' : '';
}
function trazNum_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  var t = String(v || '').replace(/kg/ig, '').replace(/\s/g, ''); if (!t) return 0;
  if (/,\d{1,3}$/.test(t) && t.indexOf('.') >= 0) t = t.replace(/\./g, '').replace(',', '.');
  else if (/,\d{1,2}$/.test(t)) t = t.replace(',', '.');
  else t = t.replace(/,/g, '');
  var n = Number(t); return isFinite(n) ? n : 0;
}
function trazFecha_(v) { return (v instanceof Date && !isNaN(v) && v.getFullYear() >= 2000) ? trazMediodia_(v) : null; }
/**
 * v1.4 (R1) · Fecha del día a las 12:00 (hora del script). Los archivos están en hora de Los Ángeles y el script en
 * la de Bogotá: una fecha a medianoche de Bogotá se mostraba el día anterior. Al mediodía se ve el mismo día en ambas.
 */
function trazMediodia_(v) { return new Date(v.getFullYear(), v.getMonth(), v.getDate(), 12, 0, 0); }
/** v1.4 (R3-A) · Peso de referencia de los %: kg emitidos a fabricación si hay (> 0); si no, el peso de siempre. */
function trazBase_(emit, peso) { var e = Number(emit); return (emit !== '' && emit !== null && isFinite(e) && e > 0) ? e : (Number(peso) > 0 ? Number(peso) : 0); }
function trazColLetra_(c) { var s = ''; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
function trazClave_(op, sub, planta) { return String(op).trim().replace(/\.0$/, '') + '|' + trazNorm_(sub) + '|' + planta; }

/**
 * Separador de argumentos del archivo (las plantillas de las áreas usan ";" por su configuración regional).
 * Se toma de las fórmulas que ya tiene el Cronograma; si no hay ninguna con argumentos, ";".
 */
var _TRAZ_SEP = {};
function trazSep_(sh) {
  var id = sh.getParent().getId(); if (_TRAZ_SEP[id]) return _TRAZ_SEP[id];
  var sep = '', f = sh.getRange(1, 1, Math.min(8, sh.getMaxRows()), Math.min(80, sh.getMaxColumns())).getFormulas();
  for (var i = 0; i < f.length && !sep; i++) for (var j = 0; j < f[i].length && !sep; j++) {
    var t = String(f[i][j]).replace(/"[^"]*"/g, '');
    if (/\(/.test(t)) { if (t.indexOf(';') >= 0) sep = ';'; else if (t.indexOf(',') >= 0) sep = ','; }
  }
  return (_TRAZ_SEP[id] = sep || ';');
}
/** Fórmula escrita con comas → con el separador del archivo. */
function trazFx_(sh, f) { return trazSep_(sh) === ';' ? f.replace(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/g, ';') : f; }

/** Columnas del Cronograma por encabezado (fila 5). */
function trazEncabezados_(sh) {
  var ancho = sh.getLastColumn(), enc = sh.getRange(TRAZ.FILA_ENC, 1, 1, ancho).getDisplayValues()[0], m = {};
  enc.forEach(function(e, i) { var k = trazNorm_(String(e).split('\n')[0]); if (k && !m[k]) m[k] = i + 1; });
  return m;
}

/** Subestructuras del Cronograma de un área: [{fila, op, sub, planta, peso}] (fila = primera fila de la sub). */
function trazSubsArea_(sh, enc) {
  var last = sh.getLastRow(); if (last < TRAZ.FILA_INI) return [];
  var cOP = enc['OP'] || 2, cSub = enc['NOMBRE_SUBESTRUCTURA'] || 11, cPeso = enc['PESO_KG_SUBESTRUCTURA'] || 12,
      cSede = enc['SEDE'] || 13, cTarea = enc['DESCRIPCION_TAREAS'] || 14;
  var ancho = Math.max(cOP, cSub, cPeso, cSede, cTarea);
  var v = sh.getRange(TRAZ.FILA_INI, 1, last - TRAZ.FILA_INI + 1, ancho).getValues(), out = [], op = '';
  for (var i = 0; i < v.length; i++) {
    var r = v[i], o = String(r[cOP - 1]).trim().replace(/\.0$/, ''), s = String(r[cSub - 1]).trim();
    if (o) op = o;
    if (!op) continue;
    if (s || o) {
      if (!s && !String(r[cTarea - 1]).trim()) continue;
      out.push({ fila: TRAZ.FILA_INI + i, op: op, sub: s, planta: trazPlanta_(r[cSede - 1]), peso: trazNum_(r[cPeso - 1]) });
    }
  }
  return out;
}

/** Busca el registro de una sub: OP + subestructura + planta; si la O.P. tiene una sola sub en esa planta, por O.P. + planta. */
function trazBuscar_(mapa, porOp, op, sub, planta) {
  var plantas = planta ? [planta] : ['BOGOTA', 'BARRANQUILLA'];
  for (var i = 0; i < plantas.length; i++) {
    var r = mapa[trazClave_(op, sub, plantas[i])]; if (r) return r;
  }
  for (var j = 0; j < plantas.length; j++) {
    var lista = porOp[String(op) + '|' + plantas[j]] || [];
    if (lista.length === 1) return lista[0];
  }
  return null;
}
function trazIndexar_(lista) {
  var mapa = {}, porOp = {};
  lista.forEach(function(r) {
    mapa[trazClave_(r.op, r.sub, r.planta)] = r;
    (porOp[r.op + '|' + r.planta] = porOp[r.op + '|' + r.planta] || []).push(r);
  });
  return { mapa: mapa, porOp: porOp };
}

// ───────────────────── PRODUCCIÓN: resumen por subestructura ─────────────────────
/**
 * filas: [{op, n, sub, planta, peso, planDias:{'aaaa-mm-dd':kg}, ent, entIni, entFin, real}]
 * Devuelve las filas del resumen con fechas previstas calculadas de la planeación diaria.
 */
function trazResumirProduccion_(filas, ahora) {
  return filas.map(function(f) {
    // v1.4 (R2): inicio = primer día con planeado > 0 · fin = ÚLTIMO día con planeado > 0 (todas las hojas mensuales,
    // de cualquier mes o año; las claves aaaa-mm-dd se ordenan cronológicamente). (R1): fechas al mediodía.
    var dias = Object.keys(f.planDias || {}).filter(function(k) { return f.planDias[k] > 0; }).sort();
    var total = 0, ini = null, fin = null;
    dias.forEach(function(k) {
      var p = k.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2], 12, 0, 0);
      if (!ini) ini = d;
      total += f.planDias[k];
      fin = d;
    });
    return [f.op, f.n, f.sub, f.planta, f.peso, Math.round(total * 100) / 100, ini || '', fin || '',
            Math.round((f.ent || 0) * 100) / 100, trazFecha_(f.entIni) || '', trazFecha_(f.entFin) || '',
            Math.round((f.real || 0) * 100) / 100, ahora,
            (f.emit === null || f.emit === undefined || f.emit === '') ? '' : Math.round(f.emit * 100) / 100];   // v1.3
  });
}

/** Escribe (reemplaza) la hoja oculta con el resumen de una planta en un archivo destino. */
function trazEscribirResumen_(ssDestino, nombreHoja, encabezado, filas) {
  var sh = ssDestino.getSheetByName(nombreHoja);
  if (!sh) {
    sh = ssDestino.insertSheet(nombreHoja, ssDestino.getSheets().length);
    try { sh.protect().setWarningOnly(true).setDescription(TRAZ.PROTECCION); } catch (e) {}
  }
  sh.clearContents();
  var datos = [encabezado].concat(filas);
  sh.getRange(1, 1, datos.length, encabezado.length).setValues(datos);
  try { sh.hideSheet(); } catch (e) {}
}

/** Lee las hojas TRAZ_PRODUCCION_* de un archivo: [{op, sub, planta, peso, ini, fin, negro, actualizado}] */
function trazLeerResumenProduccion_(ss) {
  var out = [], act = {};
  ['BOGOTA', 'BARRANQUILLA'].forEach(function(p) {
    var sh = ss.getSheetByName(TRAZ.HOJA_PROD + p);
    if (!sh || sh.getLastRow() < 2) return;
    var v = sh.getRange(2, 1, sh.getLastRow() - 1, TRAZ.ENC_PROD.length).getValues();
    v.forEach(function(r) {
      if (!String(r[0]).trim()) return;
      out.push({ op: String(r[0]).trim().replace(/\.0$/, ''), n: r[1], sub: String(r[2]), planta: trazPlanta_(r[3]) || p,
                 peso: trazNum_(r[4]), plan: trazNum_(r[5]), ini: trazFecha_(r[6]) || '', fin: trazFecha_(r[7]) || (r[7] === 'Pendiente' ? '' : r[7]), negro: trazNum_(r[8]),   // v1.4: fechas al mediodía
                 emit: (r[13] === '' || r[13] === null || r[13] === undefined) ? '' : trazNum_(r[13]) });   // v1.3
      if (r[12] instanceof Date) act[p] = r[12];
    });
  });
  return { filas: out, actualizado: act };
}

// ───────────────────── preparar columnas (solo con el botón del área) ─────────────────────
function trazColumnas_(sh, def) {
  var enc = trazEncabezados_(sh), cols = {}, ok = true;
  def.forEach(function(d) { var c = enc[trazNorm_(d[0])]; if (!c) ok = false; cols[d[0]] = c; });
  return ok ? cols : null;
}

/**
 * v1.3 · Las columnas de trazabilidad que YA existen (en el orden de def). null si no hay ninguna.
 * contiguo = están juntas y en orden (condición para dar formato al bloque).
 */
function trazColumnasExistentes_(sh, def) {
  var enc = trazEncabezados_(sh), cols = {}, hay = [];
  def.forEach(function(d) { var c = enc[trazNorm_(d[0])]; if (c) { cols[d[0]] = c; hay.push(d); } });
  if (!hay.length) return null;
  var contiguo = hay.every(function(d, i) { return i === 0 || cols[d[0]] === cols[hay[i - 1][0]] + 1; });
  return { def: hay, cols: cols, completo: hay.length === def.length, contiguo: contiguo };
}
/** v1.3 · Encabezados de def que faltan en la hoja. */
function trazColumnasFaltantes_(sh, def) {
  var enc = trazEncabezados_(sh);
  return def.filter(function(d) { return !enc[trazNorm_(d[0])]; }).map(function(d) { return d[0]; });
}

/** Formato, nota, validación, protección y semáforo de UNA columna de trazabilidad (desde la fila 6). */
function trazConfigurarColumna_(sh, col, d, filas) {
  var rgEnc = sh.getRange(TRAZ.FILA_ENC, col), rg = sh.getRange(TRAZ.FILA_INI, col, filas, 1);
  rgEnc.setNote(d[1] === 'G' ? 'Lo registra Galvanizado.' : d[1] === 'F' ? 'Fórmula automática (semáforo).' : 'Lo llena la sincronización de trazabilidad. No se digita.');
  if (/^FECHA_/.test(d[0])) rg.setNumberFormat('dd/mm/yyyy');
  else if (/^KG_/.test(d[0])) rg.setNumberFormat('#,##0 "kg"');
  else if (/^%_/.test(d[0])) rg.setNumberFormat('0%');
  if (d[1] === 'G') {
    rg.setBackground(TRAZ.COLOR_MANUAL);
    if (/^FECHA_/.test(d[0])) rg.setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).setHelpText('Fecha dd/mm/aaaa').build());
    else rg.setDataValidation(SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).setHelpText('Kg acumulados entregados a Logística').build());
  } else {
    try { rg.protect().setWarningOnly(true).setDescription(TRAZ.PROTECCION); } catch (e) {}
  }
  if (/^%_/.test(d[0])) trazSemaforo_(sh, rg);
}

/**
 * Inserta las columnas después de %_TAREAS_ACUMULADO_PLANEADO, con formato, semáforos y protección.
 * v1.3: si ya existe parte del bloque, inserta SOLO las que faltan en su lugar (no toca las demás ni sus datos).
 */
function trazPrepararColumnas_(sh, def) {
  var ya = trazColumnas_(sh, def); if (ya) return { cols: ya, creadas: false };
  var enc = trazEncabezados_(sh), ancla = enc[trazNorm_(TRAZ.ANCLA)];
  if (!ancla) throw new Error('No se encontró la columna ' + TRAZ.ANCLA + ' en la fila ' + TRAZ.FILA_ENC);
  if (def.some(function(d) { return enc[trazNorm_(d[0])]; })) {     // v1.3: completar el bloque existente
    var ex = trazColumnasExistentes_(sh, def);
    if (!ex.contiguo) throw new Error('Las columnas de trazabilidad no están juntas y en orden: revísalas antes de completarlas.');
    var filasX = sh.getMaxRows() - TRAZ.FILA_INI + 1, nuevas = [];
    def.forEach(function(d, i) {
      var e = trazEncabezados_(sh);
      if (e[trazNorm_(d[0])]) return;
      var antes = i > 0 ? e[trazNorm_(def[i - 1][0])] : null, col;
      if (antes) { sh.insertColumnsAfter(antes, 1); col = antes + 1; }
      else { var desp = e[trazNorm_(def[1][0])]; sh.insertColumnsBefore(desp, 1); col = desp; }
      sh.getRange(TRAZ.FILA_ENC, col).setValue(d[0]).setFontWeight('bold').setWrap(true).setVerticalAlignment('middle').setHorizontalAlignment('center');
      sh.getRange(TRAZ.FILA_ENC - 2, col, 2, 1).clearContent();
      sh.getRange(TRAZ.FILA_INI, col, filasX, 1).clearContent().clearDataValidations().clearNote().setBackground(null);
      trazConfigurarColumna_(sh, col, d, filasX);
      sh.setColumnWidth(col, 120);
      nuevas.push(d[0]);
    });
    return { cols: trazColumnas_(sh, def), creadas: true, nuevas: nuevas };
  }
  sh.insertColumnsAfter(ancla, def.length);
  var c0 = ancla + 1, n = def.length, filas = sh.getMaxRows() - TRAZ.FILA_INI + 1;
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setValues([def.map(function(d) { return d[0]; })])
    .setFontWeight('bold').setWrap(true).setVerticalAlignment('middle').setHorizontalAlignment('center');
  sh.getRange(TRAZ.FILA_ENC - 2, c0, 2, n).clearContent();
  sh.getRange(TRAZ.FILA_ENC - 1, c0).setValue('TRAZABILIDAD ▸').setFontWeight('bold');
  sh.getRange(TRAZ.FILA_INI, c0, filas, n).clearContent().clearDataValidations().clearNote();
  def.forEach(function(d, i) { trazConfigurarColumna_(sh, c0 + i, d, filas); });
  sh.setColumnWidths(c0, n, 120);
  return { cols: trazColumnas_(sh, def), creadas: true };
}

/** Encabezados de trazabilidad con fondo oscuro y letra blanca (se reaplica en cada sincronización). */
function trazEstiloEncabezados_(sh, def, cols) {
  var c0 = cols[def[0][0]], n = def.length;
  var fondos = [def.map(function(d) { return d[1] === 'G' ? TRAZ.ENC_MANUAL : d[1] === 'F' ? TRAZ.ENC_FX : TRAZ.ENC_SYNC; })];
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setBackgrounds(fondos).setFontColor(TRAZ.ENC_LETRA).setFontWeight('bold');
}

/**
 * Combina las celdas de trazabilidad igual que la columna PESO_KG_SUBESTRUCTURA: un bloque por
 * subestructura (o por O.P. cuando es un solo bloque). Solo cambia lo que no coincide.
 * Si alguien digitó un valor en una fila que no es la primera del bloque, lo sube antes de combinar.
 * Devuelve el número de bloques combinados.
 */
function trazCombinar_(sh, def, cols) {
  var last = sh.getLastRow(); if (last < TRAZ.FILA_INI) return 0;
  var enc = trazEncabezados_(sh), cPeso = enc['PESO_KG_SUBESTRUCTURA'] || 12, nF = last - TRAZ.FILA_INI + 1;
  var c0 = cols[def[0][0]], n = def.length;
  var bloques = sh.getRange(TRAZ.FILA_INI, cPeso, nF, 1).getMergedRanges()
    .filter(function(r) { return r.getNumRows() > 1 && r.getRow() >= TRAZ.FILA_INI; })
    .map(function(r) { return [r.getRow(), r.getNumRows()]; });
  var quiero = {}, tiene = {};
  bloques.forEach(function(b) { for (var j = 0; j < n; j++) quiero[b[0] + '|' + b[1] + '|' + (c0 + j)] = 1; });
  var actuales = sh.getRange(TRAZ.FILA_INI, c0, nF, n).getMergedRanges(), sobran = [];
  actuales.forEach(function(r) {
    var k = r.getRow() + '|' + r.getNumRows() + '|' + r.getColumn();
    if (r.getNumColumns() === 1 && quiero[k]) tiene[k] = 1; else sobran.push(r);
  });
  var faltan = bloques.filter(function(b) { for (var j = 0; j < n; j++) if (!tiene[b[0] + '|' + b[1] + '|' + (c0 + j)]) return true; return false; });
  if (!sobran.length && !faltan.length) return 0;
  _TRAZ_FALLOS_COMBINAR = 0;
  sobran.forEach(function(r) { try { r.breakApart(); } catch (e) { _TRAZ_FALLOS_COMBINAR++; } });
  if (faltan.length) {
    var rg = sh.getRange(TRAZ.FILA_INI, c0, nF, n), v = rg.getValues(), cambio = false;
    faltan.forEach(function(b) {
      def.forEach(function(d, j) {
        if (d[1] !== 'G') return;
        var i0 = b[0] - TRAZ.FILA_INI;
        for (var k = 1; k < b[1]; k++) {
          var x = v[i0 + k] && v[i0 + k][j];
          if (x === '' || x === null || x === undefined) continue;
          if (v[i0][j] === '' || v[i0][j] === null) v[i0][j] = x;
          v[i0 + k][j] = ''; cambio = true;
        }
      });
    });
    if (cambio) def.forEach(function(d, j) {
      if (d[1] === 'G') sh.getRange(TRAZ.FILA_INI, c0 + j, nF, 1).setValues(v.map(function(r) { return [r[j]]; }));
    });
    // v1.3.1: bloque por bloque; si uno no se puede combinar (p. ej. filas ocultas por un filtro) los demás sí se combinan
    faltan.forEach(function(b) {
      try { sh.getRange(b[0], c0, b[1], n).breakApart().mergeVertically().setVerticalAlignment('middle'); }
      catch (e) { _TRAZ_FALLOS_COMBINAR++; }
    });
  }
  return faltan.length;
}

/** Formato de cada sincronización: encabezados y celdas combinadas. No detiene la sincronización si falla. */
var _TRAZ_FALLOS_COMBINAR = 0;
function trazFormato_(sh, def, cols) {
  _TRAZ_FALLOS_COMBINAR = 0;
  try { trazEstiloEncabezados_(sh, def, cols); } catch (e) {}
  var n = -1;
  try { n = trazCombinar_(sh, def, cols); } catch (e) { _TRAZ_FALLOS_COMBINAR++; }
  try { trazFormatoDatos_(sh, def, cols, n !== 0); } catch (e) {}
  return { combinados: n, sinCombinar: _TRAZ_FALLOS_COMBINAR };
}
/** v1.3.1 · Aviso para los botones cuando hay bloques que no se pudieron combinar (casi siempre, un filtro activo). */
function trazAvisoFiltro_(sinCombinar) {
  return sinCombinar ? '\n\n⚠ ' + sinCombinar + ' bloque(s) no se pudieron combinar porque la hoja tiene un FILTRO con filas ocultas. ' +
    'Quita el filtro (Datos → Quitar filtro, o muestra todas las filas) y vuelve a presionar el botón.' : '';
}

/** Formato esperado de cada columna de trazabilidad. */
function trazFormatoCol_(nombre) {
  return /^FECHA_/.test(nombre) ? 'dd/mm/yyyy' : /^KG_/.test(nombre) ? '#,##0 "kg"' : /^%_/.test(nombre) ? '0%' : null;
}

/**
 * v1.2 · Formato de números (fechas, kg como la columna F, %), fondo amarillo de lo que digita Galvanizado y
 * bordes por bloque (exterior grueso, interior delgado, como el resto del Cronograma).
 * Se aplica si cambiaron las combinadas, si el formato de alguna columna no es el esperado o si aún no tiene la marca.
 */
function trazFormatoDatos_(sh, def, cols, forzar) {
  var last = sh.getLastRow(); if (last < TRAZ.FILA_INI) return false;
  var c0 = cols[def[0][0]], n = def.length, nF = last - TRAZ.FILA_INI + 1, etiqueta = sh.getRange(TRAZ.FILA_ENC - 1, c0);
  // v1.3.1: revisa la primera fila de CADA bloque (no solo la fila 6)
  var formatos = sh.getRange(TRAZ.FILA_INI, c0, nF, n).getNumberFormats();
  var encP = trazEncabezados_(sh), cPesoP = encP['PESO_KG_SUBESTRUCTURA'] || 12;
  var tops = sh.getRange(TRAZ.FILA_INI, cPesoP, nF, 1).getMergedRanges().map(function(r) { return r.getRow(); }).filter(function(r) { return r >= TRAZ.FILA_INI; });
  if (!tops.length) tops = [TRAZ.FILA_INI];
  var malo = tops.some(function(r) {
    var fila = formatos[r - TRAZ.FILA_INI] || [];
    return def.some(function(d, j) { var f = trazFormatoCol_(d[0]); return f && fila[j] !== f; });
  });
  if (!forzar && !malo && etiqueta.getNote() === TRAZ.MARCA_FORMATO) return false;
  def.forEach(function(d, j) {
    var rg = sh.getRange(TRAZ.FILA_INI, c0 + j, nF, 1), f = trazFormatoCol_(d[0]);
    if (f) rg.setNumberFormat(f);
    if (d[1] === 'G') rg.setBackground(TRAZ.COLOR_MANUAL);
    rg.setHorizontalAlignment('center').setVerticalAlignment('middle');
  });
  var negro = '#000000', B = SpreadsheetApp.BorderStyle;
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setBorder(true, true, true, true, true, null, negro, B.SOLID);
  var enc = trazEncabezados_(sh), cPeso = enc['PESO_KG_SUBESTRUCTURA'] || 12;
  var bloques = sh.getRange(TRAZ.FILA_INI, cPeso, nF, 1).getMergedRanges().filter(function(r) { return r.getRow() >= TRAZ.FILA_INI; })
    .map(function(r) { return trazColLetra_(c0) + r.getRow() + ':' + trazColLetra_(c0 + n - 1) + (r.getRow() + r.getNumRows() - 1); });
  if (bloques.length) {
    var lista = sh.getRangeList(bloques);
    lista.setBorder(null, null, null, null, true, true, negro, B.SOLID);
    lista.setBorder(true, true, true, true, null, null, negro, B.SOLID_MEDIUM);
  }
  etiqueta.setNote(TRAZ.MARCA_FORMATO);
  return true;
}

/** Miles con punto (1.234). */
function trazMil_(x) { return String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
/**
 * Nota de la fecha fin prevista. v1.4 (R2): la fecha fin es el último día planeado; si lo planeado todavía no
 * completa el peso, la nota lo dice (informativa, no cambia la fecha). Sin planeación o completa: sin nota.
 */
function trazNotaPendiente_(r) {
  if (!r || !r.fin || !(r.peso > 0) || !(r.plan > 0) || r.plan >= r.peso - Math.max(TRAZ.TOL_KG, r.peso * TRAZ.TOL)) return '';
  return 'Planeación incompleta: Producción ha planeado ' + trazMil_(r.plan) + ' de ' + trazMil_(r.peso) + ' kg (' +
    Math.round(r.plan / r.peso * 100) + ' %). La fecha fin es el último día planeado hasta hoy.';
}

/** Semáforo: 🔴 0 % · 🟡 entre 0 y 100 % · 🟢 100 % o más (el valor real se conserva). */
function trazSemaforo_(sh, rg) {
  var a1 = rg.getCell(1, 1).getA1Notation(), reglas = sh.getConditionalFormatRules();
  var nuevas = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(trazFx_(sh, '=AND(ISNUMBER(' + a1 + '),' + a1 + '>=' + Math.round((1 - TRAZ.TOL) * 10000) + '/10000)')).setBackground('#b7e1cd').setFontColor('#0b6b2e').setRanges([rg]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(trazFx_(sh, '=AND(ISNUMBER(' + a1 + '),' + a1 + '>0)')).setBackground('#fde293').setFontColor('#7a5200').setRanges([rg]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(trazFx_(sh, '=AND(ISNUMBER(' + a1 + '),' + a1 + '<=0)')).setBackground('#f4c7c3').setFontColor('#a50e0e').setRanges([rg]).build()
  ];
  sh.setConditionalFormatRules(nuevas.concat(reglas));
}

// ───────────────────── GALVANIZADO ─────────────────────
/**
 * Llena en Galvanizado las columnas de Producción (fechas previstas y kg recibidos en negro) y
 * las fórmulas de los semáforos. No toca lo que digita Galvanizado.
 * resumen: lista de trazLeerResumenProduccion_. Devuelve {actualizadas, sinProduccion:[], difPeso:[], exceso:[]}.
 */
function trazLlenarGalvanizado_(shG, resumen) {
  var ex = trazColumnasExistentes_(shG, TRAZ.GALV); if (!ex) return null;   // v1.3: llena las columnas que existan
  var cols = ex.cols;
  if (!cols['KG_RECIBIDOS_EN_NEGRO'] || !cols['KG_ENTREGADOS_A_LOGISTICA']) return null;
  var fmtG = ex.contiguo ? trazFormato_(shG, ex.def, cols) : { sinCombinar: 0 };
  var enc = trazEncabezados_(shG), cPeso = enc['PESO_KG_SUBESTRUCTURA'] || 12;
  var subs = trazSubsArea_(shG, enc), idx = trazIndexar_(resumen), last = shG.getLastRow(), nF = last - TRAZ.FILA_INI + 1;
  var res = { actualizadas: 0, sinProduccion: [], difPeso: [], exceso: [], sinCombinar: fmtG.sinCombinar || 0 };
  if (nF < 1) return res;
  var vacio = function() { var a = []; for (var k = 0; k < nF; k++) a.push(['']); return a; };
  var ini = vacio(), fin = vacio(), negro = vacio(), fxR = vacio(), fxE = vacio(), notas = vacio(), notasFin = vacio(), emit = vacio(), notasE = vacio();
  var L = trazColLetra_(cPeso), R = trazColLetra_(cols['KG_RECIBIDOS_EN_NEGRO']), E = trazColLetra_(cols['KG_ENTREGADOS_A_LOGISTICA']);
  // v1.4 (R3-A): referencia = KG_EMITIDOS_A_FABRICACION si es > 0; si no, el peso de la subestructura (columna L)
  var M = cols['KG_EMITIDOS_A_FABRICACION'] ? trazColLetra_(cols['KG_EMITIDOS_A_FABRICACION']) : null;
  var kgEnt = cols['KG_ENTREGADOS_A_LOGISTICA'] ? shG.getRange(TRAZ.FILA_INI, cols['KG_ENTREGADOS_A_LOGISTICA'], nF, 1).getValues() : [];
  var fxPct = function(num, f) {
    if (!M) return '=IF($' + L + f + '="","",IFERROR(N(' + num + f + ')/$' + L + f + ',""))';
    return '=IF(AND(N(' + M + f + ')<=0,$' + L + f + '=""),"",IFERROR(N(' + num + f + ')/IF(N(' + M + f + ')>0,' + M + f + ',$' + L + f + '),""))';
  };
  subs.forEach(function(s) {
    var i = s.fila - TRAZ.FILA_INI, f = s.fila, r = trazBuscar_(idx.mapa, idx.porOp, s.op, s.sub, s.planta);
    fxR[i][0] = trazFx_(shG, fxPct(R, f));
    fxE[i][0] = trazFx_(shG, fxPct(E, f));
    var baseE = trazBase_(r && M ? r.emit : '', s.peso), ent = kgEnt[i] ? trazNum_(kgEnt[i][0]) : 0;
    if (baseE > 0 && ent > baseE * (1 + TRAZ.TOL)) {   // v1.4: entregado a Logística por encima de la referencia
      notasE[i][0] = '⚠ Entregado a Logística más de lo ' + (r && M && trazBase_(r.emit, 0) > 0 ? 'emitido a fabricación' : 'esperado') + ': ' + trazMil_(ent) + ' kg de ' + trazMil_(baseE) + ' kg.';
      res.exceso.push(s.op + ' · ' + s.sub + ' (entrega a Logística)');
    }
    if (!r) { res.sinProduccion.push(s.op + ' · ' + s.sub + ' (' + (s.planta || 'sin planta') + ')'); return; }
    ini[i][0] = r.ini || ''; fin[i][0] = r.fin || ''; negro[i][0] = r.negro; notasFin[i][0] = trazNotaPendiente_(r);
    emit[i][0] = (r.emit === undefined || r.emit === null) ? '' : r.emit;   // v1.3
    res.actualizadas++;
    if (r.peso > 0 && s.peso > 0 && Math.abs(r.peso - s.peso) > 1) res.difPeso.push(s.op + ' · ' + s.sub + ': Producción ' + Math.round(r.peso) + ' kg / Galvanizado ' + Math.round(s.peso) + ' kg');
    var baseR = trazBase_(M ? r.emit : '', s.peso);   // v1.4 (R3-A)
    if (baseR > 0 && r.negro > baseR * (1 + TRAZ.TOL)) {
      notas[i][0] = '⚠ Recibido en negro más de lo ' + (M && trazBase_(r.emit, 0) > 0 ? 'emitido a fabricación' : 'esperado') + ': ' + trazMil_(r.negro) + ' kg de ' + trazMil_(baseR) + ' kg.';
      res.exceso.push(s.op + ' · ' + s.sub);
    }
  });
  var put = function(nombre, datos, fx, notasCol) {   // v1.3: solo si la columna existe
    if (!cols[nombre]) return;
    var rg = shG.getRange(TRAZ.FILA_INI, cols[nombre], nF, 1); if (fx) rg.setFormulas(datos); else rg.setValues(datos);
    if (notasCol) rg.setNotes(notasCol);
  };
  put('FECHA_INICIO_PRODUCCION_PREVISTA', ini);
  put('FECHA_FIN_PRODUCCION_PREVISTA', fin, false, notasFin);
  put('KG_EMITIDOS_A_FABRICACION', emit);
  put('KG_RECIBIDOS_EN_NEGRO', negro);
  put('%_RECEPCION_EN_NEGRO', fxR, true, notas);
  put('%_ENTREGA_A_LOGISTICA', fxE, true, notasE);
  return res;
}

/** Lo que registró Galvanizado, por subestructura: [{op, sub, planta, peso, iniEnt, finEnt, kgEnt}] */
function trazLeerGalvanizado_(shG) {
  var ex = trazColumnasExistentes_(shG, TRAZ.GALV); if (!ex) return null;   // v1.3: lee cada columna por su encabezado
  var cols = ex.cols;
  if (!cols['FECHA_INICIO_ENTREGA_LOGISTICA'] || !cols['FECHA_FIN_ENTREGA_LOGISTICA'] || !cols['KG_ENTREGADOS_A_LOGISTICA']) return null;
  var enc = trazEncabezados_(shG), subs = trazSubsArea_(shG, enc), last = shG.getLastRow();
  if (last < TRAZ.FILA_INI) return [];
  var nF = last - TRAZ.FILA_INI + 1, col = function(nombre) { return shG.getRange(TRAZ.FILA_INI, cols[nombre], nF, 1).getValues(); };
  var vI = col('FECHA_INICIO_ENTREGA_LOGISTICA'), vF = col('FECHA_FIN_ENTREGA_LOGISTICA'), vK = col('KG_ENTREGADOS_A_LOGISTICA');
  return subs.map(function(s) {
    var k = s.fila - TRAZ.FILA_INI, r = [vI[k][0], vF[k][0], vK[k][0]];
    return { op: s.op, sub: s.sub, planta: s.planta, peso: s.peso, iniEnt: trazFecha_(r[0]) || '', finEnt: trazFecha_(r[1]) || '',
             kgEnt: r[2] === '' ? '' : trazNum_(r[2]) };
  });
}
var TRAZ_ENC_GALV = ['OP', 'SUBESTRUCTURA', 'PLANTA', 'PESO_KG_GALVANIZADO', 'FECHA_INICIO_ENTREGA_LOGISTICA', 'FECHA_FIN_ENTREGA_LOGISTICA', 'KG_ENTREGADOS_A_LOGISTICA', 'ACTUALIZADO'];
function trazGalvAFilas_(lista, ahora) { return lista.map(function(g) { return [g.op, g.sub, g.planta, g.peso, g.iniEnt, g.finEnt, g.kgEnt, ahora]; }); }
function trazLeerCopiaGalv_(ssL) {
  var sh = ssL.getSheetByName(TRAZ.HOJA_GALV); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, TRAZ_ENC_GALV.length).getValues().filter(function(r) { return String(r[0]).trim(); })
    .map(function(r) { return { op: String(r[0]).trim().replace(/\.0$/, ''), sub: String(r[1]), planta: trazPlanta_(r[2]), peso: trazNum_(r[3]),
      iniEnt: trazFecha_(r[4]) || '', finEnt: trazFecha_(r[5]) || '', kgEnt: r[6] === '' ? '' : trazNum_(r[6]) }; });
}

// ───────────────────── LOGÍSTICA ─────────────────────
/** Llena las columnas de Logística con las fechas de Producción y lo registrado por Galvanizado. */
function trazLlenarLogistica_(shL, resumen, galv) {
  var ex = trazColumnasExistentes_(shL, TRAZ.LOG); if (!ex) return null;   // v1.3: llena las columnas que existan
  var cols = ex.cols;
  var fmtL = ex.contiguo ? trazFormato_(shL, ex.def, cols) : { sinCombinar: 0 };
  var enc = trazEncabezados_(shL), subs = trazSubsArea_(shL, enc), last = shL.getLastRow();
  var res = { actualizadas: 0, sinProduccion: [], sinGalvanizado: [], sinCombinar: fmtL.sinCombinar || 0 };
  if (last < TRAZ.FILA_INI) return res;
  var iP = trazIndexar_(resumen), iG = trazIndexar_(galv || []), nF = last - TRAZ.FILA_INI + 1;
  var out = [], notasFin = [], notasR = [], notasE = [];
  for (var k = 0; k < nF; k++) { out.push(TRAZ.LOG.map(function() { return ''; })); notasFin.push(['']); notasR.push(['']); notasE.push(['']); }
  subs.forEach(function(s) {
    var i = s.fila - TRAZ.FILA_INI, p = trazBuscar_(iP.mapa, iP.porOp, s.op, s.sub, s.planta), g = trazBuscar_(iG.mapa, iG.porOp, s.op, s.sub, s.planta);
    var kg = g ? (g.kgEnt === '' ? 0 : g.kgEnt) : '';
    // v1.4 (R3-A): el mismo cálculo de Galvanizado: referencia = kg emitidos a fabricación (> 0);
    // si no hay, el peso de Galvanizado (y si no existe en Galvanizado, el de Logística)
    var base = trazBase_(p ? p.emit : '', g && g.peso > 0 ? g.peso : s.peso);
    var negro = p ? (p.negro || 0) : 0, conEmit = !!(p && trazBase_(p.emit, 0) > 0);
    if (base > 0 && negro > base * (1 + TRAZ.TOL)) notasR[i][0] = '⚠ Recibido en negro más de lo ' + (conEmit ? 'emitido a fabricación' : 'esperado') + ': ' + trazMil_(negro) + ' kg de ' + trazMil_(base) + ' kg.';
    if (g && base > 0 && kg > base * (1 + TRAZ.TOL)) notasE[i][0] = '⚠ Galvanizado entregó más de lo ' + (conEmit ? 'emitido a fabricación' : 'esperado') + ': ' + trazMil_(kg) + ' kg de ' + trazMil_(base) + ' kg.';
    var fila = {
      'FECHA_INICIO_PRODUCCION_PREVISTA': p ? (p.ini || '') : '',
      'FECHA_FIN_PRODUCCION_PREVISTA': p ? (p.fin || '') : '',
      'KG_EMITIDOS_A_FABRICACION': (p && p.emit !== undefined && p.emit !== null) ? p.emit : '',
      'KG_RECIBIDOS_EN_NEGRO': p ? negro : '',
      '%_RECEPCION_EN_NEGRO': base > 0 ? negro / base : '',
      'FECHA_INICIO_ENTREGA_GALVANIZADO': g ? g.iniEnt : '',
      'FECHA_FIN_ENTREGA_GALVANIZADO': g ? g.finEnt : '',
      'KG_ENTREGADOS_POR_GALVANIZADO': kg,
      '%_ENTREGA_GALVANIZADO': (g && base > 0) ? kg / base : ''
    };
    out[i] = TRAZ.LOG.map(function(d) { return fila[d[0]]; });
    notasFin[i][0] = trazNotaPendiente_(p);
    if (p || g) res.actualizadas++;
    if (!p) res.sinProduccion.push(s.op + ' · ' + s.sub);
    if (!g) res.sinGalvanizado.push(s.op + ' · ' + s.sub);
  });
  TRAZ.LOG.forEach(function(d, j) { if (cols[d[0]]) shL.getRange(TRAZ.FILA_INI, cols[d[0]], nF, 1).setValues(out.map(function(r) { return [r[j]]; })); });
  if (cols['FECHA_FIN_PRODUCCION_PREVISTA']) shL.getRange(TRAZ.FILA_INI, cols['FECHA_FIN_PRODUCCION_PREVISTA'], nF, 1).setNotes(notasFin);
  if (cols['%_RECEPCION_EN_NEGRO']) shL.getRange(TRAZ.FILA_INI, cols['%_RECEPCION_EN_NEGRO'], nF, 1).setNotes(notasR);       // v1.4
  if (cols['%_ENTREGA_GALVANIZADO']) shL.getRange(TRAZ.FILA_INI, cols['%_ENTREGA_GALVANIZADO'], nF, 1).setNotes(notasE);     // v1.4
  try { res.oper = trazLlenarOperativa_(shL); } catch (e) { res.oper = { error: e.message }; }   // v1.5: espejo de N, U, V y W
  return res;
}

// ───────────────────── LOGÍSTICA · GESTIÓN OPERATIVA (v1.5 / v1.5.1) ─────────────────────
/** Columnas del bloque y de las originales que reflejan: {oper:{enc:col}, fuente:{enc:col}, estado} o null si falta alguna. */
function trazColsOperativa_(sh) {
  var enc = trazEncabezados_(sh), oper = {}, fuente = {}, ok = true;
  TRAZ.OPER.forEach(function(d) {
    oper[d[0]] = enc[trazNorm_(d[0])]; fuente[d[0]] = enc[trazNorm_(d[1])];
    if (!oper[d[0]] || !fuente[d[0]]) ok = false;
  });
  return ok ? { oper: oper, fuente: fuente, estado: enc['ESTADO'] } : null;
}
/** Cuántas columnas del bloque operativo faltan (0 = completo; TRAZ.OPER.length = no existe). */
function trazOperativaFaltantes_(sh) { return trazColumnasFaltantes_(sh, TRAZ.OPER).length; }

/** Validaciones del bloque: avisan (triángulo) pero no impiden escribir el espejo. */
function trazValidacionesOperativa_(sh, cc) {
  var filas = sh.getMaxRows() - TRAZ.FILA_INI + 1;
  TRAZ.OPER.forEach(function(d) {
    var rg = sh.getRange(TRAZ.FILA_INI, cc.oper[d[0]], filas, 1), b = SpreadsheetApp.newDataValidation().setAllowInvalid(true);
    if (/^FECHA_/.test(d[0])) rg.setDataValidation(b.requireDate().setHelpText('Fecha (dd/mm/aaaa)').build());
    else if (/^DURACION_/.test(d[0])) rg.setDataValidation(b.requireNumberGreaterThanOrEqualTo(0).setHelpText('Días hábiles').build());
    else rg.clearDataValidations();
  });
  // Solo la descripción queda con protección de aviso (antes también el fin real)
  sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function(p) {
    if (p.getDescription() !== TRAZ.OPER_PROTECCION) return;
    if (p.getRange().getColumn() !== cc.oper['DESCRIPCION_TAREAS_LOGISTICA']) { try { p.remove(); } catch (e) {} }
  });
}

/** El semáforo de %_ENTREGA_GALVANIZADO se extendió al bloque al insertarlo: se le devuelve su rango. */
function trazRecortarFormatoCondicional_(sh, c0, n) {
  var reglas = sh.getConditionalFormatRules(), cambio = false;
  var nuevas = reglas.map(function(r) {
    var rangos = r.getRanges(), out = [], tocado = false;
    rangos.forEach(function(g) {
      var a = g.getColumn(), b = g.getLastColumn();
      if (b < c0 || a > c0 + n - 1) { out.push(g); return; }
      tocado = true;
      if (a < c0) out.push(sh.getRange(g.getRow(), a, g.getNumRows(), c0 - a));
      if (b > c0 + n - 1) out.push(sh.getRange(g.getRow(), c0 + n, g.getNumRows(), b - (c0 + n - 1)));
    });
    if (!tocado) return r;
    cambio = true;
    return out.length ? r.copy().setRanges(out).build() : null;
  }).filter(function(r) { return r; });
  if (cambio) sh.setConditionalFormatRules(nuevas);
  return cambio;
}

/**
 * Inserta el bloque GESTIÓN OPERATIVA DE LOGÍSTICA después de %_ENTREGA_GALVANIZADO (solo con el botón).
 * No toca ninguna columna existente: el calendario se corre a la derecha, como con la trazabilidad.
 */
function trazPrepararOperativa_(sh) {
  var falt = trazOperativaFaltantes_(sh);
  if (!falt) return trazColsOperativa_(sh);
  if (falt < TRAZ.OPER.length) throw new Error('El bloque GESTIÓN OPERATIVA está incompleto: revísalo antes de completarlo.');
  var enc = trazEncabezados_(sh), despues = enc[trazNorm_(TRAZ.OPER_DESPUES)];
  if (!despues) throw new Error('Primero hay que preparar la trazabilidad (falta ' + TRAZ.OPER_DESPUES + ').');
  var n = TRAZ.OPER.length, c0 = despues + 1, filas = sh.getMaxRows() - TRAZ.FILA_INI + 1;
  sh.insertColumnsAfter(despues, n);
  sh.getRange(TRAZ.FILA_ENC - 2, c0, 2, n).clearContent().clearNote();
  sh.getRange(TRAZ.FILA_INI, c0, filas, n).breakApart().clearContent().clearDataValidations().clearNote().setBackground(null);
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setValues([TRAZ.OPER.map(function(d) { return d[0]; })])
    .setFontWeight('bold').setWrap(true).setVerticalAlignment('middle').setHorizontalAlignment('center');
  sh.getRange(TRAZ.FILA_ENC - 1, c0).setValue(TRAZ.OPER_TITULO).setFontWeight('bold').setFontColor(TRAZ.ENC_OPER);
  try { sh.getRange(TRAZ.FILA_INI, c0, filas, 1).protect().setWarningOnly(true).setDescription(TRAZ.OPER_PROTECCION); } catch (e) {}
  sh.setColumnWidth(c0, 170); sh.setColumnWidths(c0 + 1, n - 1, 120);
  return trazColsOperativa_(sh);
}

/** Fórmula espejo de la columna original (misma fila). */
function trazFxEspejo_(sh, colFuente, fila) {
  var a = trazColLetra_(colFuente) + fila;
  return trazFx_(sh, '=IF(' + a + '="","",' + a + ')');
}

/** Días festivos de la plantilla (DIAS_FESTIVOS!A3:A20) como 'yyyy-m-d'. */
function trazFestivos_(ss) {
  var h = ss.getSheetByName('DIAS_FESTIVOS'), out = {};
  if (!h) return out;
  h.getRange('A3:A20').getValues().forEach(function(r) { var d = r[0]; if (d instanceof Date) out[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()] = 1; });
  return out;
}
/** Días hábiles (lun–vie sin festivos) entre ini y fin, ambos incluidos — igual que WORKDAY.INTL de W. */
function trazDiasHabiles_(ini, fin, festivos) {
  var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate(), 12), f = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate(), 12), n = 0;
  while (d <= f) { var dw = d.getDay(); if (dw !== 0 && dw !== 6 && !festivos[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()]) n++; d.setDate(d.getDate() + 1); }
  return n;
}
function trazFechaOk_(v) { return v instanceof Date && !isNaN(v) && v.getFullYear() >= 2000; }

/**
 * v1.5.1 — Pasa lo digitado en el bloque a la columna original y vuelve a poner el espejo.
 *   inicio → U · duración → V · fin → W (v1.5.2; si se borra, W vuelve a su fórmula).
 * Regla de fechas protegidas (como la Maestra): tarea en Terminado con fecha fin real → no cambia.
 * Devuelve '' si pasó o el motivo por el que no se aplicó.
 */
function trazAplicarOperativa_(sh, cc, r, enc, valor) {
  var col = cc.oper[enc], celda = sh.getRange(r, col);
  var espejo = function() { celda.setFormula(trazFxEspejo_(sh, cc.fuente[enc], r)); };
  var tarea = String(sh.getRange(r, cc.fuente['DESCRIPCION_TAREAS_LOGISTICA']).getValue()).trim();
  if (!tarea) { celda.setValue(''); return 'Fila sin tarea: no se guarda nada.'; }
  if (enc === 'DESCRIPCION_TAREAS_LOGISTICA') { espejo(); return 'La descripción es automática (viene de DESCRIPCION_TAREAS).'; }
  var cU = cc.fuente['FECHA_INICIO_REAL_LOGISTICA'], cV = cc.fuente['DURACION_DIAS_REAL_LOGISTICA'], cW = cc.fuente['FECHA_FIN_REAL_LOGISTICA'];
  var estado = cc.estado ? String(sh.getRange(r, cc.estado).getValue()).trim() : '';
  if (estado === 'Terminado' && trazFechaOk_(sh.getRange(r, cW).getValue())) {
    espejo(); return 'La tarea está Terminado: sus fechas reales están protegidas. No se cambió.';
  }
  var vacio = (valor === '' || valor === null || valor === undefined);
  if (enc === 'FECHA_INICIO_REAL_LOGISTICA') {
    if (!vacio && !trazFechaOk_(valor)) { espejo(); return 'Escribe una fecha (dd/mm/aaaa).'; }
    var dU = sh.getRange(r, cU);
    if (vacio) { if (!dU.getFormula()) dU.setValue(''); } else dU.setValue(valor).setNumberFormat('dd/mm/yyyy');
    espejo(); return '';
  }
  var dV = sh.getRange(r, cV);
  if (enc === 'DURACION_DIAS_REAL_LOGISTICA') {
    if (!vacio && !(typeof valor === 'number' && valor >= 0)) { espejo(); return 'Escribe la duración en días (número).'; }
    if (vacio) { if (!dV.getFormula()) dV.setValue(''); } else dV.setValue(valor);
    espejo(); return '';
  }
  // FECHA_FIN_REAL_LOGISTICA → W (v1.5.2)
  var dW = sh.getRange(r, cW);
  if (vacio) {                                     // vuelve el cálculo automático de W
    var u = trazColLetra_(cU) + r, v = trazColLetra_(cV) + r;
    dW.setFormula(trazFx_(sh, '=IF(OR(' + u + '="",' + v + '=0),"",WORKDAY.INTL(' + u + ',' + v + '-1,1,DIAS_FESTIVOS!$A$3:$A$20))'));
    espejo(); return '';
  }
  if (!trazFechaOk_(valor)) { espejo(); return 'Escribe una fecha (dd/mm/aaaa).'; }
  var ini = sh.getRange(r, cU).getValue();
  if (trazFechaOk_(ini) && valor < new Date(ini.getFullYear(), ini.getMonth(), ini.getDate())) { espejo(); return 'La fecha fin no puede ser anterior a la fecha inicio.'; }
  dW.setValue(valor).setNumberFormat('dd/mm/yyyy');
  espejo();
  return '';
}

/** v1.5.1 — Lo llama onEdit de la plantilla de Logística. Rápido: sale si la edición no es en el bloque. */
function trazOperativaOnEdit_(e) {
  if (!e || !e.range) return;
  var sh = e.range.getSheet();
  if (sh.getName() !== TRAZ.HOJA) return;
  var c1 = e.range.getColumn(), nc = e.range.getNumColumns(), r1 = e.range.getRow(), nr = e.range.getNumRows();
  if (r1 + nr - 1 < TRAZ.FILA_INI || c1 + nc - 1 < 38) return;
  var cc = trazColsOperativa_(sh); if (!cc) return;
  var mensajes = [];
  TRAZ.OPER.forEach(function(d) {
    var col = cc.oper[d[0]];
    if (col < c1 || col > c1 + nc - 1) return;
    for (var r = Math.max(r1, TRAZ.FILA_INI); r <= r1 + nr - 1; r++) {
      var celda = sh.getRange(r, col);
      if (celda.getFormula()) continue;                // sigue el espejo (o pegaron una fórmula)
      var m = trazAplicarOperativa_(sh, cc, r, d[0], celda.getValue());
      if (m) mensajes.push(trazColLetra_(col) + r + ': ' + m);
    }
  });
  if (mensajes.length) { try { e.source.toast(mensajes.slice(0, 3).join('\n'), '🗂 Gestión operativa', 8); } catch (_) {} }
}

/**
 * Llena el espejo en cada fila con tarea. Lo digitado que todavía no pasó a la columna original
 * (p. ej. antes de v1.5.1) se aplica con las mismas reglas. Las filas sin tarea quedan vacías.
 * Devuelve {filas, escritas, aplicadas, rechazadas:[A1: motivo]} o null si el bloque no existe.
 */
function trazLlenarOperativa_(sh) {
  var cc = trazColsOperativa_(sh); if (!cc) return null;
  var last = sh.getLastRow(), res = { filas: 0, escritas: 0, aplicadas: 0, rechazadas: [], pendientes: [] };
  if (last < TRAZ.FILA_INI) return res;
  var nF = last - TRAZ.FILA_INI + 1, cTarea = cc.fuente['DESCRIPCION_TAREAS_LOGISTICA'];
  try { trazValidacionesOperativa_(sh, cc); } catch (e) {}
  // 1) lo digitado sin pasar: se aplica (inicio antes que fin, para que el fin use el inicio nuevo)
  TRAZ.OPER.forEach(function(d) {
    if (d[2] !== 'E') return;
    var rg = sh.getRange(TRAZ.FILA_INI, cc.oper[d[0]], nF, 1), fx = rg.getFormulas(), val = rg.getValues();
    for (var i = 0; i < nF; i++) {
      if (fx[i][0] || val[i][0] === '' || val[i][0] === null) continue;
      var m = trazAplicarOperativa_(sh, cc, TRAZ.FILA_INI + i, d[0], val[i][0]);
      if (m && !/^Listo/.test(m)) res.rechazadas.push(trazColLetra_(cc.oper[d[0]]) + (TRAZ.FILA_INI + i) + ': ' + m); else res.aplicadas++;
    }
  });
  // 2) espejo en todas las filas con tarea
  var tareas = sh.getRange(TRAZ.FILA_INI, cTarea, nF, 1).getValues();
  TRAZ.OPER.forEach(function(d) {
    var col = cc.oper[d[0]], rg = sh.getRange(TRAZ.FILA_INI, col, nF, 1), fx = rg.getFormulas(), val = rg.getValues();
    var nuevo = [], cambio = false;
    for (var i = 0; i < nF; i++) {
      var fila = TRAZ.FILA_INI + i, hay = String(tareas[i][0]).trim() !== '';
      var quiero = hay ? trazFxEspejo_(sh, cc.fuente[d[0]], fila) : '';
      var actual = fx[i][0];
      if (actual === quiero && (quiero || val[i][0] === '')) { nuevo.push([quiero || '']); continue; }
      nuevo.push([quiero]); cambio = true; res.escritas++;
    }
    if (cambio) rg.setValues(nuevo);
  });
  res.filas = tareas.filter(function(t) { return String(t[0]).trim() !== ''; }).length;
  try { trazFormatoOperativa_(sh, cc, nF); } catch (e) { res.errorFormato = e.message; }
  return res;
}

/** Colores, formatos y bordes del bloque (encabezado morado, editables en amarillo, descripción en gris). */
function trazFormatoOperativa_(sh, cc, nF) {
  var c0 = cc.oper[TRAZ.OPER[0][0]], n = TRAZ.OPER.length, etiqueta = sh.getRange(TRAZ.FILA_ENC - 1, c0);
  var marca = TRAZ.OPER_MARCA + ' · ' + nF;
  if (etiqueta.getNote() === marca) return false;
  trazRecortarFormatoCondicional_(sh, c0, n);
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setBackground(TRAZ.ENC_OPER).setFontColor(TRAZ.ENC_LETRA).setFontWeight('bold')
    .setWrap(true).setVerticalAlignment('middle').setHorizontalAlignment('center');
  TRAZ.OPER.forEach(function(d, j) {
    var rg = sh.getRange(TRAZ.FILA_INI, c0 + j, nF, 1);
    rg.setBackground(d[2] === 'E' ? TRAZ.COLOR_EDIT : TRAZ.COLOR_INFO).setFontColor('#000000').setVerticalAlignment('middle')
      .setHorizontalAlignment(j === 0 ? 'left' : 'center');
    if (/^FECHA_/.test(d[0])) rg.setNumberFormat('dd/mm/yyyy'); else if (/^DURACION_/.test(d[0])) rg.setNumberFormat('0');
    sh.getRange(TRAZ.FILA_ENC, c0 + j).setNote(d[2] === 'E'
      ? 'Se digita aquí. Pasa al momento a ' + d[1] + (d[0] === 'FECHA_FIN_REAL_LOGISTICA' ? ' (si se borra, vuelve a calcularse sola)' : '') +
        '. Si la tarea está Terminado, las fechas están protegidas.'
      : 'Automática: muestra ' + d[1] + ' de la misma fila. No se digita.');
  });
  var negro = '#000000', B = SpreadsheetApp.BorderStyle;
  sh.getRange(TRAZ.FILA_ENC, c0, 1, n).setBorder(true, true, true, true, true, null, negro, B.SOLID);
  sh.getRange(TRAZ.FILA_INI, c0, nF, n).setBorder(true, true, true, true, true, true, negro, B.SOLID);
  var enc = trazEncabezados_(sh), cPeso = enc['PESO_KG_SUBESTRUCTURA'] || 12;
  var bloques = sh.getRange(TRAZ.FILA_INI, cPeso, nF, 1).getMergedRanges().filter(function(r) { return r.getRow() >= TRAZ.FILA_INI; })
    .map(function(r) { return trazColLetra_(c0) + r.getRow() + ':' + trazColLetra_(c0 + n - 1) + (r.getRow() + r.getNumRows() - 1); });
  if (bloques.length) sh.getRangeList(bloques).setBorder(true, true, true, true, null, null, negro, B.SOLID_MEDIUM);
  etiqueta.setNote(marca);
  return true;
}

// ───────────────────── corrida completa (la llama Producción) ─────────────────────
/**
 * Producción: deja su resumen en Galvanizado y Logística y actualiza sus columnas.
 * No prepara columnas (eso se hace con el botón de cada área); si no existen aún, solo deja el resumen.
 */
function trazDesdeProduccion_(planta, filasProd) {
  var ahora = new Date(), filas = trazResumirProduccion_(filasProd, ahora), log = [];
  var ssG = SpreadsheetApp.openById(TRAZ.IDS.GALVANIZADO), ssL = SpreadsheetApp.openById(TRAZ.IDS.LOGISTICA);
  trazEscribirResumen_(ssG, TRAZ.HOJA_PROD + planta, TRAZ.ENC_PROD, filas);
  trazEscribirResumen_(ssL, TRAZ.HOJA_PROD + planta, TRAZ.ENC_PROD, filas);
  var shG = ssG.getSheetByName(TRAZ.HOJA), shL = ssL.getSheetByName(TRAZ.HOJA);
  var resumenG = trazLeerResumenProduccion_(ssG).filas;
  var rG = trazLlenarGalvanizado_(shG, resumenG);
  log.push(rG ? 'Galvanizado: ' + rG.actualizadas + ' subestructuras' : 'Galvanizado: columnas aún sin preparar');
  var galv = trazLeerGalvanizado_(shG);
  if (galv) trazEscribirResumen_(ssL, TRAZ.HOJA_GALV, TRAZ_ENC_GALV, trazGalvAFilas_(galv, ahora));
  var rL = trazLlenarLogistica_(shL, trazLeerResumenProduccion_(ssL).filas, galv || trazLeerCopiaGalv_(ssL));
  log.push(rL ? 'Logística: ' + rL.actualizadas + ' subestructuras' : 'Logística: columnas aún sin preparar');
  return { filas: filas.length, log: log.join(' · ') };
}

function trazHora_(d) { return d instanceof Date ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM HH:mm') : 'sin datos'; }
function trazLista_(titulo, arr, max) { if (!arr || !arr.length) return ''; max = max || 8; return '\n\n' + titulo + ' (' + arr.length + '):\n• ' + arr.slice(0, max).join('\n• ') + (arr.length > max ? '\n• … y ' + (arr.length - max) + ' más' : ''); }
