// ============================================================
//  FUNCIONES ARCHIVADAS — PROPUESTA (30/12/2026) · Torre de Control Polyuprotec
//  ESTE ARCHIVO NO SE PUBLICA EN NINGÚN PROYECTO DE APPS SCRIPT. Es solo un respaldo.
//  Código exacto, tal como está hoy, de las funciones propuestas para retirar
//  (ver docs/AUDITORIA_SCRIPTS_2026-12-30.md). TODAVÍA NO SE HA BORRADO NADA: se retira solo
//  lo que se apruebe. Para recuperar una función: copiarla de aquí a su archivo de origen.
// ============================================================


// ############################################################
//  ORIGEN: MAESTRA_POLYUPROTEC.gs (v4.18)
// ############################################################

// ---- _diasHabilesOperativa (línea 1513) ----
/** v4.15: días hábiles (lun–vie sin DIAS_FESTIVOS!A3:A20 del área) entre ini y fin, ambos incluidos. */
function _diasHabilesOperativa(ini, fin, ssArea) {
  var fest = {}, h = ssArea.getSheetByName('DIAS_FESTIVOS');
  if (h) h.getRange('A3:A20').getValues().forEach(function(x) { if (x[0] instanceof Date) fest[x[0].getFullYear() + '-' + x[0].getMonth() + '-' + x[0].getDate()] = 1; });
  var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate(), 12), f = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate(), 12), n = 0;
  while (d <= f) { var w = d.getDay(); if (w !== 0 && w !== 6 && !fest[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()]) n++; d.setDate(d.getDate() + 1); }
  return n;
}

// ---- conectarProduccionBogota (línea 2029) ----
/** Menú (una vez): crea la hoja PRODUCCION_BOGOTA que importa el Cronograma del archivo de Bogotá. */
function conectarProduccionBogota() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var actual = _idDeImportacion(ss.getSheetByName(HOJA_PROD_BOGOTA));
  var r = ui.prompt('🏭 Conectar Producción Bogotá',
    (actual ? 'Ya está conectado al archivo ' + actual + '.\n\n' : '') +
    'Pega el ID del archivo PLANTILLA_LOOKER_PRODUCCION_V2_BOGOTA\n(lo que va entre /d/ y /edit en su enlace):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var id = r.getResponseText().trim().replace(/.*\/d\/([a-zA-Z0-9_-]{20,}).*/, '$1');
  if (!/^[a-zA-Z0-9_-]{20,}$/.test(id)) { ui.alert('❌ Ese no parece un ID de archivo.'); return; }
  if (id === _idDeImportacion(ss.getSheetByName('PRODUCCION'))) { ui.alert('❌ Ese es el archivo de Barranquilla (hoja PRODUCCION). Pega el de Bogotá.'); return; }
  var sh = ss.getSheetByName(HOJA_PROD_BOGOTA);
  if (!sh) {
    var base = ss.getSheetByName('PRODUCCION');
    sh = ss.insertSheet(HOJA_PROD_BOGOTA, base ? base.getIndex() : ss.getSheets().length);
  }
  sh.getRange('A1').setFormula('=IMPORTRANGE("' + id + '";"Cronograma!A5:AK")');
  ui.alert('✅ Producción Bogotá conectada (hoja ' + HOJA_PROD_BOGOTA + ').\n\n' +
    '1. Abre la hoja ' + HOJA_PROD_BOGOTA + ' y, si aparece "#REF!", pulsa "Permitir acceso".\n' +
    '2. 🔄 Actualizar LOOKER_MAESTRA.\n' +
    '3. 🛡 Instalar protección de nuevo, para que también vigile el archivo de Bogotá.');
}


// ############################################################
//  ORIGEN: TRAZABILIDAD.gs (v1.5.2 · copia en Prod BOG, Prod BAQ, Galvanizado y Logística)
// ############################################################

// ---- trazFestivos_ (línea 677) ----
/** Días festivos de la plantilla (DIAS_FESTIVOS!A3:A20) como 'yyyy-m-d'. */
function trazFestivos_(ss) {
  var h = ss.getSheetByName('DIAS_FESTIVOS'), out = {};
  if (!h) return out;
  h.getRange('A3:A20').getValues().forEach(function(r) { var d = r[0]; if (d instanceof Date) out[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()] = 1; });
  return out;
}

// ---- trazDiasHabiles_ (línea 684) ----
/** Días hábiles (lun–vie sin festivos) entre ini y fin, ambos incluidos — igual que WORKDAY.INTL de W. */
function trazDiasHabiles_(ini, fin, festivos) {
  var d = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate(), 12), f = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate(), 12), n = 0;
  while (d <= f) { var dw = d.getDay(); if (dw !== 0 && dw !== 6 && !festivos[d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate()]) n++; d.setDate(d.getDate() + 1); }
  return n;
}


// ############################################################
//  ORIGEN: PRODUCCION_V2.gs (v4.12)
// ############################################################

// ---- separarPorPlanta (línea 1900) ----
/**
 * Menú (una vez): deja en este archivo solo lo de su planta.
 *  - Cronograma: se quitan las O.P cuyas subestructuras son TODAS de la otra planta.
 *    Las O.P MIXTO se conservan completas (las subestructuras de la otra planta quedan en gris).
 *  - Hojas del mes: se quitan los bloques (OP / PLANEADO / DIFERENCIA / ENTREGA) de las
 *    subestructuras de la otra planta.
 *  - Antes de cambiar una hoja se guarda su respaldo oculto "RESPALDO_SEP · <hoja>".
 */
function separarPorPlanta() {
  const ss = SpreadsheetApp.getActive();
  let ui = null; try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  const p = plantaArchivo_();
  if (!p) { if (ui) ui.alert('❌ Primero indica la planta de este archivo (🏭 Planta de este archivo…).'); return; }
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { if (ui) ui.alert('Otra persona está trabajando en el archivo. Intenta de nuevo.'); return; }
  const r = { opsQuitadas: [], mixtas: [], bloques: [], hojas: [] };
  try {
    const crono = leerCronograma_(ss), sh = crono.sh;
    if (!sh) { if (ui) ui.alert('⚠ No existe la hoja "' + CONFIG.HOJA_CRONO + '".'); return; }
    const C = crono.C;
    const deOtra = function (o) { return o.subs.length && o.subs.every(function (s) { return s.otraPlanta; }); };
    Object.keys(crono.ops).forEach(function (k) {
      const o = crono.ops[k];
      if (deOtra(o)) r.opsQuitadas.push(k);
      else if (o.subs.some(function (s) { return s.otraPlanta; })) r.mixtas.push(k);
    });
    // --- qué bloques diarios sobran (antes de tocar nada)
    const porHoja = [];
    ss.getSheets().forEach(function (h) {
      const m = h.getName().match(/^([A-Z]+) (\d{4})$/);
      if (!m || MESES.indexOf(m[1]) < 0) return;
      let sep; try { sep = filaResumen_(h) - 1; } catch (e) { return; }
      const n = sep - CONFIG.FILA_INICIO;
      if (n <= 0) return;
      const v = h.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, 1).getValues();
      const quitar = [];
      for (let i = 0; i < v.length; i++) {
        const tk = String(v[i][0]).match(/^\s*OP\.?\s*([^\s·]+)/i);
        if (!tk) continue;
        const mm = tk[1].match(/^(.+)_(\d+)$/), opK = mm ? mm[1] : tk[1], o = crono.ops[opK];
        if (!o) continue;                                   // O.P que no está en el Cronograma: no se toca
        const sub = mm ? o.subs[Number(mm[2]) - 1] : null;
        const otra = mm ? !!(sub && sub.otraPlanta) : deOtra(o);
        if (!otra) continue;
        let nF = 1;   // v4.11: el bloque llega hasta la siguiente O.P (3, 4 o 5 filas)
        const esFilaBloque = function (x) { return ['PLANEADO', 'DIFERENCIA', ETQ_ENTREGA].indexOf(String(x).trim().toUpperCase()) >= 0 || esFilaAdicional_(x); };
        while (i + nF < v.length && esFilaBloque(v[i + nF][0])) nF++;
        quitar.push({ fila: CONFIG.FILA_INICIO + i, n: nF, txt: String(v[i][0]).trim() });
      }
      if (quitar.length) porHoja.push({ h: h, quitar: quitar });
    });
    // --- filas del Cronograma por O.P
    const filasOP = [];
    if (r.opsQuitadas.length) {
      const last = sh.getLastRow();
      const colOp = sh.getRange(CONFIG.FILA_INI_CRONO, C.OP, last - CONFIG.FILA_INI_CRONO + 1, 1).getValues();
      const inicios = [];
      colOp.forEach(function (x, i) { const o = String(x[0]).trim().replace(/\.0$/, ''); if (o) inicios.push({ op: o, fila: CONFIG.FILA_INI_CRONO + i }); });
      inicios.forEach(function (x, i) {
        if (r.opsQuitadas.indexOf(x.op) === -1) return;
        const fin = i + 1 < inicios.length ? inicios[i + 1].fila - 1 : last;
        filasOP.push({ fila: x.fila, n: fin - x.fila + 1 });
      });
    }
    if (!filasOP.length && !porHoja.length && !r.mixtas.length) {
      if (ui) ui.alert('✅ Este archivo ya tiene solo O.P de la planta ' + p + '.');
      return r;
    }
    if (ui) {
      const ok = ui.alert('✂️ Separar por planta (' + p + ')',
        'Se quitarán de este archivo:\n• ' + r.opsQuitadas.length + ' O.P de la otra planta en el Cronograma\n• ' +
        porHoja.reduce(function (a, x) { return a + x.quitar.length; }, 0) + ' bloque/s diarios de subestructuras de la otra planta\n\n' +
        'Las O.P MIXTO se conservan (' + r.mixtas.length + '). Antes se guarda un respaldo de cada hoja.\n\n¿Continuar?',
        ui.ButtonSet.YES_NO);
      if (ok !== ui.Button.YES) return;
    }
    const respaldo = function (h) {
      const nom = 'RESPALDO_SEP · ' + h.getName();
      if (ss.getSheetByName(nom)) return;
      const c = h.copyTo(ss); c.setName(nom); c.hideSheet();
    };
    // --- Cronograma
    if (filasOP.length) {
      respaldo(sh);
      filasOP.sort(function (a, b) { return b.fila - a.fila; }).forEach(function (x) { sh.deleteRows(x.fila, x.n); });
      r.hojas.push(CONFIG.HOJA_CRONO);
    }
    // --- subestructuras de la otra planta en O.P MIXTO: en gris
    if (r.mixtas.length) {
      const c2 = leerCronograma_(ss);
      r.mixtas.forEach(function (k) {
        const o = c2.ops[k]; if (!o) return;
        o.subs.forEach(function (s, i) {
          if (!s.otraPlanta) return;
          const fin = i + 1 < o.subs.length ? o.subs[i + 1].fila - 1 : (s.filaEnt || s.filaKg || s.fila);
          c2.sh.getRange(s.fila, 1, fin - s.fila + 1, Math.min(c2.sh.getLastColumn(), 30)).setFontColor('#9e9e9e');
        });
      });
    }
    // --- hojas del mes
    porHoja.forEach(function (x) {
      respaldo(x.h);
      x.quitar.sort(function (a, b) { return b.fila - a.fila; }).forEach(function (q) { x.h.deleteRows(q.fila, q.n); r.bloques.push(x.h.getName() + ': ' + q.txt); });
      try { escribirTotales_(x.h, layoutDeHoja_(x.h)); } catch (e) {}
      r.hojas.push(x.h.getName());
    });
  } finally {
    lock.releaseLock();
  }
  try { actualizarListasFormulario(true); } catch (e) {}
  const msg = '✂️ Separación lista — planta ' + p +
    '\n\n🗑 O.P quitadas del Cronograma (' + r.opsQuitadas.length + '): ' + (r.opsQuitadas.join(', ') || '—') +
    '\n🗑 Bloques diarios quitados: ' + r.bloques.length +
    (r.mixtas.length ? '\n🔀 O.P MIXTO conservadas: ' + r.mixtas.join(', ') : '') +
    (r.hojas.length ? '\n\n📦 Respaldo oculto de: ' + r.hojas.join(', ') : '');
  Logger.log(msg);
  if (ui) ui.alert(msg);
  return r;
}

// ---- agregarFilaEntregaExistentes (línea 929) ----
/** Menú (una vez): agrega la fila ENTREGA MATERIAL EN NEGRO a los bloques que ya existían. */
function agregarFilaEntregaExistentes() {
  const ss = SpreadsheetApp.getActive();
  let ui = null; try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { if (ui) ui.alert('Otra persona está trabajando en el archivo. Intenta de nuevo.'); return; }
  const detalle = [];
  let total = 0;
  try {
    ss.getSheets().forEach(function (sh) {
      const m = sh.getName().match(/^([A-Z]+) (\d{4})$/);
      if (!m || MESES.indexOf(m[1]) < 0) return;
      let lay, sep;
      try { lay = layoutDeHoja_(sh); sep = filaResumen_(sh) - 1; } catch (e) { return; }
      const n = sep - CONFIG.FILA_INICIO;
      if (n <= 0) return;
      // se lee también la fila separadora (sep): ahí puede haber un rótulo escrito a mano
      const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n + 1, 1).getValues()
        .map(function (x) { return String(x[0]).trim().toUpperCase(); });
      let agregadas = 0;
      for (let i = n - 1; i >= 0; i--) {                    // de abajo hacia arriba: las filas de arriba no se corren
        if (!/^OP\.?\s*\S/.test(v[i])) continue;
        if (v[i + 1] !== 'PLANEADO' || v[i + 2] !== 'DIFERENCIA') continue;
        let j = i + 3;   // v4.11/v4.12: la ENTREGA puede estar después de PRODUCCIÓN EXTERNA y FABRICACIÓN ESPECIAL
        while (j < n && esFilaAdicional_(v[j])) j++;
        if (v[j] === ETQ_ENTREGA && j < n) continue;  // ya la tiene
        // rótulo suelto en la fila separadora (sin datos): se quita y se crea la fila completa
        if (v[j] === ETQ_ENTREGA && j === n) sh.getRange(sep, COL.PROYECTO).clearContent();
        insertarFilaEntrega_(sh, lay, CONFIG.FILA_INICIO + i);
        agregadas++;
      }
      escribirTotales_(sh, lay);                           // también deja el TOTAL ENTREGA del resumen
      if (agregadas) detalle.push(sh.getName() + ': ' + agregadas);
      total += agregadas;
    });
  } finally {
    lock.releaseLock();
  }
  const msg = total ? '✅ Fila "' + ETQ_ENTREGA + '" agregada a ' + total + ' bloque/s de O.P:\n   ' + detalle.join('\n   ')
                    : '✅ Todas las O.P programadas ya tienen la fila "' + ETQ_ENTREGA + '".';
  Logger.log(msg);
  if (ui) ui.alert(msg);
  return total;
}

// ---- agregarProduccionExternaExistentes (línea 1118) ----
/**
 * Menú (una vez; se puede repetir sin duplicar): agrega la columna PRODUCCION EXTERNA y la fila
 * PRODUCCIÓN EXTERNA a todos los bloques de las hojas del mes. No cambia ningún kg registrado.
 * Guarda una copia oculta de cada hoja antes de cambiarla y vuelve a poner el filtro como estaba.
 */
function agregarProduccionExternaExistentes() {
  const ss = SpreadsheetApp.getActive();
  let ui = null; try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { if (ui) ui.alert('Otra persona está trabajando en el archivo. Intenta de nuevo.'); return; }
  const detalle = [], errores = [];
  let total = 0;
  try {
    ss.getSheets().forEach(function (sh) {
      if (!RE_HOJA_MES.test(sh.getName())) return;
      try { filaResumen_(sh); } catch (e) { return; }
      try {
        const r = migrarHojaExterna_(sh);
        if (r.columna || r.filas) detalle.push(sh.getName() + ': ' + (r.columna ? 'columna + ' : '') + r.filas + ' fila/s');
        total += r.filas;
      } catch (e) { errores.push(sh.getName() + ': ' + e.message); }
    });
  } finally {
    lock.releaseLock();
  }
  const msg = (detalle.length ? '✅ PRODUCCIÓN EXTERNA agregada:\n   ' + detalle.join('\n   ') + '\n\nNo se cambió ningún kg registrado. Copia de cada hoja en las hojas ocultas "RESPALDO_EXTERNA · <MES>".'
                               : '✅ Todas las hojas del mes ya tienen PRODUCCIÓN EXTERNA.') +
              (errores.length ? '\n\n⚠ No se pudo en:\n   ' + errores.join('\n   ') : '');
  Logger.log(msg);
  if (ui) ui.alert(msg);
  return total;
}

// ---- migrarHojaExterna_ (línea 1151) ----
/**
 * Una hoja del mes: respaldo oculto (una vez), quita el filtro, agrega la columna y la fila PRODUCCIÓN EXTERNA
 * a cada bloque que no la tenga, reescribe los totales y vuelve a poner el filtro. Devuelve {columna, filas}.
 */
function migrarHojaExterna_(sh) {
  const ss = sh.getParent(), nomResp = 'RESPALDO_EXTERNA · ' + sh.getName();
  if (!tieneColExterna_(sh) && !ss.getSheetByName(nomResp)) { const c = sh.copyTo(ss).setName(nomResp); c.hideSheet(); }
  const filtro = soltarFiltroMes_(sh);
  try {
    const columna = agregarColumnaExterna_(sh);
    const lay = layoutDeHoja_(sh), sep = filaResumen_(sh) - 1, n = sep - CONFIG.FILA_INICIO;
    let filas = 0;
    if (n > 0) {
      const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, 1).getValues();
      for (let i = n - 1; i >= 0; i--) {          // de abajo hacia arriba: las filas de arriba no se corren
        if (!esOP_(v[i][0])) continue;
        if (insertarFilaExterna_(sh, lay, CONFIG.FILA_INICIO + i)) filas++;
        formulasFilaOP_(sh, lay, CONFIG.FILA_INICIO + i);
      }
    }
    escribirTotales_(sh, lay);
    return { columna: columna, filas: filas };
  } finally {
    filtro();
  }
}

// ---- escribirTotalesExterna_ (línea 1066) ----
/**
 * Resumen: TOTAL PRODUCCIÓN EXTERNA (s+13) y TOTAL PRODUCCIÓN INTERNA + EXTERNA (s+14). Diferencia, % desviación,
 * acumulado, proyección y semanas pasan a usar interna + externa. TOTAL REAL INF. PRODUCCION no cambia (interna).
 * No escribe encima de nada que no sea suyo.
 */
function escribirTotalesExterna_(sh, lay, s) {
  const fE = s + FILA_TOTAL_EXTERNA, fT = s + FILA_TOTAL_INT_EXT, ini = CONFIG.FILA_INICIO, sep = s - 1, L = letra_;
  const R = { REAL: 0, PLAN: 1, DIF: 2, DESV: 3, ACUM: 4, PROY: 6, RSEM: 7 };
  const c0 = COL.PROYECTO, ancho = lay.colEtiqueta - c0 + 1;
  if (sh.getMaxRows() < fT) sh.insertRowsAfter(sh.getMaxRows(), fT - sh.getMaxRows());
  const actual = sh.getRange(fE, c0, 2, ancho).getValues();
  const mio = [ETQ_TOTAL_EXTERNA, ETQ_TOTAL_INT_EXT];
  for (let i = 0; i < 2; i++) {
    const lleno = actual[i].some(function (v) { return String(v).trim() !== ''; });
    if (lleno && !esEtq_(actual[i][0], mio[i])) throw new Error('El resumen de "' + sh.getName() + '" tiene datos en la fila ' + (fE + i) + ': no se escribieron los totales de producción externa.');
  }
  const crit = '$' + L(COL.PROYECTO) + '$' + ini + ':$' + L(COL.PROYECTO) + '$' + sep;
  const E = new Array(ancho).fill(''), T = new Array(ancho).fill('');
  E[0] = ETQ_TOTAL_EXTERNA; T[0] = ETQ_TOTAL_INT_EXT;
  E[COL.EXTERNA - c0] = '=SUMIF(' + crit + ',"OP*",' + L(COL.EXTERNA) + ini + ':' + L(COL.EXTERNA) + sep + ')';
  T[COL.REPORTE - c0] = '=' + L(COL.REPORTE) + (s + R.REAL) + '+' + L(COL.EXTERNA) + (s + R.REAL);
  for (let c = lay.primerDia; c <= lay.ultimoDia; c++) {
    const X = L(c);
    E[c - c0] = '=SUMIF(' + crit + ',"' + ETQ_EXTERNA + '",' + X + ini + ':' + X + sep + ')';
    T[c - c0] = '=' + X + (s + R.REAL) + '+' + X + fE;
  }
  E[lay.colTotal - c0] = '=SUM(' + L(lay.primerDia) + fE + ':' + L(lay.ultimoDia) + fE + ')';
  T[lay.colTotal - c0] = '=SUM(' + L(lay.primerDia) + fT + ':' + L(lay.ultimoDia) + fT + ')';
  E[lay.colEtiqueta - c0] = 'Total Producción externa'; T[lay.colEtiqueta - c0] = 'Total interna + externa';
  sh.getRange(fE, c0, 2, ancho).setValues([E, T]);
  sh.getRange(fE, COL.PROYECTO, 1, 1).setBackground(CONFIG.COLOR.externa);
  sh.getRange(fT, COL.PROYECTO, 1, 1).setBackground(CONFIG.COLOR.resumen);
  sh.getRange(fE, COL.PROYECTO, 2, 1).setFontWeight('bold');
  sh.getRange(fE, COL.PROYECTO, 2, lay.colTotal - COL.PROYECTO + 1).setBorder(true, true, true, true, true, null);
  sh.getRange(fE, COL.REPORTE, 2, lay.colTotal - COL.REPORTE + 1).setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(fE, lay.colEtiqueta, 2, 1).setFontColor('#666666').setFontSize(9);
  // Indicadores con interna + externa (antes: solo TOTAL REAL)
  const dif = [], acum = [];
  for (let d = 0; d < lay.dias; d++) {
    const c = lay.primerDia + d, X = L(c);
    dif.push('=' + X + fT + '-' + X + (s + R.PLAN));
    acum.push(d === 0 ? '=' + X + fT : '=' + L(c - 1) + (s + R.ACUM) + '+' + X + fT);
  }
  sh.getRange(s + R.DIF, lay.primerDia, 1, lay.dias).setValues([dif]);
  sh.getRange(s + R.ACUM, lay.primerDia, 1, lay.dias).setValues([acum]);
  sh.getRange(s + R.DIF, COL.DESCRIPCION).setFormula('=' + L(COL.REPORTE) + fT + '-' + L(COL.PESO) + (s + R.REAL));
  lay.semanas.forEach(function (w) {
    const a = L(lay.primerDia + w.ini - 1), b = L(lay.primerDia + w.fin - 1);
    sh.getRange(s + R.RSEM, lay.primerDia + w.ini - 1).setFormula('=SUM(' + a + fT + ':' + b + fT + ')');
  });
}

// ---- agregarColumnaExterna_ (línea 974) ----
// ============================================================
//  v4.11 — PRODUCCIÓN EXTERNA (fila por bloque + columna con el acumulado)
// ============================================================
/**
 * Inserta la columna PRODUCCION EXTERNA entre REPORTE A LA FECHA y PENDIENTE (una vez por hoja).
 * Todas las fórmulas existentes se corren solas (Sheets ajusta las referencias). Devuelve true si la insertó.
 */
function agregarColumnaExterna_(sh) {
  if (tieneColExterna_(sh)) return false;
  const encI = sh.getRange(2, COL.REPORTE).getValue(), encJ = sh.getRange(2, COL.REPORTE + 1).getValue();
  if (!esEtq_(encI, 'REPORTE A LA FECHA') || !esEtq_(encJ, 'PENDIENTE'))
    throw new Error('La hoja "' + sh.getName() + '" no tiene REPORTE A LA FECHA y PENDIENTE en I y J: no se modificó.');
  const frozen = sh.getFrozenColumns();
  sh.insertColumnsAfter(COL.REPORTE, 1);
  if (frozen >= COL.REPORTE + 1 && sh.getFrozenColumns() === frozen) sh.setFrozenColumns(frozen + 1);
  sh.getRange(2, COL.REPORTE).copyTo(sh.getRange(2, COL.EXTERNA), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  sh.getRange(2, COL.EXTERNA).setValue(ENC_EXTERNA).setBackground(CONFIG.COLOR.externa);
  sh.setColumnWidth(COL.EXTERNA, sh.getColumnWidth(COL.REPORTE) || 115);
  // Rótulos de semana del resumen (I:J combinadas): al insertar quedaron I:K → se dejan otra vez en I:J
  try {
    const s = filaResumen_(sh);
    for (let f = 7; f <= 10; f++) {
      const rg = sh.getRange(s + f, COL.REPORTE, 1, 3);
      if (!String(rg.getCell(1, 1).getValue()).trim()) continue;
      separarCombinadas_(rg);
      sh.getRange(s + f, COL.REPORTE, 1, 2).merge();
    }
  } catch (e) {}
  return true;
}


// ############################################################
//  ORIGEN: MACRO_COMERCIAL (publicado v14.17)
// ############################################################

// ---- agregarCampoFechaEntrega (línea 2012) ----
/** Crea (una sola vez) la fila "Fecha de entrega al cliente" debajo de "Agregar subestructuras". */
function agregarCampoFechaEntrega() {
  var ss   = SpreadsheetApp.getActiveSpreadsheet();
  var form = ss.getSheetByName('BASE_CREADOR');
  var ui   = SpreadsheetApp.getUi();
  if (!form) { ui.alert('❌ No se encontró la hoja "BASE_CREADOR".'); return; }
  if (_tieneCampoFecha(form)) { ui.alert('✅ El campo "Fecha de entrega al cliente" ya existe en la fila ' + FILA_FECHA_ENTREGA + '.'); return; }

  var etqSubs = _norm(form.getRange(FILA_FECHA_ENTREGA - 1, 2).getValue());
  if (etqSubs.indexOf('SUBESTRUCTURA') === -1) {
    ui.alert('❌ Esperaba "Agregar subestructuras" en B' + (FILA_FECHA_ENTREGA - 1) + ' y no lo encontré.\nRevisa la hoja antes de continuar.');
    return;
  }

  form.insertRowAfter(FILA_FECHA_ENTREGA - 1);
  _olvidarFormInfo();   // v14.3
  var f = FILA_FECHA_ENTREGA;
  form.getRange(f - 1, 2, 1, 3).copyFormatToRange(form, 2, 4, f, f);   // mismo estilo que la fila de arriba
  form.getRange(3, 4).copyTo(form.getRange(f, 4), { formatOnly: true }); // estilo amarillo "Obligatorio"

  form.getRange(f, 2).setValue('Fecha de entrega al cliente:');
  var celda = form.getRange(f, 3);
  celda.clearDataValidations().clearContent();
  celda.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireDate().setAllowInvalid(false)
    .setHelpText('Doble clic para escoger la fecha en el calendario').build());
  celda.setNumberFormat('dd/mm/yyyy').setHorizontalAlignment('center');
  form.getRange(f, 4).setValue('⚠ Obligatorio');

  ui.alert('✅ Campo creado en la fila ' + f + '.\nDoble clic en C' + f + ' para escoger la fecha en el calendario.');
}

// ---- prepararRegistroEntregas (línea 3122) ----
/**
 * Menú (una sola vez): crea ENTREGAS_CLIENTE para las OP que ya existen.
 * La fecha ORIGINAL se recupera de REGISTRO_CAMBIOS (valor anterior del primer
 * cambio de "Fecha de entrega al cliente"); si nunca se cambió, es la actual.
 * No toca las OP que ya estén en ENTREGAS_CLIENTE.
 */
function prepararRegistroEntregas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var lock = LockService.getDocumentLock();   // v14.1: evita doble ejecución
  if (!lock.tryLock(1000)) { ui.alert('⏳ El registro de entregas ya se está preparando. Espera a que termine.'); return; }
  try { _prepararRegistroEntregas(ss, ui); } finally { lock.releaseLock(); }
}

// ---- migrarProduccionDosTareas (línea 3475) ----
function migrarProduccionDosTareas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var id = IDS_AREAS['Produccion'];
  if (!id || id.indexOf('PON_AQUI') !== -1) { ui.alert('❌ El ID del archivo de Producción no está configurado (IDS_AREAS).'); return; }
  var ok = ui.alert('🔁 Migrar Producción a 2 tareas',
    'Las O.P NO terminadas pasan a "Kg Fabricados" (50%) + "Entrega en negro" (50%).\n\n' +
    '• Lo registrado en la antigua "Entrega en negro" pasa a "Kg Fabricados".\n' +
    '• Se retiran Corte, Armado, Soldadura y Calidad (queda copia del Cronograma de Producción).\n' +
    '• Las O.P terminadas no se tocan.\n\n' +
    'Antes de continuar haz una copia de este archivo y del de Producción (Archivo > Hacer una copia).\n\n¿Continuar?',
    ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  var lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { ui.alert('⏳ Otra persona está trabajando con las O.P. Intenta de nuevo en un minuto.'); return; }
  var t0 = Date.now(), LIMITE = 270000;
  var r = { migradas: [], terminadas: [], yaListas: [], errores: [], pendientes: [], retiradas: [] };
  try {
    // v14.8: con dos plantas se revisan los dos archivos de Producción
    var archivos = _archivosArea('Produccion').filter(function(x) { return x.id && x.id.indexOf('PON_AQUI') === -1; }).map(function(x) {
      var ssP = SpreadsheetApp.openById(x.id), cron = ssP.getSheetByName('Cronograma');
      if (!cron) throw new Error('no existe la hoja "Cronograma" en el archivo de Producción ' + (x.planta || ''));
      _asegurarPesosProduccion(ssP);
      if (!ssP.getSheetByName('Cronograma_respaldo_migracion')) {
        var resp = cron.copyTo(ssP); resp.setName('Cronograma_respaldo_migracion'); resp.hideSheet();
      }
      return { id: x.id, cron: cron, planta: x.planta };
    });
    _listarOPs(ss).forEach(function(nombre) {
      if (Date.now() - t0 > LIMITE) { r.pendientes.push(nombre); return; }
      var ws = ss.getSheetByName(nombre), m = _leerMetaOP(ws);
      if (m.areas.indexOf('Produccion') === -1) return;
      try {
        // v14.8: el archivo donde está la OP; si está en los dos (antes de separar), el de su planta
        var conOP = archivos.filter(function(a) { return _bloqueOP(a.cron, m.op); });
        var dst = conOP.filter(function(a) { return a.planta && a.planta === _normPlanta(m.sede); })[0] || conOP[0] || archivos[0];
        var blkMig = _bloqueOP(dst.cron, m.op);
        var restaurarFiltro = _soltarFiltro(dst.cron);   // v14.16 (quita y repone el filtro)
        try { var res = _migrarProduccionOP(ss, ws, m, dst.id, dst.cron); SpreadsheetApp.flush(); }
        finally { var avF = restaurarFiltro(blkMig ? blkMig.start : null); if (avF) r.errores.push(m.op + ' (filtro): ' + avF); }
        r[res.grupo].push(m.op);
        r.retiradas = r.retiradas.concat(res.retiradas || []);
      } catch (e) { r.errores.push(m.op + ': ' + e.message); }
    });
  } catch (e) {
    r.errores.push(e.message);
  } finally {
    lock.releaseLock();
  }
  _invalidarListaOP();
  var msg = '🔁 Migración de Producción\n';
  if (r.migradas.length)   msg += '\n✅ Migradas (' + r.migradas.length + '): ' + r.migradas.join(', ');
  if (r.terminadas.length) msg += '\n🏁 Terminadas, sin cambios (' + r.terminadas.length + '): ' + r.terminadas.join(', ');
  if (r.yaListas.length)   msg += '\n✔ Ya estaban migradas: ' + r.yaListas.join(', ');
  if (r.retiradas.length)  msg += '\n\n📦 Tenían datos en las tareas retiradas (quedan en "Cronograma_respaldo_migracion"):\n• ' + r.retiradas.join('\n• ');
  if (r.pendientes.length) msg += '\n\n⏳ Se acabó el tiempo de Google. Faltan ' + r.pendientes.length + ' O.P: vuelve a ejecutar el menú para continuar.';
  if (r.errores.length)    msg += '\n\n⚠️ No se migraron:\n' + r.errores.join('\n');
  Logger.log(msg);
  ui.alert(msg);
  return r;
}

// ---- revisarTareasAntiguasProduccion (línea 4119) ----
function revisarTareasAntiguasProduccion() {
  var r = _rtaRecorrer(false);
  SpreadsheetApp.getUi().alert('🧹 Tareas antiguas de Producción — revisión (no se cambió nada)',
    r.texto + (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nDetalle fila por fila en la hoja ' + RTA.REPORTE + '.', SpreadsheetApp.getUi().ButtonSet.OK);
}

// ---- aplicarTareasAntiguasProduccion (línea 4125) ----
function aplicarTareasAntiguasProduccion() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('🧹 Retirar tareas antiguas de Producción',
    'Se quitarán los bloques antiguos duplicados y los de la otra planta, y las O.P. antiguas terminadas quedarán con Kg Fabricados + Entrega en negro.\n\n' +
    'Antes se guarda una copia oculta del Cronograma en cada archivo y el detalle de cada fila en ' + RTA.REPORTE + '.\n\n¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert('Hay otra operación en curso. Intenta en un momento.'); return; }
  try {
    var r = _rtaRecorrer(true);
    ui.alert('✅ Tareas antiguas de Producción', r.texto + (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') +
      '\n\nAhora, en la Maestra: 🔄 Actualizar LOOKER_MAESTRA.', ui.ButtonSet.OK);
  } finally { lock.releaseLock(); }
}

// ---- revisarMigracionEnProceso (línea 3959) ----
function revisarMigracionEnProceso() {
  var r = _migracionEnProceso(false), ui = SpreadsheetApp.getUi();
  ui.alert('🔁 Revisión «En pausa» → «En Proceso» (no se cambió nada)',
    'Se cambiarían:\n• ' + r.tot.valores + ' celdas con el valor «En pausa»\n• ' + r.tot.formulas + ' fórmulas\n• ' + r.tot.formato + ' reglas de color\n• ' + r.tot.validaciones + ' validaciones con lista' +
    (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nDetalle por archivo en la hoja ' + MIG.HOJA_REPORTE + '.', ui.ButtonSet.OK);
}

// ---- aplicarMigracionEnProceso (línea 3966) ----
function aplicarMigracionEnProceso() {
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('🔁 Migrar «En pausa» → «En Proceso»', 'Se cambiará el nombre del estado en los cronogramas de todas las áreas, Producción (Bogotá y Barranquilla) y Comercial: valores, lista desplegable, fórmulas y colores.\n\nLa lógica no cambia. Hay copia de respaldo de los archivos en Drive (carpeta RESPALDO 23-11 · antes de En Proceso).\n\n¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(30000)) { ui.alert('Otra persona está ejecutando una macro. Intenta de nuevo.'); return; }
  try {
    var r = _migracionEnProceso(true);
    ui.alert(r.quedan || r.errores.length ? '⚠ Migración con pendientes' : '✅ Migración completa',
      'Cambiado:\n• ' + r.tot.valores + ' celdas\n• ' + r.tot.formulas + ' fórmulas\n• ' + r.tot.formato + ' reglas de color\n• ' + r.tot.validaciones + ' validaciones\n\nVerificación: ' + (r.quedan ? 'quedan ' + r.quedan + ' referencias (ver hoja ' + MIG.HOJA_REPORTE + ')' : 'ya no queda «En pausa» en ningún archivo.') +
      (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nÚltimo paso: en la Maestra, 🔄 Actualizar LOOKER_MAESTRA.', ui.ButtonSet.OK);
  } finally { lock.releaseLock(); }
}
