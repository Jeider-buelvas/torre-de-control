// ════════════════════════════════════════════════════════════
//  PLANTILLA LOGÍSTICA — menú 🔗 Trazabilidad (v1.0 · 03-12-2026)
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
    if (!trazColumnas_(sh, TRAZ.LOG)) {
      if (ui.alert('🔗 Preparar trazabilidad (una sola vez)',
        'Se agregarán 6 columnas después de ' + TRAZ.ANCLA + ' (el calendario se corre a la derecha):\n\n' +
        '• Fecha inicio y fin de Producción (previstas).\n• Fecha inicio y fin de entrega de Galvanizado.\n• Kg entregados por Galvanizado y % con semáforo.\n\n' +
        'Todas se llenan solas. ¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
      trazPrepararColumnas_(sh, TRAZ.LOG);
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
      trazLista_('Sin datos en Galvanizado', r.sinGalvanizado), ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('⚠ No se pudo sincronizar: ' + e.message);
  } finally { lock.releaseLock(); }
}

function ayudaTrazabilidadLogistica() {
  SpreadsheetApp.getUi().alert('🔗 Trazabilidad Producción → Galvanizado → Logística',
    'Columnas automáticas (no se digitan):\n• Fecha inicio / fin de Producción PREVISTAS.\n• Fecha inicio / fin de entrega de Galvanizado (las registra Galvanizado).\n• Kg entregados por Galvanizado y % (🔴 0 % · 🟡 parcial · 🟢 completo).\n\n' +
    'Se actualiza sola cada hora; el botón la actualiza al momento. Cada subestructura y cada planta tienen sus propios datos.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}
