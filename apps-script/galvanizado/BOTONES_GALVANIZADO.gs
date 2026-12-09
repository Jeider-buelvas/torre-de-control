// ════════════════════════════════════════════════════════════
//  PLANTILLA GALVANIZADO — menú 🔗 Trazabilidad (v1.2 · 09-12-2026: Fase 1 — fechas sin desfase, fin = último día planeado, % contra kg emitidos)
//  Usa TRAZABILIDAD.gs (mismo archivo que en Producción y Logística).
// ════════════════════════════════════════════════════════════
function onOpen() {
  SpreadsheetApp.getUi().createMenu('🔗 Trazabilidad')
    .addItem('🔄 Sincronizar fechas de Producción', 'sincronizarFechasProduccion')
    .addSeparator()
    .addItem('❓ ¿Cómo funciona?', 'ayudaTrazabilidadGalvanizado')
    .addToUi();
}

/** Botón: trae de Producción las fechas previstas y los kg en negro; recalcula los semáforos. */
function sincronizarFechasProduccion() {
  var ui = SpreadsheetApp.getUi(), lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { ui.alert('Hay otra sincronización en curso. Intenta en un momento.'); return; }
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TRAZ.HOJA);
    if (!sh) { ui.alert('No existe la hoja "' + TRAZ.HOJA + '".'); return; }
    var faltan = trazColumnasFaltantes_(sh, TRAZ.GALV);   // v1.1
    if (faltan.length && faltan.length < TRAZ.GALV.length) {
      if (ui.alert('🔗 Completar trazabilidad (una sola vez)',
        'Se agregará' + (faltan.length > 1 ? 'n ' : ' ') + faltan.length + ' columna' + (faltan.length > 1 ? 's' : '') + ' nueva' + (faltan.length > 1 ? 's' : '') +
        ' en el bloque de trazabilidad (el calendario se corre a la derecha):\n\n• ' + faltan.join('\n• ') +
        '\n\nLas columnas que ya existen y lo que han digitado no cambian. ¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
      trazPrepararColumnas_(sh, TRAZ.GALV);
    } else if (faltan.length) {
      if (ui.alert('🔗 Preparar trazabilidad (una sola vez)',
        'Se agregarán ' + TRAZ.GALV.length + ' columnas después de ' + TRAZ.ANCLA + ' (el calendario se corre a la derecha):\n\n' +
        '• De Producción (automáticas): fecha inicio y fin previstas, kg emitidos a fabricación, kg recibidos en negro y % de recepción.\n' +
        '• De Galvanizado (las digitan ustedes): fecha inicio y fin de entrega a Logística y kg entregados a Logística.\n' +
        '• % de entrega a Logística (automático).\n\n¿Continuar?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
      trazPrepararColumnas_(sh, TRAZ.GALV);
    }
    var prod = trazLeerResumenProduccion_(ss);
    var r = trazLlenarGalvanizado_(sh, prod.filas);
    // Copia para Logística (si este usuario tiene acceso; si no, la deja la sincronización de cada hora)
    var nota = '';
    try {
      var galv = trazLeerGalvanizado_(sh), ssL = SpreadsheetApp.openById(TRAZ.IDS.LOGISTICA);
      trazEscribirResumen_(ssL, TRAZ.HOJA_GALV, TRAZ_ENC_GALV, trazGalvAFilas_(galv, new Date()));
      nota = '\n\nLogística ya puede ver sus fechas de entrega con «🔄 Sincronizar fechas de Galvanizado».';
    } catch (e) { nota = '\n\nLogística verá sus fechas de entrega en la próxima sincronización automática (cada hora).'; }
    var avisos = trazAvisosGalvanizado_(trazLeerGalvanizado_(sh));
    ui.alert('✅ Fechas de Producción sincronizadas',
      r.actualizadas + ' subestructuras actualizadas.\n' +
      'Datos de Producción: Bogotá ' + trazHora_(prod.actualizado.BOGOTA) + ' · Barranquilla ' + trazHora_(prod.actualizado.BARRANQUILLA) +
      ' (Producción los envía cada hora y cuando sincroniza su diario).' +
      trazLista_('Sin datos en Producción', r.sinProduccion) +
      trazLista_('⚠ Peso distinto en Producción y Galvanizado', r.difPeso) +
      trazLista_('⚠ Recibido más de lo esperado', r.exceso) +
      trazLista_('⚠ Revisar fechas de entrega a Logística', avisos) + trazAvisoFiltro_(r.sinCombinar) + nota, ui.ButtonSet.OK);
  } catch (e) {
    ui.alert('⚠ No se pudo sincronizar: ' + e.message);
  } finally { lock.releaseLock(); }
}

/** Fechas de entrega a Logística incoherentes (fin antes del inicio, o fin sin completar los kg). */
function trazAvisosGalvanizado_(galv) {
  var out = [];
  (galv || []).forEach(function(g) {
    if (g.iniEnt && g.finEnt && g.finEnt < g.iniEnt) out.push(g.op + ' · ' + g.sub + ': la fecha fin es anterior a la de inicio');
    if (g.finEnt && g.peso > 0 && (g.kgEnt === '' || g.kgEnt < g.peso * (1 - TRAZ.TOL))) out.push(g.op + ' · ' + g.sub + ': tiene fecha fin pero los kg entregados no completan el peso');
  });
  return out;
}

function ayudaTrazabilidadGalvanizado() {
  SpreadsheetApp.getUi().alert('🔗 Trazabilidad Producción → Galvanizado → Logística',
    'Columnas azules (automáticas, no se digitan):\n• Fecha inicio / fin de Producción PREVISTAS: primer y último día con kilos planeados en la planeación diaria (todos los meses).\n• Kg emitidos a fabricación: KG EMITIDOS A FABRICACION de Producción (lo emitido por Dibujo), sin duplicar entre meses.\n• Kg recibidos en negro: suma de ENTREGA MATERIAL EN NEGRO de Producción.\n\n' +
    'Columnas amarillas (las digita Galvanizado):\n• Fecha inicio y fin de entrega a Logística.\n• Kg entregados a Logística (acumulado).\n\n' +
    'Semáforos (% sobre los kg emitidos a fabricación; si no hay, sobre PESO_KG_SUBESTRUCTURA): 🔴 0 % · 🟡 parcial · 🟢 completo. Si se supera, se muestra el % real con una nota ⚠.\n\n' +
    'Se actualiza sola cada hora; el botón la actualiza al momento. Cada subestructura y cada planta tienen sus propios datos.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}
