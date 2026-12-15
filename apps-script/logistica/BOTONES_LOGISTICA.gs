// ════════════════════════════════════════════════════════════
//  PLANTILLA LOGÍSTICA — menú 🔗 Trazabilidad (v1.3.1 · 15-12-2026: lo digitado en GESTIÓN OPERATIVA pasa al momento a U / V)
//  v1.3 · 14-12-2026: bloque GESTIÓN OPERATIVA DE LOGÍSTICA
//  v1.2 · 09-12-2026: Fase 1 — fechas sin desfase, fin = último día planeado, % contra kg emitidos
//  Usa TRAZABILIDAD.gs (mismo archivo que en Producción y Galvanizado).
// ════════════════════════════════════════════════════════════
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🔗 Trazabilidad')
    .addItem('🔄 Sincronizar fechas de Galvanizado', 'sincronizarFechasGalvanizado')
    .addSeparator()
    .addItem('❓ ¿Cómo funciona?', 'ayudaTrazabilidadLogistica')
    .addToUi();
}

/** Botón: trae las fechas de Producción y las de entrega de Galvanizado (y su avance). */
function sincronizarFechasGalvanizado() {
  var ui = SpreadsheetApp.getUi(), lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert('Hay otra sincronización en curso. Intenta en un momento.'); return; }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TRAZ.HOJA);
    if (!sh) { ui.alert('No existe la hoja "' + TRAZ.HOJA + '".'); return; }
    var faltan = trazColumnasFaltantes_(sh, TRAZ.LOG);   // v1.1
    if (faltan.length && faltan.length < TRAZ.LOG.length) {
      if (ui.alert('🔗 Completar trazabilidad (una sola vez)',
        'Se agregará' + (faltan.length > 1 ? 'n ' : ' ') + faltan.length + ' columna' + (faltan.length > 1 ? 's' : '') + ' nueva' + (faltan.length > 1 ? 's' : '') +
        ' en el bloque de trazabilidad (el calendario se corre a la derecha):\n\n• ' + faltan.join('\n• ') +
        '\n\nLas columnas que ya existen no cambian. Todas se llenan solas. ¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
      trazPrepararColumnas_(sh, TRAZ.LOG);
    } else if (faltan.length) {
      if (ui.alert('🔗 Preparar trazabilidad (una sola vez)',
        'Se agregarán ' + TRAZ.LOG.length + ' columnas después de ' + TRAZ.ANCLA + ' (el calendario se corre a la derecha):\n\n' +
        '• Fecha inicio y fin de Producción (previstas), kg emitidos a fabricación, kg recibidos en negro y % de recepción (el mismo de Galvanizado).\n• Fecha inicio y fin de entrega de Galvanizado.\n• Kg entregados por Galvanizado y % con semáforo.\n\n' +
        'Todas se llenan solas. ¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
      trazPrepararColumnas_(sh, TRAZ.LOG);
    }
    if (!trazColumnasFaltantes_(sh, TRAZ.LOG).length && trazOperativaFaltantes_(sh) === TRAZ.OPER.length) {   // v1.3
      if (ui.alert('🗂 Gestión operativa de Logística (una sola vez)',
        'Se agregarán 4 columnas después de la trazabilidad de Galvanizado (el calendario se corre a la derecha):\n\n' +
        '• DESCRIPCION_TAREAS_LOGISTICA (automática, gris)\n• FECHA_INICIO_REAL_LOGISTICA (se digita, amarilla)\n' +
        '• DURACION_DIAS_REAL_LOGISTICA (se digita, amarilla)\n• FECHA_FIN_REAL_LOGISTICA (automática, gris)\n\n' +
        'Muestran lo que hay en DESCRIPCION_TAREAS, FECHA_INICIO_TAREA_REAL, DURACION_DIAS_TAREAS_REAL y FECHA_FIN_TAREA_REAL. ' +
        'Lo que se digite en inicio o duración pasa solo a esas columnas, con las mismas reglas de fechas protegidas. ' +
        'Las columnas originales no cambian. ¿Continuar?', ui.ButtonSet.YES_NO) === ui.Button.YES) trazPrepararOperativa_(sh);
    }
    var prod = trazLeerResumenProduccion_(ss), galv = null, fuente;
    try { galv = trazLeerGalvanizado_(SpreadsheetApp.openById(TRAZ.IDS.GALVANIZADO).getSheetByName(TRAZ.HOJA)); fuente = 'al momento'; } catch (e) {}
    if (!galv) { galv = trazLeerCopiaGalv_(ss); fuente = 'de la última sincronización automática'; }
    var r = trazLlenarLogistica_(sh, prod.filas, galv);
    ui.alert('✅ Fechas sincronizadas',
      r.actualizadas + ' subestructuras actualizadas.\n' +
      'Producción: Bogotá ' + trazHora_(prod.actualizado.BOGOTA) + ' · Barranquilla ' + trazHora_(prod.actualizado.BARRANQUILLA) + '.\n' +
      'Galvanizado: datos ' + fuente + '.' +
      trazLista_('Sin datos en Producción', r.sinProduccion) +
      trazLista_('Sin datos en Galvanizado', r.sinGalvanizado) + trazAvisoFiltro_(r.sinCombinar) +
      (r.oper && r.oper.aplicadas ? '\n\n🗂 Gestión operativa: ' + r.oper.aplicadas + ' dato(s) digitado(s) pasaron a las columnas originales.' : '') +
      (r.oper && r.oper.rechazadas && r.oper.rechazadas.length ? trazLista_('⚠ Gestión operativa: no se aplicó (se dejó lo que había)', r.oper.rechazadas) : '') +
      (r.oper && r.oper.error ? '\n\n⚠ Gestión operativa: ' + r.oper.error : ''), ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('⚠ No se pudo sincronizar: ' + e.message);
  } finally { lock.releaseLock(); }
}

function ayudaTrazabilidadLogistica() {
  SpreadsheetApp.getUi().alert('🔗 Trazabilidad Producción → Galvanizado → Logística',
    'Columnas automáticas (no se digitan):\n• Fecha inicio / fin de Producción PREVISTAS: primer y último día con kilos planeados.\n• Kg emitidos a fabricación (lo emitido por Dibujo, sin duplicar entre meses): es la referencia de los %; si no hay, el peso de la subestructura.\n• Kg recibidos en negro y % de recepción: los mismos que ve Galvanizado, con el mismo semáforo.\n• Fecha inicio / fin de entrega de Galvanizado (las registra Galvanizado).\n• Kg entregados por Galvanizado y % (🔴 0 % · 🟡 parcial · 🟢 completo).\n\n' +
    'Se actualiza sola cada hora; el botón la actualiza al momento. Cada subestructura y cada planta tienen sus propios datos.\n\n' +
    '🗂 GESTIÓN OPERATIVA DE LOGÍSTICA (al final del bloque):\n• Descripción: automática (gris).\n' +
    '• Fecha inicio real, duración y fecha fin real: se digitan aquí (amarillo) y pasan al momento a las columnas originales ' +
    '(FECHA_INICIO_TAREA_REAL y DURACION_DIAS_TAREAS_REAL). Si digitas la fecha fin, se calcula la duración en días hábiles ' +
    'desde el inicio y FECHA_FIN_TAREA_REAL se sigue calculando sola.\n' +
    '• Si la tarea está Terminado, las fechas siguen protegidas igual que en las columnas originales.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/** v1.3.1 — Activador simple: lo digitado en GESTIÓN OPERATIVA DE LOGÍSTICA pasa al momento a U / V. */
function onEdit(e) {
  try { trazOperativaOnEdit_(e); } catch (err) { try { e.source.toast(err.message, '🗂 Gestión operativa', 8); } catch (_) {} }
}
