// CODIGO DE PLANTILLA_LOOKER_PRODUCCION_V2 — v4.13 (fusionada)
//
// v4.13 — PLANEACIÓN EXTERNA y PLANEACIÓN ESPECIAL (cada tipo de fabricación con su planeación y su real):
//  - Bloque de 8 filas: O.P · PLANEADO · DIFERENCIA · PRODUCCIÓN EXTERNA · PLANEACIÓN EXTERNA · FABRICACIÓN ESPECIAL
//    · PLANEACIÓN ESPECIAL · ENTREGA MATERIAL EN NEGRO. Las planeaciones van en un tono más suave que su real.
//  - Lo planeado NUNCA suma avance: "Kg Fabricados" sigue siendo interna + externa + especial (solo filas reales).
//  - DIFERENCIA del bloque sigue siendo interna − PLANEADO. TOTAL REAL INF. PRODUCCION y TOTAL PLANEADO siguen
//    siendo la interna. Resumen nuevo: TOTAL PLANEACIÓN EXTERNA (s+16), TOTAL PLANEACIÓN ESPECIAL (s+17),
//    TOTAL GENERAL PLANEADO (s+18), DIFERENCIA GENERAL (s+19), CUMPLIMIENTO GENERAL (s+20). Diferencia, % desviación,
//    planeado y cumplimiento de cada semana usan general fabricado vs general planeado. Si debajo del resumen hay
//    notas, se insertan filas (no se escribe encima).
//  - Trazabilidad: fechas previstas = primer / último día con planeación > 0 en cualquiera de las tres categorías;
//    KG_PLANEADOS = suma de las tres planeaciones. Entrega en negro y emitidos igual.
//  - Menú "➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL (filas) a las hojas del mes": agrega solo lo que falte (también
//    externa / especial / columnas), copia oculta RESPALDO_PLANEACION · MES, respeta el filtro. Repetible.
//  - Corrige "🧹 Borrar OP que no vienen de comercial": borra el bloque completo (antes 3 o 4 filas fijas).
//
// v4.12 — FABRICACIÓN ESPECIAL (mismo funcionamiento que PRODUCCIÓN EXTERNA, registros aparte):
//  - Bloque de 6 filas: O.P · PLANEADO · DIFERENCIA · PRODUCCIÓN EXTERNA · FABRICACIÓN ESPECIAL (morado claro)
//    · ENTREGA MATERIAL EN NEGRO. Columna "FABRICACION ESPECIAL" entre PRODUCCION EXTERNA y PENDIENTE (fórmula).
//  - PENDIENTE = peso − interna − externa − especial. DIFERENCIA de la O.P sigue siendo interna − planeado.
//  - Resumen: TOTAL REAL (interna) · TOTAL PRODUCCIÓN EXTERNA (s+13) · TOTAL FABRICACIÓN ESPECIAL (s+14) ·
//    TOTAL GENERAL FABRICADO (s+15 = interna + externa + especial). Diferencia, % desviación, acumulado,
//    proyección y semanas usan el TOTAL GENERAL (igual que antes usaban interna + externa).
//  - "Kg Fabricados" = interna + externa + especial. "Entrega en negro" solo su fila. Trazabilidad igual.
//  - Menú "➕ Agregar FABRICACIÓN ESPECIAL (columna y fila) a las hojas del mes" (una vez, se puede repetir,
//    copia oculta RESPALDO_ESPECIAL · MES, respeta el filtro). Una hoja sin migrar se completa sola al crear una O.P.
//  - Las fórmulas de la fila de la O.P (externa, especial, pendiente) se escriben buscando las filas por su rótulo.
//
// v4.11 — PRODUCCIÓN EXTERNA (kg fabricados por proveedores externos):
//  - Cada bloque de O.P tiene una fila "PRODUCCIÓN EXTERNA" debajo de DIFERENCIA (antes de ENTREGA MATERIAL
//    EN NEGRO) para registrar por día los kg fabricados afuera, y la hoja del mes tiene la columna
//    "PRODUCCION EXTERNA" entre REPORTE A LA FECHA y PENDIENTE con su acumulado (fórmula).
//  - REPORTE A LA FECHA sigue siendo solo la producción interna. PENDIENTE = peso − interna − externa.
//    DIFERENCIA de cada O.P no cambia (interna − planeado: el planeado es solo interno).
//  - Resumen del mes: TOTAL REAL INF. PRODUCCION sigue siendo la interna; se agregan TOTAL PRODUCCIÓN EXTERNA y
//    TOTAL PRODUCCIÓN INTERNA + EXTERNA. Diferencia, % desviación, acumulado, proyección y semanas usan interna + externa.
//  - Sincronizar diario: "Kg Fabricados" = interna + externa (todas las hojas del mes, sin duplicar).
//    "Entrega en negro" sigue saliendo solo de su fila. La trazabilidad no cambia.
//  - Menú "➕ Agregar PRODUCCIÓN EXTERNA (columna y fila) a las hojas del mes": una vez, sin tocar los kg ya
//    registrados; se puede repetir sin duplicar. Guarda respaldo de cada hoja y respeta el filtro.
//  - La entrega en negro se busca en todo el bloque (antes solo hasta 3 filas debajo de la O.P).
// v4.10 — TRAZABILIDAD: KG EMITIDOS A FABRICACION (columna H de las hojas mensuales) por subestructura, sin duplicar
//         entre meses: primer mes + solo lo emitido nuevo después (H del mes − lo que quedó emitido sin fabricar el mes anterior).
// v4.9 — TRAZABILIDAD Producción → Galvanizado → Logística (archivo Trazabilidad.gs): al sincronizar
//  (cada hora y con 🔄) calcula por subestructura la fecha de inicio y de fin PREVISTAS (planeación diaria)
//  y los kg ENTREGADOS EN NEGRO, y los deja en Galvanizado y Logística. No cambia la sincronización de kg.
//
// v4.8 — PRIORIDAD INDEPENDIENTE POR HOJA MENSUAL: ⭐ Marcar / quitar prioridad cambia, pinta y ordena
//  solo la hoja del mes abierta (clave "HOJA|O.P"). Las prioridades anteriores se copian una vez a cada
//  mes donde está la O.P (respaldo en PRIORIDAD_OP_RESPALDO_v47). Se quita el campo Prioridad del formulario.
//
// v4.7 — «En pausa» pasa a llamarse «En Proceso» y la sincronización diaria usa la misma regla de kg
//  que las demás áreas: sin kg = Abierto · kg parciales = En Proceso · kg completos = Terminado.
//  Solo avanza: nunca baja un Terminado y respeta Reproceso y No aplica. (Antes dejaba "Abierto"
//  con kg parciales y trataba "En pausa" como sin empezar.) Un "En pausa" antiguo se lee como En Proceso.
//
// (v4.6)
// v4.6 (solicitud de Producción — orden del reporte diario):
//  - ⭐ PRIORIDAD por número (1 = la más urgente): campo "Prioridad" en el formulario
//    (menú ⚙️ Configurar formulario lo agrega) y menú "⭐ Marcar / quitar prioridad" para las
//    O.P que ya están en el mes (se selecciona una celda del bloque). Se guarda en el archivo
//    (no cambia ningún texto de las celdas): la celda Línea/Lote queda dorada con la nota
//    "⭐ Prioridad N".
//  - ORDEN de las O.P en la hoja del mes: primero las prioritarias (1, 2, 3…), luego por
//    Línea/Lote (LINEA, después LOTE, después otros textos en orden alfabético) y dentro de
//    cada grupo por número de O.P y subestructura.
//  - 📤 Enviar / Crear O.P pone el bloque nuevo en su lugar (antes siempre al final).
//  - Menú "↕️ Ordenar las O.P de este mes": reordena los bloques existentes. Antes guarda
//    una copia "RESPALDO_ORDEN · <MES>" (una sola vez por hoja). Los bloques se mueven
//    completos (sus 3 o 4 filas) con sus kg y fórmulas; los totales se reescriben.
//  - La sincronización con el Cronograma y la Torre leen las O.P por su etiqueta, no por la
//    posición: no cambian.
//  - Colores de la celda Línea/Lote: LINEA naranja (como antes), LOTE azul, prioridad dorado.
//    ↕️ Ordenar las O.P de este mes también repinta los bloques que ya existían.
//
// (v4.5)
// v4.5 (dos plantas: Bogotá y Barranquilla, cada una con su archivo y el MISMO código):
//  - Menú "🏭 Planta de este archivo": se indica una vez si el archivo es de BOGOTÁ o
//    BARRANQUILLA (queda guardado en el archivo; si no, se toma del nombre del archivo).
//  - Cada subestructura trae su planta en la columna "Sede" del Cronograma (la escribe
//    Comercial; en una O.P MIXTO cada subestructura tiene la suya). Las subestructuras de
//    la OTRA planta no aparecen en el formulario, no se programan y no se sincronizan.
//  - Menú "✂️ Separar por planta (una vez)": deja en el archivo solo las O.P y bloques
//    diarios de su planta (las O.P MIXTO se conservan). Guarda respaldo de cada hoja.
//  - Hojas nuevas del mes: título "PRODUCCION <PLANTA>".
//  - Sin planta configurada, todo funciona exactamente como v4.4.
//
// v4.4 (solicitud de Producción — Kg fabricados vs. entrega de material en negro):
//  - Cada bloque de O.P en las hojas del mes tiene una 4.ª fila
//    "ENTREGA MATERIAL EN NEGRO" para registrar los kg entregados por día.
//    NO se suma al TOTAL REAL INF. PRODUCCION (ese total solo suma las filas "OP…");
//    tiene su propio total abajo: "TOTAL ENTREGA MATERIAL EN NEGRO".
//  - Menú "➕ Agregar fila ENTREGA MATERIAL EN NEGRO a las OP programadas": la
//    agrega una sola vez a los bloques que ya existían (no toca kg ni fórmulas).
//  - Sincronizar diario lleva los kg fabricados a la tarea "Kg Fabricados" (antes
//    "Entrega en negro") y los kg entregados a la nueva tarea "Entrega en negro".
//    Misma lógica para las dos (solo sube, Terminado al completar el peso, línea
//    base, No aplica). Las O.P antiguas que no se migraron (5 tareas) siguen
//    funcionando como en v4.3.
//
// v4.3:
//  - Si "Entrega en negro" de una subestructura está en "No aplica" (lo marca
//    Comercial), la sincronización diaria no la toca.
//
// v4.2:
//  - Línea base: si la tarea "Entrega en negro" ya está Terminado y tiene una
//    fecha de inicio real válida, la sincronización ya no le cambia el inicio
//    real ni la duración real (su fecha fin real queda fija). Si está Terminado
//    pero SIN inicio válido (caso 01/01/1900 → 31.023 días), se sigue corrigiendo
//    como en v4.1. El KG sigue subiendo como antes.
//
// v4.1:
//  - Una fecha anterior al año 2000 (p. ej. 01/01/1900 de una celda de inicio
//    real vacía) se trata como vacía en la sincronización. Antes se tomaba como
//    fecha válida y la duración real salía en ~31.000 días (caso OP 4103).
//
// v4 (auditoría):
//  - La sincronización diaria ya no baja datos digitados a mano por Producción:
//    no pasa un "Terminado" a "Abierto", no reduce el KG avance, no reemplaza
//    una fecha de inicio real más temprana ni acorta la duración.
//  - Al programar UNA subestructura de una O.P con varias, el bloque toma el
//    peso de esa subestructura (antes tomaba el total de la O.P).
//
//
// v3:
//  - Hoja "Cronograma" estándar (igual a las demás áreas) dentro de esta V2:
//    comercial la crea/edita con su macro y la MAESTRA la importa igual que
//    las otras áreas → la Torre de Control PHP la ve sin cambios.
//  - El formulario CREACIÓ_DE_O.P toma la OP de las que envió COMERCIAL
//    (lista desplegable) y llena solo nombre, cliente, comercial y peso.
//  - Hojas del mes: un bloque OP / PLANEADO / DIFERENCIA por SUBESTRUCTURA
//    ("OP 4027_1 · LA MINA").
//  - 🔄 Sincronizar diario → Cronograma: suma los kilos reales reportados
//    en todos los meses y llena, en la tarea "Entrega en negro" de cada
//    subestructura: KG_AVANCE_ACUMULADO, FECHA_INICIO_TAREA_REAL,
//    DURACION_DIAS_TAREAS_REAL y ESTADO (Abierto / Terminado).
//    Corte, Armado, Soldadura y Calidad siguen con estado manual.
//  - 🧹 Borrar de los meses las OP que no vienen de comercial (pruebas).
//

/**
 * ============================================================
 *  TORRE DE CONTROL – CREACIÓN DE O.P  (Google Apps Script)
 * ============================================================
 *  Qué hace:
 *   1. Lee los datos de la hoja "CREACIÓ_DE_O.P" (formulario).
 *   2. Por cada mes marcado crea (si no existe) la hoja "MES AÑO"
 *      p. ej. "ENERO 2026", con la misma estructura de
 *      "4. REVISION DE PROYECTOS": encabezados, todos los días del
 *      mes según el año, y el bloque fijo de totales / semanas.
 *   3. Agrega la O.P como bloque de 3 filas (OP / PLANEADO /
 *      DIFERENCIA) DEBAJO de la última O.P de esa hoja; el bloque
 *      de totales y REAL SEMANA / PLANEADO SEMANA / REAL-PLANEADO /
 *      CUMPLIMIENTO SEMANA siempre queda fijo al final.
 *
 *  Instalación: Extensiones > Apps Script > pegar este código >
 *  Guardar > recargar la hoja. Aparece el menú "Torre de Control".
 * ============================================================
 */

const CONFIG = {
  HOJA_FORMULARIO: 'CREACIÓ_DE_O.P',
  HOJA_CRONO: 'Cronograma',                 // v3: cronograma estándar del área
  FILA_ENC_CRONO: 5,                        // fila de encabezados del Cronograma
  FILA_INI_CRONO: 6,                        // primera fila de datos del Cronograma
  TAREA_KG: 'Kg Fabricados',                // v4.4: tarea que recibe los kilos fabricados diarios
  TAREA_KG_ANTIGUA: 'Entrega en negro',     // v4.4: O.P sin migrar (5 tareas): ahí van los kg fabricados
  TAREA_ENTREGA: 'Entrega en negro',        // v4.4: tarea que recibe los kg ENTREGADOS en negro
  // Archivo de donde se copia el Cronograma la primera vez (PLANTILLA_LOOKER_PRODUCCION)
  ID_PLANTILLA_PRODUCCION: '1fPNU8AEwnI591RXr6zfuhDwQ8Ry7u1zqMVkoet6ySyA',
  FILA_INICIO: 3,                 // primera fila de O.P en la hoja del mes
  // true = incluye columnas K..S del original (galvanizado, pintado,
  // soldadores, auxiliares, operarios, APU...) antes de los días.
  // false = los días empiezan justo después de PENDIENTE.
  INCLUIR_COLUMNAS_EXTRA: false,
  DIA_INICIO_SEMANA: 5,           // 0=dom 1=lun ... 5=vie  (semanas viernes→jueves)
  MIN_DIAS_SEMANA: 4,             // semanas sueltas de menos días se unen a la vecina
  TRABAJA_SABADO: true,           // sábado cuenta como día hábil
  CODIGO_FORMATO: 'F-02-P001-I',
  TITULO: 'PRODUCCION BOGOTA',
  COLOR: {
    titulo: '#d9d9d9',
    linea: '#fabf8f',
    noHabil: '#efefef',
    resumen: '#fff2cc',
    semana: '#d9d9d9',
    entrega: '#e2efda',             // v4.4: fila ENTREGA MATERIAL EN NEGRO
    externa: '#ddebf7',             // v4.11: fila y columna PRODUCCIÓN EXTERNA
    especial: '#e6dcf5',            // v4.12: fila y columna FABRICACIÓN ESPECIAL (morado claro)
    planExterna: '#f0f6fc',         // v4.13: fila PLANEACIÓN EXTERNA (azul claro, más suave que la externa)
    planEspecial: '#f4effb'         // v4.13: fila PLANEACIÓN ESPECIAL (morado claro, más suave que la especial)
  }
};

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO',
  'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

const ENCABEZADOS_BASE = ['', 'PROYECTO', 'CLIENTE', 'COMERCIAL', 'DESCRIPCION',
  'PESO KILOS PLANEADOS', 'KG EMITIDOS A FABRICACION', 'REPORTE A LA FECHA', 'PRODUCCION EXTERNA', 'FABRICACION ESPECIAL', 'PENDIENTE'];   // v4.11 · v4.12
const ENCABEZADOS_EXTRA = ['PESO REAL GALVANIZADO', 'PESO REAL PINTADO', 'SOLDADORES',
  'AUXILIARES', 'OPERARIOS', 'Presupuesto APU mensual', 'Días de fabricación', '',
  'Presupuesto MO de ejecución'];

// Columnas fijas (1 = A)
const COL = { LINEA: 2, PROYECTO: 3, CLIENTE: 4, COMERCIAL: 5, DESCRIPCION: 6,
  PESO: 7, EMITIDOS: 8, REPORTE: 9, EXTERNA: 10, ESPECIAL: 11, PENDIENTE: 12 };   // v4.11: EXTERNA · v4.12: ESPECIAL

const ETQ_TOTAL_REAL = 'TOTAL REAL INF. PRODUCCION';
const ETQ_ENTREGA = 'ENTREGA MATERIAL EN NEGRO';               // v4.4: 4.ª fila de cada bloque de O.P
const ETQ_TOTAL_ENTREGA = 'TOTAL ENTREGA MATERIAL EN NEGRO';   // v4.4: total propio (no suma al TOTAL REAL)
const FILA_TOTAL_ENTREGA = 11;                                 // v4.4: fila libre del resumen (s + 11)
const ETQ_EXTERNA = 'PRODUCCIÓN EXTERNA';                      // v4.11: fila de cada bloque (no empieza por "OP": no entra al TOTAL REAL)
const ENC_EXTERNA = 'PRODUCCION EXTERNA';                      // v4.11: encabezado de la columna (fila 2)
const ETQ_TOTAL_EXTERNA = 'TOTAL PRODUCCIÓN EXTERNA';          // v4.11: resumen (s + 13)
const ETQ_TOTAL_INT_EXT = 'TOTAL PRODUCCIÓN INTERNA + EXTERNA';  // v4.11: resumen (s + 14)
const FILA_TOTAL_EXTERNA = 13, FILA_TOTAL_INT_EXT = 14;
const ETQ_ESPECIAL = 'FABRICACIÓN ESPECIAL';                    // v4.12: fila de cada bloque (no empieza por "OP")
const ENC_ESPECIAL = 'FABRICACION ESPECIAL';                    // v4.12: encabezado de la columna (fila 2)
const ETQ_TOTAL_ESPECIAL = 'TOTAL FABRICACIÓN ESPECIAL';        // v4.12: resumen (s + 14)
const ETQ_TOTAL_GENERAL = 'TOTAL GENERAL FABRICADO';            // v4.12: resumen (s + 15) = interna + externa + especial
const FILA_TOTAL_ESPECIAL = 14, FILA_TOTAL_GENERAL = 15;
const ETQ_PLAN_EXTERNA = 'PLANEACIÓN EXTERNA';                  // v4.13: debajo de PRODUCCIÓN EXTERNA
const ETQ_PLAN_ESPECIAL = 'PLANEACIÓN ESPECIAL';                // v4.13: debajo de FABRICACIÓN ESPECIAL
const ETQ_TOTAL_PLAN_EXT = 'TOTAL PLANEACIÓN EXTERNA', ETQ_TOTAL_PLAN_ESP = 'TOTAL PLANEACIÓN ESPECIAL';
const ETQ_TOTAL_PLAN_GEN = 'TOTAL GENERAL PLANEADO', ETQ_DIF_GEN = 'DIFERENCIA GENERAL', ETQ_CUMPL_GEN = 'CUMPLIMIENTO GENERAL';
const FILA_TOTAL_PLAN_EXT = 16, FILA_TOTAL_PLAN_ESP = 17, FILA_TOTAL_PLAN_GEN = 18, FILA_DIF_GEN = 19, FILA_CUMPL_GEN = 20;
/** v4.11: compara rótulos sin tildes ni mayúsculas. */
function etq_(v) { return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase(); }
function esEtq_(v, etiqueta) { return etq_(v) === etq_(etiqueta); }
function esOP_(v) { return /^\s*OP\.?\s*\S/i.test(String(v == null ? '' : v)); }
/** v4.11: la hoja ya tiene la columna PRODUCCION EXTERNA. */
function tieneColExterna_(sh) { return esEtq_(sh.getRange(2, COL.EXTERNA).getValue(), ENC_EXTERNA); }
/** v4.12: la hoja ya tiene la columna FABRICACION ESPECIAL. */
function tieneColEspecial_(sh) { return tieneColExterna_(sh) && esEtq_(sh.getRange(2, COL.ESPECIAL).getValue(), ENC_ESPECIAL); }
/** v4.12: filas adicionales del bloque (rótulo), en el orden en que van debajo de DIFERENCIA. */
function esFilaAdicional_(v) { return esEtq_(v, ETQ_EXTERNA) || esEtq_(v, ETQ_ESPECIAL) || esEtq_(v, ETQ_PLAN_EXTERNA) || esEtq_(v, ETQ_PLAN_ESPECIAL); }   // v4.13: + planeaciones

// ------------------------------------------------------------
//  MENÚ
// ------------------------------------------------------------
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🏗️ Torre de Control')
    .addItem('📤 Enviar / Crear O.P', 'enviarOP')
    .addItem('🔄 Sincronizar diario → Cronograma', 'sincronizarDiarioACronograma')
    .addSeparator()
    .addItem('🔁 Actualizar lista de OP del formulario', 'actualizarListasFormulario')
    .addItem('⚙️ Configurar formulario (Año y campos)', 'configurarFormulario')
    .addItem('🧹 Borrar de los meses las OP que no vienen de comercial', 'limpiarOPsSinComercial')
    .addItem('➕ Agregar fila ENTREGA MATERIAL EN NEGRO a las OP programadas', 'agregarFilaEntregaExistentes')   // v4.4
    .addItem('➕ Agregar PRODUCCIÓN EXTERNA (columna y fila) a las hojas del mes', 'agregarProduccionExternaExistentes')   // v4.11
    .addItem('➕ Agregar FABRICACIÓN ESPECIAL (columna y fila) a las hojas del mes', 'agregarFabricacionEspecialExistentes')   // v4.12
    .addItem('➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL (filas) a las hojas del mes', 'agregarPlaneacionesExistentes')   // v4.13
    .addSeparator()
    .addItem('⭐ Marcar / quitar prioridad de la O.P seleccionada', 'marcarPrioridad')   // v4.6
    .addItem('↕️ Ordenar las O.P de este mes', 'ordenarMesActivo')                        // v4.6
    .addSeparator()
    .addItem('🔗 Preparar Cronograma (una sola vez)', 'prepararCronograma')
    .addItem('⏱ Activar sincronización automática (cada hora)', 'activarSincronizacionAutomatica')
    .addSeparator()
    .addItem('🏭 Planta de este archivo…', 'configurarPlanta')            // v4.5
    .addItem('✂️ Separar por planta (una vez)', 'separarPorPlanta')       // v4.5
    .addItem('❓ Ayuda', 'mostrarAyuda')
    .addToUi();
  try { actualizarListasFormulario(true); } catch (e) {}
}

// ------------------------------------------------------------
//  ACCIÓN PRINCIPAL (asígnala también a un botón/dibujo)
// ------------------------------------------------------------
function enviarOP() {
  const ui = SpreadsheetApp.getUi();
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(20000)) {
    ui.alert('Otra persona está creando una O.P en este momento. Intenta de nuevo.');
    return;
  }
  try {
    const ss = SpreadsheetApp.getActive();
    const form = leerFormulario_(ss);

    const errores = validar_(form);
    if (errores.length) {
      ui.alert('⚠ Faltan datos', errores.join('\n'), ui.ButtonSet.OK);
      return;
    }

    // v3: la OP debe venir de comercial (Cronograma) → un bloque por subestructura
    const crono = leerCronograma_(ss);
    const opC = crono.ops[form.op];
    if (!opC) {
      ui.alert('⚠ OP no encontrada', 'La OP ' + form.op + ' no está en la hoja "' + CONFIG.HOJA_CRONO + '".\n\n' +
        'Primero comercial debe enviarla a Producción (📤 Enviar / Actualizar OP en Áreas).', ui.ButtonSet.OK);
      return;
    }
    if (!subsPropias_(opC).length) {   // v4.5
      ui.alert('⚠ OP de otra planta', 'La OP ' + form.op + ' es de la planta ' + opC.subs[0].sede + '.\nSe programa en el archivo de esa planta.', ui.ButtonSet.OK);
      return;
    }
    const subs = subsElegidas_(opC, form.sub).filter(function (s) { return !s.otraPlanta; });   // v4.5
    if (!subs.length) { ui.alert('⚠ No encontré la subestructura "' + form.sub + '" en la OP ' + form.op + '.'); return; }

    // v4.8: la prioridad ya no se pone desde el formulario; se marca en cada hoja del mes (⭐ Marcar / quitar prioridad)
    const creadas = [], agregadas = [], duplicadas = [];
    form.meses.forEach(function (mes) {
      const nombre = nombreHoja_(form.anio, mes);
      let sh = ss.getSheetByName(nombre);
      if (!sh) {
        sh = construirHojaMes_(ss, form.anio, mes);
        creadas.push(nombre);
      }
      subs.forEach(function (sub) {
        const token = form.op + '_' + sub.n;
        const etiqueta = nombre + ' · ' + token;
        if (existeOP_(sh, token)) { duplicadas.push(etiqueta); return; }
        agregarOP_(sh, {
          linea: form.linea, op: token, nombre: '· ' + sub.nombre,
          cliente: form.cliente || opC.cliente, comercial: form.comercial || opC.comercial,
          descripcion: form.descripcion || opC.nombre,
          // v4: el peso del formulario solo se usa si la O.P tiene UNA subestructura;
          // si tiene varias, cada bloque lleva el peso de SU subestructura (antes se
          // ponía el total de la O.P al escoger una sola subestructura).
          peso: (opC.subs.length === 1 && form.peso) ? form.peso : sub.kg
        });
        marcarVisualPrioridad_(sh, token);   // v4.6
        agregadas.push(etiqueta);
      });
    });

    if (agregadas.length) limpiarFormulario_(ss, form);

    let msg = '';
    if (agregadas.length) msg += '✅ O.P ' + form.op + ' agregada en:\n   ' + agregadas.join('\n   ') + '\n';
    if (creadas.length) msg += '🆕 Hojas nuevas creadas: ' + creadas.join(', ') + '\n';
    if (duplicadas.length) msg += '⚠ La O.P ' + form.op + ' ya existía (no se repitió) en: ' + duplicadas.join(', ');
    ui.alert('Resultado', msg.trim(), ui.ButtonSet.OK);
  } finally {
    lock.releaseLock();
  }
}

// ------------------------------------------------------------
//  FORMULARIO
// ------------------------------------------------------------
const CAMPOS = {
  'numero de op': 'op', 'n de op': 'op', 'numero op': 'op',
  'nombre del proyecto': 'nombre',
  'linea/lote': 'linea', 'linea / lote': 'linea',
  'comercial responsable': 'comercial',
  'ano': 'anio', 'anio': 'anio', 'ano de produccion': 'anio',
  'cliente': 'cliente',
  'descripcion': 'descripcion',
  'peso kilos planeados': 'peso', 'peso kilos planeados kg': 'peso',
  'subestructura': 'sub', 'subestructuras': 'sub'          // v3   (v4.8: sin campo Prioridad)
};
const MESES_NORM = MESES.map(function (m) { return norm_(m); });

function norm_(s) {
  return String(s == null ? '' : s)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9\/ ]/g, '').replace(/\s+/g, ' ').trim();
}

function hojaFormulario_(ss) {
  const sh = ss.getSheetByName(CONFIG.HOJA_FORMULARIO);
  if (!sh) throw new Error('No encuentro la hoja "' + CONFIG.HOJA_FORMULARIO + '". Revisa CONFIG.HOJA_FORMULARIO.');
  return sh;
}

/** Lee el formulario buscando las etiquetas (no depende de filas fijas). */
function leerFormulario_(ss) {
  const sh = hojaFormulario_(ss);
  const data = sh.getDataRange().getValues();
  const form = { celdas: {}, meses: [], celdasMes: [] };
  const marcados = {};

  for (let r = 0; r < data.length; r++) {
    for (let c = 0; c < data[r].length - 1; c++) {
      const etq = norm_(data[r][c]);
      if (!etq) continue;
      const campo = CAMPOS[etq];
      if (campo && !(campo in form.celdas)) {
        form[campo] = data[r][c + 1];
        form.celdas[campo] = { fila: r + 1, col: c + 2 };
        continue;
      }
      const mi = MESES_NORM.indexOf(etq);
      if (mi >= 0 && typeof data[r][c + 1] === 'boolean') {
        form.celdasMes.push({ fila: r + 1, col: c + 2 });
        if (data[r][c + 1] === true) marcados[mi] = true;
      }
    }
  }
  form.meses = Object.keys(marcados).map(Number).sort(function (a, b) { return a - b; });

  // Limpieza de valores
  form.op = String(form.op == null ? '' : form.op).replace(/^\s*o\.?\s*p\.?\s*/i, '').trim();
  form.nombre = String(form.nombre || '').trim();
  form.linea = String(form.linea || '').trim();
  form.comercial = String(form.comercial || '').trim();
  form.cliente = String(form.cliente || '').trim();
  form.descripcion = String(form.descripcion || '').trim();
  form.peso = Number(form.peso) || 0;
  form.sub = String(form.sub || '').trim();                  // v3
  const a = parseInt(form.anio, 10);
  form.anio = a > 2000 && a < 2100 ? a : null;
  form.tieneCampoAnio = 'anio' in form.celdas;
  return form;
}

function validar_(f) {
  const e = [];
  if (!f.op) e.push('• Número de OP');
  if (!f.nombre) e.push('• Nombre del Proyecto');
  if (!f.linea) e.push('• Línea/Lote');
  // v3: el comercial se toma del Cronograma si el campo está vacío
  if (!f.tieneCampoAnio) e.push('• No existe el campo "Año". Usa el menú Torre de Control > Configurar formulario.');
  else if (!f.anio) e.push('• Año');
  if (!f.meses.length) e.push('• Marca al menos un mes de producción');
  return e;
}

function limpiarFormulario_(ss, f) {
  const sh = hojaFormulario_(ss);
  ['op', 'nombre', 'cliente', 'descripcion', 'peso'].forEach(function (k) {   // v4.8: sin prioridad
    const c = f.celdas[k];
    if (c) sh.getRange(c.fila, c.col).clearContent();
  });
  f.celdasMes.forEach(function (c) { sh.getRange(c.fila, c.col).setValue(false); });
}

/** Agrega al formulario los campos Año, Cliente, Descripción y Peso si no existen. */
function configurarFormulario() {
  const ss = SpreadsheetApp.getActive();
  const sh = hojaFormulario_(ss);
  const form = leerFormulario_(ss);
  const ref = form.celdas.comercial;
  if (!ref) {
    SpreadsheetApp.getUi().alert('No encontré la etiqueta "Comercial Responsable" en el formulario.');
    return;
  }
  const nuevos = [
    { k: 'anio', etq: 'Año', obligatorio: true },
    { k: 'sub', etq: 'Subestructura' },
    { k: 'cliente', etq: 'Cliente' },
    { k: 'descripcion', etq: 'Descripción' },
    { k: 'peso', etq: 'Peso Kilos Planeados' }                // v4.8: sin campo Prioridad
  ].filter(function (n) { return !(n.k in form.celdas); });

  if (!nuevos.length) {
    SpreadsheetApp.getUi().alert('El formulario ya tiene todos los campos. ✅');
    return;
  }

  const filaRef = ref.fila, colEtq = ref.col - 1, colVal = ref.col;
  sh.insertRowsAfter(filaRef, nuevos.length);
  const anioActual = new Date().getFullYear();

  nuevos.forEach(function (n, i) {
    const fila = filaRef + 1 + i;
    sh.getRange(filaRef, colEtq, 1, 3).copyFormatToRange(sh, colEtq, colEtq + 2, fila, fila);
    sh.getRange(fila, colEtq).setValue(n.etq);
    const celda = sh.getRange(fila, colVal);
    celda.clearDataValidations().clearContent();
    if (n.k === 'anio') {
      const anios = [];
      for (let y = anioActual - 1; y <= anioActual + 4; y++) anios.push(String(y));
      celda.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(anios, true).setAllowInvalid(false).build());
      celda.setValue(String(anioActual));
    } else if (n.k === 'peso') {
      celda.setDataValidation(SpreadsheetApp.newDataValidation()
        .requireNumberGreaterThanOrEqualTo(0).setAllowInvalid(false).build());
      celda.setNumberFormat('#,##0');
    }
    sh.getRange(fila, colVal + 1).setValue(n.obligatorio ? '⚠ Obligatorio' : 'Opcional');
  });

  SpreadsheetApp.getUi().alert('Campos agregados: ' + nuevos.map(function (n) { return n.etq; }).join(', '));
}

function mostrarAyuda() {
  SpreadsheetApp.getUi().alert('Cómo usar',
    '1. Llena los datos de la O.P en "' + CONFIG.HOJA_FORMULARIO + '" (Año incluido).\n' +
    '2. Marca uno o varios meses de producción.\n' +
    '3. Torre de Control > Enviar / Crear O.P (o el botón ENVIAR).\n\n' +
    '• Si la hoja del mes (ej. "ENERO 2026") no existe, se crea con todos los días del mes.\n' +
    '• Si ya existe, la O.P se agrega debajo de la última, y el bloque de totales y\n' +
    '  REAL SEMANA / PLANEADO SEMANA / CUMPLIMIENTO queda fijo al final.\n' +
    '• Una O.P no se repite dos veces en el mismo mes.\n' +
    '• Kg fabricados del día: fila "OP …". Kg entregados en negro: fila "' + ETQ_ENTREGA + '"\n' +
    '  (no se suman al TOTAL REAL; tienen su propio total abajo).\n' +
    '• Kg fabricados por proveedores externos: fila "' + ETQ_EXTERNA + '" (v4.11). Su acumulado sale en la columna\n' +
    '  PRODUCCION EXTERNA; PENDIENTE = peso − interna − externa − especial. "Kg Fabricados" del Cronograma suma todo.\n' +
    '• Fabricación especial: fila "' + ETQ_ESPECIAL + '" (morado claro, v4.12) con su columna FABRICACION ESPECIAL.\n' +
    '  Se maneja igual que la producción externa, con registros aparte.\n' +
    '• Planeación externa y especial (v4.13): filas "' + ETQ_PLAN_EXTERNA + '" y "' + ETQ_PLAN_ESPECIAL + '" debajo de su\n' +
    '  fila real. Funcionan como PLANEADO; lo planeado no suma avance. El resumen trae TOTAL GENERAL PLANEADO,\n' +
    '  DIFERENCIA GENERAL y CUMPLIMIENTO GENERAL.',
    SpreadsheetApp.getUi().ButtonSet.OK);
}

// ------------------------------------------------------------
//  CALENDARIO (días, semanas, festivos de Colombia)
// ------------------------------------------------------------
function nombreHoja_(anio, mes) { return MESES[mes] + ' ' + anio; }

function pascua_(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, mes - 1, dia);
}

/** Festivos de Colombia (Ley 51 de 1983 / Ley Emiliani). Devuelve Set "m-d" (m 0-based). */
function festivosColombia_(y) {
  const set = {};
  const k = function (d) { return d.getMonth() + '-' + d.getDate(); };
  const add = function (d) { set[k(d)] = true; };
  const lunes = function (d) {
    const dow = d.getDay();
    if (dow !== 1) d.setDate(d.getDate() + ((8 - dow) % 7));
    return d;
  };
  const mas = function (d, n) { const x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; };

  [[0, 1], [4, 1], [6, 20], [7, 7], [11, 8], [11, 25]].forEach(function (p) { add(new Date(y, p[0], p[1])); });
  [[0, 6], [2, 19], [5, 29], [7, 15], [9, 12], [10, 1], [10, 11]].forEach(function (p) { add(lunes(new Date(y, p[0], p[1]))); });
  const p = pascua_(y);
  add(mas(p, -3)); add(mas(p, -2));               // Jueves y Viernes Santo
  add(mas(p, 43)); add(mas(p, 64)); add(mas(p, 71)); // Ascensión, Corpus, Sagrado Corazón
  return set;
}

/** Calcula columnas, días hábiles y semanas de un mes. */
function calcularLayout_(anio, mes) {
  const extras = CONFIG.INCLUIR_COLUMNAS_EXTRA ? ENCABEZADOS_EXTRA.length : 0;
  const dias = new Date(anio, mes + 1, 0).getDate();
  const fest = festivosColombia_(anio);
  const info = [];
  let habil = 0;
  for (let d = 1; d <= dias; d++) {
    const f = new Date(anio, mes, d), dow = f.getDay();
    const laborable = dow !== 0 && (CONFIG.TRABAJA_SABADO || dow !== 6) && !fest[mes + '-' + d];
    if (laborable) habil++;
    info.push({ dia: d, dow: dow, laborable: laborable, habil: laborable ? habil : 0 });
  }
  // Semanas (viernes→jueves por defecto); se unen fragmentos cortos
  let semanas = [];
  info.forEach(function (x) {
    if (x.dia === 1 || x.dow === CONFIG.DIA_INICIO_SEMANA) semanas.push({ ini: x.dia, fin: x.dia });
    else semanas[semanas.length - 1].fin = x.dia;
  });
  const largo = function (s) { return s.fin - s.ini + 1; };
  if (semanas.length > 1 && largo(semanas[0]) < CONFIG.MIN_DIAS_SEMANA) {
    semanas[1].ini = semanas[0].ini; semanas.shift();
  }
  const n = semanas.length;
  if (n > 1 && largo(semanas[n - 1]) < CONFIG.MIN_DIAS_SEMANA) {
    semanas[n - 2].fin = semanas[n - 1].fin; semanas.pop();
  }
  const primerDia = COL.PENDIENTE + 1 + extras;
  return {
    anio: anio, mes: mes, dias: dias, info: info, totalHabiles: habil, semanas: semanas,
    extras: extras, primerDia: primerDia, ultimoDia: primerDia + dias - 1,
    colTotal: primerDia + dias, colEtiqueta: primerDia + dias + 1
  };
}

function letra_(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

/** Recupera el layout de una hoja de mes ya existente leyendo la fila 2. */
function layoutDeHoja_(sh) {
  const fila2 = sh.getRange(2, 1, 1, sh.getLastColumn()).getValues()[0];
  let primera = -1;
  for (let c = 0; c < fila2.length; c++) {
    if (fila2[c] instanceof Date) { primera = c; break; }
  }
  if (primera < 0) throw new Error('La hoja "' + sh.getName() + '" no tiene la fila de días en la fila 2.');
  // Año/mes desde el nombre de la hoja ("ENERO 2026"); si no, desde el día 15 (evita desfases de zona horaria)
  const m = sh.getName().match(/^([A-Z]+) (\d{4})$/);
  let anio, mes;
  if (m && MESES.indexOf(m[1]) >= 0) { anio = Number(m[2]); mes = MESES.indexOf(m[1]); }
  else { const f = fila2[Math.min(primera + 14, fila2.length - 1)]; anio = f.getFullYear(); mes = f.getMonth(); }
  const lay = calcularLayout_(anio, mes);
  // por si la hoja se creó con otra configuración de columnas extra
  const delta = (primera + 1) - lay.primerDia;
  lay.primerDia += delta; lay.ultimoDia += delta; lay.colTotal += delta; lay.colEtiqueta += delta;
  lay.extras += delta;
  return lay;
}

function indiceParaHoja_(ss, anio, mes) {
  const clave = anio * 12 + mes;
  const hojas = ss.getSheets();
  let idx = hojas.length, mejorMenor = -1;
  hojas.forEach(function (h, i) {
    const m = h.getName().match(/^([A-Z]+) (\d{4})$/);
    if (!m) return;
    const mi = MESES.indexOf(m[1]);
    if (mi < 0) return;
    const k = Number(m[2]) * 12 + mi;
    if (k < clave && k > mejorMenor) { mejorMenor = k; idx = i + 1; }
    if (k > clave && mejorMenor < 0 && i < idx) idx = i;
  });
  return idx;
}

// ------------------------------------------------------------
//  HOJA DEL MES
// ------------------------------------------------------------
function construirHojaMes_(ss, anio, mes) {
  const lay = calcularLayout_(anio, mes);
  const sh = ss.insertSheet(nombreHoja_(anio, mes), indiceParaHoja_(ss, anio, mes));
  const nCols = lay.colEtiqueta + 1;
  if (sh.getMaxColumns() < nCols) sh.insertColumnsAfter(sh.getMaxColumns(), nCols - sh.getMaxColumns());
  if (sh.getMaxRows() < 40) sh.insertRowsAfter(sh.getMaxRows(), 40 - sh.getMaxRows());
  sh.setHiddenGridlines(true);

  // --- Fila 1: título + nombre de semanas
  sh.getRange(1, COL.PROYECTO, 1, COL.PENDIENTE - COL.PROYECTO + 1).merge()
    .setValue(tituloPlanta_() + ' ' + MESES[mes] + ' ' + anio)   // v4.5
    .setFontSize(18).setFontWeight('bold').setHorizontalAlignment('center')
    .setVerticalAlignment('middle').setBackground(CONFIG.COLOR.titulo)
    .setBorder(true, true, true, true, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  lay.semanas.forEach(function (s) {
    sh.getRange(1, lay.primerDia + s.ini - 1, 1, s.fin - s.ini + 1).merge()
      .setValue('SEMANA DEL ' + dos_(s.ini) + ' AL ' + dos_(s.fin) + ' DE ' + MESES[mes] + ' DE ' + anio)
      .setFontSize(9).setFontWeight('bold').setWrap(true).setHorizontalAlignment('center')
      .setVerticalAlignment('middle').setBackground(CONFIG.COLOR.semana)
      .setBorder(true, true, true, true, null, null);
  });
  sh.setRowHeight(1, 42);

  // --- Fila 2: encabezados + días
  const enc = ENCABEZADOS_BASE.concat(CONFIG.INCLUIR_COLUMNAS_EXTRA ? ENCABEZADOS_EXTRA : []);
  // si la hoja trae extras de otra configuración, se ajusta aquí (normalmente 0)
  for (let d = 1; d <= lay.dias; d++) {
    enc.push(d === 1 ? '=DATE(' + anio + ',' + (mes + 1) + ',1)' : '=' + letra_(lay.primerDia + d - 2) + '2+1');
  }
  enc.push('TOTAL');
  sh.getRange(2, COL.LINEA, 1, enc.length).setValues([enc])
    .setFontWeight('bold').setHorizontalAlignment('center').setVerticalAlignment('bottom')
    .setWrap(true).setBorder(true, true, true, true, true, null);
  sh.getRange(2, lay.primerDia, 1, lay.dias).setNumberFormat('ddd dd').setVerticalAlignment('middle');
  const bg2 = [lay.info.map(function (x) { return x.laborable ? '#ffffff' : CONFIG.COLOR.noHabil; })];
  sh.getRange(2, lay.primerDia, 1, lay.dias).setBackgrounds(bg2);
  sh.getRange(2, COL.LINEA, 1, enc.length)
    .setBorder(null, null, true, null, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  sh.setRowHeight(2, 52);

  // --- Anchos
  sh.setColumnWidth(1, 15);
  sh.setColumnWidth(COL.LINEA, 60);
  sh.setColumnWidth(COL.PROYECTO, 230);
  sh.setColumnWidth(COL.CLIENTE, 200);
  sh.setColumnWidth(COL.COMERCIAL, 150);
  sh.setColumnWidth(COL.DESCRIPCION, 240);
  sh.setColumnWidths(COL.PESO, COL.PENDIENTE - COL.PESO + 1 + lay.extras, 115);   // v4.11/v4.12: + EXTERNA + ESPECIAL
  sh.setColumnWidths(lay.primerDia, lay.dias, 78);
  sh.setColumnWidth(lay.colTotal, 100);
  sh.setColumnWidth(lay.colEtiqueta, 115);

  // --- Fila separadora + bloque resumen fijo
  const sep = CONFIG.FILA_INICIO;
  escribirResumen_(sh, lay, sep);

  sh.setFrozenRows(2);
  sh.setFrozenColumns(COL.PROYECTO);
  return sh;
}

function dos_(n) { return (n < 10 ? '0' : '') + n; }

/**
 * Bloque fijo al final (debajo de la fila separadora `sep`):
 * totales, % desviación, acumulado, día hábil, proyección y semanas.
 */
function escribirResumen_(sh, lay, sep) {
  const s = sep + 1;                  // primera fila del resumen
  const ini = CONFIG.FILA_INICIO;     // los rangos incluyen la fila separadora para crecer solos
  const R = { REAL: 0, PLAN: 1, DIF: 2, DESV: 3, ACUM: 4, HABIL: 5, PROY: 6,
    RSEM: 7, PSEM: 8, DSEM: 9, CSEM: 10, CODIGO: 12 };
  const nFilas = R.CODIGO + 1;
  const c0 = COL.LINEA, ancho = lay.colEtiqueta - c0 + 1;
  const M = [];
  for (let i = 0; i < nFilas; i++) M.push(new Array(ancho).fill(''));
  const put = function (fila, col, v) { M[fila][col - c0] = v; };
  const L = letra_;
  const rango = function (col) { return L(col) + ini + ':' + L(col) + sep; };
  const crit = '$' + L(COL.PROYECTO) + '$' + ini + ':$' + L(COL.PROYECTO) + '$' + sep;

  put(R.REAL, COL.PROYECTO, ETQ_TOTAL_REAL);
  put(R.PLAN, COL.PROYECTO, 'TOTAL PLANEADO');
  put(R.DIF, COL.PROYECTO, 'DIFERENCIA');
  put(R.DESV, COL.PROYECTO, '% DESVIACIÓN');
  put(R.ACUM, COL.PROYECTO, 'ACUMULADO');
  put(R.HABIL, COL.PROYECTO, 'DIA HABIL');
  put(R.PROY, COL.PROYECTO, 'PROYECCIÓN DEL MES');

  // Totales de columnas numéricas (G..J y extras)
  for (let c = COL.PESO; c < lay.primerDia; c++) {
    put(R.REAL, c, '=SUMIF(' + crit + ',"OP*",' + rango(c) + ')');
  }
  put(R.DIF, COL.DESCRIPCION, '=' + L(COL.REPORTE) + (s + R.REAL) + '-' + L(COL.PESO) + (s + R.REAL));
  put(R.DESV, COL.DESCRIPCION, '=IFERROR(' + L(COL.DESCRIPCION) + (s + R.DIF) + '/' + L(COL.PESO) + (s + R.REAL) + ',0)');

  const hab1 = L(lay.primerDia) + (s + R.HABIL), habN = L(lay.ultimoDia) + (s + R.HABIL);
  for (let d = 0; d < lay.dias; d++) {
    const c = lay.primerDia + d, X = L(c);
    put(R.REAL, c, '=SUMIF(' + crit + ',"OP*",' + rango(c) + ')');
    put(R.PLAN, c, '=SUMIF(' + crit + ',"PLANEADO",' + rango(c) + ')');
    put(R.DIF, c, '=' + X + (s + R.REAL) + '-' + X + (s + R.PLAN));
    put(R.DESV, c, '=IFERROR(' + X + (s + R.DIF) + '/' + X + (s + R.PLAN) + ',0)');
    put(R.ACUM, c, d === 0 ? '=' + X + (s + R.REAL) : '=' + L(c - 1) + (s + R.ACUM) + '+' + X + (s + R.REAL));
    put(R.HABIL, c, lay.info[d].habil);
    put(R.PROY, c, '=IFERROR(' + X + (s + R.ACUM) + '*MAX($' + hab1.replace(/(\d+)$/, '$$$1') + ':$' +
      habN.replace(/(\d+)$/, '$$$1') + ')/' + X + (s + R.HABIL) + ',0)');
  }
  const T = L(lay.colTotal), D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  [R.REAL, R.PLAN, R.DIF].forEach(function (f) { put(f, lay.colTotal, '=SUM(' + D1 + (s + f) + ':' + DN + (s + f) + ')'); });
  put(R.REAL, lay.colEtiqueta, 'Total Producción');
  put(R.PLAN, lay.colEtiqueta, 'Total Planeado');
  put(R.DIF, lay.colEtiqueta, 'Diferencia');

  // Semanas
  put(R.RSEM, COL.REPORTE, 'REAL SEMANA');
  put(R.PSEM, COL.REPORTE, 'PLANEADO SEMANA');
  put(R.DSEM, COL.REPORTE, 'REAL - PLANEADO  KG');
  put(R.CSEM, COL.REPORTE, 'CUMPLIMIENTO SEMANA');
  lay.semanas.forEach(function (w) {
    const a = L(lay.primerDia + w.ini - 1), b = L(lay.primerDia + w.fin - 1), c = lay.primerDia + w.ini - 1;
    put(R.RSEM, c, '=SUM(' + a + (s + R.REAL) + ':' + b + (s + R.REAL) + ')');
    put(R.PSEM, c, '=SUM(' + a + (s + R.PLAN) + ':' + b + (s + R.PLAN) + ')');
    put(R.DSEM, c, '=' + a + (s + R.RSEM) + '-' + a + (s + R.PSEM));
    put(R.CSEM, c, '=IFERROR(' + a + (s + R.RSEM) + '/' + a + (s + R.PSEM) + ',0)');
  });
  const mesTxt = MESES[lay.mes];
  put(R.RSEM, COL.DESCRIPCION, 'SIN OP ' + mesTxt);  put(R.RSEM, COL.PESO, 0);
  put(R.PSEM, COL.DESCRIPCION, 'CON OP ' + mesTxt);  put(R.PSEM, COL.PESO, '=' + L(COL.PESO) + (s + R.REAL));
  put(R.DSEM, COL.DESCRIPCION, 'TOTAL');             put(R.DSEM, COL.PESO, '=' + L(COL.PESO) + (s + R.RSEM) + '+' + L(COL.PESO) + (s + R.PSEM));
  put(R.CODIGO, lay.ultimoDia, CONFIG.CODIGO_FORMATO);

  if (sh.getMaxRows() < s + nFilas) sh.insertRowsAfter(sh.getMaxRows(), s + nFilas - sh.getMaxRows());
  sh.getRange(s, c0, nFilas, ancho).setValues(M);

  // ---- Formato
  const nDias = lay.dias;
  const bloque = sh.getRange(s, COL.PROYECTO, R.PROY + 1, lay.colTotal - COL.PROYECTO + 1);
  bloque.setBorder(true, true, true, true, true, true).setVerticalAlignment('middle');
  sh.getRange(s, COL.PROYECTO, R.PROY + 1, 1).setFontWeight('bold');
  sh.getRange(s, COL.PROYECTO, 2, lay.colTotal - COL.PROYECTO + 1).setBackground(CONFIG.COLOR.resumen).setFontWeight('bold');
  sh.getRange(s, COL.PESO, R.PROY + 1, lay.primerDia - COL.PESO).setNumberFormat('#,##0;[Red]-#,##0');
  sh.getRange(s + R.DESV, COL.DESCRIPCION).setNumberFormat('0.0%');
  sh.getRange(s, lay.primerDia, R.PROY + 1, nDias + 1).setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center');
  sh.getRange(s + R.DESV, lay.primerDia, 1, nDias).setNumberFormat('0.0%;[Red]-0.0%');
  sh.getRange(s + R.HABIL, lay.primerDia, 1, nDias).setNumberFormat('0').setFontColor('#666666');
  sh.getRange(s + R.DIF, COL.DESCRIPCION, 2, 1).setFontWeight('bold').setHorizontalAlignment('center');

  // Semanas: etiquetas I:J + celdas combinadas por semana
  for (let f = R.RSEM; f <= R.CSEM; f++) {
    sh.getRange(s + f, COL.REPORTE, 1, 2).merge().setFontWeight('bold')
      .setBackground(CONFIG.COLOR.semana).setBorder(true, true, true, true, null, null);
    lay.semanas.forEach(function (w) {
      sh.getRange(s + f, lay.primerDia + w.ini - 1, 1, w.fin - w.ini + 1).merge()
        .setHorizontalAlignment('center').setFontWeight('bold')
        .setBorder(true, true, true, true, null, null)
        .setNumberFormat(f === R.CSEM ? '0.0%' : '#,##0;[Red]-#,##0');
    });
  }
  sh.getRange(s + R.RSEM, COL.DESCRIPCION, 3, 2).setBorder(true, true, true, true, true, true).setFontWeight('bold');
  sh.getRange(s + R.RSEM, COL.PESO, 3, 1).setNumberFormat('#,##0');
  sh.getRange(s + R.CODIGO, lay.ultimoDia).setFontSize(8).setFontColor('#666666');
  escribirTotalEntrega_(sh, lay, s);   // v4.4
  sh.getRange(2, COL.EXTERNA).setBackground(CONFIG.COLOR.externa);   // v4.11
  sh.getRange(2, COL.ESPECIAL).setBackground(CONFIG.COLOR.especial);   // v4.12
  escribirTotalesAdicionales_(sh, lay, s);  // v4.11 · v4.12
}

// ------------------------------------------------------------
//  AGREGAR O.P (3 filas) DEBAJO DE LA ÚLTIMA
// ------------------------------------------------------------
function filaResumen_(sh) {
  const vals = sh.getRange(1, COL.PROYECTO, sh.getLastRow(), 1).getValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0]).trim().toUpperCase() === ETQ_TOTAL_REAL) return i + 1;
  }
  throw new Error('No encuentro "' + ETQ_TOTAL_REAL + '" en la hoja "' + sh.getName() + '".');
}

function existeOP_(sh, op) {
  const fin = filaResumen_(sh) - 1;
  if (fin < CONFIG.FILA_INICIO) return false;
  const re = new RegExp('^\\s*OP\\.?\\s*' + op.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|·|$)', 'i');
  return sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, fin - CONFIG.FILA_INICIO + 1, 1).getValues()
    .some(function (r) { return re.test(String(r[0])); });
}

function agregarOP_(sh, f) {
  if (!tieneColEspecial_(sh) || !tienePlaneaciones_(sh)) migrarHojaAdicionales_(sh);   // v4.11–v4.13: una hoja sin migrar se completa antes de escribir
  const lay = layoutDeHoja_(sh);
  const sep = filaResumen_(sh) - 1;    // fila en blanco antes del resumen
  const r = filaDestino_(sh, f, sep);  // v4.6: en su lugar según prioridad, Línea/Lote y O.P (antes: siempre al final)
  sh.insertRowsBefore(r, 3);           // los totales del resumen se reescriben al final (escribirTotales_)
  const c0 = COL.LINEA, ancho = lay.colEtiqueta - c0 + 1;
  const L = letra_;
  const M = [new Array(ancho).fill(''), new Array(ancho).fill(''), new Array(ancho).fill('')];
  const put = function (i, col, v) { M[i][col - c0] = v; };

  put(0, COL.LINEA, f.linea.toUpperCase());
  put(0, COL.PROYECTO, ('OP ' + f.op + ' ' + f.nombre).toUpperCase().trim());
  put(1, COL.PROYECTO, 'PLANEADO');
  put(2, COL.PROYECTO, 'DIFERENCIA');
  put(0, COL.CLIENTE, f.cliente);
  put(0, COL.COMERCIAL, f.comercial);
  put(0, COL.DESCRIPCION, f.descripcion.toUpperCase());
  put(0, COL.PESO, f.peso);
  const D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  put(0, COL.REPORTE, '=SUM(' + D1 + r + ':' + DN + r + ')');
  put(0, COL.PENDIENTE, '=' + L(COL.PESO) + r + '-' + L(COL.REPORTE) + r);
  for (let d = 0; d < lay.dias; d++) {
    const c = lay.primerDia + d, X = L(c);
    put(0, c, 0);
    put(1, c, 0);
    put(2, c, '=' + X + r + '-' + X + (r + 1));
  }
  for (let i = 0; i < 3; i++) put(i, lay.colTotal, '=SUM(' + D1 + (r + i) + ':' + DN + (r + i) + ')');
  put(0, lay.colEtiqueta, 'Total Producción');
  put(1, lay.colEtiqueta, 'Total Planeado');
  put(2, lay.colEtiqueta, 'Diferencia');

  const rg = sh.getRange(r, c0, 3, ancho);
  separarCombinadas_(rg); rg.clearFormat().setValues(M);   // v4.11
  sh.setRowHeights(r, 3, 21);

  // Fondos: LINEA en naranja, días no hábiles en gris
  const bg = M.map(function () {
    const fila = new Array(ancho).fill('#ffffff');
    fila[0] = CONFIG.COLOR.linea;
    lay.info.forEach(function (x, d) { if (!x.laborable) fila[lay.primerDia + d - c0] = CONFIG.COLOR.noHabil; });
    return fila;
  });
  rg.setBackgrounds(bg).setVerticalAlignment('middle');

  sh.getRange(r, COL.LINEA, 3, 1).merge().setHorizontalAlignment('center').setFontSize(9);
  if (lay.extras >= 5) {                 // SOLDADORES / AUXILIARES / OPERARIOS combinadas
    [12, 13, 14].forEach(function (k) { sh.getRange(r, COL.PENDIENTE + k - 9, 3, 1).merge(); });
  }
  sh.getRange(r, COL.PROYECTO, 3, 1).setHorizontalAlignment('center');
  sh.getRange(r, COL.PROYECTO).setFontWeight('bold');
  sh.getRange(r, COL.CLIENTE, 1, 3).setHorizontalAlignment('center').setFontWeight('bold').setWrap(true);
  sh.getRange(r, COL.PESO, 3, lay.colTotal - COL.PESO + 1)
    .setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center');
  sh.getRange(r, lay.colEtiqueta, 3, 1).setFontColor('#666666').setFontSize(9);

  const tabla = sh.getRange(r, COL.LINEA, 3, lay.colTotal - COL.LINEA + 1);
  tabla.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  tabla.setBorder(true, true, true, true, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  insertarFilaEntrega_(sh, lay, r);   // v4.4: 4.ª fila ENTREGA MATERIAL EN NEGRO
  insertarFilaExterna_(sh, lay, r);   // v4.11: fila PRODUCCIÓN EXTERNA (queda antes de ENTREGA)
  insertarFilaEspecial_(sh, lay, r);  // v4.12: fila FABRICACIÓN ESPECIAL (después de EXTERNA)
  insertarFilasPlaneacion_(sh, lay, r);   // v4.13: PLANEACIÓN EXTERNA y PLANEACIÓN ESPECIAL
  formulasFilaOP_(sh, lay, r);        // v4.12: acumulados y pendiente de la fila de la O.P

  // Asegura que los totales del resumen sigan cubriendo todas las O.P
  escribirTotales_(sh, lay);
}

/** Reescribe las fórmulas SUMIF del resumen con el rango actual (por seguridad). */
function escribirTotales_(sh, lay) {
  const s = filaResumen_(sh), sep = s - 1, ini = CONFIG.FILA_INICIO, L = letra_;
  const crit = '$' + L(COL.PROYECTO) + '$' + ini + ':$' + L(COL.PROYECTO) + '$' + sep;
  const real = [], plan = [];
  for (let c = COL.PESO; c <= lay.ultimoDia; c++) {
    const rg = L(c) + ini + ':' + L(c) + sep;
    real.push('=SUMIF(' + crit + ',"OP*",' + rg + ')');
    plan.push(c >= lay.primerDia ? '=SUMIF(' + crit + ',"PLANEADO",' + rg + ')' : '');
  }
  sh.getRange(s, COL.PESO, 2, real.length).setValues([real, plan]);
  escribirTotalEntrega_(sh, lay, s);   // v4.4
  if (tieneColEspecial_(sh)) escribirTotalesAdicionales_(sh, lay, s);   // v4.12
  else if (tieneColExterna_(sh)) escribirTotalesExterna_(sh, lay, s);   // v4.11 (hoja aún sin FABRICACIÓN ESPECIAL)
}

// ============================================================
//  v4.4 — ENTREGA MATERIAL EN NEGRO (4.ª fila de cada bloque)
// ============================================================
/** Inserta y llena la fila ENTREGA MATERIAL EN NEGRO debajo de DIFERENCIA (bloque que empieza en r). */
function insertarFilaEntrega_(sh, lay, r) {
  let k = 3;   // v4.11/v4.12: va después de PRODUCCIÓN EXTERNA y FABRICACIÓN ESPECIAL
  const sig = sh.getRange(r + 3, COL.PROYECTO, 4, 1).getValues();   // v4.13: hasta 4 filas adicionales
  while (k - 3 < sig.length && esFilaAdicional_(sig[k - 3][0])) k++;
  const e = r + k, L = letra_, D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  separarCombinadas_(sh.getRange(r, COL.LINEA, k, 1));   // v4.11: LÍNEA se combina otra vez abajo
  sh.insertRowsAfter(r + k - 1, 1);
  const c0 = COL.LINEA, ancho = lay.colEtiqueta - c0 + 1;
  const fila = new Array(ancho).fill('');
  const put = function (col, v) { fila[col - c0] = v; };
  put(COL.PROYECTO, ETQ_ENTREGA);
  put(COL.REPORTE, '=SUM(' + D1 + e + ':' + DN + e + ')');        // entregado en el mes
  for (let d = 0; d < lay.dias; d++) put(lay.primerDia + d, 0);
  put(lay.colTotal, '=SUM(' + D1 + e + ':' + DN + e + ')');
  put(lay.colEtiqueta, 'Total Entrega en negro');
  const rg = sh.getRange(e, c0, 1, ancho);
  separarCombinadas_(rg);   // v4.11
  rg.clearFormat().setValues([fila]);
  sh.setRowHeight(e, 21);
  const bg = new Array(ancho).fill('#ffffff');
  bg[0] = CONFIG.COLOR.linea;
  bg[COL.PROYECTO - c0] = CONFIG.COLOR.entrega;
  lay.info.forEach(function (x, d) { if (!x.laborable) bg[lay.primerDia + d - c0] = CONFIG.COLOR.noHabil; });
  rg.setBackgrounds([bg]).setVerticalAlignment('middle');
  sh.getRange(e, COL.PROYECTO).setHorizontalAlignment('center').setFontWeight('bold').setFontSize(9);
  sh.getRange(e, COL.PESO, 1, lay.colTotal - COL.PESO + 1)
    .setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center');
  sh.getRange(e, lay.colEtiqueta).setFontColor('#666666').setFontSize(9);
  // LINEA combinada en todo el bloque y bordes del bloque completo
  const nB = k + 1;   // v4.11: 4 o 5 filas
  const lin = sh.getRange(r, COL.LINEA, nB, 1);
  separarCombinadas_(lin); lin.merge().setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(9);
  const tabla = sh.getRange(r, COL.LINEA, nB, lay.colTotal - COL.LINEA + 1);
  tabla.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  tabla.setBorder(true, true, true, true, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
}

/** Fila propia del resumen: TOTAL ENTREGA MATERIAL EN NEGRO (no entra al TOTAL REAL). */
function escribirTotalEntrega_(sh, lay, s) {
  const f = s + FILA_TOTAL_ENTREGA, ini = CONFIG.FILA_INICIO, sep = s - 1, L = letra_;
  const crit = '$' + L(COL.PROYECTO) + '$' + ini + ':$' + L(COL.PROYECTO) + '$' + sep;
  const c0 = COL.PROYECTO, ancho = lay.colEtiqueta - c0 + 1;
  const fila = new Array(ancho).fill('');
  fila[0] = ETQ_TOTAL_ENTREGA;
  const rgI = L(COL.REPORTE) + ini + ':' + L(COL.REPORTE) + sep;
  fila[COL.REPORTE - c0] = '=SUMIF(' + crit + ',"' + ETQ_ENTREGA + '",' + rgI + ')';
  for (let c = lay.primerDia; c <= lay.ultimoDia; c++)
    fila[c - c0] = '=SUMIF(' + crit + ',"' + ETQ_ENTREGA + '",' + L(c) + ini + ':' + L(c) + sep + ')';
  fila[lay.colTotal - c0] = '=SUM(' + L(lay.primerDia) + f + ':' + L(lay.ultimoDia) + f + ')';
  fila[lay.colEtiqueta - c0] = 'Total Entrega en negro';
  if (sh.getMaxRows() < f) sh.insertRowsAfter(sh.getMaxRows(), f - sh.getMaxRows());
  sh.getRange(f, c0, 1, ancho).setValues([fila]);
  sh.getRange(f, COL.PROYECTO).setFontWeight('bold').setBackground(CONFIG.COLOR.entrega);
  sh.getRange(f, COL.PROYECTO, 1, lay.colTotal - COL.PROYECTO + 1).setBorder(true, true, true, true, true, null);
  sh.getRange(f, COL.REPORTE, 1, lay.colTotal - COL.REPORTE + 1)
    .setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(f, lay.colEtiqueta).setFontColor('#666666').setFontSize(9);
}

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

/** v4.11: separa COMPLETAS las celdas combinadas que tocan un rango (Sheets no deja separar solo una parte). */
function separarCombinadas_(rg) { rg.getMergedRanges().forEach(function (m) { m.breakApart(); }); }

/** Filas del bloque que empieza en r (hasta la siguiente O.P o la fila separadora). */
function filasBloque_(sh, r) {
  const sep = filaResumen_(sh) - 1;
  const v = sh.getRange(r, COL.PROYECTO, Math.max(1, Math.min(10, sep - r + 1)), 1).getValues();   // v4.13: bloques de hasta 8 filas
  let n = 1;
  while (n < v.length && !esOP_(v[n][0]) && String(v[n][0]).trim() !== '') n++;
  return n;
}

/**
 * Inserta la fila PRODUCCIÓN EXTERNA debajo de DIFERENCIA del bloque que empieza en r y deja en la fila de la
 * O.P: PRODUCCION EXTERNA = suma de esa fila · PENDIENTE = peso − interna − externa. Devuelve true si la insertó.
 * No toca ningún kg ya registrado.
 */
function insertarFilaExterna_(sh, lay, r) {
  const L = letra_, D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  const lbl = sh.getRange(r + 1, COL.PROYECTO, 3, 1).getValues().map(function (x) { return x[0]; });
  if (!esEtq_(lbl[0], 'PLANEADO') || !esEtq_(lbl[1], 'DIFERENCIA')) return false;
  let insertada = false;
  const x = r + 3;
  if (!esEtq_(lbl[2], ETQ_EXTERNA)) {
    // La fila nueva queda dentro de LÍNEA (combinada en todo el bloque): se separa completa antes y se combina otra vez al final
    separarCombinadas_(sh.getRange(r, COL.LINEA, filasBloque_(sh, r), 1));
    sh.insertRowsAfter(r + 2, 1);
    const c0 = COL.LINEA, ancho = lay.colEtiqueta - c0 + 1;
    const fila = new Array(ancho).fill('');
    fila[COL.PROYECTO - c0] = ETQ_EXTERNA;
    for (let d = 0; d < lay.dias; d++) fila[lay.primerDia + d - c0] = 0;
    fila[lay.colTotal - c0] = '=SUM(' + D1 + x + ':' + DN + x + ')';
    fila[lay.colEtiqueta - c0] = 'Total Producción externa';
    const rg = sh.getRange(x, c0, 1, ancho);
    separarCombinadas_(rg);
    rg.clearFormat().setValues([fila]);
    sh.setRowHeight(x, 21);
    const bg = new Array(ancho).fill('#ffffff');
    bg[0] = CONFIG.COLOR.linea;
    bg[COL.PROYECTO - c0] = CONFIG.COLOR.externa;
    lay.info.forEach(function (z, d) { if (!z.laborable) bg[lay.primerDia + d - c0] = CONFIG.COLOR.noHabil; });
    rg.setBackgrounds([bg]).setVerticalAlignment('middle');
    sh.getRange(x, COL.PROYECTO).setHorizontalAlignment('center').setFontWeight('bold').setFontSize(9);
    sh.getRange(x, COL.PESO, 1, lay.colTotal - COL.PESO + 1).setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center');
    sh.getRange(x, lay.colEtiqueta).setFontColor('#666666').setFontSize(9);
    insertada = true;
  }
  // v4.12: las fórmulas de la fila de la O.P (externa, especial, pendiente) las escribe formulasFilaOP_
  if (insertada) {
    const nB = filasBloque_(sh, r);
    try {
      const lin = sh.getRange(r, COL.LINEA, nB, 1);
      separarCombinadas_(lin); lin.merge().setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(9);
      const tabla = sh.getRange(r, COL.LINEA, nB, lay.colTotal - COL.LINEA + 1);
      tabla.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
      tabla.setBorder(true, true, true, true, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
    } catch (e) { Logger.log('PRODUCCIÓN EXTERNA: no se pudo combinar LINEA en ' + sh.getName() + ' fila ' + r + ': ' + e.message); }
  }
  return insertada;
}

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

// ============================================================
//  v4.12 — FABRICACIÓN ESPECIAL (6.ª fila del bloque + columna con el acumulado)
// ============================================================
/** Inserta la columna FABRICACION ESPECIAL entre PRODUCCION EXTERNA y PENDIENTE (una vez por hoja). */
function agregarColumnaEspecial_(sh) {
  if (tieneColEspecial_(sh)) return false;
  if (!tieneColExterna_(sh) || !esEtq_(sh.getRange(2, COL.ESPECIAL).getValue(), 'PENDIENTE'))
    throw new Error('La hoja "' + sh.getName() + '" no tiene PRODUCCION EXTERNA y PENDIENTE en J y K: no se modificó.');
  const frozen = sh.getFrozenColumns();
  sh.insertColumnsAfter(COL.EXTERNA, 1);
  if (frozen >= COL.EXTERNA + 1 && sh.getFrozenColumns() === frozen) sh.setFrozenColumns(frozen + 1);
  sh.getRange(2, COL.EXTERNA).copyTo(sh.getRange(2, COL.ESPECIAL), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false);
  sh.getRange(2, COL.ESPECIAL).setValue(ENC_ESPECIAL).setBackground(CONFIG.COLOR.especial);
  sh.setColumnWidth(COL.ESPECIAL, sh.getColumnWidth(COL.EXTERNA) || 115);
  return true;
}

/**
 * Inserta la fila FABRICACIÓN ESPECIAL debajo de PRODUCCIÓN EXTERNA del bloque que empieza en r (si el bloque
 * aún no tiene PRODUCCIÓN EXTERNA, la agrega primero). No toca ningún kg registrado. Devuelve true si la insertó.
 */
function insertarFilaEspecial_(sh, lay, r) {
  const L = letra_, D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  let lbl = sh.getRange(r + 1, COL.PROYECTO, 4, 1).getValues().map(function (x) { return x[0]; });
  if (!esEtq_(lbl[0], 'PLANEADO') || !esEtq_(lbl[1], 'DIFERENCIA')) return false;
  if (!esEtq_(lbl[2], ETQ_EXTERNA)) {
    insertarFilaExterna_(sh, lay, r);
    lbl = sh.getRange(r + 1, COL.PROYECTO, 4, 1).getValues().map(function (x) { return x[0]; });
  }
  if (esEtq_(lbl[3], ETQ_ESPECIAL)) return false;
  { const nB0 = filasBloque_(sh, r), todo = sh.getRange(r, COL.PROYECTO, nB0, 1).getValues();   // v4.13: ya está en otro lugar del bloque
    if (todo.some(function (x) { return esEtq_(x[0], ETQ_ESPECIAL); })) return false; }
  const x = r + 4;
  separarCombinadas_(sh.getRange(r, COL.LINEA, filasBloque_(sh, r), 1));   // LÍNEA se combina otra vez al final
  sh.insertRowsAfter(r + 3, 1);
  const c0 = COL.LINEA, ancho = lay.colEtiqueta - c0 + 1;
  const fila = new Array(ancho).fill('');
  fila[COL.PROYECTO - c0] = ETQ_ESPECIAL;
  for (let d = 0; d < lay.dias; d++) fila[lay.primerDia + d - c0] = 0;
  fila[lay.colTotal - c0] = '=SUM(' + D1 + x + ':' + DN + x + ')';
  fila[lay.colEtiqueta - c0] = 'Total Fabricación especial';
  const rg = sh.getRange(x, c0, 1, ancho);
  separarCombinadas_(rg);
  rg.clearFormat().setValues([fila]);
  sh.setRowHeight(x, 21);
  const bg = new Array(ancho).fill('#ffffff');
  bg[0] = CONFIG.COLOR.linea;
  bg[COL.PROYECTO - c0] = CONFIG.COLOR.especial;
  lay.info.forEach(function (z, d) { if (!z.laborable) bg[lay.primerDia + d - c0] = CONFIG.COLOR.noHabil; });
  rg.setBackgrounds([bg]).setVerticalAlignment('middle');
  sh.getRange(x, COL.PROYECTO).setHorizontalAlignment('center').setFontWeight('bold').setFontSize(9);
  sh.getRange(x, COL.PESO, 1, lay.colTotal - COL.PESO + 1).setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center');
  sh.getRange(x, lay.colEtiqueta).setFontColor('#666666').setFontSize(9);
  const nB = filasBloque_(sh, r);
  try {
    const lin = sh.getRange(r, COL.LINEA, nB, 1);
    separarCombinadas_(lin); lin.merge().setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(9);
    const tabla = sh.getRange(r, COL.LINEA, nB, lay.colTotal - COL.LINEA + 1);
    tabla.setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
    tabla.setBorder(true, true, true, true, null, null, '#000000', SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  } catch (e) { Logger.log('FABRICACIÓN ESPECIAL: no se pudo combinar LINEA en ' + sh.getName() + ' fila ' + r + ': ' + e.message); }
  return true;
}

/**
 * Fila de la O.P que empieza en r: PRODUCCION EXTERNA y FABRICACION ESPECIAL = suma de su fila del bloque (buscada
 * por rótulo) y PENDIENTE = peso − interna − externa − especial. Solo escribe las columnas que la hoja tenga.
 */
function formulasFilaOP_(sh, lay, r) {
  const L = letra_, D1 = L(lay.primerDia), DN = L(lay.ultimoDia), n = filasBloque_(sh, r);
  const lbl = sh.getRange(r, COL.PROYECTO, n, 1).getValues().map(function (x) { return x[0]; });
  const fila = function (etq) { for (let i = 1; i < n; i++) if (esEtq_(lbl[i], etq)) return r + i; return 0; };
  const fmt = function (rg, color) { rg.setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center').setBackground(color); };
  const conExt = tieneColExterna_(sh), conEsp = tieneColEspecial_(sh);
  const xE = fila(ETQ_EXTERNA), xS = fila(ETQ_ESPECIAL);
  let pend = '=' + L(COL.PESO) + r + '-' + L(COL.REPORTE) + r;
  if (conExt) {
    const c = sh.getRange(r, COL.EXTERNA);
    c.setFormula(xE ? '=SUM(' + D1 + xE + ':' + DN + xE + ')' : '=0'); fmt(c, CONFIG.COLOR.externa);
    pend += '-' + L(COL.EXTERNA) + r;
  }
  if (conEsp) {
    const c = sh.getRange(r, COL.ESPECIAL);
    c.setFormula(xS ? '=SUM(' + D1 + xS + ':' + DN + xS + ')' : '=0'); fmt(c, CONFIG.COLOR.especial);
    pend += '-' + L(COL.ESPECIAL) + r;
  }
  const colPend = conEsp ? COL.PENDIENTE : (conExt ? COL.PENDIENTE - 1 : COL.PENDIENTE - 2);
  sh.getRange(r, colPend).setFormula(pend);
}

/**
 * Resumen (hoja con las dos columnas): TOTAL PRODUCCIÓN EXTERNA (s+13), TOTAL FABRICACIÓN ESPECIAL (s+14) y
 * TOTAL GENERAL FABRICADO (s+15 = interna + externa + especial). Diferencia, % desviación, acumulado, proyección
 * y semanas usan el TOTAL GENERAL. TOTAL REAL INF. PRODUCCION sigue siendo la interna. No escribe encima de nada
 * que no sea suyo (acepta el rótulo anterior "TOTAL PRODUCCIÓN INTERNA + EXTERNA" en s+14).
 */
function escribirTotalesAdicionales_(sh, lay, s) {
  const fE = s + FILA_TOTAL_EXTERNA, fS = s + FILA_TOTAL_ESPECIAL, fT = s + FILA_TOTAL_GENERAL, ini = CONFIG.FILA_INICIO, sep = s - 1, L = letra_;
  const fPE = s + FILA_TOTAL_PLAN_EXT, fPS = s + FILA_TOTAL_PLAN_ESP, fPG = s + FILA_TOTAL_PLAN_GEN, fDG = s + FILA_DIF_GEN, fCG = s + FILA_CUMPL_GEN;
  const R = { REAL: 0, PLAN: 1, DIF: 2, DESV: 3, ACUM: 4, RSEM: 7, PSEM: 8 };
  const c0 = COL.PROYECTO, ancho = lay.colEtiqueta - c0 + 1, N = FILA_CUMPL_GEN - FILA_TOTAL_EXTERNA + 1;   // s+13 … s+20
  const mio = [[ETQ_TOTAL_EXTERNA], [ETQ_TOTAL_ESPECIAL, ETQ_TOTAL_INT_EXT], [ETQ_TOTAL_GENERAL],
    [ETQ_TOTAL_PLAN_EXT], [ETQ_TOTAL_PLAN_ESP], [ETQ_TOTAL_PLAN_GEN], [ETQ_DIF_GEN], [ETQ_CUMPL_GEN]];
  if (sh.getMaxRows() < fCG) sh.insertRowsAfter(sh.getMaxRows(), fCG - sh.getMaxRows());
  // s+13 … s+15 deben ser nuestros (v4.11/v4.12). Si s+16 … s+20 tienen notas u otra cosa, se insertan filas antes.
  let actual = sh.getRange(fE, c0, N, ancho).getValues();
  const lleno = function (fila) { return fila.some(function (v) { return String(v).trim() !== ''; }); };
  const esMio = function (i) { return mio[i].some(function (m) { return esEtq_(actual[i][0], m); }); };
  for (let i = 0; i < 3; i++) if (lleno(actual[i]) && !esMio(i))
    throw new Error('El resumen de "' + sh.getName() + '" tiene datos en la fila ' + (fE + i) + ': no se escribieron los totales.');
  let ajenas = 0;
  for (let i = 3; i < N; i++) if (lleno(actual[i]) && !esMio(i)) { ajenas = N - i; break; }
  if (ajenas) {                                     // v4.13: las notas bajan; no se escribe encima
    sh.insertRowsAfter(fE + (N - ajenas) - 1, ajenas);
    sh.getRange(fE + (N - ajenas), 1, ajenas, sh.getMaxColumns()).clearFormat();
  }
  const crit = '$' + L(COL.PROYECTO) + '$' + ini + ':$' + L(COL.PROYECTO) + '$' + sep;
  const M = []; for (let i = 0; i < N; i++) M.push(new Array(ancho).fill(''));
  const [E, S, T, PE, PS, PG, DG, CG] = M;
  E[0] = ETQ_TOTAL_EXTERNA; S[0] = ETQ_TOTAL_ESPECIAL; T[0] = ETQ_TOTAL_GENERAL;
  PE[0] = ETQ_TOTAL_PLAN_EXT; PS[0] = ETQ_TOTAL_PLAN_ESP; PG[0] = ETQ_TOTAL_PLAN_GEN; DG[0] = ETQ_DIF_GEN; CG[0] = ETQ_CUMPL_GEN;
  E[COL.EXTERNA - c0] = '=SUMIF(' + crit + ',"OP*",' + L(COL.EXTERNA) + ini + ':' + L(COL.EXTERNA) + sep + ')';
  S[COL.ESPECIAL - c0] = '=SUMIF(' + crit + ',"OP*",' + L(COL.ESPECIAL) + ini + ':' + L(COL.ESPECIAL) + sep + ')';
  T[COL.REPORTE - c0] = '=' + L(COL.REPORTE) + (s + R.REAL) + '+' + L(COL.EXTERNA) + (s + R.REAL) + '+' + L(COL.ESPECIAL) + (s + R.REAL);
  const sumif = function (etq, X) { return '=SUMIF(' + crit + ',"' + etq + '",' + X + ini + ':' + X + sep + ')'; };
  for (let c = lay.primerDia; c <= lay.ultimoDia; c++) {
    const X = L(c), i = c - c0;
    E[i] = sumif(ETQ_EXTERNA, X); S[i] = sumif(ETQ_ESPECIAL, X);
    T[i] = '=' + X + (s + R.REAL) + '+' + X + fE + '+' + X + fS;
    PE[i] = sumif(ETQ_PLAN_EXTERNA, X); PS[i] = sumif(ETQ_PLAN_ESPECIAL, X);
    PG[i] = '=' + X + (s + R.PLAN) + '+' + X + fPE + '+' + X + fPS;
    DG[i] = '=' + X + fT + '-' + X + fPG;
    CG[i] = '=IF(' + X + fPG + '>0,' + X + fT + '/' + X + fPG + ',"")';
  }
  const DT = function (f) { return '=SUM(' + L(lay.primerDia) + f + ':' + L(lay.ultimoDia) + f + ')'; }, iT = lay.colTotal - c0;
  [[E, fE], [S, fS], [T, fT], [PE, fPE], [PS, fPS], [PG, fPG], [DG, fDG]].forEach(function (x) { x[0][iT] = DT(x[1]); });
  CG[iT] = '=IF(' + L(lay.colTotal) + fPG + '>0,' + L(lay.colTotal) + fT + '/' + L(lay.colTotal) + fPG + ',"")';
  const iE = lay.colEtiqueta - c0;
  E[iE] = 'Total Producción externa'; S[iE] = 'Total Fabricación especial'; T[iE] = 'Total general fabricado';
  PE[iE] = 'Total Planeación externa'; PS[iE] = 'Total Planeación especial'; PG[iE] = 'Total general planeado';
  DG[iE] = 'Fabricado − planeado'; CG[iE] = 'Fabricado / planeado';
  sh.getRange(fE, c0, N, ancho).setValues(M);
  sh.getRange(fE, COL.PROYECTO).setBackground(CONFIG.COLOR.externa);
  sh.getRange(fS, COL.PROYECTO).setBackground(CONFIG.COLOR.especial);
  sh.getRange(fPE, COL.PROYECTO).setBackground(CONFIG.COLOR.planExterna);
  sh.getRange(fPS, COL.PROYECTO).setBackground(CONFIG.COLOR.planEspecial);
  [fT, fPG, fDG, fCG].forEach(function (f) { sh.getRange(f, COL.PROYECTO).setBackground(CONFIG.COLOR.resumen); });
  sh.getRange(fE, COL.PROYECTO, N, 1).setFontWeight('bold');
  sh.getRange(fE, COL.PROYECTO, N, lay.colTotal - COL.PROYECTO + 1).setBorder(true, true, true, true, true, null);
  sh.getRange(fE, COL.REPORTE, N, lay.colTotal - COL.REPORTE + 1).setNumberFormat('#,##0;[Red]-#,##0').setHorizontalAlignment('center').setFontWeight('bold');
  sh.getRange(fCG, lay.primerDia, 1, lay.colTotal - lay.primerDia + 1).setNumberFormat('0.0%');
  sh.getRange(fE, lay.colEtiqueta, N, 1).setFontColor('#666666').setFontSize(9);
  // Indicadores generales: TOTAL GENERAL FABRICADO vs TOTAL GENERAL PLANEADO (v4.13)
  const dif = [], acum = [], desv = [];
  for (let d = 0; d < lay.dias; d++) {
    const c = lay.primerDia + d, X = L(c);
    dif.push('=' + X + fT + '-' + X + fPG);
    desv.push('=IFERROR(' + X + (s + R.DIF) + '/' + X + fPG + ',0)');
    acum.push(d === 0 ? '=' + X + fT : '=' + L(c - 1) + (s + R.ACUM) + '+' + X + fT);
  }
  sh.getRange(s + R.DIF, lay.primerDia, 1, lay.dias).setValues([dif]);
  sh.getRange(s + R.DESV, lay.primerDia, 1, lay.dias).setValues([desv]);
  sh.getRange(s + R.ACUM, lay.primerDia, 1, lay.dias).setValues([acum]);
  sh.getRange(s + R.DIF, COL.DESCRIPCION).setFormula('=' + L(COL.REPORTE) + fT + '-' + L(COL.PESO) + (s + R.REAL));
  lay.semanas.forEach(function (w) {
    const a = L(lay.primerDia + w.ini - 1), b = L(lay.primerDia + w.fin - 1);
    sh.getRange(s + R.RSEM, lay.primerDia + w.ini - 1).setFormula('=SUM(' + a + fT + ':' + b + fT + ')');
    sh.getRange(s + R.PSEM, lay.primerDia + w.ini - 1).setFormula('=SUM(' + a + fPG + ':' + b + fPG + ')');
  });
}

// ============================================================
//  v4.13 — PLANEACIÓN EXTERNA y PLANEACIÓN ESPECIAL (filas 5 y 7 del bloque de 8)
// ============================================================
/** La hoja ya tiene las filas de planeación (se mira el primer bloque). */
function tienePlaneaciones_(sh) {
  let sep; try { sep = filaResumen_(sh) - 1; } catch (e) { return true; }
  const n = sep - CONFIG.FILA_INICIO;
  if (n <= 0) return tieneColEspecial_(sh);
  const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, 1).getValues();
  for (let i = 0; i < v.length; i++) {
    if (!esOP_(v[i][0])) continue;
    let pe = false, ps = false;
    for (let k = 1; k <= 9 && i + k < v.length && !esOP_(v[i + k][0]); k++) {
      if (esEtq_(v[i + k][0], ETQ_PLAN_EXTERNA)) pe = true;
      if (esEtq_(v[i + k][0], ETQ_PLAN_ESPECIAL)) ps = true;
    }
    if (!pe || !ps) return false;
  }
  return true;
}

/**
 * Inserta, en el bloque que empieza en r, la fila `etq` justo debajo de la fila `etqPrev` (las dos buscadas por rótulo).
 * No hace nada si `etq` ya está en el bloque o si `etqPrev` no está. Las celdas de los días empiezan en 0.
 * Rápido (v4.13): la fila nueva queda DENTRO del bloque (siempre hay una fila debajo: ENTREGA), así Sheets alarga
 * solo la celda combinada de LÍNEA y copia el formato de la fila de arriba; solo se escriben valores y colores.
 * `lbl` (opcional): rótulos del bloque ya leídos.
 */
function insertarFilaDespues_(sh, lay, r, etqPrev, etq, color, rotulo, lbl) {
  const L = letra_, D1 = L(lay.primerDia), DN = L(lay.ultimoDia);
  if (!lbl) { const n0 = filasBloque_(sh, r); lbl = sh.getRange(r, COL.PROYECTO, n0, 1).getValues().map(function (x) { return x[0]; }); }
  if (lbl.some(function (x) { return esEtq_(x, etq); })) return false;
  let p = -1;
  for (let i = 1; i < lbl.length; i++) if (esEtq_(lbl[i], etqPrev)) { p = i; break; }
  if (p < 0) return false;
  const x = r + p + 1, ultima = p === lbl.length - 1;
  if (ultima) separarCombinadas_(sh.getRange(r, COL.LINEA, lbl.length, 1));   // fuera del bloque: LÍNEA se combina al final
  sh.insertRowsAfter(r + p, 1);
  const c0 = COL.PROYECTO, ancho = lay.colEtiqueta - c0 + 1;
  const fila = new Array(ancho).fill('');
  fila[0] = etq;
  for (let d = 0; d < lay.dias; d++) fila[lay.primerDia + d - c0] = 0;
  fila[lay.colTotal - c0] = '=SUM(' + D1 + x + ':' + DN + x + ')';
  fila[lay.colEtiqueta - c0] = rotulo;
  const bg = new Array(ancho).fill('#ffffff');
  bg[0] = color;
  lay.info.forEach(function (z, d) { if (!z.laborable) bg[lay.primerDia + d - c0] = CONFIG.COLOR.noHabil; });
  sh.getRange(x, c0, 1, ancho).setValues([fila]).setBackgrounds([bg]);
  lbl.splice(p + 1, 0, etq);
  if (ultima) {
    try {
      const lin = sh.getRange(r, COL.LINEA, lbl.length, 1);
      lin.merge().setHorizontalAlignment('center').setVerticalAlignment('middle').setFontSize(9);
    } catch (e) { Logger.log(etq + ': no se pudo combinar LINEA en ' + sh.getName() + ' fila ' + r + ': ' + e.message); }
  }
  return true;
}

/** Agrega PLANEACIÓN EXTERNA (debajo de PRODUCCIÓN EXTERNA) y PLANEACIÓN ESPECIAL (debajo de FABRICACIÓN ESPECIAL). */
function insertarFilasPlaneacion_(sh, lay, r) {
  const n0 = filasBloque_(sh, r), lbl = sh.getRange(r, COL.PROYECTO, n0, 1).getValues().map(function (x) { return x[0]; });
  let n = 0;
  if (insertarFilaDespues_(sh, lay, r, ETQ_EXTERNA, ETQ_PLAN_EXTERNA, CONFIG.COLOR.planExterna, 'Total Planeación externa', lbl)) n++;
  if (insertarFilaDespues_(sh, lay, r, ETQ_ESPECIAL, ETQ_PLAN_ESPECIAL, CONFIG.COLOR.planEspecial, 'Total Planeación especial', lbl)) n++;
  return n;
}

// v4.13: tiempo máximo de una migración (Apps Script corta a los 6 min). Al llegar, se termina la hoja en curso
// de forma ordenada (resumen y filtro) y el menú se vuelve a ejecutar para seguir donde quedó.
var _MIG_LIMITE = 0;
function tiempoAgotado_() { return _MIG_LIMITE > 0 && Date.now() > _MIG_LIMITE; }

/**
 * Menú (se puede repetir sin duplicar): deja todos los bloques de las hojas del mes en 8 filas (agrega también
 * PRODUCCIÓN EXTERNA / FABRICACIÓN ESPECIAL y sus columnas si faltaran) y escribe el resumen general.
 * No cambia ningún kg registrado. Copia oculta RESPALDO_PLANEACION · MES y el filtro vuelve como estaba.
 */
function agregarPlaneacionesExistentes() {
  const ss = SpreadsheetApp.getActive();
  let ui = null; try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { if (ui) ui.alert('Otra persona está trabajando en el archivo. Intenta de nuevo.'); return; }
  const detalle = [], errores = [], faltan = [];
  let total = 0;
  _MIG_LIMITE = Date.now() + 4.5 * 60 * 1000;     // v4.13: margen antes del corte de 6 min de Apps Script
  try {
    ss.getSheets().forEach(function (sh) {
      if (!RE_HOJA_MES.test(sh.getName())) return;
      try { filaResumen_(sh); } catch (e) { return; }
      if (tiempoAgotado_()) { if (!tienePlaneaciones_(sh)) faltan.push(sh.getName()); return; }
      try {
        const r = migrarHojaAdicionales_(sh);
        if (r.columnas || r.filas) detalle.push(sh.getName() + ': ' + (r.columnas ? r.columnas + ' columna/s + ' : '') + r.filas + ' fila/s' + (r.incompleta ? ' (faltan bloques)' : ''));
        if (r.incompleta) faltan.push(sh.getName());
        total += r.filas;
      } catch (e) { errores.push(sh.getName() + ': ' + e.message); }
    });
  } finally {
    _MIG_LIMITE = 0;
    lock.releaseLock();
  }
  const msg = (detalle.length ? '✅ PLANEACIÓN EXTERNA y ESPECIAL agregadas:\n   ' + detalle.join('\n   ') + '\n\nNo se cambió ningún kg registrado. Copia de cada hoja en las hojas ocultas "RESPALDO_PLANEACION · <MES>".'
                               : (faltan.length ? '' : '✅ Todas las hojas del mes ya tienen PLANEACIÓN EXTERNA y ESPECIAL.')) +
              (faltan.length ? '\n\n⏳ Se alcanzó el tiempo máximo de Google. Falta: ' + faltan.join(', ') +
                '.\n   Vuelve a ejecutar este mismo menú: sigue donde quedó, sin duplicar.' : '') +
              (errores.length ? '\n\n⚠ No se pudo en:\n   ' + errores.join('\n   ') : '');
  Logger.log(msg);
  if (ui) ui.alert(msg);
  return total;
}

/**
 * Menú (una vez; se puede repetir sin duplicar): agrega la columna FABRICACION ESPECIAL y la fila
 * FABRICACIÓN ESPECIAL a todos los bloques de las hojas del mes (y PRODUCCIÓN EXTERNA donde falte).
 * No cambia ningún kg registrado. Copia oculta de cada hoja y el filtro vuelve como estaba.
 */
function agregarFabricacionEspecialExistentes() {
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
        const r = migrarHojaAdicionales_(sh);
        if (r.columnas || r.filas) detalle.push(sh.getName() + ': ' + (r.columnas ? r.columnas + ' columna/s + ' : '') + r.filas + ' fila/s');
        total += r.filas;
      } catch (e) { errores.push(sh.getName() + ': ' + e.message); }
    });
  } finally {
    lock.releaseLock();
  }
  const msg = (detalle.length ? '✅ FABRICACIÓN ESPECIAL agregada:\n   ' + detalle.join('\n   ') + '\n\nNo se cambió ningún kg registrado. Copia de cada hoja en las hojas ocultas "RESPALDO_ESPECIAL · <MES>".'
                               : '✅ Todas las hojas del mes ya tienen FABRICACIÓN ESPECIAL.') +
              (errores.length ? '\n\n⚠ No se pudo en:\n   ' + errores.join('\n   ') : '');
  Logger.log(msg);
  if (ui) ui.alert(msg);
  return total;
}

/**
 * Una hoja del mes: respaldo oculto (una vez), quita el filtro, agrega las columnas PRODUCCION EXTERNA (si falta)
 * y FABRICACION ESPECIAL, las filas que falten en cada bloque, las fórmulas de la fila de la O.P y los totales,
 * y vuelve a poner el filtro. Devuelve {columnas, filas}.
 */
function migrarHojaAdicionales_(sh) {
  const ss = sh.getParent(), nomResp = 'RESPALDO_ESPECIAL · ' + sh.getName(), nomPlan = 'RESPALDO_PLANEACION · ' + sh.getName();
  if (!tieneColEspecial_(sh) && !ss.getSheetByName(nomResp)) { const c = sh.copyTo(ss).setName(nomResp); c.hideSheet(); }
  else if (!tienePlaneaciones_(sh) && !ss.getSheetByName(nomPlan)) { const c = sh.copyTo(ss).setName(nomPlan); c.hideSheet(); }   // v4.13
  const filtro = soltarFiltroMes_(sh);
  try {
    let columnas = 0;
    if (agregarColumnaExterna_(sh)) columnas++;
    if (agregarColumnaEspecial_(sh)) columnas++;
    const lay = layoutDeHoja_(sh), sep = filaResumen_(sh) - 1, n = sep - CONFIG.FILA_INICIO;
    let filas = 0, incompleta = false;
    if (n > 0) {
      const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, 1).getValues();
      for (let i = n - 1; i >= 0; i--) {          // de abajo hacia arriba: las filas de arriba no se corren
        if (!esOP_(v[i][0])) continue;
        if (tiempoAgotado_()) { incompleta = true; break; }   // v4.13: se sigue en la próxima ejecución
        const r = CONFIG.FILA_INICIO + i;
        let k = 0;
        if (insertarFilaExterna_(sh, lay, r)) k++;
        if (insertarFilaEspecial_(sh, lay, r)) k++;
        k += insertarFilasPlaneacion_(sh, lay, r);   // v4.13
        if (k) formulasFilaOP_(sh, lay, r);          // solo los bloques que cambiaron
        filas += k;
      }
    }
    escribirTotales_(sh, lay);
    return { columnas: columnas, filas: filas, incompleta: incompleta };
  } finally {
    filtro();
  }
}

/**
 * Quita el filtro de una hoja del mes y devuelve la función que lo vuelve a poner con los mismos criterios,
 * ampliado a las filas nuevas y (si se insertaron las columnas PRODUCCION EXTERNA / FABRICACION ESPECIAL dentro del
 * filtro) a esas columnas.
 */
function soltarFiltroMes_(sh) {
  const f = sh.getFilter();
  if (!f) return function () {};
  const r = f.getRange(), r0 = r.getRow(), c0 = r.getColumn(), nC = r.getNumColumns(), fin = r.getLastRow();
  const sepAntes = filaResumen_(sh) - 1, teniaCol = tieneColExterna_(sh), teniaEsp = tieneColEspecial_(sh), crit = {};
  for (let c = c0; c < c0 + nC; c++) { try { const k = f.getColumnFilterCriteria(c); if (k) crit[c] = k; } catch (e) {} }
  f.remove();
  return function () {
    try {
      if (sh.getFilter()) return;
      const delta = (filaResumen_(sh) - 1) - sepAntes;
      // v4.11/v4.12: columnas insertadas dentro del filtro (PRODUCCION EXTERNA en J, FABRICACION ESPECIAL después)
      const colNueva = !teniaCol && tieneColExterna_(sh) && COL.EXTERNA >= c0 && COL.EXTERNA <= c0 + nC;
      const espNueva = !teniaEsp && tieneColEspecial_(sh) && COL.ESPECIAL >= c0 && COL.ESPECIAL <= c0 + nC + (colNueva ? 1 : 0);
      const nCols = nC + (colNueva ? 1 : 0) + (espNueva ? 1 : 0);
      const finNuevo = fin + (fin >= sepAntes - 1 || delta ? delta : 0);
      let nf = null;
      [finNuevo, filaResumen_(sh) - 1].some(function (ff) {
        try { nf = sh.getRange(r0, c0, Math.max(2, ff - r0 + 1), nCols).createFilter(); return true; } catch (e) { return false; }
      });
      if (!nf) { Logger.log('No se pudo volver a poner el filtro de ' + sh.getName()); return; }
      Object.keys(crit).forEach(function (c) {
        let col = Number(c) + (colNueva && Number(c) >= COL.EXTERNA ? 1 : 0);
        if (espNueva && col >= COL.ESPECIAL) col++;
        try { nf.setColumnFilterCriteria(col, crit[c]); } catch (e) {}
      });
    } catch (e) { Logger.log('No se pudo volver a poner el filtro de ' + sh.getName() + ': ' + e.message); }
  };
}

// ============================================================
//  v3 — CRONOGRAMA (lo que envía comercial)
// ============================================================
function _n3(v) {
  return String(v == null ? '' : v).split('\n')[0]
    .normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/\s+/g, '').trim();
}

/** Columnas del Cronograma por nombre de encabezado (fila 5). */
function columnasCrono_(sh) {
  const enc = sh.getRange(CONFIG.FILA_ENC_CRONO, 1, 1, Math.min(sh.getLastColumn(), 60)).getValues()[0];
  const m = {};
  enc.forEach(function (v, i) { const k = _n3(v); if (k && m[k] === undefined) m[k] = i + 1; });
  const col = function (nombre, defecto) { const c = m[_n3(nombre)]; return c || defecto; };
  return {
    OP: col('OP', 2), NOMBRE: col('NOMBRE_OP', 3), CLIENTE: col('CLIENTE', 4), COMERCIAL: col('COMERCIAL', 5),
    SUB: col('NOMBRE_SUBESTRUCTURA', 11), KG: col('PESO_KG_SUBESTRUCTURA', 12), TAREA: col('DESCRIPCION_TAREAS', 14),
    ESTADO: col('ESTADO', 16), KG_AV: col('KG_AVANCE_ACUMULADO', 19),
    F_INI_REAL: col('FECHA_INICIO_TAREA_REAL', 21), DUR_REAL: col('DURACION_DIAS_TAREAS_REAL', 22),
    SEDE: col('Sede', 13)   // v4.5: planta de cada subestructura
  };
}

/**
 * Lee el Cronograma: { ops: { '4027': { nombre, cliente, comercial,
 *   subs: [ { n, nombre, kg, filaKg } ] } }, sh, C }
 */
function leerCronograma_(ss) {
  const sh = ss.getSheetByName(CONFIG.HOJA_CRONO);
  const res = { ops: {}, sh: sh, C: null };
  if (!sh) return res;
  const C = columnasCrono_(sh); res.C = C;
  const last = sh.getLastRow();
  if (last < CONFIG.FILA_INI_CRONO) return res;
  const ancho = Math.max(C.OP, C.NOMBRE, C.CLIENTE, C.COMERCIAL, C.SUB, C.KG, C.TAREA, C.SEDE);
  const v = sh.getRange(CONFIG.FILA_INI_CRONO, 1, last - CONFIG.FILA_INI_CRONO + 1, ancho).getValues();
  let op = null, sub = null;
  const tareaKg = _n3(CONFIG.TAREA_KG);
  const tareaEnt = _n3(CONFIG.TAREA_ENTREGA);   // v4.4
  for (let i = 0; i < v.length; i++) {
    const fila = CONFIG.FILA_INI_CRONO + i, r = v[i];
    const opTxt = String(r[C.OP - 1]).trim().replace(/\.0$/, '');
    if (opTxt) {
      op = res.ops[opTxt] = { op: opTxt, nombre: String(r[C.NOMBRE - 1]).trim(),
        cliente: String(r[C.CLIENTE - 1]).trim(), comercial: String(r[C.COMERCIAL - 1]).trim(), subs: [] };
      sub = null;
    }
    if (!op) continue;
    if (String(r[C.SUB - 1]).trim() !== '' || (opTxt && !sub)) {
      sub = { n: op.subs.length + 1, nombre: String(r[C.SUB - 1]).trim() || ('Sub ' + (op.subs.length + 1)),
              kg: Number(r[C.KG - 1]) || 0, filaKg: null, filaEnt: null,
              fila: fila, sede: String(r[C.SEDE - 1]).trim() };       // v4.5
      sub.otraPlanta = esDeOtraPlanta_(sub.sede);                       // v4.5
      op.subs.push(sub);
    }
    if (sub && _n3(r[C.TAREA - 1]) === tareaKg) sub.filaKg = fila;
    if (sub && _n3(r[C.TAREA - 1]) === tareaEnt) sub.filaEnt = fila;   // v4.4
  }
  // v4.4: O.P sin migrar (sin "Kg Fabricados"): los kg fabricados siguen yendo a
  // su "Entrega en negro" como en v4.3, y no reciben kg entregados.
  Object.keys(res.ops).forEach(function (k) {
    res.ops[k].subs.forEach(function (s) {
      if (!s.filaKg && s.filaEnt) { s.filaKg = s.filaEnt; s.filaEnt = null; s.antigua = true; }
    });
  });
  return res;
}

function subsElegidas_(opC, subTxt) {
  const t = String(subTxt || '').trim();
  if (!t || /^todas?$/i.test(t)) return opC.subs.slice();
  const m = t.match(/_(\d+)/);
  if (m) return opC.subs.filter(function (s) { return s.n === Number(m[1]); });
  return opC.subs.filter(function (s) { return _n3(s.nombre) === _n3(t); });
}

// ============================================================
//  v3 — FORMULARIO: OP de comercial en lista + autollenado
// ============================================================
function actualizarListasFormulario(silencioso) {
  const ss = SpreadsheetApp.getActive();
  const crono = leerCronograma_(ss);
  const form = leerFormulario_(ss), sh = hojaFormulario_(ss);
  const ops = Object.keys(crono.ops).filter(function (k) { return subsPropias_(crono.ops[k]).length; });   // v4.5
  if (form.celdas.op && ops.length) {
    sh.getRange(form.celdas.op.fila, form.celdas.op.col).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(ops.slice(0, 500), true).setAllowInvalid(true).build());
  }
  listaSubs_(sh, form, crono.ops[form.op]);
  if (silencioso !== true) {
    SpreadsheetApp.getUi().alert(ops.length
      ? '✅ Lista actualizada: ' + ops.length + ' OP enviadas por comercial.'
      : '⚠ No hay OP en la hoja "' + CONFIG.HOJA_CRONO + '". Usa "🔗 Preparar Cronograma" o pide a comercial que envíe la OP.');
  }
}

function listaSubs_(sh, form, opC) {
  if (!form.celdas.sub) return;
  const celda = sh.getRange(form.celdas.sub.fila, form.celdas.sub.col);
  const items = ['Todas'].concat(opC ? subsPropias_(opC).map(function (s) { return opC.op + '_' + s.n + ' · ' + s.nombre; }) : []);   // v4.5
  celda.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(items, true).setAllowInvalid(true).build());
}

/** Al escoger la OP en el formulario, se llenan solos los datos que mandó comercial. */
function onEdit(e) {
  try {
    if (!e || !e.range || e.range.getSheet().getName() !== CONFIG.HOJA_FORMULARIO) return;
    const ss = e.source, form = leerFormulario_(ss), c = form.celdas.op;
    if (!c || e.range.getRow() !== c.fila || e.range.getColumn() !== c.col) return;
    const sh = e.range.getSheet(), opC = leerCronograma_(ss).ops[form.op];
    listaSubs_(sh, form, opC);
    if (!opC) { ss.toast('La OP ' + form.op + ' no está en el Cronograma (no la ha enviado comercial).', '⚠ Producción', 6); return; }
    if (!subsPropias_(opC).length) { ss.toast('La OP ' + form.op + ' es de la planta ' + opC.subs[0].sede + '.', '⚠ Producción', 6); return; }   // v4.5
    const propias = subsPropias_(opC);   // v4.5
    const poner = function (k, v) { const x = form.celdas[k]; if (x) { try { sh.getRange(x.fila, x.col).setValue(v); } catch (_) {} } };
    poner('nombre', opC.nombre);
    poner('cliente', opC.cliente);
    poner('comercial', opC.comercial);
    poner('descripcion', opC.nombre);
    poner('peso', propias.reduce(function (a, s) { return a + s.kg; }, 0));   // v4.5: solo las de esta planta
    poner('sub', 'Todas');
    ss.toast('Datos de la OP ' + form.op + ' cargados (' + propias.length + ' subestructura/s).', '✅ Producción', 4);
  } catch (err) { /* nunca bloquear la edición */ }
}

// ============================================================
//  v3 — SINCRONIZAR KILOS DIARIOS → CRONOGRAMA
// ============================================================
/** Lee todas las hojas "MES AÑO": { 'op|n': {real, plan, ini, fin, diasHab} } y bloques de OP completa. */
function leerDiario_(ss) {
  const agg = {};
  ss.getSheets().forEach(function (sh) {
    const m = sh.getName().match(/^([A-Z]+) (\d{4})$/);
    if (!m || MESES.indexOf(m[1]) < 0) return;
    let lay, sep;
    try { lay = layoutDeHoja_(sh); sep = filaResumen_(sh) - 1; } catch (e) { return; }
    const n = sep - CONFIG.FILA_INICIO;
    if (n <= 0) return;
    const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, lay.ultimoDia - COL.PROYECTO + 1).getValues();
    const d0 = lay.primerDia - COL.PROYECTO;
    for (let i = 0; i < v.length; i++) {
      const t = String(v[i][0]).match(/^\s*OP\.?\s*([^\s·]+)/i);
      if (!t) continue;
      const tok = t[1], mm = tok.match(/^(.+)_(\d+)$/);
      const key = mm ? mm[1] + '|' + Number(mm[2]) : tok + '|*';
      const a = agg[key] || (agg[key] = { real: 0, plan: 0, ini: null, fin: null, dias: {}, ent: 0, entIni: null, entFin: null, planDias: {}, emitMeses: {},
                                           ext: 0, extIni: null, extFin: null, esp: 0, espIni: null, espFin: null, planExt: 0, planEsp: 0 });   // v4.9 planDias · v4.10 emitMeses · v4.11 ext · v4.12 esp · v4.13 planExt/planEsp
      const mesK = lay.anio * 12 + lay.mes, em = a.emitMeses[mesK] || (a.emitMeses[mesK] = { h: 0, rep: 0, tiene: false });   // v4.10
      const hEmit = v[i][COL.EMITIDOS - COL.PROYECTO];
      if (hEmit !== '' && hEmit !== null && !isNaN(Number(hEmit))) { em.h += Number(hEmit); em.tiene = true; }
      for (let d = 0; d < lay.dias; d++) {
        const real = Number(v[i][d0 + d]) || 0;
        const plan = (i + 1 < v.length) ? (Number(v[i + 1][d0 + d]) || 0) : 0;
        a.plan += plan;
        if (plan > 0) {                                  // v4.9: planeado por día (trazabilidad)
          const kd = lay.anio + '-' + ('0' + (lay.mes + 1)).slice(-2) + '-' + ('0' + (d + 1)).slice(-2);
          a.planDias[kd] = (a.planDias[kd] || 0) + plan;
        }
        if (real > 0) {
          a.real += real;
          em.rep += real;                                // v4.10: reportado en el mes (para el arrastre de emitidos)
          const f = new Date(lay.anio, lay.mes, d + 1);
          if (!a.ini || f < a.ini) a.ini = f;
          if (!a.fin || f > a.fin) a.fin = f;
        }
      }
      // v4.4: kg ENTREGADOS en negro · v4.11: kg de PRODUCCIÓN EXTERNA. Se buscan en todo el bloque
      // (hasta la siguiente O.P), así sirve con 4 o 5 filas.
      for (let k = 1; k <= 10 && i + k < v.length; k++) {
        const et = v[i + k][0];
        if (esOP_(et)) break;
        const esEnt = String(et).trim().toUpperCase() === ETQ_ENTREGA, esExt = esEtq_(et, ETQ_EXTERNA), esEsp = esEtq_(et, ETQ_ESPECIAL);
        const esPE = esEtq_(et, ETQ_PLAN_EXTERNA), esPS = esEtq_(et, ETQ_PLAN_ESPECIAL);   // v4.13
        if (esPE || esPS) {                              // lo planeado: solo planeación (fechas previstas y KG_PLANEADOS)
          for (let d = 0; d < lay.dias; d++) {
            const kgP = Number(v[i + k][d0 + d]) || 0;
            if (!kgP) continue;
            if (esPE) a.planExt += kgP; else a.planEsp += kgP;
            if (kgP > 0) {
              const kd = lay.anio + '-' + ('0' + (lay.mes + 1)).slice(-2) + '-' + ('0' + (d + 1)).slice(-2);
              a.planDias[kd] = (a.planDias[kd] || 0) + kgP;
            }
          }
          continue;
        }
        if (!esEnt && !esExt && !esEsp) continue;
        for (let d = 0; d < lay.dias; d++) {
          const kg = Number(v[i + k][d0 + d]) || 0;
          if (kg <= 0) continue;
          const f = new Date(lay.anio, lay.mes, d + 1);
          if (esEnt) {
            a.ent += kg;
            if (!a.entIni || f < a.entIni) a.entIni = f;
            if (!a.entFin || f > a.entFin) a.entFin = f;
          } else if (esExt) {
            a.ext += kg;
            em.rep += kg;                                // v4.11: lo fabricado afuera también descuenta lo emitido
            if (!a.extIni || f < a.extIni) a.extIni = f;
            if (!a.extFin || f > a.extFin) a.extFin = f;
          } else {
            a.esp += kg;                                 // v4.12: fabricación especial (igual que externa)
            em.rep += kg;
            if (!a.espIni || f < a.espIni) a.espIni = f;
            if (!a.espFin || f > a.espFin) a.espFin = f;
          }
        }
      }
    }
  });
  Object.keys(agg).forEach(function (k) { agg[k].emit = emitidoTotal_(agg[k].emitMeses); });   // v4.10
  return agg;
}

/**
 * v4.10 · KG EMITIDOS A FABRICACION sin duplicar entre meses. Cada hoja mensual trae en H lo emitido pendiente
 * (lo que quedó emitido sin fabricar el mes anterior + lo emitido nuevo). Total = primer mes + Σ (H del mes − arrastre),
 * arrastre = H del mes anterior − lo reportado ese mes. Si H está vacía en un mes, ese mes no cambia el total.
 * Devuelve null si ningún mes tiene H.
 */
function emitidoTotal_(meses) {
  const ks = Object.keys(meses || {}).map(Number).sort(function (a, b) { return a - b; });
  let total = null, arrastre = 0;
  ks.forEach(function (k) {
    const m = meses[k];
    if (!m.tiene) { arrastre = Math.max(0, arrastre - m.rep); return; }
    total = (total || 0) + m.h - arrastre;
    arrastre = Math.max(0, m.h - m.rep);
  });
  return total === null ? null : Math.max(0, total);
}

/** Días hábiles lun–vie sin festivos entre dos fechas (igual que WORKDAY.INTL(...,1,...)). */
function diasHabiles_(ini, fin) {
  if (!ini || !fin) return 0;
  let n = 0, fest = {}, anio = -1;
  for (let d = new Date(ini.getTime()); d <= fin; d.setDate(d.getDate() + 1)) {
    if (d.getFullYear() !== anio) { anio = d.getFullYear(); fest = festivosColombia_(anio); }
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5 && !fest[d.getMonth() + '-' + d.getDate()]) n++;
  }
  return n;
}

function sincronizarDiarioACronograma() {
  const ss = SpreadsheetApp.getActive();
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) return;
  let ui = null; try { ui = SpreadsheetApp.getUi(); } catch (e) {}
  try {
    const crono = leerCronograma_(ss);
    if (!crono.sh) { if (ui) ui.alert('⚠ No existe la hoja "' + CONFIG.HOJA_CRONO + '". Usa "🔗 Preparar Cronograma".'); return; }
    const C = crono.C, sh = crono.sh, diario = leerDiario_(ss);
    let actualizadas = 0, terminadas = 0;
    let actualizadasEnt = 0, terminadasEnt = 0;      // v4.4: tarea "Entrega en negro"
    const sinFila = [], sinFilaEnt = [];
    let extTotal = 0, espTotal = 0;                  // v4.11/v4.12: kg externos y especiales incluidos en "Kg Fabricados"
    const filasTraz = [], plantaTraz = trazPlanta_(plantaArchivo_());   // v4.9: trazabilidad Producción → Galvanizado → Logística

    Object.keys(crono.ops).forEach(function (op) {
      const o = crono.ops[op];
      const kgTot = o.subs.reduce(function (a, s) { return a + s.kg; }, 0);
      const comp = diario[op + '|*'];                  // reportes de OP completa (sin _n)
      o.subs.forEach(function (s) {
        if (s.otraPlanta) return;                      // v4.5: la sincroniza el archivo de su planta
        const a = diario[op + '|' + s.n];
        let real = a ? a.real + a.ext + a.esp : 0, ini = a ? a.ini : null, fin = a ? a.fin : null;   // v4.11/v4.12: interna + externa + especial
        if (a) [a.extIni, a.espIni].forEach(function (x) { if (x && (!ini || x < ini)) ini = x; });
        if (a) [a.extFin, a.espFin].forEach(function (x) { if (x && (!fin || x > fin)) fin = x; });
        extTotal += a ? a.ext : 0; espTotal += a ? a.esp : 0;
        let ent = a ? a.ent : 0, entIni = a ? a.entIni : null, entFin = a ? a.entFin : null;   // v4.4
        if (comp && (comp.real + comp.ext + comp.esp) > 0) {   // se reparte según el KG de cada subestructura (v4.11/v4.12)
          const parte = kgTot > 0 ? s.kg / kgTot : 1 / o.subs.length;
          real += (comp.real + comp.ext + comp.esp) * parte;
          extTotal += comp.ext * parte; espTotal += comp.esp * parte;
          [comp.ini, comp.extIni, comp.espIni].forEach(function (x) { if (x && (!ini || x < ini)) ini = x; });
          [comp.fin, comp.extFin, comp.espFin].forEach(function (x) { if (x && (!fin || x > fin)) fin = x; });
        }
        if (comp && comp.ent > 0) {                    // v4.4: igual para lo entregado en negro
          const parteE = kgTot > 0 ? s.kg / kgTot : 1 / o.subs.length;
          ent += comp.ent * parteE;
          if (comp.entIni && (!entIni || comp.entIni < entIni)) entIni = comp.entIni;
          if (comp.entFin && (!entFin || comp.entFin > entFin)) entFin = comp.entFin;
        }
        // v4.9: planeado por día de la subestructura (incluye su parte de los bloques de O.P completa)
        const planDias = {};
        if (a && a.planDias) Object.keys(a.planDias).forEach(function (k) { planDias[k] = (planDias[k] || 0) + a.planDias[k]; });
        if (comp && comp.planDias) {
          const parteP = kgTot > 0 ? s.kg / kgTot : 1 / o.subs.length;
          Object.keys(comp.planDias).forEach(function (k) { planDias[k] = (planDias[k] || 0) + comp.planDias[k] * parteP; });
        }
        // v4.10: kg emitidos a fabricación de la subestructura (+ su parte de los bloques de O.P completa)
        let emit = (a && a.emit !== null && a.emit !== undefined) ? a.emit : null;
        if (comp && comp.emit !== null && comp.emit !== undefined) emit = (emit || 0) + comp.emit * (kgTot > 0 ? s.kg / kgTot : 1 / o.subs.length);
        filasTraz.push({ op: op, n: s.n, sub: s.nombre, planta: plantaTraz || trazPlanta_(s.sede), peso: s.kg, planDias: planDias,
                         ent: ent, entIni: entIni, entFin: entFin, real: real, emit: emit });
        if (ini && ini.getFullYear() < 2000) ini = null;   // v4.1: fecha < 2000 = vacía
        if (entIni && entIni.getFullYear() < 2000) entIni = null;   // v4.4
        // v4.4: la misma lógica de siempre, para "Kg Fabricados" y para "Entrega en negro"
        const res = sincronizarTarea_(sh, C, s.filaKg, s.kg, real, ini, fin);
        if (res === 'sinFila') sinFila.push(op + '_' + s.n);
        else if (res) { if (res.cambio) actualizadas++; if (res.terminada) terminadas++; }
        if (s.filaEnt) {
          const resE = sincronizarTarea_(sh, C, s.filaEnt, s.kg, ent, entIni, entFin);
          if (resE && resE !== 'sinFila') { if (resE.cambio) actualizadasEnt++; if (resE.terminada) terminadasEnt++; }
        } else if (ent > 0) sinFilaEnt.push(op + '_' + s.n);
      });
    });

    const msg = '🔄 Sincronización: ' + actualizadas + ' subestructura/s actualizadas en "' + CONFIG.TAREA_KG + '"' +
      (terminadas ? ' (' + terminadas + ' terminadas)' : '') +
      ' · ' + actualizadasEnt + ' en "' + CONFIG.TAREA_ENTREGA + '"' +
      (terminadasEnt ? ' (' + terminadasEnt + ' terminadas)' : '') +
      (extTotal > 0 ? '\n🏭 "' + CONFIG.TAREA_KG + '" incluye ' + Math.round(extTotal).toLocaleString('es-CO') + ' kg de producción externa' : '') +   // v4.11
      (espTotal > 0 ? '\n🟪 "' + CONFIG.TAREA_KG + '" incluye ' + Math.round(espTotal).toLocaleString('es-CO') + ' kg de fabricación especial' : '') +   // v4.12
      (sinFila.length ? '\n⚠ Sin tarea "' + CONFIG.TAREA_KG + '": ' + sinFila.join(', ') : '') +
      (sinFilaEnt.length ? '\n⚠ Tienen kg entregados pero no la tarea "' + CONFIG.TAREA_ENTREGA + '" (O.P sin migrar): ' + sinFilaEnt.join(', ') : '');
    // v4.9: trazabilidad → Galvanizado y Logística (nunca detiene la sincronización)
    let msgTraz = '';
    if (plantaTraz) {
      try { const t = trazDesdeProduccion_(plantaTraz, filasTraz); msgTraz = '\n🔗 Trazabilidad: ' + t.filas + ' subestructuras enviadas · ' + t.log; }
      catch (e) { msgTraz = '\n⚠ Trazabilidad: ' + e.message; }
    } else msgTraz = '\n⚠ Trazabilidad: configura la planta de este archivo (🏭 Planta de este archivo…).';
    Logger.log(msg + msgTraz);
    if (ui) ss.toast(msg + msgTraz, '✅ Producción', 8);
  } finally {
    lock.releaseLock();
  }
}

/**
 * v4.4 — Lleva los kg de UNA tarea del Cronograma (antes era el cuerpo del ciclo,
 * sin cambios en la lógica). Devuelve null (no hay kg), 'sinFila' o {cambio, terminada}.
 */
function sincronizarTarea_(sh, C, filaTarea, kgSub, real, ini, fin) {
        if (real <= 0) return null;                    // sin reportes: no se toca nada
        if (!filaTarea) return 'sinFila';
        const s = { kg: kgSub };
        const r = filaTarea;
        real = Math.round(real * 100) / 100;
        // v4 — se respeta lo que Producción digitó a mano (comportamiento original):
        //   la sincronización solo SUBE valores, nunca los baja ni los borra.
        const vals = sh.getRange(r, 1, 1, Math.max(C.KG_AV, C.F_INI_REAL, C.DUR_REAL, C.ESTADO)).getValues()[0];
        const kgActual = Number(vals[C.KG_AV - 1]) || 0;
        const iniActual = vals[C.F_INI_REAL - 1] instanceof Date && vals[C.F_INI_REAL - 1].getFullYear() >= 2000 ? vals[C.F_INI_REAL - 1] : null; // v4.1
        const durActual = Number(vals[C.DUR_REAL - 1]) || 0;
        const actual = String(vals[C.ESTADO - 1]).trim();
        if (actual === 'No aplica') return null;   // v4.3: la marcó Comercial, no se sincroniza
        let cambio = false;
        if (real > kgActual) { sh.getRange(r, C.KG_AV).setValue(real); cambio = true; }
        const kgFinal = Math.max(real, kgActual);
        const lineaBase = actual === 'Terminado' && !!iniActual;   // v4.2: Terminado con fecha real válida = línea base
        const usaIniDiario = !lineaBase && !!(ini && (!iniActual || ini < iniActual));
        if (usaIniDiario) { sh.getRange(r, C.F_INI_REAL).setValue(ini).setNumberFormat('dd/mm/yyyy'); cambio = true; }
        // La duración solo se calcula con el reporte diario cuando el inicio también sale
        // de él (o no hay duración digitada); si Producción ya tenía fechas propias, se respetan.
        if (!lineaBase && (usaIniDiario || durActual <= 0)) {   // v4.2
          const dur = Math.max(1, diasHabiles_(usaIniDiario ? ini : iniActual, fin));
          if (dur !== durActual) { sh.getRange(r, C.DUR_REAL).setValue(dur); cambio = true; }
        }
        // v4.7 — Estado por kg (igual que las demás áreas): sin kg = Abierto · kg parciales = En Proceso ·
        // kg completos = Terminado. Solo avanza: nunca se baja un "Terminado" y "Reproceso" se respeta.
        let nuevo = actual;
        if (s.kg > 0 && kgFinal >= s.kg) nuevo = 'Terminado';
        else if (kgFinal > 0 && (actual === '' || actual === 'Abierto' || actual === 'En pausa')) nuevo = 'En Proceso';
        else if (kgFinal <= 0 && actual === '') nuevo = 'Abierto';
        if (nuevo !== actual) { sh.getRange(r, C.ESTADO).setValue(nuevo); cambio = true; }
        return { cambio: cambio, terminada: nuevo === 'Terminado' };
}

/** Crea (una sola vez) el disparador que sincroniza cada hora. */
function activarSincronizacionAutomatica() {
  const ya = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sincronizarDiarioACronograma'; });
  if (!ya) ScriptApp.newTrigger('sincronizarDiarioACronograma').timeBased().everyHours(1).create();
  SpreadsheetApp.getUi().alert(ya ? '✅ La sincronización automática ya estaba activa.'
    : '✅ Listo: los kilos diarios pasan solos al Cronograma cada hora.');
}

// ============================================================
//  v3 — PREPARAR CRONOGRAMA (una sola vez)
// ============================================================
function prepararCronograma() {
  const ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  if (ss.getSheetByName(CONFIG.HOJA_CRONO)) { ui.alert('✅ Ya existe la hoja "' + CONFIG.HOJA_CRONO + '".'); return; }
  const r = ui.alert('🔗 Preparar Cronograma',
    'Se copiarán a este archivo las hojas "DIAS_FESTIVOS", "Assignees and Status" y "Cronograma" de ' +
    'PLANTILLA_LOOKER_PRODUCCION, con las OP que ya tiene.\n\n¿Continuar?', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  const src = SpreadsheetApp.openById(CONFIG.ID_PLANTILLA_PRODUCCION);
  const copiadas = [];
  ['DIAS_FESTIVOS', 'Assignees and Status', CONFIG.HOJA_CRONO].forEach(function (n) {
    if (ss.getSheetByName(n)) return;
    const h = src.getSheetByName(n);
    if (!h) return;
    h.copyTo(ss).setName(n);
    copiadas.push(n);
  });
  const c = ss.getSheetByName(CONFIG.HOJA_CRONO);
  if (c) { ss.setActiveSheet(c); ss.moveActiveSheet(1); }
  actualizarListasFormulario(true);
  ui.alert('✅ Hojas copiadas: ' + copiadas.join(', ') + '\n\n' +
    'Siguiente paso: en la macro de COMERCIAL cambia el ID de "Produccion" por el ID de este archivo, ' +
    'y en la MAESTRA cambia la importación de PRODUCCION a este archivo.');
}

// ============================================================
//  v3 — BORRAR DE LOS MESES LAS OP QUE NO VIENEN DE COMERCIAL
// ============================================================
function limpiarOPsSinComercial() {
  const ss = SpreadsheetApp.getActive(), ui = SpreadsheetApp.getUi();
  const ops = leerCronograma_(ss).ops;
  if (!Object.keys(ops).length) { ui.alert('⚠ El Cronograma está vacío: no se borra nada (prepara el Cronograma primero).'); return; }
  const borrar = [];
  ss.getSheets().forEach(function (sh) {
    const m = sh.getName().match(/^([A-Z]+) (\d{4})$/);
    if (!m || MESES.indexOf(m[1]) < 0) return;
    let sep; try { sep = filaResumen_(sh) - 1; } catch (e) { return; }
    const n = sep - CONFIG.FILA_INICIO;
    if (n <= 0) return;
    const v = sh.getRange(CONFIG.FILA_INICIO, COL.PROYECTO, n, 1).getValues();
    for (let i = 0; i < v.length; i++) {
      const t = String(v[i][0]).match(/^\s*OP\.?\s*([^\s·]+)/i);
      if (!t) continue;
      const op = t[1].replace(/_\d+$/, '');
      let nFilas = 1;   // v4.13: el bloque completo (OP + todas sus filas, hasta la siguiente O.P)
      while (i + nFilas < v.length && !esOP_(v[i + nFilas][0]) && String(v[i + nFilas][0]).trim() !== '') nFilas++;
      if (!ops[op]) borrar.push({ sh: sh, fila: CONFIG.FILA_INICIO + i, n: nFilas, txt: sh.getName() + ': ' + String(v[i][0]).trim() });
    }
  });
  if (!borrar.length) { ui.alert('✅ Todas las OP de los meses vienen de comercial.'); return; }
  const r = ui.alert('🧹 Borrar OP que no vienen de comercial',
    'Se borrarán estos bloques completos (OP y todas sus filas) con sus kilos:\n\n' +
    borrar.map(function (b) { return '• ' + b.txt; }).join('\n') + '\n\n¿Borrar?', ui.ButtonSet.YES_NO);
  if (r !== ui.Button.YES) return;
  borrar.sort(function (a, b) { return b.fila - a.fila; }).forEach(function (b) { b.sh.deleteRows(b.fila, b.n); });   // v4.13: bloque completo
  const hojas = {};
  borrar.forEach(function (b) { hojas[b.sh.getName()] = b.sh; });
  Object.keys(hojas).forEach(function (k) { try { escribirTotales_(hojas[k], layoutDeHoja_(hojas[k])); } catch (e) {} });
  ui.alert('✅ Borrados ' + borrar.length + ' bloque/s.');
}

// ============================================================
//  v4.5 — DOS PLANTAS: cada archivo trabaja solo su planta
// ============================================================
var _PLANTA_MEMO = null;

/** Planta de este archivo: 'BOGOTÁ', 'BARRANQUILLA' o '' (sin configurar = como v4.4). */
function plantaArchivo_() {
  if (_PLANTA_MEMO !== null) return _PLANTA_MEMO;
  let p = '';
  try { p = PropertiesService.getDocumentProperties().getProperty('PLANTA') || ''; } catch (e) {}
  if (!p) {
    let nombre = '';
    try { nombre = _n3(SpreadsheetApp.getActive().getName()); } catch (e) {}
    if (nombre.indexOf('BARRANQUILLA') !== -1) p = 'BARRANQUILLA';
    else if (nombre.indexOf('BOGOTA') !== -1) p = 'BOGOTÁ';
  }
  _PLANTA_MEMO = p;
  return p;
}

/** true si la sede (de una subestructura) es la OTRA planta. MIXTO o vacío = se trabaja aquí. */
function esDeOtraPlanta_(sede) {
  const p = plantaArchivo_();
  if (!p) return false;
  const s = _n3(sede);
  return (s === 'BOGOTA' || s === 'BARRANQUILLA') && s !== _n3(p);
}

function subsPropias_(opC) { return opC ? opC.subs.filter(function (s) { return !s.otraPlanta; }) : []; }

function tituloPlanta_() {
  const p = plantaArchivo_();
  return p ? 'PRODUCCION ' + p.normalize('NFD').replace(/[̀-ͯ]/g, '') : CONFIG.TITULO;
}

/** Menú: indica (una vez) la planta de este archivo. */
function configurarPlanta() {
  const ui = SpreadsheetApp.getUi();
  const actual = plantaArchivo_();
  const r = ui.prompt('🏭 Planta de este archivo',
    'Planta actual: ' + (actual || '(sin configurar: trabaja todas las O.P)') +
    '\n\nEscribe BOGOTA o BARRANQUILLA:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const v = _n3(r.getResponseText());
  const p = v === 'BOGOTA' ? 'BOGOTÁ' : (v === 'BARRANQUILLA' ? 'BARRANQUILLA' : '');
  if (!p) { ui.alert('❌ Escribe BOGOTA o BARRANQUILLA.'); return; }
  PropertiesService.getDocumentProperties().setProperty('PLANTA', p);
  _PLANTA_MEMO = p;
  try { actualizarListasFormulario(true); } catch (e) {}
  ui.alert('✅ Este archivo quedó como planta ' + p + '.\n\nSi todavía tiene O.P de la otra planta, usa "✂️ Separar por planta".');
}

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

// ============================================================
//  v4.6 — PRIORIDAD Y ORDEN DE LAS O.P EN LA HOJA DEL MES
// ============================================================
const PROP_PRIORIDAD = 'PRIORIDAD_OP';
const COLOR_PRIORIDAD = '#ffd966';
const COLOR_LOTE = '#9fc5e8';   // azul: distinto del naranja de LINEA
/** Color de la celda Línea/Lote: LOTE azul; LINEA y cualquier otro texto, el naranja de siempre. */
function colorLinea_(txt) { return grupoLinea_(txt) === 1 ? COLOR_LOTE : CONFIG.COLOR.linea; }
const RE_HOJA_MES = new RegExp('^(' + MESES.join('|') + ') \\d{4}$');

// v4.8 — PRIORIDAD POR HOJA MENSUAL: la clave es "<HOJA DEL MES>|<O.P>" (p. ej. "ENERO 2026|4113_1").
//  Antes la clave era solo la O.P, y al cambiarla en un mes cambiaba en todos. Las prioridades
//  antiguas (sin "|") se copian una sola vez a cada hoja del mes donde está la O.P, para que nada
//  cambie a la vista; antes se guarda una copia en la propiedad PRIORIDAD_OP_RESPALDO_v47.
const SEP_PRI = '|';
function leerPrioridades_() {
  const props = PropertiesService.getDocumentProperties();
  let pri = {};
  try { pri = JSON.parse(props.getProperty(PROP_PRIORIDAD) || '{}'); } catch (e) { return {}; }
  const viejas = Object.keys(pri).filter(function (k) { return k.indexOf(SEP_PRI) < 0; });
  if (!viejas.length) return pri;
  if (!props.getProperty(PROP_PRIORIDAD + '_RESPALDO_v47')) props.setProperty(PROP_PRIORIDAD + '_RESPALDO_v47', JSON.stringify(pri));
  SpreadsheetApp.getActive().getSheets().forEach(function (h) {
    if (!RE_HOJA_MES.test(h.getName())) return;
    bloquesMes_(h).forEach(function (b) {
      const k = h.getName() + SEP_PRI + b.token;
      if (viejas.indexOf(b.token) >= 0 && !(k in pri)) pri[k] = pri[b.token];
    });
  });
  viejas.forEach(function (k) { delete pri[k]; });
  guardarPrioridades_(pri);
  return pri;
}
function guardarPrioridades_(p) { PropertiesService.getDocumentProperties().setProperty(PROP_PRIORIDAD, JSON.stringify(p)); }
/** Prioridades de UNA hoja del mes: { "4113_1": 1, … } */
function priHoja_(sh) {
  const pri = leerPrioridades_(), pre = sh.getName() + SEP_PRI, out = {};
  Object.keys(pri).forEach(function (k) { if (k.indexOf(pre) === 0) out[k.slice(pre.length)] = pri[k]; });
  return out;
}

/** Token "4113_1" a partir de la etiqueta "OP 4113_1 · …" */
function tokenDeEtiqueta_(txt) { const m = String(txt || '').trim().match(/^OP\.?\s*([^\s·]+)/i); return m ? m[1] : ''; }

/** Grupo de Línea/Lote: LINEA = 0, LOTE = 1, otro texto = 2 (luego alfabético). */
function grupoLinea_(txt) { const n = norm_(txt); return /^linea/.test(n) ? 0 : /^lote/.test(n) ? 1 : 2; }

/** Clave de orden: prioritarias primero (1, 2, 3…), luego Línea/Lote, luego número de O.P y subestructura. */
function claveOrden_(token, linea, pri) {
  const p = pri[token], partes = String(token).split('_'), op = parseFloat(partes[0]), sub = parseFloat(partes[1]);
  return [p ? 0 : 1, p || 0, grupoLinea_(linea), norm_(linea), isNaN(op) ? 1e12 : op, String(partes[0]), isNaN(sub) ? 0 : sub];
}
function compararClaves_(a, b) { for (let i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; }

/** Bloques de O.P de la hoja del mes: [{fila, n, token, linea}] (3 o 4 filas cada uno). */
function bloquesMes_(sh) {
  const sep = filaResumen_(sh) - 1, ini = CONFIG.FILA_INICIO;
  if (sep < ini) return [];
  const v = sh.getRange(ini, COL.LINEA, sep - ini + 1, 2).getValues(), out = [];
  for (let i = 0; i < v.length; i++) {
    const tok = tokenDeEtiqueta_(v[i][1]);
    if (!tok) continue;
    if (out.length) out[out.length - 1].n = (ini + i) - out[out.length - 1].fila;
    out.push({ fila: ini + i, n: 0, token: tok, linea: String(v[i][0] || '').trim() });
  }
  if (out.length) { const u = out[out.length - 1]; let fin = sep; while (fin > u.fila && !String(v[fin - ini][1] || '').trim()) fin--; u.n = fin - u.fila + 1; }
  return out;
}

/** Fila donde va un bloque nuevo: antes del primer bloque que debe ir después de él. */
function filaDestino_(sh, f, sep) {
  const pri = priHoja_(sh), clave = claveOrden_(f.op, f.linea, pri);   // v4.8: solo esta hoja
  const b = bloquesMes_(sh).find(function (x) { return compararClaves_(claveOrden_(x.token, x.linea, pri), clave) > 0; });
  return b ? b.fila : sep;
}

/** Pinta (o despinta) la celda Línea/Lote de los bloques de la O.P según su prioridad. */
function marcarVisualPrioridad_(sh, token) {
  const pri = priHoja_(sh);   // v4.8: solo esta hoja
  bloquesMes_(sh).filter(function (b) { return b.token === token; }).forEach(function (b) {
    const c = sh.getRange(b.fila, COL.LINEA, b.n, 1);   // la celda combinada de todo el bloque
    if (pri[token]) { c.setBackground(COLOR_PRIORIDAD); sh.getRange(b.fila, COL.LINEA).setNote('⭐ Prioridad ' + pri[token]); }
    else { c.setBackground(colorLinea_(b.linea)); sh.getRange(b.fila, COL.LINEA).setNote(''); }
  });
}

/** Reordena los bloques de una hoja del mes. Devuelve cuántos bloques se movieron. */
function ordenarHojaMes_(sh, conRespaldo) {
  const pri = priHoja_(sh), bloques = bloquesMes_(sh);   // v4.8: solo esta hoja
  if (bloques.length < 2) return 0;
  const deseado = bloques.slice().sort(function (a, b) { return compararClaves_(claveOrden_(a.token, a.linea, pri), claveOrden_(b.token, b.linea, pri)) || (a.fila - b.fila); });
  if (deseado.every(function (b, i) { return b === bloques[i]; })) return 0;
  if (conRespaldo) {
    const ss = sh.getParent(), nom = 'RESPALDO_ORDEN · ' + sh.getName();
    if (!ss.getSheetByName(nom)) { const c = sh.copyTo(ss).setName(nom); c.hideSheet(); }
  }
  let pos = CONFIG.FILA_INICIO, movidos = 0;
  deseado.forEach(function (d) {
    const act = bloquesMes_(sh).find(function (x) { return x.token === d.token && x.linea === d.linea; });
    if (!act) return;
    if (act.fila !== pos) { sh.moveRows(sh.getRange(act.fila + ':' + (act.fila + act.n - 1)), pos); movidos++; }
    pos += act.n;
  });
  escribirTotales_(sh, layoutDeHoja_(sh));
  return movidos;
}

/** Menú: ordena la hoja del mes activa. */
function ordenarMesActivo() {
  const ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive(), sh = ss.getActiveSheet();
  if (!RE_HOJA_MES.test(sh.getName())) { ui.alert('Abre primero la hoja del mes que quieres ordenar (por ejemplo "NOVIEMBRE 2026").'); return; }
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(20000)) { ui.alert('Otra persona está modificando el archivo. Intenta de nuevo.'); return; }
  try {
    const n = ordenarHojaMes_(sh, true);
    bloquesMes_(sh).forEach(function (b) { marcarVisualPrioridad_(sh, b.token); });   // también repinta LINEA / LOTE
    ui.alert(n ? '↕️ Listo: se reorganizaron las O.P de "' + sh.getName() + '".\n\nOrden: ⭐ prioritarias (1, 2, 3…), luego LINEA, luego LOTE, y por número de O.P.\nSi necesitas volver atrás, la copia está en la hoja oculta "RESPALDO_ORDEN · ' + sh.getName() + '".'
      : '✅ Las O.P de "' + sh.getName() + '" ya estaban en orden (se actualizaron los colores de LINEA y LOTE).');
  } finally { lock.releaseLock(); }
}

/** Menú: marca o quita la prioridad de la O.P del bloque seleccionado SOLO en esta hoja del mes (v4.8) y la ordena. */
function marcarPrioridad() {
  const ui = SpreadsheetApp.getUi(), ss = SpreadsheetApp.getActive(), sh = ss.getActiveSheet();
  if (!RE_HOJA_MES.test(sh.getName())) { ui.alert('Selecciona una celda de la O.P en la hoja del mes (por ejemplo "NOVIEMBRE 2026").'); return; }
  const fila = sh.getActiveRange().getRow();
  const b = bloquesMes_(sh).find(function (x) { return fila >= x.fila && fila < x.fila + x.n; });
  if (!b) { ui.alert('Selecciona una celda dentro del bloque de la O.P (cualquiera de sus filas).'); return; }
  const actual = priHoja_(sh)[b.token];   // v4.8: prioridad de esta hoja
  const r = ui.prompt('⭐ Prioridad de la O.P ' + b.token + ' en ' + sh.getName(), 'Escribe el número de prioridad (1 = la más urgente).\nDéjalo vacío para quitar la prioridad.\nSolo cambia en esta hoja; los otros meses no se tocan.' + (actual ? '\n\nPrioridad actual en ' + sh.getName() + ': ' + actual : ''), ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const txt = String(r.getResponseText() || '').trim(), n = parseInt(txt, 10);
  if (txt && !(n > 0 && n < 1000)) { ui.alert('Escribe un número entero (1, 2, 3…) o déjalo vacío.'); return; }
  const lock = LockService.getDocumentLock();
  if (!lock.tryLock(20000)) { ui.alert('Otra persona está modificando el archivo. Intenta de nuevo.'); return; }
  try {
    const pri = leerPrioridades_(), k = sh.getName() + SEP_PRI + b.token;   // v4.8: clave hoja|O.P
    if (txt) pri[k] = n; else delete pri[k];
    guardarPrioridades_(pri);
    marcarVisualPrioridad_(sh, b.token); ordenarHojaMes_(sh, true);       // v4.8: solo esta hoja
    ui.alert((txt ? '⭐ O.P ' + b.token + ' con prioridad ' + n : 'Se quitó la prioridad de la O.P ' + b.token) + ' en ' + sh.getName() + '.\nLos otros meses no cambiaron.');
  } finally { lock.releaseLock(); }
}
