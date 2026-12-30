// ============================================================
//  MACRO_COMERCIAL — v14.16
//  v14.16: Envío / actualización de O.P. con FILTROS ACTIVOS en los cronogramas de las áreas.
//          Causa (OP 4157, Dibujo): el filtro general terminaba en la primera fila del bloque nuevo y
//          Google no deja combinar celdas que crucen el borde de un filtro; v14.10 solo quitaba los
//          criterios, no el filtro. Además el error de combinar sale tarde (Google agrupa los cambios),
//          fuera del try, y cortaba la escritura del bloque (sin combinar, sin bordes).
//          · _soltarFiltro: guarda rango y criterios, QUITA el filtro general y lo vuelve a poner al final
//            (también si hay error) con los mismos criterios, ampliado a las filas nuevas y sin cortar
//            bloques combinados. No toca las vistas de filtro (Apps Script no las ve).
//          · _combinarSeguro: combina, confirma (flush) y, si una combinación falla (p. ej. una vista de
//            filtro guardada cruza el bloque), sigue con lo demás y lo avisa como «pendiente».
//          · Actualizar completa bloques que quedaron a medias: combina lo que falte en cada
//            subestructura y pone los bordes, sin borrar datos de las áreas ni duplicar la O.P.
//          · Si falla la CREACIÓN en un área, se retiran las filas recién creadas (no queda a medias).
//          · El resumen y REGISTRO_CAMBIOS dicen qué áreas quedaron bien, cuáles pendientes y por qué.
//  v14.15: 🧹 Producción: retirar tareas antiguas (Corte, Armado, Soldadura, Calidad) de los Cronogramas de
//          Producción. Quita los bloques antiguos duplicados (la O.P. ya tiene su bloque nuevo) y los de la otra
//          planta; convierte a Kg Fabricados + Entrega en negro las O.P. antiguas terminadas. Revisar / aplicar,
//          con copia oculta del Cronograma y reporte fila por fila (REPORTE_TAREAS_ANTIGUAS).
//  v14.14: Compras pone sus estados a mano (sale del cálculo por kg). El activador ⚖️ solo
//          reacciona a KG_AVANCE_ACUMULADO; los cambios manuales de ESTADO los valida la Maestra v4.13.
//  v14.13: «En pausa» pasa a llamarse «En Proceso» en todo el sistema (solo el nombre):
//          · Las fórmulas %_APORTE nuevas comparan "En Proceso"; el estado por kg escribe
//            "En Proceso" (sin kg = Abierto · kg parciales = En Proceso · kg completos = Terminado).
//          · Al quitar subestructuras, "En Proceso" cuenta como avance (antes "En pausa" no contaba).
//          · Menú 🔁 Migrar «En pausa» → «En Proceso»: revisar (solo cuenta) y aplicar. En los
//            archivos de las áreas y de Producción (Bogotá y Barranquilla) y en Comercial cambia:
//            celdas cuyo valor es exactamente "En pausa" SOLO en Cronograma col P (ESTADO) y en la lista
//            de estados ('Assignees and Status' col D), fórmulas que contienen "En pausa", reglas de formato
//            condicional y validaciones con lista. No toca hojas RESPALDO*/REPORTE*, ni textos
//            como "en pausa por…", ni el historial de la Maestra (auditoría).
//          · Lectura compatible: si llega un "En pausa" antiguo se trata como "En Proceso".
//
//  (v14.12)
//  v14.12: ESTADO AUTOMÁTICO POR KG en las áreas (todas menos Diseño y Dibujo):
//          al escribir KG_AVANCE_ACUMULADO (col S) en el Cronograma de un área, el ESTADO
//          (col P) de esa tarea se ajusta solo, comparando con PESO_KG_SUBESTRUCTURA (col L
//          de la subestructura): sin kg = Abierto · kg > 0 y menor al peso = En Proceso ·
//          kg ≥ peso = Terminado. SOLO AVANZA: nunca baja un estado que el área ya puso
//          (las diferencias salen en el reporte). No toca "No aplica" ni "Reproceso", ni
//          fechas, fórmulas o kg. Sin peso válido: no cambia el estado y queda "pendiente
//          de validación" (nota en la celda y en el reporte).
//          Menú ⚖️: Revisar (solo reporte, no cambia nada), Activar (vigila los 8 archivos
//          con un activador onEdit instalable y aplica una vez a lo existente) y Desactivar.
//
//  (v14.11)
//  v14.11: CAMBIO DEL NÚMERO DE O.P. desde Editar OP (solo AUTORIZADOS_CAMBIO_OP).
//          Si en modo edición el número de C3 es distinto, se pide el motivo y el
//          cambio se aplica en todo lo que usa el número: cronogramas de las áreas
//          (celda OP del bloque), etiquetas "OP n_s" de las hojas de mes de Producción,
//          Maestra (Tareas de la O.P., línea base, LOOKER_MAESTRA e historial, vía doPost)
//          y Comercial (hoja, AB1, subestructuras, ENTREGAS_CLIENTE y REPROGRAMACIONES).
//          Valida antes que el número nuevo no exista y que la OP no esté terminada ni
//          entregada. Queda en REGISTRO_CAMBIOS y CAMBIOS_NUMERO_OP, y al final (solo si
//          todo se guardó) se envía el correo (notificar_cambio_op.php, todos@).
//          Si algo falla a mitad, al volver a guardar continúa donde quedó.
//          Si el número no cambia, Editar OP funciona exactamente igual que antes.
//
//  MACRO_COMERCIAL — v14.10
//  v14.10: si un área deja un FILTRO activo en su Cronograma, Google no deja combinar
//          celdas ("No se pueden combinar celdas en una fila filtrada") y el envío fallaba.
//          Ahora, al enviar/actualizar o migrar una OP, se guardan los criterios del
//          filtro de esa hoja, se sueltan mientras se escribe y se vuelven a poner igual
//          al terminar (también si algo falla). Nada más cambia.
//
//  MACRO_COMERCIAL — v14.9
//  v14.9: sin #DIV/0! en el cronograma de las áreas mientras no hay datos reales.
//         • % TAREA REAL (col Y) y % TAREA PLANEADA: SI.ERROR(…;0) → muestra 0,00%.
//         • Col AB (planeado / X): SI.ERROR(…;"") → vacía hasta que haya datos.
//         Con datos reales el resultado es idéntico al de antes.
//         Menú "🩹 Quitar #DIV/0! y 01/01/1900 en áreas (una vez)": corrige esas
//         fórmulas en las OP ya enviadas y cambia el encadenado antiguo de
//         FECHA_INICIO_TAREA_REAL (anterior a v13, daba 01/01/1900) por el actual.
//         No toca valores escritos por las áreas. Se puede correr varias veces.
//         Editar OP: si el comercial guardado ya no está en la lista de C6, la OP
//         se carga completa igual y C6 queda vacío con un aviso para escogerlo.
//         Tareas "No aplica": sus días ya no cuentan en TOTAL_DIAS (planeado y real)
//         ni reciben % de la subestructura.
//           • Áreas: SUMIF por ESTADO <> "No aplica" (se ajusta solo al marcar/desmarcar).
//           • Hoja de la OP (Comercial): se reescriben L/N y T/V de la subestructura
//             al guardar "🧩 Ajustar tareas del cronograma". Sin tareas No aplica, todo igual que antes.
//         El menú 🩹 también aplica esto a las OP y áreas existentes.
//         Etiqueta: el menú "🧩 Tareas de la OP" pasa a "🧩 Ajustar tareas del cronograma
//         (No aplica / nombre)" para no confundirlo con "Tareas de la O.P." de la App
//         (antes Bitácora). Misma función, sin cambios de lógica.
//
//  MACRO_COMERCIAL — v14.8
//  v14.8 (dos plantas): Producción tiene un archivo por planta (IDS_PRODUCCION_PLANTA).
//         La Sede de la OP decide a dónde va: BOGOTÁ → archivo Bogotá, BARRANQUILLA →
//         archivo Barranquilla, MIXTO → los dos (cada subestructura lleva su planta en la
//         columna Sede de la sección PRODUCCION de la hoja de la OP). Si cambia la Sede,
//         la OP se quita del archivo de la otra planta (con confirmación, como siempre).
//         Mientras el ID de Bogotá diga PON_AQUI, todo sigue en el archivo único (= v14.7).
//
//  MACRO_COMERCIAL — v14.7
//  v14.7 (solicitud de Producción): el cronograma de Producción queda con 2 tareas
//         al 50%: "Kg Fabricados" (lo que antes recibía "Entrega en negro") y
//         "Entrega en negro" (kg entregados en negro). Pesos en 'Assignees and
//         Status' filas 88-89 del archivo de Producción (las O.P antiguas siguen
//         usando las filas 45-49 sin cambios).
//         Menú "🔁 Migrar Producción a Kg Fabricados + Entrega en negro (una vez)":
//         pasa las O.P NO terminadas a las 2 tareas conservando lo registrado en
//         la antigua "Entrega en negro" (estado, kg, fechas, observaciones). Las
//         terminadas quedan como están. Una O.P con la estructura antigua no se
//         reenvía a las áreas (se avisa) para no descuadrar sus filas.
//
//  MACRO_COMERCIAL — v14.6
//  v14.6 (sobre v14.5): el token del correo ya no está en el código: se lee de
//         Propiedades del script (clave TOKEN_CORREO). Nada más cambia.
//  v14.5 (sobre v14.3): Buscar O.P muestra una barra de progreso "Abriendo O.P …"
//         mientras Google abre la hoja (la ventana se cierra sola al terminar).
//         La hoja se abre con una sola llamada (sin seleccionar A1).
//         (La v14.4 cerraba la ventana antes de tiempo y Google cancelaba la orden.)
//
//  MACRO_COMERCIAL — v14.3 (rendimiento)
//  v14.3: Cargar OP para editar, Guardar cambios y Buscar O.P más rápidos.
//   - El formulario BASE_CREADOR se lee UNA vez por comando (antes la lista de
//     áreas se releía por cada área) y las casillas se marcan/limpian en bloque.
//   - La sede de la hoja OP se escribe en una sola llamada.
//   - La lista de O.P queda en caché (se renueva al crear/editar una OP o con ↻);
//     Buscar O.P tiene botón ✏️ Editar. Mismo resultado celda por celda que v14.2.
//
//  MACRO_COMERCIAL — v14.2
//  v14.2: menú "🔎 Buscar O.P" (al lado de "🚀 Torre de Control") y función
//         buscarOP para el botón de BASE_CREADOR: ventana con buscador por número,
//         proyecto, cliente o comercial; un clic (o Enter) abre la hoja de la OP.
//
//  MACRO_COMERCIAL — v14.1
//  v14.1: "Preparar registro de entregas" no se ejecuta dos veces a la vez (doble
//         clic) y no toma las hojas de respaldo (…_respaldo_…), para no repetir OP.
//
//  MACRO_COMERCIAL — v14
//  v14:
//   - Menú "🧩 Tareas de la OP": Comercial marca tareas que NO APLICAN (su peso
//     se reparte entre las demás de la subestructura; en el área quedan en estado
//     "No aplica") y puede poner un nombre de tarea solo para esa OP.
//   - Cumplimiento de entrega al cliente: hojas ENTREGAS_CLIENTE (fecha original,
//     vigente, reprogramaciones, entrega real) y REPROGRAMACIONES_ENTREGA.
//     Al cambiar la fecha de entrega con Editar OP se pide motivo obligatorio.
//     Menú "🚚 Registrar entrega real al cliente" (queda fija; solo usuario
//     autorizado la corrige) y "📅 Preparar registro de entregas" (una vez).
//
//  MACRO_COMERCIAL — v13
//  v13 (acuerdos de la reunión):
//   - Las tareas NUEVAS nacen en estado "Abierto" (antes "En pausa", que en las
//     áreas tipo A sumaba % de aporte sin trabajo real). Las O.P ya existentes
//     no se tocan.
//   - Las tareas NUEVAS ya no reciben una fecha de inicio real automática
//     (antes = fecha de inicio planeada, y las siguientes encadenadas), porque
//     hacía ver fechas "reales" y 100% de cumplimiento sin avance. Si Comercial
//     digita inicio/duración real en la hoja O.P, se siguen pasando como antes.
//     Las siguientes tareas se encadenan solo cuando la anterior tiene fin real.
//   - Orden de áreas parametrizable en ORDEN_AREAS (Diseño → Dibujo → Compras →
//     Producción → Galvanizado → Pintura → Logística → Montaje → Administración).
//     El menú "🔀 Ordenar lista de áreas" acomoda la lista de chequeo de
//     BASE_CREADOR en ese orden; cada casilla se ubica por su nombre.
//   - "Extraer Datos al Gantt": las tareas de Comercial ya no aparecen como
//     Terminado / 100% con fecha fija.
//
//  MACRO_COMERCIAL — v12
//  v12 (auditoría vs. original):
//   - Recuperado del original: al actualizar la O.P en las áreas se vuelven a
//     pasar FECHA_INICIO_TAREA_REAL y DURACION_DIAS_TAREAS_REAL de la hoja O.P
//     (si están digitadas). v9–v11 habían dejado de hacerlo.
//   - Recuperado del original: si una O.P aparece repetida en un cronograma, se
//     toma la ÚLTIMA aparición (como el borrado original).
//   - Todo lo demás (creación, fórmulas, planeado, KG, fecha de entrega,
//     edición, registro, correo) se mantiene; verificado celda por celda.
//
//  v11.2
//  v11.2: menú '📨 Reenviar correo de una O.P ya creada'.
//
//  v11.1
//  v11.1: si la cuenta no tiene acceso a un archivo de área, lo dice claro
//         (antes salía 'Falta autorizar el script').
//
//  v11
//  v11: al crear una O.P se envía un correo de aviso (detalles + áreas)
//       desde la cuenta del HOSTING, vía notificar_op.php. Configurar
//       URL_NOTIFICAR_OP más abajo y TOKEN_CORREO en Propiedades del script (v14.6).
//
//  v10
//  v10: el área Producción apunta a PLANTILLA_LOOKER_PRODUCCION_V2 (pegar su ID en IDS_AREAS).
//
//  v9.5
//  v9.5: ya no se atrapa la petición de permisos: Google muestra su
//        ventana 'Se requiere autorización' (desde la hoja o el editor).
//
//  v9.3: quitado un texto de ayuda que Google interpretaba como
//        'solo este documento' y bloqueaba el acceso a las áreas.
//
//  v9.2: función autorizarAreas (menú 🔐) para dar el permiso de
//        Google y probar el acceso a cada archivo de área.
//
//  v9.1: si falta el permiso para abrir los archivos de las áreas,
//        se pide la autorización (o se explica cómo darla) en vez
//        de mostrar el error técnico de SpreadsheetApp.openById.
//
//  CAMBIOS v9 — EDITAR OP (solo comercial) + REGISTRO DE CAMBIOS:
//  - ✏️ Cargar OP para editar: llena BASE_CREADOR con los datos de
//    una OP existente. En modo edición el botón "Crear Nueva OP"
//    GUARDA los cambios (aviso amarillo en E6).
//  - Guardar cambios: si solo cambian datos generales se actualiza la
//    hoja OP; si cambian áreas o # de subestructuras, la hoja OP se
//    reconstruye CONSERVANDO nombres/KG de subestructura, fechas,
//    duraciones y observaciones ya digitadas.
//  - 📤 Enviar / Actualizar OP en Áreas: ya NO borra y recrea la OP
//    en el área. Si existe, la ACTUALIZA en su sitio sin tocar lo que
//    llena el área (ESTADO, KG avance, fechas/duración reales,
//    OBSERVACIONES). Subestructuras nuevas se agregan al final; las
//    que sobran se borran (avisando si tienen avance). Si se quitó un
//    área, pregunta antes de borrar la OP de su cronograma.
//  - Corregido: al reenviar, antes se borraba un número de filas
//    calculado con la configuración NUEVA (podía borrar filas de otra
//    OP). Ahora se borra/ubica el bloque real de la OP.
//  - Hoja REGISTRO_CAMBIOS: fecha, usuario, OP, origen, área,
//    subestructura, tarea, campo, valor anterior y nuevo.
//  - Ya no se puede "reemplazar" una OP existente desde el botón
//    (se perdían datos): se ofrece cargarla para editar.
//  - Las fórmulas de las áreas son exactamente las mismas de v8.
//
//  (historial anterior)
//  MACRO_COMERCIAL — v8
//
//  CAMBIOS v8:
//  - Nuevo campo en BASE_CREADOR (fila 9, debajo de "Agregar
//    subestructuras"): FECHA DE ENTREGA AL CLIENTE.
//    Se crea una sola vez con el menú
//    Torre de Control > 📅 Agregar campo Fecha de entrega.
//  - La fecha se guarda en la hoja OP (col AK, META_FECHA_ENTREGA)
//    y al enviar aparece en el Cronograma de TODAS las áreas en una
//    columna "FECHA_ENTREGA_CLIENTE" justo después de OBSERVACIONES
//    (AC). La primera vez se inserta la columna AD en cada plantilla;
//    el bloque PLANEADO pasa de AD..AJ a AE..AK y el Gantt de AK a AL.
//    El script detecta ese corrimiento por el encabezado
//    FECHA_INICIO_TAREA_PLANEADO y ajusta todas sus columnas/fórmulas.
//  - Las filas de áreas en BASE_CREADOR se ajustan solas (+1) cuando
//    existe el campo de fecha: no hay que tocar AREAS_FILAS.
//  - NINGUNA fórmula existente fue modificada.
//
//  (historial anterior)
//  MACRO_COMERCIAL — v5
//  Actualizado para PLANTILLA_LOOKER_BORRADOR
//  Nuevo campo: KG_TOTAL_PROYECTO (ingresado en BASE_CREADOR,
//  propagado a todas las hojas de área como KG_TOTAL y PESO_KG_SUB)
//
//  CAMBIOS v3:
//  - AREAS_GENERALES: Administración genera un único bloque
//    en el Cronograma sin importar cuántas subestructuras se
//    hayan configurado. En el dashboard aparece como un bloque.
//
//  CAMBIOS v4:
//  - Gestión Humana eliminada como área independiente.
//    Su función queda representada por una tarea dentro de
//    Montaje: 'Contratación e ingreso de personal' (20%),
//    responsable: 'Gestión Humana'.
//  - Pesos Montaje redistribuidos: 0+0+26.67+26.67+26.66+20 = 100%
//  - Gestión Humana removida de BASE_CREADOR (AREAS_FILAS),
//    IDS_AREAS, TAREAS_AREA, TIPO_AREA, ORDEN_AREAS y AREAS_GENERALES.
//
//  CAMBIOS v5:
//  - 'Ingreso de Personal*' eliminado de Montaje.
//  - Tareas Montaje finales (5): Contratación e ingreso de personal,
//    Ingreso de Equipos, Armado en campo, Izaje de conjuntos, Pernado.
//  - Pesos: 20+0+26.67+26.67+26.66 = 100% ✓
//
//  CAMBIOS v7:
//  - NINGUNA fórmula fue modificada respecto a la versión anterior.
//  - Único cambio: se agrega formato numérico a la columna S
//    (KG_AVANCE_ACUMULADO) para que quede lista para digitar el
//    kg avance manualmente por tarea, tal como está diseñado
//    (T = S/L, Q = peso%*T, R = SUM(Q)). No se usa fórmula en S
//    a propósito, para no generar referencia circular S→R→Q→T→S.
// ============================================================

const IDS_AREAS = {
  'Dibujo':            '1yxBiuE8Wu_tkZRTCLWRS7jaqM2tpXcLrESO5XW0AlxE',  // BORRADOR PRUEBAS
  'Diseño':            '1TZVeRXofIyUEJCxfm3gcgvQfeMInt9VOIYj78rssaUg',  // BORRADOR PRUEBAS
  'Compras':           '1kLqy0vkEt8q-3nfg1gGuLnSXHffY5E2tMf38ncAZ3hU',  // BORRADOR PRUEBAS
  'Galvanizado':       '1Pem1XZmjV7tBFf1T-sKTV0EynxZSUSRPly2F52ZXrzQ',  // BORRADOR PRUEBAS
  'Logistica':         '1u4G64iP2NC79BvMoDmGbXuy4RV5TlW00gQ4_HAvodhE',  // BORRADOR PRUEBAS
  'Montaje':           '1FSS3Y7O1jrhAXJ9LNI6oaIdmU3WgQD9xepYNtteigwY',  // BORRADOR PRUEBAS
  'Pintura':           '1AmUQuvq62wOLSNDa0dgWOFx-6ELU5kZuiI6WiMYmL34',  // BORRADOR PRUEBAS
  // v10: Producción ahora es PLANTILLA_LOOKER_PRODUCCION_V2 (Cronograma + registro diario).
  //      Pega aquí el ID de la V2 (lo que va entre /d/ y /edit en su enlace).
  //      Mientras diga PON_AQUI, el envío a Producción se salta y lo avisa.
  'Produccion':        '1hjd1v3L7rfJhK3Nu5LsRXoN5WTNnoigepwZis0Gh0Mc',  // PLANTILLA_LOOKER_PRODUCCION_V2
  // (antes: '1fPNU8AEwnI591RXr6zfuhDwQ8Ry7u1zqMVkoet6ySyA'  — PLANTILLA_LOOKER_PRODUCCION)
  'Administración':    '1-JPB1aMFRSoin5Y4DMwDTinVRMWnOMhMK4fwR9uj9_4'
  // v4: Gestión Humana eliminada como área — ver tarea en Montaje

  // ── Cuando vayas a producción, reemplaza los IDs de arriba por los reales:
  // 'Dibujo':     '1z60DKmyv55X-HkK1pqF_iPRP1um3NzrKnK6Hn8BkQRM',
  // 'Diseño':     '1jRG-YSufFHQnL1HFyql77dcBKwmVH31dZcLP6vQqUes',
  // 'Compras':    '1MAiA80vSsVCGkUuBHONXWX_EvsThZeZ9x6koYVNJJbI',
  // 'Galvanizado':'1yk17gbuq61GJRO7Hpyo0yLZvMQpPsKclPXfZFQMjRq8',
  // 'Logistica':  '1H0vDC2HDcAvTs2MJrMb5QyVfmT60hGffg7Vb18mYYkw',
  // 'Montaje':    '1yq1S3Iza5gcw5WNWjk4OuSEyeEOdvv65soZg-BOQ3Vk',
  // 'Pintura':    '1Ns34bXdnHlqxjlgVkFdQPmqrf3SrtQg499_YqnFK5PY',
  // 'Produccion': '15Ei3If0mZE02j6YUxPSg-uaQBjtBFZoL4h3Y1PV-Z1E',
};

// ── v14.8: Producción, un archivo por planta ──────────────────────────────────
//  Barranquilla = el archivo actual. Bogotá = la copia (pegar su ID; mientras diga
//  PON_AQUI todo sigue en el archivo único, igual que v14.7).
var IDS_PRODUCCION_PLANTA = {
  'BARRANQUILLA': IDS_AREAS['Produccion'],
  'BOGOTÁ':       '1g-xblOWHioFZbxpwlFZFHb60Hwa85q5X3jRSHHYk_X8'   // PLANTILLA_LOOKER_PRODUCCION_V2_BOGOTA
};

// ── TAREAS POR ÁREA — PLANTILLA_LOOKER_BORRADOR (FINAL) ──────
// Actualizado desde hoja 'Assignees and Status' del borrador
// Formato: [nombre_tarea, responsable, peso_terminado, peso_pausa, peso_reproceso]
const TAREAS_AREA = {
  'Diseño': [
    // Responsables y pesos según Assignees and Status
    ['Diseño de estructura',  'Andres Abril',        0.40,   0.20,   0.35],
    ['Cantidades',            'Edwar Rodriguez',     0.05,   0.025,  0.0 ],
    ['Revisión de planos',    'Sebastian Martinez',  0.05,   0.025,  0.0 ],
    ['Elaboración de planos', 'Pendiente',           0.40,   0.20,   0.35],
    ['Corrección de planos',  'Externo',             0.04,   0.02,   0.0 ],
    ['Memoria de cálculo',    'No Aplica',           0.04,   0.02,   0.0 ],
    ['Entrega final',         'Juan Urdaneta',       0.02,   0.02,   0.0 ]
  ],
  'Dibujo': [
    // Responsables según Assignees and Status
    ['Modelado',              'Hector Lopez',        0.50,   0.20,   0.35],
    ['Planos de Montaje',     'Johan Santana',       0.20,   0.025,  0.0 ],
    ['Aprobación',            'Javier Gamboa',       0.10,   0.025,  0.0 ],
    ['Planos de Taller',      'Bladir Corredor',     0.10,   0.025,  0.0 ],
    ['Listados',              'Alejandra Rodriguez', 0.04,   0.02,   0.0 ],
    ['Revision',              'Fabian Velandia',     0.03,   0.02,   0.0 ],
    ['Requisicion',           'Camilo Chitiva',      0.02,   0.02,   0.0 ],
    ['Emision',               'Pendiente',           0.01,   0.01,   0.0 ]
  ],
  'Compras': [
    // Responsables según Assignees and Status — pesos iguales 100/7
    ['Recepción Reqs',         'Monica Torres', 0.1429, 0.0714, 0.0],
    ['Cotizaciones',           'Jhon Murillo',  0.1429, 0.0714, 0.0],
    ['Rev. Cotizaciones',      'Daniela',       0.1429, 0.0714, 0.0],
    ['Generación O.C',         'Erika',         0.1429, 0.0714, 0.0],
    ['Trámite Anticipos',      'Lizeth',        0.1429, 0.0714, 0.0],
    ['Entrada (Rev. Facturas)','Monica Torres', 0.1428, 0.0714, 0.0],
    ['Radicación Facturas',    'Jhon Murillo',  0.1427, 0.0714, 0.0]
  ],
  'Produccion': [
    // v14.7: 2 tareas al 50% (antes: Corte, Armado, Soldadura, Calidad, Entrega en negro)
    ['Kg Fabricados',    'Producción 1', 0.50, 0.25, 0.0],
    ['Entrega en negro', 'Producción 2', 0.50, 0.25, 0.0]
  ],
  'Galvanizado': [
    ['Recepción Material', 'Sup. Galvanizado', 0.50, 0.20, 0.0],
    ['Galvanizado',        'Sup. Galvanizado', 0.50, 0.20, 0.0]
  ],
  'Pintura': [
    // Pesos iguales: 100/3 ≈ 33.33% cada tarea
    ['Recepción Material',     'Sup. Pintura', 0.3334, 0.1667, 0.0],
    ['Preparación Superficie', 'Sup. Pintura', 0.3333, 0.1667, 0.0],
    ['Pintura',                'Sup. Pintura', 0.3333, 0.1666, 0.0]
  ],
  'Logistica': [
    // Pesos iguales: 100/3 ≈ 33.33% cada tarea
    ['Recepción de material', 'Sup. Logistica', 0.3334, 0.1667, 0.0],
    ['Embalaje',              'Sup. Logistica', 0.3333, 0.1667, 0.0],
    ['Cargue',                'Sup. Logistica', 0.3333, 0.1666, 0.0]
  ],
  'Montaje': [
    // v5: 5 tareas — pesos: 20+0+26.67+26.67+26.66 = 100%
    // 'Ingreso de Personal*' eliminado. 'Ingreso de Equipos' mantiene 0% (solo logística).
    ['Contratación e ingreso de personal', 'Gestión Humana', 0.20,   0.10,   0.0],
    ['Ingreso de Equipos',                 'Sup. Montaje',  0.0,    0.0,    0.0],
    ['Armado en campo',                    'Sup. Montaje',  0.2667, 0.1334, 0.0],
    ['Izaje de conjuntos',                 'Sup. Montaje',  0.2667, 0.1334, 0.0],
    ['Pernado',                            'Sup. Montaje',  0.2666, 0.1332, 0.0]
  ],
  'Administración': [
    ['Recepción de documentos',   'Responsable Administración', 0.15, 0.07, 0.0],
    ['Validación contractual',    'Responsable Administración', 0.20, 0.10, 0.18],
    ['Gestión de anticipo',       'Responsable Administración', 0.25, 0.12, 0.22],
    ['Facturación',               'Responsable Administración', 0.25, 0.12, 0.22],
    ['Cierre administrativo',     'Responsable Administración', 0.15, 0.07, 0.0 ]
  ],
  // v4: Gestión Humana removida — su tarea ahora está en Montaje
};

// ── TIPO de área: A=Diseño/Dibujo (IF hardcoded), B=otras (referencia A&S) ──
const TIPO_AREA = {
  'Diseño': 'A', 'Dibujo': 'A',
  'Compras': 'B', 'Galvanizado': 'B', 'Logistica': 'B',
  'Montaje': 'B', 'Pintura': 'B', 'Produccion': 'B',
  'Administración': 'B'
  // v4: 'Gestión Humana' eliminada de TIPO_AREA
};

// ── Filas en 'Assignees and Status' por área y tarea (solo tipo B) ──────────
const AS_FILAS = {
  'Compras': {
    'Recepción Reqs': 33, 'Cotizaciones': 34, 'Rev. Cotizaciones': 35,
    'Generación O.C': 36, 'Trámite Anticipos': 37,
    'Entrada (Rev. Facturas)': 38, 'Radicación Facturas': 39
  },
  'Produccion': {
    // v14.7: filas nuevas (las O.P antiguas siguen en 45-49: Corte, Armado, Soldadura, Calidad, Entrega en negro)
    'Kg Fabricados': 88, 'Entrega en negro': 89
  },
  'Galvanizado': { 'Recepción Material': 54, 'Galvanizado': 55 },
  'Pintura': { 'Recepción Material': 61, 'Preparación Superficie': 62, 'Pintura': 63 },
  'Logistica': { 'Recepción de material': 69, 'Embalaje': 70, 'Cargue': 71 },
  'Montaje': {
    // v5: 'Contratación e ingreso de personal' → fallback IF (peso hardcoded, sin fila en A&S)
    // 'Ingreso de Personal*' eliminado
    'Ingreso de Equipos': 78,
    'Armado en campo': 79, 'Izaje de conjuntos': 80, 'Pernado': 81
  }
};

// ── v3: Áreas que trabajan de forma GENERAL (no por subestructura) ───────────
// Administración y Gestión Humana siempre generan UN SOLO bloque en el
// Cronograma, sin importar cuántas subestructuras se hayan configurado en
// BASE_CREADOR. En el dashboard también aparecen como un único bloque.
// v4: solo Administración es área general — Gestión Humana ya no existe como área
const AREAS_GENERALES = ['Administración'];

// v13: secuencia lógica del proceso acordada en la reunión. Para cambiarla,
//      basta con reordenar esta lista (y usar el menú "🔀 Ordenar lista de áreas").
const ORDEN_AREAS = [
  'Diseño','Dibujo','Compras','Produccion',
  'Galvanizado','Pintura','Logistica','Montaje','Administración'
];

// v8: Fecha de entrega al cliente
var FILA_FECHA_ENTREGA = 9;        // BASE_CREADOR!C9 (debajo de Agregar subestructuras)
var COL_META_FECHA     = 37;       // hoja OP: col AK = META_FECHA_ENTREGA
var ETQ_FECHA_CRONO    = 'FECHA_ENTREGA_CLIENTE';

// AREAS_FILAS = filas ORIGINALES (sin el campo de fecha). Si el campo
// de fecha existe, _filaArea() les suma 1 automáticamente.
const AREAS_FILAS = {
  // Fila 9=KG_Total, Fila 10=Header Áreas, Fila 11+=checkboxes
  'Dibujo':          10,
  'Diseño':          11,
  'Compras':         12,
  'Galvanizado':     13,
  'Logistica':       14,
  'Montaje':         15,
  'Pintura':         16,
  'Produccion':      17,
  // v4: 'Gestión Humana' eliminada de BASE_CREADOR
  'Administración':  18
};

// ============================================================
//  MENÚ
// ============================================================
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🚀 Torre de Control')
    .addItem('➕ Crear Nueva OP  /  💾 Guardar cambios', 'crearNuevaOP')
    .addItem('✏️ Cargar OP para editar',              'cargarOPParaEditar')
    .addItem('✖️ Cancelar edición',                    'cancelarEdicion')
    .addSeparator()
    .addItem('📤 Enviar / Actualizar OP en Áreas',     'enviarOPActivaAAreas')
    .addSeparator()
    .addItem('🔄 Extraer Datos al Gantt',              'actualizarGanttEnComercial')
    .addItem('📋 Ver registro de cambios',             'verRegistroCambios')
    .addSeparator()
    .addItem('📅 Agregar campo Fecha de entrega (una sola vez)', 'agregarCampoFechaEntrega')
    .addItem('🔐 Autorizar / probar acceso a las áreas', 'autorizarAreas')
    .addItem('✉️ Probar correo de nueva O.P', 'probarCorreoNuevaOP')
    .addItem('📨 Reenviar correo de una O.P ya creada', 'reenviarCorreoOP')
    .addItem('🔀 Ordenar lista de áreas (BASE_CREADOR)', 'ordenarListaAreas')
    .addSeparator()
    .addItem('🧩 Ajustar tareas del cronograma (No aplica / nombre)', 'abrirTareasOP')   // v14.9: etiqueta distinta de «Tareas de la O.P.» de la App
    .addItem('🚚 Registrar entrega real al cliente', 'registrarEntregaReal')
    .addItem('📅 Preparar registro de entregas (una sola vez)', 'prepararRegistroEntregas')
    .addSeparator()
    .addItem('🔁 Migrar Producción a Kg Fabricados + Entrega en negro (una vez)', 'migrarProduccionDosTareas')   // v14.7
    .addItem('🩹 Corregir fórmulas: #DIV/0!, 01/01/1900 y días No aplica', 'repararFormulasAreas')   // v14.9
    .addSeparator()
    .addItem('⚖️ Estados por kg: revisar (no cambia nada)', 'revisarEstadosKg')          // v14.12
    .addItem('⚖️ Estados por kg: activar en las áreas', 'activarEstadosKg')              // v14.12
    .addItem('⚖️ Estados por kg: desactivar', 'desactivarEstadosKg')                    // v14.12
    .addItem('🧹 Producción: retirar tareas antiguas — revisar (no cambia nada)', 'revisarTareasAntiguasProduccion')   // v14.15
    .addItem('🧹 Producción: retirar tareas antiguas — aplicar', 'aplicarTareasAntiguasProduccion')                    // v14.15
    .addSeparator()
    .addItem('🔁 Migrar «En pausa» → «En Proceso»: revisar (no cambia nada)', 'revisarMigracionEnProceso')   // v14.13
    .addItem('🔁 Migrar «En pausa» → «En Proceso»: aplicar', 'aplicarMigracionEnProceso')                     // v14.13
    .addSeparator()
    .addItem('🔌 Configurar token API PolyPRO (una vez)', 'configurarTokenApiPolyPro')   // v14.17
    .addToUi();
  // v14.2: buscador de hojas de OP
  SpreadsheetApp.getUi()
    .createMenu('🔎 Buscar O.P')
    .addItem('🔎 Buscar O.P…', 'buscarOP')
    .addItem('🏠 Ir a BASE_CREADOR', 'irABaseCreador')
    .addToUi();
}

// ============================================================
//  v9 — CONSTANTES DE EDICIÓN Y REGISTRO
// ============================================================
var COL_META_ENVIADAS   = 38;                 // hoja OP: col AL = áreas a las que ya se envió
var HOJA_REGISTRO       = 'REGISTRO_CAMBIOS';
var CELDA_AVISO_EDICION = 'E6';               // aviso "EDITANDO OP" en BASE_CREADOR
var FILA_INICIO_CRONO   = 6;                  // primera fila de datos en Cronograma de áreas
var PROP_EDICION        = 'OP_EDICION';

// ============================================================
//  LEER FORMULARIO (BASE_CREADOR)
// ============================================================
function _leerFormularioOP(form) {
  var d = {
    op:        form.getRange('C3').getValue().toString().trim(),
    nombreOp:  form.getRange('C4').getValue().toString().trim(),
    cliente:   form.getRange('C5').getValue().toString().trim(),
    comercial: form.getRange('C6').getValue().toString().trim(),
    sede:      form.getRange('C7').getValue().toString().trim(),
    numSubs:   parseInt(form.getRange('C8').getValue()) || 1,
    tieneFecha: _tieneCampoFecha(form),
    areas: []
  };
  d.fechaEntrega = d.tieneFecha ? form.getRange(FILA_FECHA_ENTREGA, 3).getValue() : '';

  // v14.3: todas las casillas en una sola lectura
  var cas = _filasCasillas(form), fMin = Math.min.apply(null, cas.map(function(c) { return c.fila; }));
  var fMax = Math.max.apply(null, cas.map(function(c) { return c.fila; }));
  var vC = form.getRange(fMin, 3, fMax - fMin + 1, 1).getValues();
  cas.forEach(function(c) { if (vC[c.fila - fMin][0] === true) d.areas.push(c.area); });
  _ordenarAreas(d.areas);

  var f = [];
  if (!d.op)                        f.push('C3 – Número de OP');
  if (!d.nombreOp)                  f.push('C4 – Nombre del Proyecto');
  if (!d.cliente)                   f.push('C5 – Cliente');
  if (!d.comercial)                 f.push('C6 – Comercial');
  if (!d.sede)                      f.push('C7 – Sede / Ciudad');
  if (!d.tieneFecha)                f.push('Falta el campo Fecha de entrega: usa el menú Torre de Control > 📅 Agregar campo Fecha de entrega');
  else if (!_esFecha(d.fechaEntrega)) f.push('C9 – Fecha de entrega al cliente');
  if (d.areas.length === 0)         f.push('Marca al menos un área');
  d.faltantes = f;
  return d;
}

function _ordenarAreas(arr) {
  arr.sort(function(a, b) {
    var ia = ORDEN_AREAS.indexOf(a), ib = ORDEN_AREAS.indexOf(b);
    if (ia === -1) ia = 99; if (ib === -1) ib = 99;
    return ia - ib;
  });
  return arr;
}

// ============================================================
//  CREAR NUEVA OP  (en modo edición, el mismo botón guarda cambios)
// ============================================================
function crearNuevaOP() {
  var ss   = SpreadsheetApp.getActiveSpreadsheet();
  var form = ss.getSheetByName('BASE_CREADOR');
  var ui   = SpreadsheetApp.getUi();
  if (!form) { ui.alert('❌ No se encontró la hoja "BASE_CREADOR".'); return; }

  // v9: si hay una OP cargada para editar, el botón guarda los cambios
  var opEdicion = _opEnEdicion();
  if (opEdicion) { guardarCambiosOP(); return; }

  var d = _leerFormularioOP(form);

  // v9: ya no se reemplaza la hoja (se perdían fechas y KG). Se ofrece editarla.
  // (se revisa ANTES de validar: basta escribir el # de OP y pulsar el botón)
  if (d.op && ss.getSheetByName(d.op)) {
    var resp = ui.alert('⚠️ La OP ya existe',
      'Ya existe la hoja "' + d.op + '".\n\n¿Quieres cargarla en el formulario para EDITARLA?\n' +
      '(Se conservan las fechas, KG y observaciones que ya tiene)',
      ui.ButtonSet.YES_NO);
    if (resp === ui.Button.YES) cargarOPParaEditar(d.op);
    return;
  }

  if (d.faltantes.length > 0) {
    ui.alert('❌ Faltan datos:\n\n• ' + d.faltantes.join('\n• '));
    return;
  }

  var numAreas = d.areas.length;
  var confirm = ui.alert(
    '¿Crear OP?',
    'OP: ' + d.op + ' – "' + d.nombreOp + '"' +
    '\nCliente: ' + d.cliente + '\nSede: ' + d.sede +
    '\nÁreas (' + numAreas + '): ' + d.areas.join(', ') +
    '\nSubestructuras por área: ' + d.numSubs +
    '\nFecha de entrega al cliente: ' + _fmtFecha(d.fechaEntrega) +
    '\n\n⚠️ Solo se creará la hoja interna.' +
    '\nDespués llena los datos manuales y usa' +
    '\n"📤 Enviar / Actualizar OP en Áreas" para distribuir.' +
    '\n\n¿Continuar?',
    ui.ButtonSet.YES_NO
  );
  if (confirm !== ui.Button.YES) return;

  _crearHojaOP(ss, d.op, d.nombreOp, d.cliente, d.comercial, d.sede, d.numSubs, 0, d.areas, numAreas, d.fechaEntrega);
  _invalidarListaOP();   // v14.3
  _limpiarFormulario(form);

  var reg = _nuevoRegistro(d.op);
  reg.add('Formulario BASE_CREADOR', '', '', '', 'OP', '', 'creada (' + numAreas + ' áreas, ' + d.numSubs + ' subestructuras)');
  reg.guardar(ss);
  // v14: línea base de la entrega (fecha comprometida original = la de la creación)
  try { _upsertEntrega(ss, d.op, { nombre: d.nombreOp, cliente: d.cliente, comercial: d.comercial, original: d.fechaEntrega, vigente: d.fechaEntrega, reprog: 0 }); } catch (e) {}

  // v11: correo de aviso de nueva O.P (si falla, la O.P igual queda creada)
  var wsNueva = ss.getSheetByName(d.op);
  var aviso = _notificarNuevaOP(d, wsNueva ? ss.getUrl() + '#gid=' + wsNueva.getSheetId() : ss.getUrl());

  ui.alert(
    '✅ OP ' + d.op + ' creada.\n\n' +
    'Áreas: ' + d.areas.join(', ') + '\n\n' +
    '1. Ve a la hoja "' + d.op + '"\n' +
    '2. Completa fechas, duraciones, nombres de subestructura y KG por subestructura (col F)\n' +
    '3. Usa  📤 Enviar / Actualizar OP en Áreas  para enviarla' +
    (aviso ? '\n\n' + aviso : '')
  );
}

// ============================================================
//  v9 — EDITAR OP
// ============================================================
/** Carga una OP existente en BASE_CREADOR para editarla. */
function cargarOPParaEditar(opParam) {
  var ss   = SpreadsheetApp.getActiveSpreadsheet();
  var form = ss.getSheetByName('BASE_CREADOR');
  var ui   = SpreadsheetApp.getUi();
  if (!form) { ui.alert('❌ No se encontró la hoja "BASE_CREADOR".'); return; }

  var op = (typeof opParam === 'string') ? opParam : form.getRange('C3').getValue().toString().trim();
  if (!op || !_esHojaOP(ss.getSheetByName(op))) {
    var lista = _listaOPsBusqueda().map(function(o) { return o.hoja; });   // v14.3: lista en caché
    if (!lista.length) { ui.alert('No hay OPs creadas todavía.'); return; }
    var pr = ui.prompt('✏️ Cargar OP para editar',
      'Escribe el número de la OP que quieres editar.\n\nOPs disponibles:\n' + lista.join(', '),
      ui.ButtonSet.OK_CANCEL);
    if (pr.getSelectedButton() !== ui.Button.OK) return;
    op = pr.getResponseText().trim();
  }
  var ws = ss.getSheetByName(op);
  if (!_esHojaOP(ws)) { ui.alert('❌ No encontré la OP "' + op + '" (o es de una versión anterior sin datos guardados).'); return; }

  var m = _leerMetaOP(ws);
  _limpiarFormulario(form);
  // v14.9: si el comercial guardado ya no está en la lista de C6, Google rechaza la escritura y
  //        la carga se cortaba. Ahora se carga todo y C6 queda vacío con aviso.
  var comercialFuera = !_valorPermitidoEnLista(form.getRange('C6'), m.comercial);
  form.getRange('C3:C8').setValues([[m.op], [m.nombreOp], [m.cliente], [comercialFuera ? '' : m.comercial], [m.sede], [m.numSubs]]);   // v14.3
  if (_tieneCampoFecha(form) && _esFecha(m.fecha)) form.getRange(FILA_FECHA_ENTREGA, 3).setValue(m.fecha);
  var marcar = m.areas.filter(function(a) { return AREAS_FILAS[a]; }).map(function(a) { return 'C' + _filaArea(form, a); });
  if (marcar.length) form.getRangeList(marcar).setValue(true);

  PropertiesService.getUserProperties().setProperty(PROP_EDICION, m.op);
  _avisoEdicion(form, m.op);
  ss.setActiveSheet(form);

  if (comercialFuera)
    ui.alert('⚠️ Comercial fuera de la lista',
      'La OP ' + m.op + ' tiene guardado el comercial "' + m.comercial + '", que ya no está en la lista de C6.\n\n' +
      'Escoge el comercial correcto en C6 antes de guardar.', ui.ButtonSet.OK);
  ui.alert('✏️ OP ' + m.op + ' cargada para editar',
    'Corrige lo que necesites y pulsa el botón "Crear Nueva OP" (en modo edición guarda los cambios).\n\n' +
    '• El número de OP solo lo cambian los autorizados: se pedirá el motivo y se avisará por correo.\n' +
    '• Puedes cambiar nombre, cliente, comercial, sede, subestructuras, fecha de entrega y áreas.\n' +
    '• Para salir sin guardar: Torre de Control > ✖️ Cancelar edición.',
    ui.ButtonSet.OK);
}

/** Guarda los cambios de la OP cargada (hoja interna) y ofrece actualizar las áreas. */
function guardarCambiosOP() {
  var ss   = SpreadsheetApp.getActiveSpreadsheet();
  var form = ss.getSheetByName('BASE_CREADOR');
  var ui   = SpreadsheetApp.getUi();
  var opEd = _opEnEdicion();
  if (!opEd) { ui.alert('Primero carga una OP con  Torre de Control > ✏️ Cargar OP para editar.'); return; }

  var d = _leerFormularioOP(form);
  if (d.faltantes.length) { ui.alert('❌ Faltan datos:\n\n• ' + d.faltantes.join('\n• ')); return; }
  var renombrada = '';
  if (d.op !== opEd) {   // v14.11: cambio del número de O.P.
    var res = _cambiarNumeroOP(ss, opEd, d.op);
    if (!res) return;
    renombrada = res;
    opEd = d.op;
  }
  var ws = ss.getSheetByName(opEd);
  if (!_esHojaOP(ws)) { ui.alert('❌ La hoja de la OP ' + opEd + ' ya no existe.'); _salirEdicion(form); return; }

  var m = _leerMetaOP(ws);
  var cambios = [];
  var cmp = function(campo, antes, despues) { if (!_mismoValor(antes, despues)) cambios.push([campo, antes, despues]); };
  cmp('Nombre del Proyecto', m.nombreOp, d.nombreOp);
  cmp('Cliente', m.cliente, d.cliente);
  cmp('Comercial', m.comercial, d.comercial);
  cmp('Sede', m.sede, d.sede);
  cmp('Subestructuras', m.numSubs, d.numSubs);
  cmp('Fecha de entrega al cliente', m.fecha, d.fechaEntrega);
  var agregadas = d.areas.filter(function(a) { return m.areas.indexOf(a) === -1; });
  var quitadas  = m.areas.filter(function(a) { return d.areas.indexOf(a) === -1; });
  if (agregadas.length) cambios.push(['Áreas agregadas', '', agregadas.join(', ')]);
  if (quitadas.length)  cambios.push(['Áreas quitadas', quitadas.join(', '), '']);

  if (!cambios.length && renombrada) {   // v14.11: solo cambió el número
    _limpiarFormulario(form); _salirEdicion(form);
    ui.alert('✅ Número de O.P. cambiado', renombrada, ui.ButtonSet.OK);
    return;
  }
  if (!cambios.length) {
    var r0 = ui.alert('Sin cambios', 'No hay cambios en el formulario.\n¿Salir del modo edición?', ui.ButtonSet.YES_NO);
    if (r0 === ui.Button.YES) { _limpiarFormulario(form); _salirEdicion(form); }
    return;
  }

  var estructural = (m.numSubs !== d.numSubs) || agregadas.length || quitadas.length;
  var txt = 'Cambios en la OP ' + d.op + ':\n\n' + cambios.map(function(c) {
    return '• ' + c[0] + ': ' + (_fmtLog(c[1]) || '—') + '  →  ' + (_fmtLog(c[2]) || '—');
  }).join('\n');
  if (quitadas.length)
    txt += '\n\n⚠️ En la hoja interna se borrarán las filas de: ' + quitadas.join(', ') + ' (fechas y KG de esas áreas).';
  if (d.numSubs < m.numSubs)
    txt += '\n\n⚠️ Bajan las subestructuras de ' + m.numSubs + ' a ' + d.numSubs +
           ': en la hoja interna se borran las subestructuras ' + (d.numSubs + 1) + ' a ' + m.numSubs + ' de cada área.';
  if (estructural) txt += '\n\nLas fechas, KG, nombres de subestructura y observaciones que ya tiene la hoja se conservan.';
  txt += '\n\n¿Guardar cambios?';
  if (ui.alert('💾 Guardar cambios', txt, ui.ButtonSet.YES_NO) !== ui.Button.YES) return;

  // v14: reprogramación de la entrega → motivo obligatorio; con entrega real registrada no se reprograma
  var cambioFecha = !_mismoValor(m.fecha, d.fechaEntrega), motivoReprog = null;
  if (cambioFecha && _esFecha(m.fecha)) {
    var fe = _filaEntrega(_hojaEntregas(ss), d.op);
    if (fe && _esFecha(fe.v[7])) {
      ui.alert('🔒 Entrega ya realizada', 'La OP ' + d.op + ' ya tiene entrega real registrada (' + _fmtFecha(fe.v[7]) + ').\nLa fecha comprometida ya no se puede reprogramar. No se guardó nada.', ui.ButtonSet.OK);
      return;
    }
    motivoReprog = _pedirMotivoReprog(ui, d.op, m.fecha, d.fechaEntrega);
    if (!motivoReprog) { ui.alert('No se guardó nada: la reprogramación necesita un motivo.'); return; }
  }

  if (estructural) ws = _reconstruirHojaOP(ss, ws, d, m);
  else             _actualizarMetaOP(ws, d);
  _invalidarListaOP();   // v14.3

  var reg = _nuevoRegistro(d.op);
  cambios.forEach(function(c) { reg.add('Formulario BASE_CREADOR', '', '', '', c[0], c[1], c[2]); });
  if (motivoReprog) reg.add('Formulario BASE_CREADOR', '', '', '', 'Motivo reprogramación', '', motivoReprog.motivo + (motivoReprog.comentario ? ' — ' + motivoReprog.comentario : ''));
  reg.guardar(ss);
  // v14: registro de entregas
  try {
    var feAct = _filaEntrega(_hojaEntregas(ss), d.op);
    var nRep = (feAct ? (parseInt(feAct.v[6], 10) || 0) : 0) + (motivoReprog ? 1 : 0);
    _upsertEntrega(ss, d.op, { nombre: d.nombreOp, cliente: d.cliente, comercial: d.comercial,
      original: _esFecha(m.fecha) ? m.fecha : d.fechaEntrega, vigente: d.fechaEntrega, reprog: nRep });
    if (motivoReprog) _registrarReprog(ss, d.op, m.fecha, d.fechaEntrega, motivoReprog);
  } catch (e) {}

  _limpiarFormulario(form);
  _salirEdicion(form);

  var r = ui.alert('✅ Cambios guardados en la hoja ' + d.op,
    '¿Quieres actualizar ahora la OP en los cronogramas de las áreas?\n\n' +
    '(Se conserva lo que cada área ya llenó: estado, KG avance, fechas reales y observaciones)',
    ui.ButtonSet.YES_NO);
  if (r === ui.Button.YES) _sincronizarOPConAreas(ss, ws);
  else ui.alert('Recuerda: cuando quieras que las áreas vean los cambios, ve a la hoja ' + d.op +
                ' y usa  📤 Enviar / Actualizar OP en Áreas.');
}

function cancelarEdicion() {
  var form = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('BASE_CREADOR');
  if (form) { _limpiarFormulario(form); _salirEdicion(form); }
  SpreadsheetApp.getActiveSpreadsheet().toast('Edición cancelada, no se guardó nada.', '✖️ Torre de Control', 4);
}

function _opEnEdicion() { return PropertiesService.getUserProperties().getProperty(PROP_EDICION) || ''; }

function _salirEdicion(form) {
  PropertiesService.getUserProperties().deleteProperty(PROP_EDICION);
  _avisoEdicion(form, null);
}

function _avisoEdicion(form, op) {
  var c = form.getRange(CELDA_AVISO_EDICION);
  if (op) {
    c.setValue('✏️ EDITANDO OP ' + op + '\nEl botón guarda los cambios')
     .setBackground('#fce8b2').setFontColor('#b45f06').setFontWeight('bold')
     .setWrap(true).setHorizontalAlignment('center').setVerticalAlignment('middle');
  } else {
    c.clearContent().setBackground(null).setFontColor(null).setFontWeight('normal');
  }
}

// ============================================================
//  v9 — HOJA OP: METADATOS, RECONSTRUCCIÓN CONSERVANDO DATOS
// ============================================================
function _esHojaOP(ws) {
  if (!ws || ws.getMaxColumns() < 36) return false;
  return String(ws.getRange(1, 36).getValue()).trim() !== '';
}

function _listarOPs(ss) {
  return ss.getSheets().filter(_esHojaOP).map(function(h) { return h.getName(); });
}

function _asegurarColumnas(ws, n) {
  if (ws.getMaxColumns() < n) ws.insertColumnsAfter(ws.getMaxColumns(), n - ws.getMaxColumns());
}

function _leerMetaOP(ws) {
  _asegurarColumnas(ws, COL_META_ENVIADAS);
  var v = ws.getRange(1, 28, 1, 11).getValues()[0];   // AB..AL
  var lista = function(x) {
    return String(x || '').split(',').map(function(a) { return a.trim(); }).filter(String);
  };
  return {
    op:        String(v[0] || ws.getName()).trim(),
    nombreOp:  String(v[1]).trim(),
    cliente:   String(v[2]).trim(),
    comercial: String(v[3]).trim(),
    sede:      String(v[4]).trim(),
    numSubs:   parseInt(v[5]) || 1,
    numAreas:  parseInt(v[7]) || 1,
    areas:     lista(v[8]),
    fecha:     v[9],
    enviadas:  lista(v[10])
  };
}

/** Solo cambian datos generales (sin tocar estructura): META + sede en col G. */
function _actualizarMetaOP(ws, d) {
  ws.getRange(1, 29, 1, 5).setValues([[d.nombreOp, d.cliente, d.comercial, d.sede, d.numSubs]]);
  ws.getRange(1, COL_META_FECHA).setValue(d.fechaEntrega).setNumberFormat('dd/mm/yyyy');
  var last = ws.getLastRow();
  if (last < 2) return;
  var colD = ws.getRange(2, 4, last - 1, 1).getValues(), celdasG = [];
  var colG = _normPlanta(d.sede) === 'MIXTO' ? ws.getRange(2, 7, last - 1, 1).getValues() : null;   // v14.8
  for (var i = 0; i < colD.length; i++) {
    if (colG && _esPlanta(colG[i][0])) continue;   // v14.8: MIXTO conserva BOGOTÁ / BARRANQUILLA de cada subestructura
    if (String(colD[i][0]).trim()) celdasG.push('G' + (i + 2));
  }
  if (celdasG.length) ws.getRangeList(celdasG).setValue(d.sede);   // v14.3: una sola llamada
}

/** Recorre la hoja OP: cb(fila, area, sub, tarea, esInicioSub, valoresFila) */
function _recorrerHojaOP(ws, cb) {
  var last = ws.getLastRow();
  if (last < 2) return;
  var v = ws.getRange(2, 1, last - 1, 27).getValues();
  var area = '', s = -1;
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).trim()) { area = _areaDesdeEtiqueta(v[i][0]); s = -1; }
    var inicioSub = String(v[i][3]).trim() !== '';
    if (inicioSub) s++;
    var tarea = String(v[i][7]).trim();
    if (!area || !tarea || s < 0) continue;
    cb(i + 2, area, s, tarea, inicioSub, v[i]);
  }
}

function _areaDesdeEtiqueta(et) {
  var u = _norm(et), nombres = Object.keys(TAREAS_AREA);
  for (var i = 0; i < nombres.length; i++) if (_norm(nombres[i]) === u) return nombres[i];
  return String(et).trim();
}

/** Guarda lo que el comercial llenó a mano en la hoja OP. */
function _leerManualesOP(ws) {
  var filas = {}, subs = {};
  var metaT = _leerMetaTareas(ws), cont = {};   // v14: tareas renombradas en esta OP → nombre original
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub, v) {
    var g = area + '|' + s; cont[g] = inicioSub ? 0 : (cont[g] || 0) + 1;
    tarea = _nombreOriginalOP(metaT, area, s, cont[g], tarea);
    filas[area + '|' + s + '|' + tarea] = { I: v[8], J: v[9], Q: v[16], R: v[17], Z: v[25] };
    if (inicioSub) subs[area + '|' + s] = { E: v[4], F: v[5], G: v[6] };   // v14.8: + planta (G)
  });
  return { filas: filas, subs: subs };
}

function _restaurarManualesOP(ws, datos) {
  var last = ws.getLastRow();
  if (last < 2) return;
  var n = last - 1;
  var IJ = ws.getRange(2, 9, n, 2).getValues();
  var QR = ws.getRange(2, 17, n, 2).getValues();
  var Z  = ws.getRange(2, 26, n, 1).getValues();
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub) {
    var i = fila - 2, g = datos.filas[area + '|' + s + '|' + tarea];
    if (g) { IJ[i] = [g.I, g.J]; QR[i] = [g.Q, g.R]; Z[i] = [g.Z]; }
    if (inicioSub) {
      var sg = datos.subs[area + '|' + s];
      if (sg) ws.getRange(fila, 5, 1, 2).setValues([[sg.E, sg.F]]);
      // v14.8: en una OP MIXTO se conserva la planta elegida para cada subestructura
      if (sg && _esPlanta(sg.G) && !_esPlanta(ws.getRange(fila, 7).getValue()) && _normPlanta(ws.getRange(1, 32).getValue()) === 'MIXTO') ws.getRange(fila, 7).setValue(sg.G);
    }
  });
  ws.getRange(2, 9, n, 2).setValues(IJ);
  ws.getRange(2, 17, n, 2).setValues(QR);
  ws.getRange(2, 26, n, 1).setValues(Z);
}

/**
 * Cambió la estructura (áreas o subestructuras): se crea la hoja de nuevo
 * con _crearHojaOP y se le devuelven los datos manuales. Si algo falla, la
 * hoja original vuelve a quedar como estaba.
 */
function _reconstruirHojaOP(ss, viejo, d, m, ajustar) {
  var metaT = _leerMetaTareas(viejo);   // v14
  var datos = _leerManualesOP(viejo);
  if (ajustar) ajustar(datos, metaT);   // v14.7: solo lo usa la migración de Producción
  var idx   = viejo.getIndex();
  viejo.setName(d.op + '_respaldo_' + new Date().getTime());
  var nuevo = null;
  try {
    nuevo = _crearHojaOP(ss, d.op, d.nombreOp, d.cliente, d.comercial, d.sede, d.numSubs, 0,
                         d.areas, d.areas.length, d.fechaEntrega);
    _restaurarManualesOP(nuevo, datos);
    nuevo.getRange(1, COL_META_ENVIADAS).setValue(m.enviadas.join(','));
    // v14: se conservan las tareas No aplica / nombres (solo de áreas y subestructuras que siguen)
    if (metaT.na.length || Object.keys(metaT.nom).length) {
      var vale = function(k) { var p = k.split('|'); return d.areas.indexOf(p[0]) !== -1 && (AREAS_GENERALES.indexOf(p[0]) !== -1 || Number(p[1]) < d.numSubs); };
      var nomOk = {}; Object.keys(metaT.nom).forEach(function(k) { if (vale(k)) nomOk[k] = metaT.nom[k]; });
      _guardarMetaTareas(nuevo, { na: metaT.na.filter(vale), nom: nomOk, ant: metaT.ant || {} });
      _formatoTareasOP(nuevo);
    }
    ss.setActiveSheet(nuevo);
    ss.moveActiveSheet(idx);
    ss.deleteSheet(viejo);
  } catch (e) {
    if (nuevo) { try { ss.deleteSheet(nuevo); } catch (_) {} }
    viejo.setName(d.op);
    throw new Error('No se pudo guardar la OP (la hoja quedó como estaba): ' + e.message);
  }
  return nuevo;
}

// ============================================================
//  ENVIAR / ACTUALIZAR OP ACTIVA EN ÁREAS
// ============================================================
function enviarOPActivaAAreas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var ws = ss.getActiveSheet();
  var nombre = ws.getName();
  if (nombre === 'BASE_CREADOR' || nombre === 'Cronograma Comercial' || nombre === HOJA_REGISTRO) {
    SpreadsheetApp.getUi().alert('❌ Debes estar en la hoja de la OP.\nVe a la pestaña de la OP y vuelve a ejecutar.');
    return;
  }
  if (!_esHojaOP(ws)) {
    SpreadsheetApp.getUi().alert('❌ No se encontraron las áreas guardadas.\nEsta hoja puede ser de una versión anterior.');
    return;
  }
  _sincronizarOPConAreas(ss, ws);
}

function _leerDatosHojaOP(ws) {
  var lastRow = ws.getLastRow(), datos = [];
  if (lastRow < 2) return datos;
  var rango = ws.getRange(2, 1, lastRow - 1, 28).getValues();
  for (var i = 0; i < rango.length; i++) {
    datos.push({
      nombreSub:    rango[i][4],   // col E = Nombre SubEstructura
      kgSub:        rango[i][5],   // col F = KG_SUBESTRUCTURA
      fechaIniPlan: rango[i][8],   // col I = FECHA_INICIO_TAREA_PLANEADO
      durPlan:      rango[i][9],   // col J = DURACION_DIAS_TAREAS_PLANEADO
      fechaIniReal: rango[i][16],  // col Q = FECHA_INICIO_TAREA_REAL
      durReal:      rango[i][17]   // col R = DURACION_DIAS_TAREAS_REAL
    });
  }
  return datos;
}

/**
 * Motor único de envío:
 *  - Área donde la OP NO existe  → se crea completa (como antes).
 *  - Área donde la OP YA existe  → se ACTUALIZA en su sitio, sin tocar lo que
 *    llena el área (ESTADO, KG avance, fechas/duración reales, OBSERVACIONES).
 *    Si cambiaron las subestructuras, se agregan o quitan solo las del final.
 *  - Área que se quitó de la OP  → se pregunta antes de borrarla.
 *  Todo queda en REGISTRO_CAMBIOS.
 */
function _sincronizarOPConAreas(ss, ws) {
  var ui = SpreadsheetApp.getUi();
  var lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { ui.alert('⏳ Otra persona está enviando una OP en este momento. Intenta de nuevo en un minuto.'); return; }
  try {
    if (!_verificarPermisoAreas()) return;     // v9.1
    var m  = _leerMetaOP(ws);
    var op = m.op;
    if (!m.areas.length) { ui.alert('❌ La OP no tiene áreas guardadas.'); return; }

    // Fecha de entrega (OP antiguas no la tienen)
    var fechaEntrega = m.fecha;
    if (!_esFecha(fechaEntrega)) {
      var pr = ui.prompt('📅 Fecha de entrega al cliente',
        'La OP "' + op + '" no tiene fecha de entrega al cliente.\n' +
        'Escríbela en formato dd/mm/aaaa (o deja vacío para enviar sin fecha):',
        ui.ButtonSet.OK_CANCEL);
      if (pr.getSelectedButton() !== ui.Button.OK) return;
      var txt = pr.getResponseText().trim();
      if (txt) {
        fechaEntrega = _parseFecha(txt);
        if (!fechaEntrega) { ui.alert('❌ Fecha no válida: "' + txt + '". Usa dd/mm/aaaa.'); return; }
        ws.getRange(1, COL_META_FECHA).setValue(fechaEntrega).setNumberFormat('dd/mm/yyyy');
      } else {
        fechaEntrega = '';
      }
    }

    // KG_TOTAL = suma de KG_SUBESTRUCTURA (col F)
    var kgTotal = 0;
    if (ws.getLastRow() >= 2) {
      var colF = ws.getRange(2, 6, ws.getLastRow() - 1, 1).getValues();
      for (var ki = 0; ki < colF.length; ki++) {
        var kgVal = parseFloat(colF[ki][0]);
        if (!isNaN(kgVal) && kgVal > 0) kgTotal += kgVal;
      }
    }
    var datosHoja = _leerDatosHojaOP(ws);
    var metaT = _leerMetaTareas(ws);   // v14
    if (_produccionAntiguaEnHojaOP(ws, m)) { ui.alert(_MSG_PRODUCCION_ANTIGUA(op)); return; }   // v14.7
    var plantasSub = _plantasSubOP(ws, m);                                                       // v14.8
    var faltaPlanta = _faltaPlantaProduccion(m, plantasSub);
    if (faltaPlanta) { ui.alert('🏭 Planta de producción', faltaPlanta, ui.ButtonSet.OK); return; }

    // ---------- 1) PLAN: revisar cada cronograma antes de tocar nada ----------
    ss.toast('Revisando los cronogramas de las áreas...', '🔎 OP ' + op, 6);
    var plan = [], offset = 0;
    m.areas.forEach(function(area) {
      var T     = (TAREAS_AREA[area] || TAREAS_AREA['Diseño']).length;
      var nSubs = AREAS_GENERALES.indexOf(area) !== -1 ? 1 : m.numSubs;
      var datosArea = datosHoja.slice(offset, offset + nSubs * T);
      offset += nSubs * T;
      // v14.8: Producción puede ir a uno o dos archivos (según la planta); las demás áreas, a uno
      var destinos = area === 'Produccion' ? _destinosProduccion(m.sede, plantasSub)
                                           : [{ id: IDS_AREAS[area], planta: '', etiqueta: area }];
      destinos.forEach(function(dst) {
      var it = { area: area, id: dst.id, planta: dst.planta, etiqueta: dst.etiqueta, T: T, newSubs: nSubs, riesgos: [],
                 datos: datosArea };
      if (!it.id || it.id.indexOf('PON_AQUI') !== -1) { it.accion = 'error'; it.error = 'ID no configurado'; plan.push(it); return; }
      try {
        it.tSheet = _abrirCronograma(it.id);
        it.blk    = _bloqueOP(it.tSheet, op);
        if (area === 'Produccion') _asegurarPesosProduccion(it.tSheet.getParent());   // v14.7
        if (!it.blk) {
          it.accion = 'crear';
        } else if (area === 'Produccion' && !_esBloqueProduccionNuevo(it.tSheet, it.blk)) {   // v14.7
          it.accion = 'error';
          it.error  = 'la OP tiene la estructura antigua de Producción (5 tareas). Usa "🔁 Migrar Producción…" (solo O.P no terminadas)';
        } else if (it.blk.len % T !== 0) {
          it.accion = 'error';
          it.error  = 'la OP ocupa ' + it.blk.len + ' filas y no cuadra con ' + T + ' tareas por subestructura (revisar a mano)';
        } else {
          it.accion  = 'actualizar';
          it.oldSubs = it.blk.len / T;
          if (nSubs < it.oldSubs)
            it.riesgos = _subsConAvance(it.tSheet, it.blk.start + nSubs * T, (it.oldSubs - nSubs) * T, T, nSubs);
        }
      } catch (e) { it.accion = 'error'; it.error = e.message; }
      plan.push(it);
      });
    });

    var candidatos = (m.enviadas.length ? m.enviadas : Object.keys(IDS_AREAS))
      .filter(function(a) { return m.areas.indexOf(a) === -1; });
    // v14.8: si cambió la planta, la OP se quita del archivo de Producción que ya no le corresponde
    var archivosQuitar = [];
    candidatos.forEach(function(area) { _archivosArea(area).forEach(function(x) { archivosQuitar.push({ area: area, x: x }); }); });
    if (m.areas.indexOf('Produccion') !== -1) {
      var usados = _destinosProduccion(m.sede, plantasSub).map(function(d) { return d.id; });
      _archivosArea('Produccion').forEach(function(x) { if (usados.indexOf(x.id) === -1) archivosQuitar.push({ area: 'Produccion', x: x }); });
    }
    archivosQuitar.forEach(function(q) {
      var area = q.area, id = q.x.id;
      if (!id || id.indexOf('PON_AQUI') !== -1) return;
      try {
        var tSheet = _abrirCronograma(id), blk = _bloqueOP(tSheet, op);
        if (!blk) return;
        var T = (TAREAS_AREA[area] || TAREAS_AREA['Diseño']).length;
        plan.push({ area: area, id: id, etiqueta: q.x.etiqueta, tSheet: tSheet, blk: blk, T: T, accion: 'eliminar',
                    riesgos: _subsConAvance(tSheet, blk.start, blk.len, T, 0) });
      } catch (_) {}
    });

    // ---------- 2) CONFIRMAR ----------
    var grupo = function(acc) { return plan.filter(function(p) { return p.accion === acc; }); };

    // v11.1: distinguir "el script no está autorizado" de "la cuenta no tiene acceso al archivo del área"
    var sinAcceso = grupo('error').filter(function(p) { return _esErrorAccesoArchivo(p.error); });
    if (sinAcceso.length) {
      ui.alert('🔒 Sin acceso a archivos de áreas', _msgSinAcceso(sinAcceso.map(function(p) { return p.area; })), ui.ButtonSet.OK);
      return;
    }
    if (grupo('error').some(function(p) { return _esErrorPermiso(p.error); })) {
      ui.alert('🔐 Falta autorizar el script', _MSG_PERMISOS, ui.ButtonSet.OK);
      return;
    }
    if (!grupo('crear').length && !grupo('actualizar').length && !grupo('eliminar').length) {
      ui.alert('❌ No se pudo procesar ninguna área',
        grupo('error').map(function(p) { return '• ' + p.area + ': ' + p.error; }).join('\n'), ui.ButtonSet.OK);
      return;
    }
    var lin = ['OP ' + op + ' – "' + m.nombreOp + '"',
               'KG Total: ' + kgTotal.toLocaleString('es-CO') + ' kg  ·  Fecha entrega: ' + _fmtFecha(fechaEntrega), ''];
    if (grupo('crear').length)
      lin.push('🆕 Se ENVÍA por primera vez a:\n   ' + grupo('crear').map(function(p) { return p.etiqueta || p.area; }).join(', '));
    if (grupo('actualizar').length) {
      lin.push('🔄 Se ACTUALIZA (se conserva estado, KG avance, fechas reales y observaciones):');
      grupo('actualizar').forEach(function(p) {
        var t = '   • ' + (p.etiqueta || p.area);
        if (p.newSubs > p.oldSubs) t += '  (+' + (p.newSubs - p.oldSubs) + ' subestructura/s nueva/s)';
        if (p.newSubs < p.oldSubs) t += '  (−' + (p.oldSubs - p.newSubs) + ' subestructura/s se borran)';
        if (p.riesgos.length) t += '\n       ⚠️ con avance: ' + p.riesgos.join(', ');
        lin.push(t);
      });
    }
    if (grupo('eliminar').length) {
      lin.push('🗑 Se QUITA la OP de (te pediré confirmar aparte):');
      grupo('eliminar').forEach(function(p) {
        lin.push('   • ' + (p.etiqueta || p.area) + (p.riesgos.length ? '  ⚠️ con avance: ' + p.riesgos.join(', ') : ''));
      });
    }
    if (grupo('error').length)
      lin.push('❌ No se puede en:\n' + grupo('error').map(function(p) { return '   • ' + (p.etiqueta || p.area) + ': ' + p.error; }).join('\n'));
    lin.push('', '¿Continuar?');
    if (ui.alert('📤 Enviar / Actualizar OP en Áreas', lin.join('\n'), ui.ButtonSet.YES_NO) !== ui.Button.YES) return;

    grupo('eliminar').forEach(function(p) {
      var r = ui.alert('🗑 Quitar OP ' + op + ' de ' + (p.etiqueta || p.area),
        'Se borrarán ' + p.blk.len + ' filas de la OP en el Cronograma de ' + (p.etiqueta || p.area) + '.' +
        (p.riesgos.length ? '\n\n⚠️ Esas filas tienen avance registrado por el área: ' + p.riesgos.join(', ') : '') +
        '\n\n¿Quitarla?', ui.ButtonSet.YES_NO);
      if (r !== ui.Button.YES) p.accion = 'omitir';
    });

    // ---------- 3) EJECUTAR ----------
    var reg = _nuevoRegistro(op);
    var creadas = [], actualizadas = [], quitadasOk = [], omitidas = [], fallidas = [], pendientes = [];   // v14.16: pendientes
    var trabajo = plan.filter(function(p) { return p.accion !== 'error' && p.accion !== 'omitir'; });
    grupo('error').forEach(function(p) { fallidas.push((p.etiqueta || p.area) + ': ' + p.error); });
    grupo('omitir').forEach(function(p) { omitidas.push(p.etiqueta || p.area); });

    trabajo.forEach(function(p, i) {
      var nom = p.etiqueta || p.area;   // v14.8: "Produccion · BOGOTÁ" cuando hay dos archivos
      ss.toast('Área ' + (i + 1) + ' de ' + trabajo.length + '...', '📤 ' + nom, 4);
      var origen = 'Cronograma ' + nom;
      _PENDIENTES_COMBINAR = [];                       // v14.16
      var restaurarFiltro = function() { return ''; };
      try {
        restaurarFiltro = _soltarFiltro(p.tSheet);     // v14.16: quita el filtro general (se repone abajo)
        if (p.accion === 'crear') {
          _enviarAPlantillaArea(p.id, p.area, op, m.nombreOp, m.cliente, m.comercial, m.sede,
                                m.numSubs, m.numAreas, kgTotal, p.datos, fechaEntrega, p.tSheet, plantasSub);   // v14.8
          reg.add(origen, p.area, '', '', 'OP', '', 'enviada (' + p.newSubs + ' subestructura/s)');
          _aplicarTareasEnArea(p.tSheet, p.area, op, metaT, function(area, sub, tarea, campo, antes, despues) {   // v14
            reg.add(origen, area, sub, tarea, campo, antes, despues);
          });
          _grisOtraPlanta(p.tSheet, op, p.planta, m.sede, plantasSub, p.T);   // v14.8
          creadas.push(nom);
        } else if (p.accion === 'actualizar') {
          var ctx = _ctxArea(p.tSheet, p.area, op, m.nombreOp, m.cliente, m.comercial, m.sede,
                             m.numSubs, m.numAreas, kgTotal, p.datos, fechaEntrega);
          ctx.sedesSub = plantasSub;   // v14.8
          var n = _actualizarOPEnArea(p.tSheet, ctx, p.blk, function(area, sub, tarea, campo, antes, despues) {
            reg.add(origen, area, sub, tarea, campo, antes, despues);
          });
          // v14: tareas No aplica / nombres en esta OP
          n += _aplicarTareasEnArea(p.tSheet, p.area, op, metaT, function(area, sub, tarea, campo, antes, despues) {
            reg.add(origen, area, sub, tarea, campo, antes, despues);
          });
          _grisOtraPlanta(p.tSheet, op, p.planta, m.sede, plantasSub, p.T);   // v14.8
          actualizadas.push(nom + (n ? ' (' + n + ' cambio/s)' : ' (sin cambios)'));
        } else if (p.accion === 'eliminar') {
          p.tSheet.deleteRows(p.blk.start, p.blk.len);
          reg.add(origen, p.area, '', '', 'OP', 'en cronograma (' + p.blk.len + ' filas)', 'eliminada');
          quitadasOk.push(nom);
        }
        SpreadsheetApp.flush();   // v14.16: cualquier error de Google sale aquí, dentro del try
      } catch (e) {
        fallidas.push(nom + ': ' + e.message);
        reg.add(origen, p.area, '', '', 'ERROR al ' + p.accion, '', e.message);   // v14.16
      } finally {
        var avisoFiltro = restaurarFiltro(p.blk ? p.blk.start : null);   // v14.16: el filtro queda como estaba (ampliado)
        if (avisoFiltro) { pendientes.push(nom + ': ' + avisoFiltro); reg.add(origen, p.area, '', '', 'Filtro', '', avisoFiltro); }
        if (_PENDIENTES_COMBINAR.length) {
          var txtC = _PENDIENTES_COMBINAR.length + ' celda/s sin combinar (' + _PENDIENTES_COMBINAR[0].split(': ').slice(1).join(': ') +
                     '). Posible vista de filtro guardada que cruza la O.P.: ajústala o quítala y vuelve a Enviar / Actualizar.';
          pendientes.push(nom + ': ' + txtC);
          reg.add(origen, p.area, '', '', 'Celdas sin combinar', '', _PENDIENTES_COMBINAR.join(' | '));
        }
      }
    });

    // Áreas donde la OP quedó publicada (v14.8: "Produccion · BOGOTÁ" cuenta como "Produccion")
    var base = function(a) { return a.split(' (')[0].split(' · ')[0]; };
    var publicadas = creadas.concat(actualizadas).map(base);
    var enviadas = m.enviadas.slice();
    publicadas.forEach(function(a) {
      if (enviadas.indexOf(a) === -1) enviadas.push(a);
    });
    enviadas = enviadas.filter(function(a) {
      return quitadasOk.map(base).indexOf(a) === -1 || publicadas.indexOf(a) !== -1;
    });
    ws.getRange(1, COL_META_ENVIADAS).setValue(_ordenarAreas(enviadas).join(','));
    reg.guardar(ss);

    var msg = '✅ OP ' + op + '\n';
    if (creadas.length)      msg += '\n🆕 Enviada a: ' + creadas.join(', ');
    if (actualizadas.length) msg += '\n🔄 Actualizada en: ' + actualizadas.join(', ');
    if (quitadasOk.length)   msg += '\n🗑 Quitada de: ' + quitadasOk.join(', ');
    if (omitidas.length)     msg += '\n⏭ No se quitó de: ' + omitidas.join(', ');
    if (pendientes.length)   msg += '\n\n🟡 Quedó pendiente (se completa al volver a Enviar / Actualizar):\n' + pendientes.join('\n');   // v14.16
    if (fallidas.length)     msg += '\n\n⚠️ Falló en (se puede volver a ejecutar sin duplicar):\n' + fallidas.join('\n');
    if (reg.n())             msg += '\n\n📋 ' + reg.n() + ' cambio/s anotados en "' + HOJA_REGISTRO + '".';
    ui.alert(msg);
  } finally {
    lock.releaseLock();
  }
}

// ============================================================
//  CREAR HOJA OP INTERNA
// ============================================================
function _crearHojaOP(ss, op, nombreOp, cliente, comercial, sede, numSubs, kgTotal, areasSeleccionadas, numAreas, fechaEntrega) {
  var ws = ss.insertSheet(op);

  // Headers actualizados con nueva estructura
  var headers = [
    'PROCESO','PORCENTAJE_PARTICIPACIÓN_POR_ÁREA','PORCENTAJE_PARTICIPACIÓN_POR_SUBESTRUCTURA',
    '# SubEstructura','Nombre SubEstructura',
    'KG_SUBESTRUCTURA',           // col F — NUEVO (kg de cada sub)
    'Sede','Descripción Tareas',
    'FECHA_INICIO_TAREA_PLANEADO','DURACION_DIAS_TAREAS_PLANEADO','FECHA_FIN_TAREA_PLANEADO',
    'TOTAL_DIAS_TAREA_PLANEADO','%_TAREA_PLANEADO','%_TAREAS_INDIVIDUALES_PLANEADO',
    '%_TAREAS_INDIVIDUALES_PLANEADO_DESAGREGADO','%_TAREAS_INDIVIDUALES_PLANEADO_ACUMULADO',
    'FECHA_INICIO_TAREA_REAL','DURACION_DIAS_TAREAS_REAL','FECHA_FIN_TAREA_REAL',
    'TOTAL_DIAS_TAREA_REAL','%_TAREA_REAL','%_TAREAS_INDIVIDUALES_REAL',
    '%_TAREAS_INDIVIDUALES_REAL_DESAGREGADO','%_TAREAS_INDIVIDUALES_REAL_ACUMULADO',
    '%_DE_CUMPLIMIENTO_VS_PLANEACION','OBSERVACIONES','KPI Individual',
    // Columnas ocultas META
    'META_OP','META_NOMBRE','META_CLIENTE','META_COMERCIAL','META_SEDE','META_SUBS',
    'META_KG_TOTAL',              // col AH — NUEVO
    'META_AREAS_N','META_AREAS_LIST',
    'META_FECHA_ENTREGA',         // col AK — v8
    'META_AREAS_ENVIADAS'         // col AL — v9 (áreas donde ya está publicada)
  ];

  ws.getRange(1, 1, 1, headers.length).setValues([headers]);
  ws.getRange(1, 1, 1, 26).setBackground('#2F75B5').setFontColor('#FFFFFF').setFontWeight('bold').setWrap(true);

  // Guardar metadatos (ahora en columnas AB..AJ)
  ws.getRange(1, 28).setValue(op);
  ws.getRange(1, 29).setValue(nombreOp);
  ws.getRange(1, 30).setValue(cliente);
  ws.getRange(1, 31).setValue(comercial);
  ws.getRange(1, 32).setValue(sede);
  ws.getRange(1, 33).setValue(numSubs);
  ws.getRange(1, 34).setValue(0);  // KG_TOTAL se calcula dinámicamente al enviar (suma col F)
  ws.getRange(1, 35).setValue(numAreas);
  ws.getRange(1, 36).setValue(areasSeleccionadas.join(','));
  ws.getRange(1, COL_META_FECHA).setValue(_esFecha(fechaEntrega) ? fechaEntrega : '').setNumberFormat('dd/mm/yyyy'); // v8
  ws.getRange(1, COL_META_ENVIADAS).setValue('');                                  // v9
  ws.hideColumns(27, 12);
  ws.setFrozenRows(1);
  ws.setFrozenColumns(1);

  var currentRow = 2;

  for (var ai = 0; ai < areasSeleccionadas.length; ai++) {
    var area = areasSeleccionadas[ai];
    var tareas = TAREAS_AREA[area] || TAREAS_AREA['Diseño'];
    var TAREAS_POR_SUB = tareas.length;
    var areaStartRow = currentRow;

    // v3: Áreas generales solo crean 1 subestructura en la hoja interna
    var numSubsEfectivo = (AREAS_GENERALES.indexOf(area) !== -1) ? 1 : numSubs;

    for (var s = 0; s < numSubsEfectivo; s++) {
      var subLabel   = op + '_' + (s + 1);
      var subStartRow = currentRow;
      var kgSubDefault = 0; // El usuario edita KG_SUBESTRUCTURA manualmente en la hoja OP

      for (var tIdx = 0; tIdx < tareas.length; tIdx++) {
        var descTarea    = tareas[tIdx][0];
        var r            = currentRow;
        var isFirstDeArea = (s === 0 && tIdx === 0);
        var isFirstDeSub  = (tIdx === 0);

        if (isFirstDeArea) ws.getRange(r, 1).setValue(area.toUpperCase());
        if (isFirstDeArea) ws.getRange(r, 2).setValue(1/numAreas).setNumberFormat('0.00%');
        if (isFirstDeSub)  ws.getRange(r, 3).setValue((1/numAreas)/numSubsEfectivo).setNumberFormat('0.00%');
        if (isFirstDeSub)  ws.getRange(r, 4).setValue(subLabel);
        if (isFirstDeSub)  ws.getRange(r, 5).setValue('Nombre ' + (s+1));
        if (isFirstDeSub)  ws.getRange(r, 6).setValue(kgSubDefault); // KG_SUBESTRUCTURA
        if (isFirstDeSub)  ws.getRange(r, 7).setValue(sede);
        ws.getRange(r, 8).setValue(descTarea);

        // Fecha fin plan
        ws.getRange(r, 11).setFormula('=IF(OR(I' + r + '="",J' + r + '=0),"",WORKDAY.INTL(I' + r + ',J' + r + '-1,1,DIAS_FESTIVOS!A3:A20))');

        if (isFirstDeSub) {
          ws.getRange(r, 12).setFormula('=SUM(J' + subStartRow + ':J' + (subStartRow+TAREAS_POR_SUB-1) + ')');
          ws.getRange(r, 13).setFormula('=IF(L' + r + '=0,"",100%/L' + r + ')');
        }
        ws.getRange(r, 14).setFormula('=IF(J' + r + '="","",J' + r + '*M$' + subStartRow + ')');
        ws.getRange(r, 15).setFormula('=IF(N' + r + '="","",N' + r + '*C' + subStartRow + ')');
        if (tIdx === 0) {
          ws.getRange(r, 16).setFormula('=O' + r);
        } else {
          ws.getRange(r, 16).setFormula('=P' + (r-1) + '+O' + r);
        }

        // Fecha fin real
        ws.getRange(r, 19).setFormula('=IF(OR(Q' + r + '="",R' + r + '=0),"",WORKDAY.INTL(Q' + r + ',R' + r + '-1,1,DIAS_FESTIVOS!A3:A20))');

        if (isFirstDeSub) {
          ws.getRange(r, 20).setFormula('=SUM(R' + subStartRow + ':R' + (subStartRow+TAREAS_POR_SUB-1) + ')');
          ws.getRange(r, 21).setFormula('=IF(T' + r + '=0,"",100%/T' + r + ')');
        }
        ws.getRange(r, 22).setFormula('=IF(R' + r + '="","",R' + r + '*U$' + subStartRow + ')');
        ws.getRange(r, 23).setFormula('=IF(V' + r + '="","",V' + r + '*C' + subStartRow + ')');
        if (tIdx === 0) {
          ws.getRange(r, 24).setFormula('=W' + r);
        } else {
          ws.getRange(r, 24).setFormula('=X' + (r-1) + '+W' + r);
        }
        ws.getRange(r, 25).setFormula('=IF(OR(I' + r + '="",J' + r + '=0),"",IFERROR(MIN(1,J' + r + '/(R' + r + '+(Q' + r + '-I' + r + '))),0))');
        ws.getRange(r, 27).setFormula('=IF(OR(I' + r + '="",Q' + r + '=""),"",Y' + r + ')');

        currentRow++;
      }

      var colsMerge = [3, 4, 5, 6, 7, 12, 13, 20, 21]; // col 6 = KG_SUB
      for (var mc = 0; mc < colsMerge.length; mc++) {
        try {
          ws.getRange(subStartRow, colsMerge[mc], TAREAS_POR_SUB, 1).mergeVertically();
          ws.getRange(subStartRow, colsMerge[mc], TAREAS_POR_SUB, 1).setVerticalAlignment('middle');
        } catch(_) {}
      }
    }

    var areaRowCount = currentRow - areaStartRow;
    if (areaRowCount > 1) {
      try {
        ws.getRange(areaStartRow, 1, areaRowCount, 1).mergeVertically();
        ws.getRange(areaStartRow, 1, areaRowCount, 1)
          .setBackground('#2F75B5').setFontColor('#FFFFFF')
          .setFontWeight('bold').setVerticalAlignment('middle').setHorizontalAlignment('center');
      } catch(_) {}
      try {
        ws.getRange(areaStartRow, 2, areaRowCount, 1).mergeVertically();
        ws.getRange(areaStartRow, 2, areaRowCount, 1).setVerticalAlignment('middle').setHorizontalAlignment('center');
      } catch(_) {}
    }
  }

  var dataRows = currentRow - 2;
  if (dataRows > 0) {
    ws.getRange(2, 9,  dataRows, 1).setNumberFormat('dd/mm/yyyy');
    ws.getRange(2, 11, dataRows, 1).setNumberFormat('dd/mm/yyyy');
    ws.getRange(2, 17, dataRows, 1).setNumberFormat('dd/mm/yyyy');
    ws.getRange(2, 19, dataRows, 1).setNumberFormat('dd/mm/yyyy');
    ws.getRange(2, 6,  dataRows, 1).setNumberFormat('#,##0 "kg"');   // formato kg
    ws.getRange(2, 13, dataRows, 5).setNumberFormat('0.00%');
    ws.getRange(2, 21, dataRows, 4).setNumberFormat('0.00%');
    ws.getRange(2, 25, dataRows, 1).setNumberFormat('0.00%');
  }

  ws.setColumnWidth(1, 110); ws.setColumnWidth(2, 80);  ws.setColumnWidth(3, 90);
  ws.setColumnWidth(4, 75);  ws.setColumnWidth(5, 130); ws.setColumnWidth(6, 100);
  ws.setColumnWidth(7, 100); ws.setColumnWidth(8, 170);
  if (_normPlanta(sede) === 'MIXTO') _prepararPlantasMixto(ws);   // v14.8
  return ws;
}

// ============================================================
//  ENVIAR DATOS A LA PLANTILLA DE ÁREA
//  v9: dividido en piezas reutilizables para poder CREAR y ACTUALIZAR
//      con exactamente las mismas fórmulas de antes.
// ============================================================

/**
 * v14.16 — Quita el filtro general del Cronograma mientras Comercial escribe y devuelve una
 * función que lo vuelve a poner con el mismo rango (ampliado a las filas nuevas) y los mismos
 * criterios. La función devuelve '' si todo quedó bien o un aviso. Sin filtro: no hace nada.
 * (v14.10 solo quitaba los criterios; el borde del filtro seguía impidiendo combinar.)
 */
function _soltarFiltro(sh) {
  var nada = function() { return ''; };
  var f = null;
  try { f = sh && sh.getFilter(); } catch (e) { return nada; }
  if (!f) return nada;
  var r = f.getRange(), r0 = r.getRow(), c0 = r.getColumn(), nC = r.getNumColumns(), fin = r.getLastRow();
  var ultAntes = sh.getLastRow(), crit = {};
  for (var c = c0; c < c0 + nC; c++) {
    try { var k = f.getColumnFilterCriteria(c); if (k) crit[c] = k; } catch (_) {}
  }
  f.remove();
  SpreadsheetApp.flush();
  return function(filaCambio) {
    try {
      SpreadsheetApp.flush();
      if (sh.getFilter()) return '';   // alguien ya puso uno mientras tanto: se respeta
      var ultDespues = sh.getLastRow(), delta = ultDespues - ultAntes, nuevoFin;
      if (fin >= ultAntes)                           nuevoFin = Math.max(fin + delta, ultDespues);   // cubría todo: se amplía
      else if (filaCambio && filaCambio <= fin)      nuevoFin = fin + delta;                          // cambio dentro del rango
      else                                           nuevoFin = fin;
      var intentos = [_finSinCortar(sh, c0, nC, nuevoFin, r0), _finSinCortar(sh, c0, nC, ultDespues, r0)];
      var ultimoError = '';
      for (var t = 0; t < intentos.length; t++) {
        try {
          var nf = sh.getRange(r0, c0, intentos[t] - r0 + 1, nC).createFilter();
          Object.keys(crit).forEach(function(col) {
            try { nf.setColumnFilterCriteria(Number(col), crit[col]); } catch (_) {}
          });
          SpreadsheetApp.flush();
          return '';
        } catch (e) { ultimoError = e.message; try { if (sh.getFilter()) sh.getFilter().remove(); } catch (_) {} }
      }
      return 'no se pudo volver a poner el filtro (' + ultimoError + ')';
    } catch (e) {
      Logger.log('No se pudo restaurar el filtro de ' + sh.getName() + ': ' + e.message);
      return 'no se pudo volver a poner el filtro (' + e.message + ')';
    }
  };
}

/** v14.16: fila final de un filtro que no corte celdas combinadas (Google no deja crearlo así). */
function _finSinCortar(sh, c0, nC, fin, r0) {
  fin = Math.min(Math.max(fin, r0 + 1), sh.getMaxRows());
  for (var vuelta = 0; vuelta < 20; vuelta++) {
    var mx = fin;
    sh.getRange(fin, c0, 1, nC).getMergedRanges().forEach(function(m) { mx = Math.max(mx, m.getLastRow()); });
    if (mx === fin) return fin;
    fin = Math.min(mx, sh.getMaxRows());
  }
  return fin;
}

/** v14.16: ¿el rango ya es exactamente una celda combinada? */
function _yaCombinado(rg) {
  var ms = rg.getMergedRanges();
  return ms.length === 1 && ms[0].getA1Notation() === rg.getA1Notation();
}

var _PENDIENTES_COMBINAR = [];   // v14.16: combinaciones que no se pudieron hacer en el área en curso

/**
 * v14.16: combina en vertical cada rango (columna de un bloque) y lo confirma con flush, para que
 * un error salga AQUÍ y no más adelante. Si falla, sigue rango por rango y anota los que no se
 * pudieron (p. ej. una vista de filtro guardada que cruza el bloque). romper = breakApart antes.
 */
function _combinarSeguro(rangos, romper) {
  SpreadsheetApp.flush();   // lo escrito antes queda guardado aunque una combinación falle
  try {
    rangos.forEach(function(rg) {
      if (romper) rg.breakApart();
      if (romper || !_yaCombinado(rg)) rg.mergeVertically();
      rg.setVerticalAlignment('middle');
    });
    SpreadsheetApp.flush();
    return 0;
  } catch (e) {
    var fallos = 0;
    rangos.forEach(function(rg) {
      try {
        if (_yaCombinado(rg)) { rg.setVerticalAlignment('middle'); return; }
        if (romper) rg.breakApart();
        rg.mergeVertically().setVerticalAlignment('middle');
        SpreadsheetApp.flush();
      } catch (e2) {
        fallos++;
        _PENDIENTES_COMBINAR.push(rg.getA1Notation() + ': ' + e2.message);
      }
    });
    return fallos;
  }
}

function _abrirCronograma(spreadsheetId) {
  var tSheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName('Cronograma');
  if (!tSheet) throw new Error('Hoja "Cronograma" no encontrada');
  return tSheet;
}

/** Ubica el bloque de filas de una OP en el Cronograma: {start, len} o null. */
function _bloqueOP(tSheet, op) {
  var last = tSheet.getLastRow();
  if (last < FILA_INICIO_CRONO) return null;
  var n = last - FILA_INICIO_CRONO + 1;
  var colB = tSheet.getRange(FILA_INICIO_CRONO, 2, n, 1).getValues();
  var colN = tSheet.getRange(FILA_INICIO_CRONO, 14, n, 1).getValues();
  var objetivo = String(op).trim();
  // v12: como el original, se toma la ÚLTIMA aparición de la O.P (búsqueda de abajo hacia arriba)
  for (var i = n - 1; i >= 0; i--) {
    if (String(colB[i][0]).trim() !== objetivo) continue;
    var j = i + 1;
    while (j < n && String(colB[j][0]).trim() === '' && String(colN[j][0]).trim() !== '') j++;
    return { start: FILA_INICIO_CRONO + i, len: j - i };
  }
  return null;
}

/** Subestructuras (dentro de un rango de filas) donde el área ya registró avance. */
function _subsConAvance(tSheet, start, nFilas, T, s0) {
  if (nFilas <= 0) return [];
  var v = tSheet.getRange(start, 1, nFilas, 29).getValues();
  var out = [];
  for (var b = 0; b * T < nFilas; b++) {
    var con = false;
    for (var t = 0; t < T && b * T + t < nFilas; t++) {
      var row = v[b * T + t];
      var estado = String(row[15]).trim();                         // P = ESTADO
      if (estado ||                                                // v14.13: cualquier estado cuenta (antes se excluía "En pausa")
          (parseFloat(row[18]) > 0) ||                              // S = KG avance
          String(row[28]).trim() !== '') { con = true; break; }     // AC = OBSERVACIONES
    }
    if (con) out.push('Sub ' + (s0 + b + 1) + (String(v[b * T][10]).trim() ? ' (' + String(v[b * T][10]).trim() + ')' : ''));
  }
  return out;
}

/** Contexto común de un área (columnas corridas, tareas, KG...). */
function _ctxArea(tSheet, area, op, nombreOp, cliente, comercial, sede, numSubs, numAreas, kgTotal, datosHoja, fechaEntrega) {
  var colFecha = _columnaFechaEntrega(tSheet);     // v8
  var k        = _offsetPlaneado(tSheet);          // v8
  var tareas   = TAREAS_AREA[area] || TAREAS_AREA['Diseño'];
  var T        = tareas.length;
  var numSubsEf = (AREAS_GENERALES.indexOf(area) !== -1) ? 1 : numSubs;
  datosHoja = datosHoja || [];

  var kgTotalArea = 0;
  for (var si = 0; si < numSubsEf; si++) {
    var idx = si * T;
    if (idx < datosHoja.length) {
      var kgSi = parseFloat(datosHoja[idx].kgSub);
      if (!isNaN(kgSi) && kgSi > 0) kgTotalArea += kgSi;
    }
  }
  if (kgTotalArea === 0) kgTotalArea = kgTotal;

  return {
    area: area, op: op, nombreOp: nombreOp, cliente: cliente, comercial: comercial, sede: sede,
    numAreas: numAreas, kgTotal: kgTotal, kgTotalArea: kgTotalArea, datosHoja: datosHoja,
    fechaEntrega: fechaEntrega, tareas: tareas, T: T, numSubsEf: numSubsEf,
    mes: _getNombreMes(), tipoArea: TIPO_AREA[area] || 'B', asFilas: AS_FILAS[area] || {},
    colFecha: colFecha, k: k,
    P:  function(n) { return n >= 30 ? n + k : n; },
    PL: function(n) { return _colLetra(n >= 30 ? n + k : n); },
    opStartRow: null
  };
}

function _kgSubCtx(ctx, s) {
  var d = ctx.datosHoja[s * ctx.T];
  if (d && d.kgSub) return parseFloat(d.kgSub) || 0;
  return ctx.numSubsEf > 0 ? ctx.kgTotal / ctx.numSubsEf : ctx.kgTotal;
}

/** Escribe UNA subestructura completa (mismas fórmulas que v8). */
function _escribirSub(tSheet, ctx, s, subStart) {
  var tareas = ctx.tareas, TAREAS_POR_SUB = ctx.T, P = ctx.P, PL = ctx.PL;
  var opStartRow = ctx.opStartRow;
  var kgSub = _kgSubCtx(ctx, s);

  for (var tIdx = 0; tIdx < tareas.length; tIdx++) {
    var descTarea   = tareas[tIdx][0];
    var responsable = tareas[tIdx][1];
    var r           = subStart + tIdx;
    var isFirst     = (s === 0 && tIdx === 0);
    var isFirstSub  = (tIdx === 0);

    var datoFila        = ctx.datosHoja[s * TAREAS_POR_SUB + tIdx] || null;
    var nombreSubManual = datoFila ? datoFila.nombreSub    : '';
    var fechaIniPlan    = datoFila ? datoFila.fechaIniPlan : '';
    var durPlan         = datoFila ? datoFila.durPlan      : '';
    var fechaIniReal    = datoFila ? datoFila.fechaIniReal : '';
    var durReal         = datoFila ? datoFila.durReal      : '';

    if (isFirstSub) tSheet.getRange(r, 1).setValue(ctx.mes);
    tSheet.getRange(r, 2).setValue(isFirst ? ctx.op : '');
    tSheet.getRange(r, 3).setValue(isFirst ? ctx.nombreOp : '');
    tSheet.getRange(r, 4).setValue(isFirst ? ctx.cliente : '');
    tSheet.getRange(r, 5).setValue(isFirst ? ctx.comercial : '');

    if (isFirst) {
      tSheet.getRange(r, 6).setValue(ctx.kgTotalArea);
      tSheet.getRange(r, 6).setNumberFormat('#,##0 "kg"');
      tSheet.getRange(r, 7).setValue(ctx.numAreas);
      tSheet.getRange(r, 8).setValue(ctx.numAreas > 0 ? 1/ctx.numAreas : 0);
      tSheet.getRange(r, 8).setNumberFormat('0.00%');
    }

    if (isFirstSub) {
      tSheet.getRange(r, 9).setFormula('=((L' + r + '*100%)/F' + opStartRow + ')/G' + opStartRow);
      tSheet.getRange(r, 9).setNumberFormat('0.00%');
      tSheet.getRange(r, 10).setFormula('=I' + r + '*R' + r);
      tSheet.getRange(r, 10).setNumberFormat('0.00%');
      tSheet.getRange(r, 11).setValue(nombreSubManual || ('Nombre ' + (s+1)));
      tSheet.getRange(r, 12).setValue(kgSub);
      tSheet.getRange(r, 12).setNumberFormat('#,##0 "kg"');
      tSheet.getRange(r, 13).setValue(_sedeSubCtx(ctx, s));   // v14.8: planta de la subestructura
    }

    tSheet.getRange(r, 14).setValue(descTarea);
    tSheet.getRange(r, 15).setValue(responsable);
    tSheet.getRange(r, 16).setValue('Abierto');   // v13: estado inicial real (antes 'En pausa')

    // Col Q (%_APORTE_TAREA)
    if (ctx.tipoArea === 'A') {
      var pt = (tareas[tIdx][2]||0).toString().replace('.',',');
      var pp = (tareas[tIdx][3]||0).toString().replace('.',',');
      var pr = (tareas[tIdx][4]||0).toString().replace('.',',');
      tSheet.getRange(r, 17).setValue('=IF(P' + r + '="Terminado";' + pt + ';IF(P' + r + '="En Proceso";' + pp + ';IF(P' + r + '="Reproceso";' + pr + ';0)))');
    } else {
      var asRow = ctx.asFilas[descTarea] || null;
      if (asRow) {
        tSheet.getRange(r, 17).setFormula("='Assignees and Status'!B" + asRow + '%*T' + r);
      } else {
        var pt2 = (tareas[tIdx][2]||0).toString().replace('.',',');
        var pp2 = (tareas[tIdx][3]||0).toString().replace('.',',');
        tSheet.getRange(r, 17).setValue('=IF(P' + r + '="Terminado";' + pt2 + ';IF(P' + r + '="En Proceso";' + pp2 + ';0))');
      }
    }
    tSheet.getRange(r, 17).setNumberFormat('0.00%');

    // Col S = KG_AVANCE_ACUMULADO — valor manual del área (sin fórmula, evita circularidad)
    tSheet.getRange(r, 19).setNumberFormat('#,##0.00 "kg"');

    tSheet.getRange(r, 18).setNumberFormat('0.00%');
    tSheet.getRange(r, 20).setFormula('=S' + r + '/L' + subStart);

    if (fechaIniReal && fechaIniReal instanceof Date && fechaIniReal.getFullYear() > 1900) {
      tSheet.getRange(r, 21).setValue(fechaIniReal).setNumberFormat('dd/mm/yyyy');
    } else if (isFirstSub) {
      // v13: sin inicio real automático (antes '=' + PL(30) + r, copia del inicio planeado).
      //      Queda vacío hasta que el área registre cuándo empezó realmente.
    } else {
      // v13: se encadena solo si la tarea anterior ya tiene fin real (antes daba 01/01/1900 si estaba vacía)
      tSheet.getRange(r, 21).setValue('=IF(W' + (r-1) + '="";"";WORKDAY(W' + (r-1) + ';1;DIAS_FESTIVOS!$A$3:$A$20))');
    }

    if (durReal && typeof durReal === 'number' && durReal > 0) {
      tSheet.getRange(r, 22).setValue(durReal);
    }

    tSheet.getRange(r, 23).setValue('=IF(OR(U' + r + '="";V' + r + '=0);"";WORKDAY.INTL(U' + r + ';V' + r + '-1;1;DIAS_FESTIVOS!$A$3:$A$20))');

    tSheet.getRange(r, 26).setValue(_fx(tSheet, '=IF(P' + r + '="' + ESTADO_NO_APLICA + '",0,V' + r + '*Y$' + subStart + ')'));   // v14.9
    if (tIdx === 0) tSheet.getRange(r, 27).setFormula('=Z' + r);
    else            tSheet.getRange(r, 27).setFormula('=AA' + (r-1) + '+Z' + r);
    tSheet.getRange(r, 28).setValue(_fx(tSheet, '=IFERROR(' + PL(33) + r + '/X' + r + ',"")'));   // v14.9
    tSheet.getRange(r, 28).setNumberFormat('0.00%');

    if (fechaIniPlan && fechaIniPlan instanceof Date && fechaIniPlan.getFullYear() > 1900) {
      tSheet.getRange(r, P(30)).setValue(fechaIniPlan).setNumberFormat('dd/mm/yyyy');
    }
    if (durPlan && typeof durPlan === 'number' && durPlan > 0) {
      tSheet.getRange(r, P(31)).setValue(durPlan);
    }
    tSheet.getRange(r, P(32)).setValue('=IF(OR(' + PL(30) + r + '="";' + PL(31) + r + '=0);"";WORKDAY.INTL(' + PL(30) + r + ';' + PL(31) + r + '-1;1;DIAS_FESTIVOS!$A$3:$A$20))');

    tSheet.getRange(r, P(35)).setValue(_fx(tSheet, '=IF(P' + r + '="' + ESTADO_NO_APLICA + '",0,' + PL(31) + r + '*' + PL(34) + '$' + subStart + ')'));   // v14.9
    if (isFirstSub) tSheet.getRange(r, P(36)).setFormula('=' + PL(35) + r);
    else            tSheet.getRange(r, P(36)).setFormula('=' + PL(36) + (r-1) + '+' + PL(35) + r);
  }

  // Fórmulas de resumen de la subestructura
  setSubSummaryFormulas(tSheet, subStart, TAREAS_POR_SUB, ctx.k);

  // Merges
  var mergeCols = [1, 6, 9, 10, 11, 12, 13, 18, 24, 25, 28, P(33), P(34)];
  _combinarSeguro(mergeCols.map(function(c) { return tSheet.getRange(subStart, c, TAREAS_POR_SUB, 1); }), false);   // v14.16

  var bloqueRange = tSheet.getRange(subStart, 1, TAREAS_POR_SUB, Math.max(P(36), ctx.colFecha));
  bloqueRange.setBorder(true,true,true,true,null,null,'#000000',SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  bloqueRange.setBorder(null,null,null,null,true,true,'#000000',SpreadsheetApp.BorderStyle.SOLID);
}

/** Merges de la OP completa, formatos de fecha y FECHA_ENTREGA_CLIENTE. */
function _cerrarBloqueOP(tSheet, ctx, start, len) {
  var P = ctx.P;
  var mergeColsOp = [2, 3, 4, 5, 6, 7, 8];
  _combinarSeguro(mergeColsOp.map(function(c) { return tSheet.getRange(start, c, len, 1); }), true);   // v14.16

  tSheet.getRange(start, 21, len, 1).setNumberFormat('dd/mm/yyyy');
  tSheet.getRange(start, 23, len, 1).setNumberFormat('dd/mm/yyyy');
  tSheet.getRange(start, P(30), len, 1).setNumberFormat('dd/mm/yyyy');
  tSheet.getRange(start, P(32), len, 1).setNumberFormat('dd/mm/yyyy');

  // v8: Fecha de entrega al cliente (una vez por OP, combinada como OP/Cliente)
  var rgFecha = tSheet.getRange(start, ctx.colFecha, len, 1);
  try { rgFecha.breakApart(); } catch(_) {}
  rgFecha.clearContent();
  tSheet.getRange(start, ctx.colFecha).setValue(_esFecha(ctx.fechaEntrega) ? ctx.fechaEntrega : '');
  rgFecha.setNumberFormat('dd/mm/yyyy').setHorizontalAlignment('center').setFontWeight('bold');
  _combinarSeguro([rgFecha], false);   // v14.16
}

/**
 * v14.16 — Completa una subestructura que quedó a medias por un error anterior: combina las
 * columnas de Comercial que no estén combinadas y, si faltaba alguna, pone los bordes del bloque.
 * No toca datos de las áreas (ESTADO, KG, fechas reales, observaciones). Devuelve # reparaciones.
 */
function _repararSub(tSheet, ctx, subStart) {
  var P = ctx.P, T = ctx.T;
  var cols = [1, 9, 10, 11, 12, 13, 18, 24, 25, 28, P(33), P(34)];   // las de _escribirSub, menos las de toda la O.P (2–8)
  if (T < 2) return 0;
  // Se combina solo una columna que no tenga ninguna combinación y cuyas filas de abajo no tengan
  // datos digitados (las fórmulas de Comercial sí se pueden reemplazar: al combinar queda la de arriba).
  // Así no se pierde nada que haya escrito un área ni se tocan O.P. antiguas con otra estructura.
  var libres = cols.map(function(c) { return tSheet.getRange(subStart, c, T, 1); }).filter(function(rg) {
    if (rg.getMergedRanges().length) return false;
    var abajo = tSheet.getRange(subStart + 1, rg.getColumn(), T - 1, 1);
    var val = abajo.getValues(), fx = abajo.getFormulas();
    for (var i = 0; i < val.length; i++) if (!fx[i][0] && String(val[i][0]).trim() !== '') return false;
    return true;
  });
  if (!libres.length) return 0;
  _combinarSeguro(libres, false);
  var bloque = tSheet.getRange(subStart, 1, T, Math.max(P(36), ctx.colFecha));
  bloque.setBorder(true,true,true,true,null,null,'#000000',SpreadsheetApp.BorderStyle.SOLID_MEDIUM);
  bloque.setBorder(null,null,null,null,true,true,'#000000',SpreadsheetApp.BorderStyle.SOLID);
  return libres.length;
}

/** CREA la OP en el cronograma del área (primer envío). */
function _enviarAPlantillaArea(spreadsheetId, area, op, nombreOp, cliente, comercial, sede, numSubs, numAreas, kgTotal, datosHoja, fechaEntrega, tSheetOpt, sedesSub) {
  var tSheet = tSheetOpt || _abrirCronograma(spreadsheetId);
  var ctx    = _ctxArea(tSheet, area, op, nombreOp, cliente, comercial, sede, numSubs, numAreas, kgTotal, datosHoja, fechaEntrega);
  ctx.sedesSub = sedesSub || null;   // v14.8

  var lastExistingRow = Math.max(tSheet.getLastRow(), FILA_INICIO_CRONO);
  tSheet.getRange(FILA_INICIO_CRONO, 14, lastExistingRow - FILA_INICIO_CRONO + 1, 1).clearDataValidations();
  tSheet.getRange(FILA_INICIO_CRONO, 15, lastExistingRow - FILA_INICIO_CRONO + 1, 1).clearDataValidations();

  // v9: si por algún motivo ya estaba, se borra su tamaño REAL (antes podía borrar filas de otra OP)
  var blk = _bloqueOP(tSheet, op);
  if (blk) tSheet.deleteRows(blk.start, blk.len);

  var fila = tSheet.getLastRow() + 1;
  ctx.opStartRow = fila;
  try {
    for (var s = 0; s < ctx.numSubsEf; s++) _escribirSub(tSheet, ctx, s, fila + s * ctx.T);
    _cerrarBloqueOP(tSheet, ctx, fila, ctx.numSubsEf * ctx.T);
    SpreadsheetApp.flush();
  } catch (e) {
    // v14.16: no dejar la O.P a medias. Las filas desde «fila» se acaban de crear (no tienen datos de
    // las áreas): se retiran para que el siguiente envío la cree completa.
    try {
      SpreadsheetApp.flush();
      var ult = tSheet.getLastRow();
      if (ult >= fila && String(tSheet.getRange(fila, 2).getValue()).trim() === String(op).trim())
        tSheet.deleteRows(fila, ult - fila + 1);
    } catch (_) {}
    throw e;
  }
}

/**
 * ACTUALIZA una OP que ya está en el cronograma del área.
 * Solo reescribe lo que es de comercial; NO toca ESTADO, KG avance,
 * fechas/duración reales ni OBSERVACIONES. Devuelve # de cambios.
 */
function _actualizarOPEnArea(tSheet, ctx, blk, registrar) {
  var T = ctx.T, start = blk.start, P = ctx.P;
  var oldSubs = blk.len / T, newSubs = ctx.numSubsEf;
  var cambios = 0;
  ctx.opStartRow = start;

  // Subestructuras sobrantes → se borran solo las del final
  if (newSubs < oldSubs) {
    var desde = start + newSubs * T, nBorrar = (oldSubs - newSubs) * T;
    var nombres = tSheet.getRange(desde, 11, nBorrar, 1).getValues();
    tSheet.deleteRows(desde, nBorrar);
    for (var sb = newSubs; sb < oldSubs; sb++) {
      registrar(ctx.area, ctx.op + '_' + (sb + 1) + ' ' + String(nombres[(sb - newSubs) * T][0] || ''), '',
                'Subestructura', 'existía', 'eliminada');
      cambios++;
    }
  }
  // Subestructuras nuevas → se agregan debajo de las existentes
  if (newSubs > oldSubs) {
    var despues = start + blk.len - 1, nNuevas = (newSubs - oldSubs) * T;
    tSheet.insertRowsAfter(despues, nNuevas);
    tSheet.getRange(despues + 1, 1, nNuevas, Math.max(P(36), ctx.colFecha)).breakApart().clearContent();
    tSheet.getRange(despues + 1, 14, nNuevas, 2).clearDataValidations();
    for (var sn = oldSubs; sn < newSubs; sn++) {
      _escribirSub(tSheet, ctx, sn, start + sn * T);
      registrar(ctx.area, ctx.op + '_' + (sn + 1), '', 'Subestructura', '', 'agregada');
      cambios++;
    }
  }

  var len   = newSubs * T;
  var ancho = Math.max(P(36), ctx.colFecha);
  var v     = tSheet.getRange(start, 1, len, ancho).getValues();
  var set = function(i, col, nuevo, sub, tarea, campo) {
    var antes = v[i][col - 1];
    if (_mismoValor(antes, nuevo)) return;
    tSheet.getRange(start + i, col).setValue(nuevo);
    registrar(ctx.area, sub, tarea, campo, antes, nuevo);
    cambios++;
  };

  // Datos generales de la OP (primera fila)
  set(0, 3, ctx.nombreOp,  '', '', 'NOMBRE_OP');
  set(0, 4, ctx.cliente,   '', '', 'CLIENTE');
  set(0, 5, ctx.comercial, '', '', 'COMERCIAL');
  set(0, 6, ctx.kgTotalArea, '', '', 'KG_TOTAL_PROYECTO');
  set(0, 7, ctx.numAreas,  '', '', 'NUM_PROCESOS');
  set(0, 8, ctx.numAreas > 0 ? 1 / ctx.numAreas : 0, '', '', '%_PARTICIPACION_PROCESO');
  set(0, ctx.colFecha, _esFecha(ctx.fechaEntrega) ? ctx.fechaEntrega : '', '', '', 'FECHA_ENTREGA_CLIENTE');

  // Subestructuras que ya existían: datos de comercial + PLANEADO
  var hasta = Math.min(oldSubs, newSubs);
  for (var s = 0; s < hasta; s++) {
    var i0  = s * T, d0 = ctx.datosHoja[i0];
    var sub = ctx.op + '_' + (s + 1);
    set(i0, 11, (d0 && d0.nombreSub) || ('Nombre ' + (s + 1)), sub, '', 'NOMBRE_SUBESTRUCTURA');
    set(i0, 12, _kgSubCtx(ctx, s), sub, '', 'PESO_KG_SUBESTRUCTURA');
    set(i0, 13, _sedeSubCtx(ctx, s), sub, '', 'Sede');   // v14.8
    for (var t = 0; t < T; t++) {
      var i = i0 + t, d = ctx.datosHoja[i], tarea = ctx.tareas[t][0];
      if (!d) continue;
      if (_esFecha(d.fechaIniPlan))                        set(i, P(30), d.fechaIniPlan, sub, tarea, 'FECHA_INICIO_TAREA_PLANEADO');
      if (typeof d.durPlan === 'number' && d.durPlan > 0)  set(i, P(31), d.durPlan,      sub, tarea, 'DURACION_DIAS_TAREAS_PLANEADO');
      // v12 — LÓGICA ORIGINAL RECUPERADA: el original, al reenviar, pasaba al área la
      // FECHA_INICIO_TAREA_REAL y la DURACION_DIAS_TAREAS_REAL digitadas en la hoja de la
      // O.P (cols Q y R). Se vuelve a hacer igual; si en la hoja O.P están vacías, se
      // conserva lo que haya en el área (no se borra nada).
      if (d.fechaIniReal instanceof Date && d.fechaIniReal.getFullYear() > 1900) {
        if (!_mismoValor(v[i][20], d.fechaIniReal)) tSheet.getRange(start + i, 21).setNumberFormat('dd/mm/yyyy');
        set(i, 21, d.fechaIniReal, sub, tarea, 'FECHA_INICIO_TAREA_REAL');
      }
      if (typeof d.durReal === 'number' && d.durReal > 0)  set(i, 22, d.durReal,      sub, tarea, 'DURACION_DIAS_TAREAS_REAL');
    }
  }

  // v14.16: completar subestructuras que quedaron sin combinar / sin bordes por un error anterior
  for (var sr = 0; sr < hasta; sr++) {
    var nRep = _repararSub(tSheet, ctx, start + sr * T);
    if (nRep) { registrar(ctx.area, ctx.op + '_' + (sr + 1), '', 'Formato del bloque', 'incompleto', 'completado (' + nRep + ' columna/s combinadas)'); cambios++; }
  }
  _cerrarBloqueOP(tSheet, ctx, start, len);
  return cambios;
}

// ============================================================
//  EXTRAER DATOS AL GANTT
// ============================================================
function actualizarGanttEnComercial() {
  var ss    = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName('Cronograma Comercial');
  if (!sheet) {
    SpreadsheetApp.getUi().alert('No se encontró la hoja "Cronograma Comercial"');
    return;
  }

  var opSeleccionada = sheet.getRange('B4').getValue();
  if (!opSeleccionada) {
    SpreadsheetApp.getUi().alert('❌ Escribe el número de OP en la celda B4');
    return;
  }

  var lastRow = sheet.getLastRow();
  if (lastRow > 8) sheet.getRange(9, 1, lastRow-8, 50).clearContent().clearFormat();

  var tareas = [];
  tareas.push(['Comercial','Inicio de Proyecto (COMERCIAL)','','0%','','','']);
  // v13: sin estados ni fechas automáticas (antes 'Terminado', 100% y 30/12/2025 fijos)
  tareas.push(['Comercial','Revisión y Firma del Contrato','Cliente','Abierto',0,'','']);
  tareas.push(['Comercial','Cuenta de Cobro / Gestión de Pólizas','Administración','Abierto',0,'','']);
  tareas.push(['Comercial','Recepción de Anticipo','Cliente','Abierto',0,'','']);

  var fuentes = [];   // v14.8: Producción puede tener un archivo por planta
  Object.keys(IDS_AREAS).forEach(function(a) { _archivosArea(a).forEach(function(x) { fuentes.push({ area: a, id: x.id, planta: x.planta }); }); });
  for (var ai = 0; ai < fuentes.length; ai++) {
    var area = fuentes[ai].area, plantaF = fuentes[ai].planta;
    var id   = fuentes[ai].id;
    if (!id || id.indexOf('PON_AQUI') !== -1) continue;
    try {
      var data = SpreadsheetApp.openById(id).getSheetByName('Cronograma').getDataRange().getValues();
      // v8: columnas de fechas planeadas por nombre de encabezado (se corren si existe FECHA_ENTREGA_CLIENTE)
      var iIni = _idxEncabezado(data, 'FECHA_INICIO_TAREA_PLANEADO', 29);
      var iFin = _idxEncabezado(data, 'FECHA_FIN_TAREA_PLANEADO', 31);
      var lastOP = '', sedeSub = '';
      for (var i = 1; i < data.length; i++) {
        var r  = data[i];
        var op = r[1] ? r[1] : lastOP;
        if (r[1]) lastOP = r[1];
        if (String(r[12]).trim()) sedeSub = String(r[12]).trim();   // v14.8: planta de la subestructura (col M)
        if (String(op).trim() !== String(opSeleccionada).trim()) continue;
        if (plantaF && _esPlanta(sedeSub) && _normPlanta(sedeSub) !== plantaF) continue;   // v14.8: la muestra el archivo de su planta
        var tarea = r[13]; // col N = DESCRIPCION_TAREAS (nueva estructura)
        if (!tarea || tarea.toString().trim() === '') continue;
        // r[14]=Asignado, r[15]=Estado, r[16]=%_aporte, r[29]=FIniPlan(col AD), r[31]=FFinPlan(col AF)
        tareas.push([area, tarea, r[14]||'', r[15]||'', r[16]||0, r[iIni]||'', r[iFin]||'']);
      }
    } catch(_) {}
  }

  var row = 9;
  var areaActual = '';
  for (var t = 0; t < tareas.length; t++) {
    var tArea  = tareas[t][0];
    var tarea  = tareas[t][1];
    var resp   = tareas[t][2];
    var estado = tareas[t][3];
    var prog   = tareas[t][4];
    var inicio = tareas[t][5];
    var fin    = tareas[t][6];

    if (tArea !== areaActual) {
      sheet.getRange(row, 2).setValue(tArea)
        .setFontWeight('bold').setBackground('#2f75b5').setFontColor('white').setFontSize(12);
      row++;
      areaActual = tArea;
    }
    sheet.getRange(row, 2).setValue(tarea);
    sheet.getRange(row, 3).setValue(resp);
    sheet.getRange(row, 4).setValue(estado);
    sheet.getRange(row, 5).setValue(prog).setNumberFormat('0%');
    sheet.getRange(row, 6).setValue(inicio).setNumberFormat('dd/mm/yyyy');
    sheet.getRange(row, 7).setValue(fin).setNumberFormat('dd/mm/yyyy');
    sheet.getRange(row, 8).setFormula('=IF(AND(F'+row+'<>"",G'+row+'<>""),G'+row+'-F'+row+'+1,"")');
    row++;
  }

  var colorMap = {'Terminado':'#00b050','Abierto':'#4f81bd','Reproceso':'#c00000','En Proceso':'#ffc000','En pausa':'#ffc000'};   // v14.13 ('En pausa' = dato antiguo)
  var timelineDates = sheet.getRange(5, 9, 1, 200).getValues()[0];
  for (var i = 9; i < row; i++) {
    var ini  = sheet.getRange(i, 6).getValue();
    var fin2 = sheet.getRange(i, 7).getValue();
    var col  = colorMap[sheet.getRange(i, 4).getValue()] || '#d9d9d9';
    if (!ini || !fin2) continue;
    for (var c = 0; c < timelineDates.length; c++) {
      if (timelineDates[c] >= ini && timelineDates[c] <= fin2) {
        sheet.getRange(i, 9+c).setBackground(col);
      }
    }
  }

  sheet.getRange('E:E').setNumberFormat('0%');
  sheet.getRange('F:G').setNumberFormat('dd/mm/yyyy');
  sheet.autoResizeColumns(2, 8);
  SpreadsheetApp.getUi().alert('✅ OP ' + opSeleccionada + ' cargada correctamente.');
}

// ============================================================
//  HELPERS
// ============================================================
function _getNombreMes() {
  var meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  return meses[new Date().getMonth()];
}

function _limpiarFormulario(form) {
  var celdas = ['C3','C4','C5','C6','C7','C8'];
  if (_tieneCampoFecha(form)) celdas.push('C' + FILA_FECHA_ENTREGA);   // v8
  form.getRangeList(celdas).clearContent();   // v14.3: una sola llamada
  form.getRangeList(_filasCasillas(form).map(function(c) { return 'C' + c.fila; })).setValue(false);
}

/** v14.9: ¿el valor cabe en la lista desplegable de la celda? (sin lista o lista de rango → true) */
function _valorPermitidoEnLista(celda, valor) {
  var v = String(valor == null ? '' : valor).trim();
  if (!v) return true;
  var dv = celda.getDataValidation();
  if (!dv || dv.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) return true;
  var lista = dv.getCriteriaValues()[0] || [];
  return lista.some(function(x) { return String(x).trim() === v; });
}
// ====================== FUNCIÓN AUXILIAR PARA RESUMEN ======================

function setSubSummaryFormulas(sheet, startRow, taskCount, k) {
  var endRow = startRow + taskCount - 1;
  k = k || 0;                                   // v8: corrimiento del bloque PLANEADO
  var AE = _colLetra(31 + k);

  // % EJECUCIÓN SUBESTRUCTURA
  sheet.getRange(startRow, 18)
       .setFormula('=SUM(Q' + startRow + ':Q' + endRow + ')');

  // DURACIÓN REAL
  var noAplica = function(col) {   // v14.9: sin los días de las tareas "No aplica" (ESTADO, col P)
    return 'SUMIF(P' + startRow + ':P' + endRow + ',"<>' + ESTADO_NO_APLICA + '",' + col + startRow + ':' + col + endRow + ')';
  };
  sheet.getRange(startRow, 24)
       .setValue(_fx(sheet, '=' + noAplica('V')));

  // % TAREA REAL
  sheet.getRange(startRow, 25)
       .setValue(_fx(sheet, '=IFERROR(100%/' + noAplica('V') + ',0)'));   // v14.9

  // DURACIÓN PLANEADA
  sheet.getRange(startRow, 33 + k)
       .setValue(_fx(sheet, '=' + noAplica(AE)));

  // % TAREA PLANEADA
  sheet.getRange(startRow, 34 + k)
       .setValue(_fx(sheet, '=IFERROR(100%/' + noAplica(AE) + ',0)'));   // v14.9
}
// ===========================================================================

// ============================================================
//  v8 — FECHA DE ENTREGA AL CLIENTE
// ============================================================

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

function _tieneCampoFecha(form) {
  return _formInfo(form).fecha;   // v14.3: leído una sola vez por ejecución
}

/**
 * v14.3 — Lee de una vez la columna B (textos) y C (casillas) de BASE_CREADOR
 * y lo guarda en memoria durante la ejecución. Antes cada consulta (¿hay campo de
 * fecha?, ¿en qué fila está cada área?) era una lectura aparte a Google.
 */
var _FORM_MEMO = null;
function _formInfo(form) {
  if (_FORM_MEMO && _FORM_MEMO.id === form.getSheetId()) return _FORM_MEMO;
  var hasta = Math.max.apply(null, Object.keys(AREAS_FILAS).map(function(a) { return AREAS_FILAS[a]; })) + 2;
  var v = form.getRange(1, 2, Math.max(hasta, FILA_FECHA_ENTREGA), 1).getValues();
  var fecha = _norm(v[FILA_FECHA_ENTREGA - 1][0]).indexOf('FECHA DE ENTREGA') !== -1;
  var filas = {}, d = fecha ? 1 : 0;
  var ini = Math.min.apply(null, Object.keys(AREAS_FILAS).map(function(a) { return AREAS_FILAS[a]; })) + d;
  var fin = Math.max.apply(null, Object.keys(AREAS_FILAS).map(function(a) { return AREAS_FILAS[a]; })) + d;
  Object.keys(AREAS_FILAS).forEach(function(a) {
    var buscado = _norm(a);
    for (var r = ini; r <= fin; r++) {
      if (_norm(v[r - 1][0]).replace(/[^A-Z ]/g, '').trim() === buscado) { filas[a] = r; return; }
    }
  });
  _FORM_MEMO = { id: form.getSheetId(), fecha: fecha, filas: filas, ini: ini, fin: fin };
  return _FORM_MEMO;
}
function _olvidarFormInfo() { _FORM_MEMO = null; }

/** v14.3: filas de las casillas de todas las áreas (en el orden de AREAS_FILAS). */
function _filasCasillas(form) {
  return Object.keys(AREAS_FILAS).map(function(a) { return { area: a, fila: _filaArea(form, a) }; });
}

/** Fila real del checkbox de un área (se corre +1 si existe el campo de fecha). */
function _filaArea(form, area) {
  // v13: primero se busca la casilla por el NOMBRE del área en la columna B
  //      (así la lista se puede reordenar); si no se encuentra, fila original.
  var f = _filaAreaPorNombre(form, area);
  if (f) return f;
  return AREAS_FILAS[area] + (_tieneCampoFecha(form) ? 1 : 0);
}

/** v13: fila de la lista de chequeo cuyo texto (col B) corresponde al área, o 0. */
function _filaAreaPorNombre(form, area) {
  return _formInfo(form).filas[area] || 0;   // v14.3: desde la lectura única del formulario
}

/** v13: filas que ocupa la lista de chequeo de áreas (según AREAS_FILAS + corrimiento). */
function _rangoListaAreas(form) {
  var filas = Object.keys(AREAS_FILAS).map(function(a) { return AREAS_FILAS[a]; });
  var d = _tieneCampoFecha(form) ? 1 : 0;
  return { ini: Math.min.apply(null, filas) + d, fin: Math.max.apply(null, filas) + d };
}

/**
 * v13 — Menú "🔀 Ordenar lista de áreas": reescribe los nombres de la lista de
 * chequeo de BASE_CREADOR en el orden de ORDEN_AREAS y desmarca las casillas.
 * No toca ninguna otra celda; las casillas se siguen leyendo por nombre.
 */
function ordenarListaAreas() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var form = ss.getSheetByName('BASE_CREADOR');
  if (!form) { ui.alert('❌ No se encontró la hoja "BASE_CREADOR".'); return; }
  if (_opEnEdicion()) { ui.alert('⚠ Hay una O.P en edición. Guarda o cancela la edición antes de ordenar la lista.'); return; }
  var r = _rangoListaAreas(form), n = r.fin - r.ini + 1;
  var et = form.getRange(r.ini, 2, n, 1).getValues();
  // Texto actual de cada área (se conserva tal cual, solo cambia de fila)
  var texto = {};
  Object.keys(AREAS_FILAS).forEach(function(a) {
    for (var i = 0; i < n; i++) {
      if (_norm(et[i][0]).replace(/[^A-Z ]/g, '').trim() === _norm(a)) { texto[a] = et[i][0]; return; }
    }
  });
  var faltan = Object.keys(AREAS_FILAS).filter(function(a) { return !texto[a]; });
  if (faltan.length) { ui.alert('❌ No encontré en la lista de chequeo: ' + faltan.join(', ') + '.\nNo se cambió nada.'); return; }
  var orden = _ordenarAreas(Object.keys(AREAS_FILAS).slice());
  if (orden.length !== n) { ui.alert('❌ La lista tiene ' + n + ' filas y hay ' + orden.length + ' áreas. No se cambió nada.'); return; }
  form.getRange(r.ini, 2, n, 1).setValues(orden.map(function(a) { return [texto[a]]; }));
  _olvidarFormInfo();   // v14.3
  form.getRange(r.ini, 3, n, 1).setValue(false);
  ui.alert('✅ Lista de áreas ordenada:\n' + orden.join(' → '));
}

/**
 * Busca "OBSERVACIONES" en los encabezados (filas 1–5) del Cronograma del área
 * y devuelve la columna siguiente, creándola con el título FECHA ENTREGA CLIENTE.
 * - Si la columna ya existe, la reutiliza.
 * - Si la columna después de OBSERVACIONES está libre, la usa.
 * - Si está ocupada, inserta una columna nueva (solo si no mueve las columnas
 *   1–36 que llena el script; si las movería, avisa en vez de dañar la hoja).
 */
function _columnaFechaEntrega(tSheet) {
  var maxCol = tSheet.getLastColumn();
  var filasEnc = Math.min(5, Math.max(tSheet.getLastRow(), 1));
  var enc = tSheet.getRange(1, 1, filasEnc, maxCol).getDisplayValues();
  var obsFila = -1, obsCol = -1;

  for (var r = 0; r < enc.length; r++) {
    for (var c = 0; c < enc[r].length; c++) {
      var t = _norm(enc[r][c]);
      if (t === _norm(ETQ_FECHA_CRONO)) return c + 1;                 // ya existe
      if (obsCol === -1 && t.indexOf('OBSERVACION') === 0) { obsFila = r + 1; obsCol = c + 1; }
    }
  }
  if (obsCol === -1) throw new Error('No encontré la columna OBSERVACIONES en el encabezado del Cronograma');

  var col = obsCol + 1;
  var ocupada = col <= maxCol && enc[obsFila - 1][col - 1] !== '';
  if (ocupada) {
    // Solo es seguro insertar antes del bloque PLANEADO (col AD=30) o después de él (col 36+):
    // en ambos casos el script se ajusta solo con _offsetPlaneado().
    if (col > 30 && col <= 36) throw new Error('OBSERVACIONES está en la col ' + obsCol + ', dentro del bloque PLANEADO; no se puede insertar ahí');
    tSheet.insertColumnAfter(obsCol);
  }
  tSheet.getRange(obsFila, obsCol).copyTo(tSheet.getRange(obsFila, col), { formatOnly: true });
  tSheet.getRange(obsFila, col).setValue(ETQ_FECHA_CRONO);
  tSheet.setColumnWidth(col, 130);
  return col;
}

function _esFecha(v) {
  return v instanceof Date && !isNaN(v.getTime()) && v.getFullYear() > 1900;
}

function _parseFecha(txt) {
  var m = String(txt).match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);
  if (!m) return null;
  var d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return (d.getDate() === Number(m[1]) && d.getMonth() === Number(m[2]) - 1) ? d : null;
}

function _fmtFecha(v) {
  if (!_esFecha(v)) return '(sin fecha)';
  return Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy');
}

function _norm(v) {
  return String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toUpperCase().replace(/\s+/g, ' ').trim();
}

/** Corrimiento del bloque PLANEADO: 0 si FECHA_INICIO_TAREA_PLANEADO está en AD (30), 1 si en AE, etc. */
function _offsetPlaneado(tSheet) {
  var enc = tSheet.getRange(1, 1, Math.min(5, Math.max(tSheet.getLastRow(), 1)), tSheet.getLastColumn()).getDisplayValues();
  var idx = _idxEncabezado(enc, 'FECHA_INICIO_TAREA_PLANEADO', 29);
  return idx - 29;
}

/** Índice (0-based) de un encabezado buscado en las primeras 5 filas; si no está, devuelve `porDefecto`. */
function _idxEncabezado(data, nombre, porDefecto) {
  var objetivo = _norm(nombre);
  for (var r = 0; r < Math.min(5, data.length); r++) {
    for (var c = 0; c < data[r].length; c++) {
      if (_norm(String(data[r][c]).split('\n')[0]) === objetivo) return c;
    }
  }
  return porDefecto;
}

function _colLetra(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

// ============================================================
//  v9 — REGISTRO DE CAMBIOS
// ============================================================
function _nuevoRegistro(op) {
  var filas = [], usuario = _usuario(), ahora = new Date();
  return {
    add: function(origen, area, sub, tarea, campo, antes, despues) {
      filas.push([ahora, usuario, String(op), origen || '', area || '', sub || '', tarea || '',
                  campo || '', _fmtLog(antes), _fmtLog(despues)]);
    },
    guardar: function(ss) { _escribirRegistro(ss, filas); },
    n: function() { return filas.length; }
  };
}

function _escribirRegistro(ss, filas) {
  if (!filas || !filas.length) return;
  var sh = ss.getSheetByName(HOJA_REGISTRO);
  if (!sh) {
    sh = ss.insertSheet(HOJA_REGISTRO);
    var enc = ['FECHA_HORA', 'USUARIO', 'OP', 'ORIGEN', 'AREA', 'SUBESTRUCTURA', 'TAREA',
               'CAMPO', 'VALOR_ANTERIOR', 'VALOR_NUEVO'];
    sh.getRange(1, 1, 1, enc.length).setValues([enc])
      .setBackground('#2F75B5').setFontColor('#FFFFFF').setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 140); sh.setColumnWidth(2, 190); sh.setColumnWidth(4, 170);
    sh.setColumnWidth(6, 150); sh.setColumnWidth(7, 180); sh.setColumnWidth(8, 210);
    sh.setColumnWidth(9, 180); sh.setColumnWidth(10, 180);
    try { sh.protect().setDescription('Registro de cambios (solo lo escribe el script)').setWarningOnly(true); } catch (_) {}
  }
  var desde = sh.getLastRow() + 1;
  sh.getRange(desde, 1, filas.length, filas[0].length).setValues(filas);
  sh.getRange(desde, 1, filas.length, 1).setNumberFormat('dd/mm/yyyy hh:mm');
}

function verRegistroCambios() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HOJA_REGISTRO);
  if (!sh) { SpreadsheetApp.getUi().alert('Todavía no hay cambios registrados.'); return; }
  ss.setActiveSheet(sh);
  sh.setActiveRange(sh.getRange(Math.max(sh.getLastRow(), 1), 1));
}

function _usuario() {
  var e = '';
  try { e = Session.getActiveUser().getEmail(); } catch (_) {}
  if (!e) { try { e = Session.getEffectiveUser().getEmail(); } catch (_) {} }
  return e || 'desconocido';
}

function _fmtLog(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) return _esFecha(v) ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy') : '';
  if (typeof v === 'number') return String(Math.round(v * 10000) / 10000);
  return String(v);
}

/** Compara valores de celda: fechas por día, números con tolerancia, texto sin espacios extra. */
function _mismoValor(a, b) {
  var vacio = function(x) { return x === '' || x === null || x === undefined; };
  if (vacio(a) && vacio(b)) return true;
  if (a instanceof Date || b instanceof Date) return _fmtLog(a) === _fmtLog(b);
  var na = (typeof a === 'number') ? a : (String(a).trim() !== '' && !isNaN(Number(a)) ? Number(a) : null);
  var nb = (typeof b === 'number') ? b : (String(b).trim() !== '' && !isNaN(Number(b)) ? Number(b) : null);
  if (na !== null && nb !== null) return Math.abs(na - nb) < 1e-6;
  return String(a).trim() === String(b).trim();
}


// ============================================================
//  v9.1 — PERMISOS PARA ABRIR LOS ARCHIVOS DE LAS ÁREAS
// ============================================================
var _SCOPE_SHEETS = 'https://www.googleapis.com/auth/spreadsheets';
var _MSG_PERMISOS =
  'El script no tiene permiso para abrir los cronogramas de las áreas (son otros archivos).\n\n' +
  '1. Extensiones > Apps Script.\n' +
  '2. Revisa que ningún archivo tenga la anotación de "solo documento actual".\n' +
  '3. En appsscript.json, si hay "oauthScopes", debe incluir\n   ' + _SCOPE_SHEETS + '\n   (no ".currentonly").\n' +
  '4. Escoge la función onOpen > Ejecutar, y en la ventana de Google MARCA TODAS las casillas,\n' +
  '   en especial "Ver, editar, crear y eliminar todas tus hojas de cálculo".\n' +
  '5. Vuelve a enviar la OP.';

function _esErrorPermiso(msg) {
  return /permiso|permission|authorization|autoriza/i.test(String(msg || ''));
}

/** Error de Drive: la cuenta no puede abrir ese archivo (no está compartido o el ID no existe). */
function _esErrorAccesoArchivo(msg) {
  var m = String(msg || '');
  if (/auth\/spreadsheets|permisos especificados|specified permissions/i.test(m)) return false;   // eso es de autorización
  return /acceder al documento|access the requested document|no existe|does not exist|not found|no se encontr/i.test(m);
}

function _msgSinAcceso(areas) {
  return 'Tu cuenta (' + _usuario() + ') no puede abrir el cronograma de:\n\n• ' + areas.join('\n• ') + '\n\n' +
    'El envío usa la cuenta de quien pulsa el botón, así que cada persona que envía O.P necesita ' +
    'acceso de EDITOR a los archivos PLANTILLA_LOOKER_… de esas áreas.\n\n' +
    'Pídele al dueño de los archivos que los comparta contigo como Editor ' +
    '(lo más fácil: compartir la carpeta PLANTILLA_GENERAL completa).\n\n' +
    'Luego vuelve a intentar. Puedes revisar el acceso con  Torre de Control > 🔐 Autorizar / probar acceso a las áreas.';
}

/**
 * Pide (si hace falta) el permiso de hojas de cálculo completo.
 * Con el consentimiento "por casillas" de Google, ScriptApp.requireScopes
 * muestra la ventana de autorización y detiene la ejecución hasta aceptar.
 */
function _verificarPermisoAreas() {
  // SIN try/catch: si falta algún permiso, Google detiene aquí y muestra
  // su ventana "Se requiere autorización". (Atraparlo impedía que saliera.)
  if (typeof ScriptApp.requireAllScopes === 'function') {
    ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  }
  return true;
}


/**
 * v9.2 — Ejecútala UNA VEZ desde el editor (o el menú 🔐).
 * Pide el permiso completo de hojas de cálculo y prueba abrir el archivo
 * de cada área. El resultado queda en el Registro de ejecución y, si se
 * corre desde la hoja, también en una ventana.
 */
function autorizarAreas() {
  // Sin try/catch a propósito: si falta un permiso, Google detiene aquí y muestra la ventana de autorización
  _verificarPermisoAreas();
  var lineas = [];
  var lista = [];   // v14.8: Producción, un archivo por planta
  Object.keys(IDS_AREAS).forEach(function(a) { _archivosArea(a).forEach(function(x) { lista.push({ area: x.etiqueta, id: x.id }); }); });
  for (var i = 0; i < lista.length; i++) {
    var area = lista[i].area, id = lista[i].id;
    try {
      var archivo = SpreadsheetApp.openById(id);
      var crono   = archivo.getSheetByName('Cronograma');
      lineas.push('✅ ' + area + ': ' + archivo.getName() + (crono ? '' : '  ⚠️ (no tiene hoja "Cronograma")'));
    } catch (e) {
      lineas.push('❌ ' + area + ': ' + (_esErrorAccesoArchivo(e.message)
        ? 'sin acceso de Editor con ' + _usuario() + ' (compartir el archivo con esta cuenta)'
        : e.message));
    }
  }
  lineas.forEach(function(l) { Logger.log(l); });
  try {
    SpreadsheetApp.getUi().alert('🔐 Acceso a los archivos de las áreas', lineas.join('\n'), SpreadsheetApp.getUi().ButtonSet.OK);
  } catch (_) { /* desde el editor no hay ventana: ver Registro de ejecución */ }
}


// ============================================================
//  v14.11 — CAMBIO DEL NÚMERO DE O.P.
// ============================================================
var AUTORIZADOS_CAMBIO_OP = [
  'jdmonroy@polyuprotec.com',
  'jbuelvas@polyuprotec.com',
];
var URL_MAESTRA_WEBAPP = 'https://script.google.com/macros/s/AKfycbyWtYmov4ExKuL9Tu5MOaskUinIRhap3sV_nHsu-58wz_xOB107WST8cCQXY834frKAiQ/exec';
var URL_NOTIFICAR_CAMBIO_OP = 'https://torredecontrol.polypro.space/torre_de_control_v2/notificar_cambio_op.php';
var HOJA_CAMBIOS_OP = 'CAMBIOS_NUMERO_OP';
var PROP_RENOMBRE = 'RENOMBRE_OP_PENDIENTE';
var MESES_V2 = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];

function _txtOP(v) { return String(v == null ? '' : v).trim().replace(/\.0$/, ''); }
function _escRegex(t) { return String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

/** Todos los archivos de cronograma (las áreas y los de Producción de cada planta). */
function _todosLosCronogramas() {
  var lista = [], vistos = {};
  Object.keys(IDS_AREAS).forEach(function(a) {
    _archivosArea(a).forEach(function(x) {
      if (!x.id || x.id.indexOf('PON_AQUI') !== -1 || vistos[x.id]) return;
      vistos[x.id] = true; lista.push({ area: a, id: x.id, etiqueta: x.etiqueta, planta: x.planta });
    });
  });
  return lista;
}

/** Filas (1-based) donde la columna OP del Cronograma tiene ese número, y estados del bloque. */
function _buscarOPEnCronograma(tSheet, op) {
  var last = tSheet.getLastRow(), out = { filas: [], estados: [] };
  if (last < FILA_INICIO_CRONO) return out;
  var n = last - FILA_INICIO_CRONO + 1;
  var v = tSheet.getRange(FILA_INICIO_CRONO, 1, n, 16).getValues();
  var dentro = false;
  for (var i = 0; i < n; i++) {
    var b = _txtOP(v[i][1]);
    if (b) dentro = (b === op);
    if (b === op) out.filas.push(FILA_INICIO_CRONO + i);
    if (dentro && String(v[i][13]).trim()) out.estados.push(String(v[i][15]).trim());
  }
  return out;
}

/** Celdas de las hojas de mes de Producción con la etiqueta "OP n" / "OP n_s". */
function _etiquetasV2(ssP, op) {
  var re = new RegExp('^(\\s*OP\\.?\\s*)' + _escRegex(op) + '((_\\d+)?)(?=[\\s·]|$)', 'i'), out = [];
  ssP.getSheets().forEach(function(sh) {
    var m = sh.getName().match(/^([A-ZÁÉÍÓÚ]+) (\d{4})$/);
    if (!m || MESES_V2.indexOf(m[1]) === -1) return;
    var last = sh.getLastRow();
    if (last < 1) return;
    var v = sh.getRange(1, 3, last, 1).getValues();
    for (var i = 0; i < v.length; i++) {
      var t = String(v[i][0]);
      if (re.test(t)) out.push({ sh: sh, fila: i + 1, texto: t });
    }
  });
  return { celdas: out, re: re };
}

/**
 * Cambia el número de la O.P. viejo → nuevo en todo el sistema.
 * Devuelve el texto de resumen si terminó bien, o '' si no se hizo (ya se avisó al usuario).
 */
function _cambiarNumeroOP(ss, viejo, nuevo) {
  var ui = SpreadsheetApp.getUi(), yo = String(_usuario() || '').toLowerCase();
  viejo = _txtOP(viejo); nuevo = _txtOP(nuevo);
  if (AUTORIZADOS_CAMBIO_OP.map(function(x) { return x.toLowerCase(); }).indexOf(yo) === -1) {
    ui.alert('🔒 Cambio de número no autorizado',
      'Solo pueden cambiar el número de una O.P.: ' + AUTORIZADOS_CAMBIO_OP.join(', ') + '.\n\nVuelve a poner ' + viejo + ' en C3 para guardar los demás cambios.', ui.ButtonSet.OK);
    return '';
  }
  if (!/^[A-Za-z0-9-]{1,20}$/.test(nuevo)) {
    ui.alert('❌ Número no válido', 'El número de O.P. solo puede tener letras, números o guion (sin espacios ni "_").', ui.ButtonSet.OK);
    return '';
  }
  var props = PropertiesService.getDocumentProperties();
  var pend = null;
  try { pend = JSON.parse(props.getProperty(PROP_RENOMBRE) || 'null'); } catch (e) {}
  var reanudar = !!(pend && pend.viejo === viejo && pend.nuevo === nuevo);
  var ws = ss.getSheetByName(viejo);
  if (!_esHojaOP(ws)) { ui.alert('❌ No encontré la hoja de la O.P. ' + viejo + '.'); return ''; }

  // 1) Revisión de todo antes de tocar nada
  ss.toast('Revisando los archivos de la Torre de Control...', '🔢 O.P. ' + viejo + ' → ' + nuevo, 10);
  var problemas = [], plan = [], estados = [];
  if (!reanudar && ss.getSheetByName(nuevo)) problemas.push('Ya existe una hoja con el número ' + nuevo + ' en Comercial.');
  var shE = _hojaEntregas(ss);
  var feNuevo = _filaEntrega(shE, nuevo), feViejo = _filaEntrega(shE, viejo);
  if (!reanudar && feNuevo) problemas.push('El número ' + nuevo + ' ya está en ENTREGAS_CLIENTE.');
  if (feViejo && _esFecha(feViejo.v[7])) problemas.push('La O.P. ' + viejo + ' ya tiene entrega real registrada (' + _fmtFecha(feViejo.v[7]) + '): no se le cambia el número.');
  _todosLosCronogramas().forEach(function(x) {
    try {
      var ssA = SpreadsheetApp.openById(x.id), cron = ssA.getSheetByName('Cronograma');
      if (!cron) return;
      var bv = _buscarOPEnCronograma(cron, viejo), bn = _buscarOPEnCronograma(cron, nuevo);
      if (!reanudar && bn.filas.length) problemas.push('El número ' + nuevo + ' ya está en el cronograma de ' + x.etiqueta + '.');
      estados = estados.concat(bv.estados);
      var et = x.area === 'Produccion' ? _etiquetasV2(ssA, viejo) : { celdas: [] };
      if (!reanudar && x.area === 'Produccion' && _etiquetasV2(ssA, nuevo).celdas.length) problemas.push('El número ' + nuevo + ' ya aparece en las hojas de mes de ' + x.etiqueta + '.');
      if (bv.filas.length || et.celdas.length) plan.push({ x: x, cron: cron, filas: bv.filas, et: et });
    } catch (e) {
      problemas.push('Sin acceso a ' + x.etiqueta + ': ' + e.message);
    }
  });
  if (estados.length && estados.every(function(e) { return e === 'Terminado' || e === ESTADO_NO_APLICA; }))
    problemas.push('La O.P. ' + viejo + ' está terminada en todas las áreas: no se le cambia el número.');
  if (problemas.length) { ui.alert('❌ No se puede cambiar el número', '• ' + problemas.join('\n• ') + '\n\nNo se cambió nada.', ui.ButtonSet.OK); return ''; }

  // 2) Motivo (obligatorio)
  var motivo = reanudar ? pend.motivo : '';
  if (!reanudar) {
    var pr = ui.prompt('🔢 Cambio de número: O.P. ' + viejo + ' → ' + nuevo,
      'Escribe el motivo del cambio (obligatorio).\nEj.: Corrección del número de la orden por solicitud del área Comercial.', ui.ButtonSet.OK_CANCEL);
    if (pr.getSelectedButton() !== ui.Button.OK) return '';
    motivo = pr.getResponseText().trim();
    if (motivo.length < 5) { ui.alert('❌ El motivo es obligatorio (mínimo 5 caracteres). No se cambió nada.'); return ''; }
  }

  // 3) Confirmación
  var lin = plan.map(function(p) {
    return '• ' + p.x.etiqueta + (p.filas.length ? ': cronograma' : '') + (p.et.celdas.length ? (p.filas.length ? ' + ' : ': ') + p.et.celdas.length + ' etiqueta(s) en hojas de mes' : '');
  });
  var txt = 'O.P. ' + viejo + '  →  ' + nuevo + '\nMotivo: ' + motivo + '\n\nSe actualizará:\n• Comercial: hoja de la O.P., subestructuras, entregas y reprogramaciones\n' +
    (lin.length ? lin.join('\n') + '\n' : '') + '• Maestra: Tareas de la O.P., línea base y tablero\n\n' +
    'Las fechas, kg, estados y observaciones no cambian. El historial anterior se conserva.\nAl terminar se enviará el correo a todos@polyuprotec.com.' +
    (reanudar ? '\n\n(Se continúa un cambio que quedó a medias.)' : '') + '\n\n¿Continuar?';
  if (ui.alert('🔢 Cambiar número de O.P.', txt, ui.ButtonSet.YES_NO) !== ui.Button.YES) return '';

  var lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) { ui.alert('⏳ Otra persona está trabajando con las O.P. Intenta de nuevo en un minuto.'); return ''; }
  var ahora = reanudar && pend.fecha ? new Date(pend.fecha) : new Date();
  props.setProperty(PROP_RENOMBRE, JSON.stringify({ viejo: viejo, nuevo: nuevo, motivo: motivo, usuario: yo, fecha: ahora.toISOString() }));
  var hechos = [];
  try {
    // 4) Cronogramas de las áreas: solo la celda OP del bloque
    plan.forEach(function(p) {
      p.filas.forEach(function(f) { p.cron.getRange(f, 2).setValue(/^\d+$/.test(nuevo) ? Number(nuevo) : nuevo); });
      p.et.celdas.forEach(function(c) { c.sh.getRange(c.fila, 3).setValue(c.texto.replace(p.et.re, '$1' + nuevo + '$2')); });
      if (p.filas.length || p.et.celdas.length) hechos.push(p.x.etiqueta);
    });
    SpreadsheetApp.flush();

    // 5) Maestra (la hace la propia Maestra: sus hojas están protegidas)
    var rM = _maestraRenombrarOP(viejo, nuevo, motivo);
    if (!rM.ok) throw new Error('Maestra: ' + rM.error);

    // 6) Comercial
    var repl = function(sh, col) {
      if (!sh || sh.getLastRow() < 2) return 0;
      var rg = sh.getRange(2, col, sh.getLastRow() - 1, 1), v = rg.getDisplayValues(), n = 0;
      for (var i = 0; i < v.length; i++) if (_txtOP(v[i][0]) === viejo) { sh.getRange(i + 2, col).setValue(/^\d+$/.test(nuevo) ? Number(nuevo) : nuevo); n++; }
      return n;
    };
    repl(shE, 1);
    var shR = ss.getSheetByName(HOJA_REPROG);
    if (shR) repl(shR, ENC_REPROG.indexOf('OP') + 1);
    var lastW = ws.getLastRow();
    if (lastW >= 2) {
      var dv = ws.getRange(2, 4, lastW - 1, 1).getValues(), reS = new RegExp('^' + _escRegex(viejo) + '_(\\d+)$');
      for (var i = 0; i < dv.length; i++) {
        var t = String(dv[i][0]).trim(), mm = t.match(reS);
        if (mm) ws.getRange(i + 2, 4).setValue(nuevo + '_' + mm[1]);
      }
    }
    ws.getRange(1, 28).setValue(/^\d+$/.test(nuevo) ? Number(nuevo) : nuevo);
    ws.setName(nuevo);

    // 7) Registro
    var reg = _nuevoRegistro(nuevo);
    reg.add('Cambio de número de O.P.', '', '', '', 'Número de O.P.', viejo, nuevo);
    reg.add('Cambio de número de O.P.', '', '', '', 'Motivo', '', motivo);
    reg.guardar(ss);
    var shC = ss.getSheetByName(HOJA_CAMBIOS_OP);
    if (!shC) {
      shC = ss.insertSheet(HOJA_CAMBIOS_OP);
      shC.getRange(1, 1, 1, 6).setValues([['FECHA_HORA', 'USUARIO', 'OP_ANTERIOR', 'OP_NUEVA', 'MOTIVO', 'ACTUALIZADO_EN']])
        .setBackground('#2F75B5').setFontColor('#FFFFFF').setFontWeight('bold');
      shC.setFrozenRows(1);
      try { shC.protect().setDescription('Cambios de número de O.P. (solo lo escribe el script)').setWarningOnly(true); } catch (_) {}
    }
    shC.appendRow([ahora, yo, viejo, nuevo, motivo, ['Comercial', 'Maestra'].concat(hechos).join(', ')]);
    shC.getRange(shC.getLastRow(), 1).setNumberFormat('dd/mm/yyyy hh:mm');
    PropertiesService.getUserProperties().setProperty(PROP_EDICION, nuevo);
    props.deleteProperty(PROP_RENOMBRE);
    _invalidarListaOP();
  } catch (e) {
    lock.releaseLock();
    ui.alert('⚠️ El cambio quedó a medias', 'Error: ' + e.message + '\n\nYa actualizado: ' + (hechos.join(', ') || 'nada') +
      '.\nNo se envió el correo. Revisa el problema y vuelve a pulsar "Guardar cambios" con el número ' + nuevo + ': continuará donde quedó.', ui.ButtonSet.OK);
    return '';
  }
  lock.releaseLock();

  // 8) Correo (solo si todo se guardó)
  var m = _leerMetaOP(ss.getSheetByName(nuevo));
  var correo = _notificarCambioOP({ viejo: viejo, nuevo: nuevo, motivo: motivo, usuario: yo, fecha: ahora,
    nombre: m.nombreOp, cliente: m.cliente, comercial: m.comercial, areas: ['Comercial', 'Maestra'].concat(hechos) });
  return 'O.P. ' + viejo + ' → ' + nuevo + '\nMotivo: ' + motivo + '\nActualizado en: Comercial, Maestra' + (hechos.length ? ', ' + hechos.join(', ') : '') +
    '\n\n' + correo;
}

/** Pide a la Maestra (doPost) que cambie el número en sus hojas. */
function _maestraRenombrarOP(viejo, nuevo, motivo) {
  var token = _tokenCorreo();
  if (!token) return { ok: false, error: 'falta TOKEN_CORREO en Propiedades del script' };
  try {
    var resp = UrlFetchApp.fetch(URL_MAESTRA_WEBAPP, { method: 'post', contentType: 'application/json', muteHttpExceptions: true, followRedirects: true,
      payload: JSON.stringify({ token: token, accion: 'renombrarOP', viejo: viejo, nuevo: nuevo, motivo: motivo,
        usuario: { correo: _usuario(), nombre: _usuario() } }) });
    var r = {};
    try { r = JSON.parse(resp.getContentText()); } catch (_) { return { ok: false, error: 'respuesta inválida (HTTP ' + resp.getResponseCode() + '). ¿Se publicó la Maestra v4.8 como Nueva versión?' }; }
    return r.ok ? r : { ok: false, error: r.error || 'error desconocido' };
  } catch (e) { return { ok: false, error: e.message }; }
}

/** Correo del cambio de número (lo envía el hosting, como el de nueva O.P.). */
function _notificarCambioOP(c) {
  if (!CORREO_ACTIVO) return '';
  var token = _tokenCorreo();
  if (!token) return 'ℹ️ Correo no enviado: falta TOKEN_CORREO en Propiedades del script.';
  try {
    var resp = UrlFetchApp.fetch(URL_NOTIFICAR_CAMBIO_OP, { method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ token: token, viejo: c.viejo, nuevo: c.nuevo, motivo: c.motivo, usuario: c.usuario,
        fecha: Utilities.formatDate(c.fecha, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'),
        nombre: c.nombre, cliente: c.cliente, comercial: c.comercial, areas: c.areas }) });
    var r = {};
    try { r = JSON.parse(resp.getContentText()); } catch (_) {}
    if (resp.getResponseCode() === 200 && r.ok) return '✉️ ' + (r.mensaje || 'Correo enviado');
    return '⚠️ No se envió el correo: ' + (r.mensaje || ('HTTP ' + resp.getResponseCode()));
  } catch (e) { return '⚠️ No se envió el correo: ' + e.message; }
}

// ============================================================
//  v11 — CORREO "SE CREÓ UNA NUEVA O.P"
//  Lo envía el HOSTING (notificar_op.php), no la cuenta de quien
//  crea la O.P. Los destinatarios se configuran en notificar_op.php.
// ============================================================
var URL_NOTIFICAR_OP = 'https://torredecontrol.polypro.space/torre_de_control_v2/notificar_op.php';
// v14.6: TOKEN_CORREO se guarda en Propiedades del script (igual que 'TOKEN' en config.php del hosting)
function _tokenCorreo() { return PropertiesService.getScriptProperties().getProperty('TOKEN_CORREO') || ''; }
var CORREO_ACTIVO    = true;                   // false = no enviar correos

/** Envía el aviso. Devuelve un texto corto para mostrar al usuario (o '' si está apagado). */
function _notificarNuevaOP(d, urlHoja) {
  if (!CORREO_ACTIVO) return '';
  if (URL_NOTIFICAR_OP.indexOf('TU-DOMINIO') !== -1) return 'ℹ️ Correo no enviado: falta configurar URL_NOTIFICAR_OP.';
  var token = _tokenCorreo();   // v14.6
  if (!token) return 'ℹ️ Correo no enviado: falta TOKEN_CORREO en Propiedades del script.';
  try {
    var resp = UrlFetchApp.fetch(URL_NOTIFICAR_OP, {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        token:        token,
        op:           d.op,
        nombre:       d.nombreOp,
        cliente:      d.cliente,
        comercial:    d.comercial,
        sede:         d.sede,
        subs:         d.numSubs,
        fechaEntrega: _esFecha(d.fechaEntrega) ? Utilities.formatDate(d.fechaEntrega, Session.getScriptTimeZone(), 'dd/MM/yyyy') : '',
        areas:        d.areas,
        creador:      _usuario(),
        urlHoja:      urlHoja || ''
      })
    });
    var r = {};
    try { r = JSON.parse(resp.getContentText()); } catch (_) {}
    if (resp.getResponseCode() === 200 && r.ok) return '✉️ ' + (r.mensaje || 'Correo enviado');
    return '⚠️ No se envió el correo: ' + (r.mensaje || ('HTTP ' + resp.getResponseCode()));
  } catch (e) {
    return '⚠️ No se envió el correo: ' + e.message;
  }
}

/** Menú ✉️: envía un correo de prueba (y pide el permiso de conexión externa la primera vez). */
function probarCorreoNuevaOP() {
  if (typeof ScriptApp.requireAllScopes === 'function') ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  var hoy = new Date(); hoy.setDate(hoy.getDate() + 20);
  var res = _notificarNuevaOP({
    op: 'PRUEBA', nombreOp: 'Correo de prueba — Torre de Control', cliente: 'Cliente de prueba',
    comercial: 'Comercial de prueba', sede: 'BOGOTÁ', numSubs: 2, fechaEntrega: hoy,
    areas: ['Administración', 'Diseño', 'Dibujo', 'Compras', 'Produccion', 'Galvanizado', 'Logistica', 'Montaje']
  }, SpreadsheetApp.getActiveSpreadsheet().getUrl());
  Logger.log(res);
  try { SpreadsheetApp.getUi().alert('✉️ Prueba de correo', res || 'El correo está desactivado (CORREO_ACTIVO = false).', SpreadsheetApp.getUi().ButtonSet.OK); } catch (_) {}
}


/** Menú 📨: envía el aviso de una O.P que ya existe (p. ej. las creadas antes de v11). */
function reenviarCorreoOP() {
  if (typeof ScriptApp.requireAllScopes === 'function') ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var activa = ss.getActiveSheet();
  var sugerida = _esHojaOP(activa) ? activa.getName() : '';
  var pr = ui.prompt('📨 Reenviar correo de O.P',
    'Escribe el número de la O.P (o varias separadas por coma):' + (sugerida ? '\n(Hoja actual: ' + sugerida + ')' : ''),
    ui.ButtonSet.OK_CANCEL);
  if (pr.getSelectedButton() !== ui.Button.OK) return;
  var lista = (pr.getResponseText().trim() || sugerida).split(',').map(function(x) { return x.trim(); }).filter(String);
  if (!lista.length) return;
  var res = [];
  lista.forEach(function(op) {
    var ws = ss.getSheetByName(op);
    if (!_esHojaOP(ws)) { res.push('❌ ' + op + ': no encontré la hoja de esa O.P'); return; }
    var m = _leerMetaOP(ws);
    var r = _notificarNuevaOP({
      op: m.op, nombreOp: m.nombreOp, cliente: m.cliente, comercial: m.comercial, sede: m.sede,
      numSubs: m.numSubs, fechaEntrega: m.fecha, areas: m.areas
    }, ss.getUrl() + '#gid=' + ws.getSheetId());
    res.push(op + ': ' + r);
  });
  ui.alert('📨 Resultado', res.join('\n'), ui.ButtonSet.OK);
}


// ============================================================
//  v14 — TAREAS QUE NO APLICAN Y NOMBRE DE TAREA POR OP
// ============================================================
//  Solo Comercial decide, desde el menú "🧩 Tareas de la OP":
//   • ☐ No aplica: la tarea queda en su fila (no se rompe la estructura), en el
//     área pasa a ESTADO "No aplica", su % de aporte queda en 0 y su peso se
//     REPARTE proporcionalmente entre las tareas que sí aplican de esa
//     subestructura → al terminarlas, la subestructura llega a 100%.
//   • ✏️ Nombre en esta OP: cambia el texto que ven las áreas solo en esa OP.
//     Por dentro la tarea conserva su nombre original (pesos, Assignees and
//     Status, fechas y KG no se pierden).
//  Se guarda en la hoja de la OP, celda META AM1 (col 39), y llega a las
//  áreas con "📤 Enviar / Actualizar OP en Áreas". Todo queda en REGISTRO_CAMBIOS.
// ------------------------------------------------------------
var COL_META_TAREAS = 39;                       // hoja OP: col AM = tareas No aplica / nombres
var ESTADO_NO_APLICA = 'No aplica';
var NO_RENOMBRAR = { 'Produccion': ['Kg Fabricados', 'Entrega en negro'] };   // Producción V2 las busca por nombre (v14.7)

function _leerMetaTareas(ws) {
  _asegurarColumnas(ws, COL_META_TAREAS);
  var txt = String(ws.getRange(1, COL_META_TAREAS).getValue() || '').trim();
  var m = { na: [], nom: {}, ant: {} };
  if (!txt) return m;
  try { var j = JSON.parse(txt); m.na = j.na || []; m.nom = j.nom || {}; m.ant = j.ant || {}; } catch (e) {}
  return m;
}

function _guardarMetaTareas(ws, m) {
  _asegurarColumnas(ws, COL_META_TAREAS);
  // ant = nombres que se usaron antes en esta OP (para poder volver al original en las áreas)
  var vacio = !m.na.length && !Object.keys(m.nom).length && !Object.keys(m.ant || {}).length;
  ws.getRange(1, COL_META_TAREAS).setValue(vacio ? '' : JSON.stringify({ na: m.na, nom: m.nom, ant: m.ant || {} }));
}

/** Estructura de tareas de la OP: [{area, s, t, clave, original, sub}] */
function _estructuraTareasOP(ws) {
  var meta = _leerMetaOP(ws), datos = _leerDatosHojaOP(ws), out = [], offset = 0;
  meta.areas.forEach(function(area) {
    var tareas = TAREAS_AREA[area] || TAREAS_AREA['Diseño'], T = tareas.length;
    var nSubs = AREAS_GENERALES.indexOf(area) !== -1 ? 1 : meta.numSubs;
    for (var s = 0; s < nSubs; s++) {
      var d0 = datos[offset + s * T];
      var sub = (d0 && String(d0.nombreSub || '').trim()) || ('Nombre ' + (s + 1));
      for (var t = 0; t < T; t++) out.push({ area: area, s: s, t: t, clave: area + '|' + s + '|' + t, original: tareas[t][0], sub: sub });
    }
    offset += nSubs * T;
  });
  return out;
}

/** Menú: abre la ventana para marcar "No aplica" y renombrar tareas de la OP activa. */
function abrirTareasOP() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var ws = ss.getActiveSheet();
  if (!_esHojaOP(ws)) {
    var pr = ui.prompt('🧩 Ajustar tareas del cronograma', 'Escribe el número de la OP (o abre su hoja antes de usar el menú):', ui.ButtonSet.OK_CANCEL);
    if (pr.getSelectedButton() !== ui.Button.OK) return;
    ws = ss.getSheetByName(pr.getResponseText().trim());
    if (!_esHojaOP(ws)) { ui.alert('❌ No encontré la hoja de esa OP.'); return; }
  }
  if (_opEnEdicion() === ws.getName()) { ui.alert('⚠ La OP ' + ws.getName() + ' está en edición. Guarda o cancela la edición primero.'); return; }
  if (_produccionAntiguaEnHojaOP(ws, _leerMetaOP(ws))) { ui.alert(_MSG_PRODUCCION_ANTIGUA(ws.getName())); return; }   // v14.7
  var meta = _leerMetaTareas(ws), est = _estructuraTareasOP(ws);
  var datos = { op: ws.getName(), filas: est.map(function(x) {
    return { clave: x.clave, area: x.area, s: x.s, sub: x.sub, original: x.original,
             na: meta.na.indexOf(x.clave) !== -1, nombre: meta.nom[x.clave] || '',
             fijo: (NO_RENOMBRAR[x.area] || []).indexOf(x.original) !== -1 };
  }) };
  var html = HtmlService.createHtmlOutput(_htmlTareasOP(datos)).setWidth(760).setHeight(600);
  ui.showModalDialog(html, '🧩 Ajustar tareas del cronograma · OP ' + datos.op);
}

function _htmlTareasOP(datos) {
  var esc = function(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var grupos = [], ult = '';
  datos.filas.forEach(function(f) {
    var g = f.area + '|' + f.s;
    if (g !== ult) { grupos.push({ area: f.area, sub: f.sub, filas: [] }); ult = g; }
    grupos[grupos.length - 1].filas.push(f);
  });
  var cuerpo = grupos.map(function(g) {
    return '<div class="g"><div class="gh"><b>' + esc(g.area) + '</b><span>' + esc(g.sub) + '</span></div>' +
      g.filas.map(function(f) {
        return '<div class="f' + (f.na ? ' na' : '') + '" data-c="' + esc(f.clave) + '">' +
          '<label class="chk"><input type="checkbox" class="cna"' + (f.na ? ' checked' : '') + '> No aplica</label>' +
          '<span class="ori">' + esc(f.original) + '</span>' +
          (f.fijo ? '<span class="fijo">nombre fijo (Producción V2)</span>'
                  : '<input class="nom" maxlength="60" placeholder="Nombre en esta OP (opcional)" value="' + esc(f.nombre) + '">') +
        '</div>';
      }).join('') + '</div>';
  }).join('');
  return '<!DOCTYPE html><html><head><base target="_top"><style>' +
    'body{font-family:Arial,sans-serif;margin:0;color:#2b2b40;font-size:13px}' +
    '.top{padding:10px 14px;background:#f1edfe;border-bottom:1px solid #e3dcfd;font-size:12px;line-height:1.5}' +
    '.lst{padding:10px 14px;height:440px;overflow:auto}.g{border:1px solid #edeef5;border-radius:10px;margin-bottom:10px;overflow:hidden}' +
    '.gh{background:#f7f7fc;padding:7px 10px;display:flex;gap:10px;align-items:center}.gh span{color:#8f9bb3;font-size:12px}' +
    '.f{display:flex;gap:10px;align-items:center;padding:6px 10px;border-top:1px solid #f2f2f7}.f.na .ori{text-decoration:line-through;color:#8f9bb3}' +
    '.chk{white-space:nowrap;font-size:12px;color:#5a5a72;width:92px}.ori{flex:0 0 220px}.nom{flex:1;padding:5px 8px;border:1px solid #dcdce8;border-radius:6px;font-size:12px}' +
    '.fijo{flex:1;color:#8f9bb3;font-size:11px;font-style:italic}.bar{padding:10px 14px;border-top:1px solid #edeef5;display:flex;gap:8px;justify-content:flex-end;align-items:center}' +
    'button{border:0;border-radius:18px;padding:8px 16px;font-weight:bold;cursor:pointer}.pri{background:#7c5cfc;color:#fff}.sec{background:#edeef5;color:#2b2b40}' +
    '#msg{flex:1;font-size:12px;color:#5a5a72}' +
    '</style></head><body>' +
    '<div class="top">☐ <b>No aplica</b>: la tarea no se hace en este contrato. Su peso se reparte entre las demás tareas de la subestructura y en el área queda en estado "No aplica".<br>' +
    '✏️ <b>Nombre en esta OP</b>: cambia solo el texto que ven las áreas en esta OP (vacío = nombre original).</div>' +
    '<div class="lst">' + cuerpo + '</div>' +
    '<div class="bar"><span id="msg"></span><button class="sec" onclick="google.script.host.close()">Cancelar</button>' +
    '<button class="pri" id="btn" onclick="guardar()">💾 Guardar</button></div>' +
    '<script>' +
    'document.querySelectorAll(".cna").forEach(function(c){c.addEventListener("change",function(){c.closest(".f").classList.toggle("na",c.checked);});});' +
    'function guardar(){var na=[],nom={};document.querySelectorAll(".f").forEach(function(f){var k=f.getAttribute("data-c");if(f.querySelector(".cna").checked)na.push(k);var n=f.querySelector(".nom");if(n&&n.value.trim())nom[k]=n.value.trim();});' +
    'document.getElementById("btn").disabled=true;document.getElementById("msg").textContent="Guardando...";' +
    'google.script.run.withSuccessHandler(function(r){document.getElementById("msg").textContent=r.msg;if(r.ok){document.getElementById("btn").textContent="📤 Enviar a las áreas";document.getElementById("btn").disabled=false;document.getElementById("btn").onclick=function(){google.script.run.enviarOPDesdeTareas(' + JSON.stringify(datos.op) + ');google.script.host.close();};}else{document.getElementById("btn").disabled=false;}})' +
    '.withFailureHandler(function(e){document.getElementById("msg").textContent="❌ "+e.message;document.getElementById("btn").disabled=false;}).guardarTareasOP(' + JSON.stringify(datos.op) + ',{na:na,nom:nom});}' +
    '</script></body></html>';
}

/** Llamada desde la ventana: guarda No aplica / nombres en la hoja de la OP. */
function guardarTareasOP(op, nuevo) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ws = ss.getSheetByName(op);
  if (!_esHojaOP(ws)) throw new Error('No encontré la hoja de la OP ' + op);
  var est = _estructuraTareasOP(ws), porClave = {};
  est.forEach(function(x) { porClave[x.clave] = x; });
  var na = (nuevo.na || []).filter(function(k) { return porClave[k]; });
  var nom = {};
  Object.keys(nuevo.nom || {}).forEach(function(k) {
    var x = porClave[k], n = String(nuevo.nom[k] || '').trim().slice(0, 60);
    if (!x || !n || n === x.original) return;
    if ((NO_RENOMBRAR[x.area] || []).indexOf(x.original) !== -1) return;
    nom[k] = n;
  });
  // Al menos una tarea debe aplicar en cada subestructura
  var porSub = {};
  est.forEach(function(x) { var g = x.area + '|' + x.s; porSub[g] = porSub[g] || { tot: 0, na: 0, area: x.area, sub: x.sub }; porSub[g].tot++; if (na.indexOf(x.clave) !== -1) porSub[g].na++; });
  var todas = Object.keys(porSub).filter(function(g) { return porSub[g].na === porSub[g].tot; });
  if (todas.length) return { ok: false, msg: '❌ Debe aplicar al menos una tarea en: ' + todas.map(function(g) { return porSub[g].area + ' · ' + porSub[g].sub; }).join(', ') + '. Si el área completa no aplica, quítala de la OP con Editar OP.' };

  var viejo = _leerMetaTareas(ws), reg = _nuevoRegistro(op);
  est.forEach(function(x) {
    var a = viejo.na.indexOf(x.clave) !== -1, b = na.indexOf(x.clave) !== -1;
    if (a !== b) reg.add('Tareas de la OP', x.area, x.sub, x.original, 'No aplica', a ? 'Sí' : 'No', b ? 'Sí' : 'No');
    var na1 = viejo.nom[x.clave] || '', nb1 = nom[x.clave] || '';
    if (na1 !== nb1) reg.add('Tareas de la OP', x.area, x.sub, x.original, 'Nombre en esta OP', na1 || x.original, nb1 || x.original);
  });
  if (!reg.n()) return { ok: true, msg: 'Sin cambios.' };
  var ant = viejo.ant || {};
  Object.keys(viejo.nom).forEach(function(k) { ant[k] = (ant[k] || []); if (ant[k].indexOf(viejo.nom[k]) === -1) ant[k].push(viejo.nom[k]); });
  _guardarMetaTareas(ws, { na: na, nom: nom, ant: ant });
  _formatoTareasOP(ws);
  reg.guardar(ss);
  var env = _leerMetaOP(ws).enviadas.length;
  return { ok: true, msg: '✅ ' + reg.n() + ' cambio/s guardados.' + (env ? ' Para que las áreas los vean, envía la OP.' : '') };
}

function enviarOPDesdeTareas(op) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ws = ss.getSheetByName(op);
  if (_esHojaOP(ws)) _sincronizarOPConAreas(ss, ws);
}

/** Hoja OP: col H muestra el nombre en esta OP y las "No aplica" van tachadas en gris. */
function _formatoTareasOP(ws) {
  var meta = _leerMetaTareas(ws), cont = {};
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub) {
    var g = area + '|' + s;
    cont[g] = inicioSub ? 0 : (cont[g] || 0) + 1;
    var t = cont[g], clave = g + '|' + t, lista = TAREAS_AREA[area];
    if (!lista || !lista[t]) return;
    var original = lista[t][0], deseado = meta.nom[clave] || original;
    var c = ws.getRange(fila, 8), actual = String(c.getValue()).trim();
    var tocable = !!meta.nom[clave] || ((meta.ant || {})[clave] || []).indexOf(actual) !== -1;
    if (tocable && actual !== deseado) c.setValue(deseado);
    var esNA = meta.na.indexOf(clave) !== -1;
    if (esNA || c.getFontLine() === 'line-through')
      ws.getRange(fila, 8, 1, 4).setFontLine(esNA ? 'line-through' : 'none').setFontColor(esNA ? '#9e9e9e' : null);
    var nota = esNA ? 'No aplica en esta OP' : (meta.nom[clave] ? 'Nombre original: ' + original : '');
    if (nota || c.getNote()) c.setNote(nota);
  });
  _sumasNoAplicaOP(ws, meta);   // v14.9
}

/**
 * v14.9 — Hoja de la OP: los días de las tareas "No aplica" no suman en TOTAL_DIAS
 * (L planeado, T real) y esas tareas no reciben % (N, V = 0).
 * Solo toca subestructuras con tareas No aplica, o que las tuvieron (para devolver
 * la fórmula original). Las demás quedan exactamente igual.
 */
function _sumasNoAplicaOP(ws, meta) {
  meta = meta || _leerMetaTareas(ws);
  var grupos = {}, orden = [], cont = {};
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub) {
    var g = area + '|' + s;
    cont[g] = inicioSub ? 0 : (cont[g] || 0) + 1;
    if (!grupos[g]) { grupos[g] = { ini: fila, filas: [], na: [] }; orden.push(g); }
    grupos[g].filas.push(fila);
    if (meta.na.indexOf(g + '|' + cont[g]) !== -1) grupos[g].na.push(fila);
  });
  if (!orden.length) return;
  var last = ws.getLastRow();
  var fx = ws.getRange(1, 1, last, 22).getFormulas();
  var f = function(fila, col) { return String(fx[fila - 1][col - 1]).replace(/;/g, ','); };   // comparar sin importar el separador
  var crudo = function(fila, col) { return fx[fila - 1][col - 1]; };
  var escribir = function(fila, col, formula) {   // con el separador del archivo
    var final = _fx(ws, formula);
    if (crudo(fila, col) !== final) ws.getRange(fila, col).setValue(final);
  };
  // [col total, col duración, col %, col % por tarea]: planeado L/J/M/N y real T/R/U/V
  var juegos = [[12, 'J', 'M', 14], [20, 'R', 'U', 22]];
  orden.forEach(function(g) {
    var G = grupos[g], ini = G.ini, fin = G.filas[G.filas.length - 1];
    juegos.forEach(function(j) {
      var colTot = j[0], D = j[1], PCT = j[2], colTarea = j[3];
      var totOrig = '=SUM(' + D + ini + ':' + D + fin + ')';
      var totNuevo = G.na.length ? totOrig + '-SUM(' + G.na.map(function(r) { return D + r; }).join(',') + ')' : totOrig;
      var tocado = f(ini, colTot).indexOf(')-SUM(') !== -1 ||
                   G.filas.some(function(r) { return f(r, colTarea) === '=IF(' + D + r + '="","",0)'; });
      if (!G.na.length && !tocado) return;   // nunca tuvo No aplica: no se toca
      escribir(ini, colTot, totNuevo);
      G.filas.forEach(function(r) {
        var orig = '=IF(' + D + r + '="","",' + D + r + '*' + PCT + '$' + ini + ')';
        var desea = G.na.indexOf(r) !== -1 ? '=IF(' + D + r + '="","",0)' : orig;
        escribir(r, colTarea, desea);
      });
    });
  });
}

/** Nombre original de una fila de la hoja OP (si se renombró en esta OP). */
function _nombreOriginalOP(meta, area, s, t, tarea) {
  var clave = area + '|' + s + '|' + t, lista = TAREAS_AREA[area];
  if (meta && meta.nom[clave] && meta.nom[clave] === tarea && lista && lista[t]) return lista[t][0];
  return tarea;
}

/** Fórmula ORIGINAL de % aporte (col Q) de una tarea — igual que _escribirSub. */
function _formulaAporteBase(area, t, r) {
  var tareas = TAREAS_AREA[area] || TAREAS_AREA['Diseño'];
  var tipo = TIPO_AREA[area] || 'B', asFilas = AS_FILAS[area] || {};
  var c = function(x) { return (x || 0).toString().replace('.', ','); };
  if (tipo === 'A') return { fx: '=IF(P' + r + '="Terminado";' + c(tareas[t][2]) + ';IF(P' + r + '="En Proceso";' + c(tareas[t][3]) + ';IF(P' + r + '="Reproceso";' + c(tareas[t][4]) + ';0)))', w: c(tareas[t][2]), setFormula: false };
  var asRow = asFilas[tareas[t][0]] || null;
  if (asRow) return { fx: "='Assignees and Status'!B" + asRow + '%*T' + r, w: "'Assignees and Status'!B" + asRow + '%', setFormula: true };
  return { fx: '=IF(P' + r + '="Terminado";' + c(tareas[t][2]) + ';IF(P' + r + '="En Proceso";' + c(tareas[t][3]) + ';0))', w: c(tareas[t][2]), setFormula: false };
}

/**
 * Lleva al Cronograma del área lo marcado en "Tareas de la OP".
 * Si la OP no tiene nada marcado para esta área (y el área no tenía nada de
 * antes), NO toca ninguna celda: comportamiento idéntico a v13.
 */
function _aplicarTareasEnArea(tSheet, area, op, meta, registrar) {
  var blk = _bloqueOP(tSheet, op);
  if (!blk) return 0;
  var tareas = TAREAS_AREA[area] || TAREAS_AREA['Diseño'], T = tareas.length, nSubs = blk.len / T;
  if (nSubs !== Math.floor(nSubs)) return 0;
  var v = tSheet.getRange(blk.start, 1, blk.len, 17).getValues();
  var fx = tSheet.getRange(blk.start, 17, blk.len, 1).getFormulas();
  var ant = meta.ant || {};
  var deArea = function(k) { return k.indexOf(area + '|') === 0; };
  var hayMeta = meta.na.some(deArea) || Object.keys(meta.nom).some(deArea) || Object.keys(ant).some(deArea);
  var hayPrevio = v.some(function(row, i) { return String(row[15]).trim() === ESTADO_NO_APLICA || String(fx[i][0]).indexOf('=IFERROR((') === 0; });
  if (!hayMeta && !hayPrevio) return 0;

  var cambios = 0;
  for (var s = 0; s < nSubs; s++) {
    var sub = op + '_' + (s + 1), filasNA = [], wTodos = [], wNA = [];
    for (var t = 0; t < T; t++) {
      var i = s * T + t, r = blk.start + i, clave = area + '|' + s + '|' + t;
      var esNA = meta.na.indexOf(clave) !== -1, base = _formulaAporteBase(area, t, r);
      wTodos.push(base.w); if (esNA) { wNA.push(base.w); filasNA.push(t); }
      // Nombre que ve el área
      // Solo se toca el nombre si se cambió desde "Tareas de la OP" (nombre actual o uno usado antes)
      var deseado = meta.nom[clave] || tareas[t][0], actualN = String(v[i][13]).trim();
      var tocable = !!meta.nom[clave] || (ant[clave] || []).indexOf(actualN) !== -1;
      if (tocable && actualN !== deseado) { tSheet.getRange(r, 14).setValue(deseado); registrar(area, sub, tareas[t][0], 'DESCRIPCION_TAREAS', v[i][13], deseado); cambios++; }
      // Estado
      var est = String(v[i][15]).trim();
      if (esNA && est !== ESTADO_NO_APLICA) { tSheet.getRange(r, 16).setValue(ESTADO_NO_APLICA); registrar(area, sub, tareas[t][0], 'ESTADO', est, ESTADO_NO_APLICA); cambios++; }
      if (!esNA && est === ESTADO_NO_APLICA) { tSheet.getRange(r, 16).setValue('Abierto'); registrar(area, sub, tareas[t][0], 'ESTADO', est, 'Abierto (vuelve a aplicar)'); cambios++; }
      if (esNA || est === ESTADO_NO_APLICA) tSheet.getRange(r, 14).setFontLine(esNA ? 'line-through' : 'none').setFontColor(esNA ? '#9e9e9e' : null);
    }
    // % aporte: si hay tareas No aplica, su peso se reparte entre las demás
    var envuelta = false;
    for (var t2 = 0; t2 < T; t2++) if (String(fx[s * T + t2][0]).indexOf('=IFERROR((') === 0) envuelta = true;
    if (!filasNA.length && !envuelta) continue;
    var sumTodos = wTodos.join('+'), sumNA = wNA.join('+');
    for (var t3 = 0; t3 < T; t3++) {
      var r3 = blk.start + s * T + t3, b3 = _formulaAporteBase(area, t3, r3), celda = tSheet.getRange(r3, 17);
      if (filasNA.indexOf(t3) !== -1) celda.setValue(0);
      else if (filasNA.length) celda.setValue('=IFERROR((' + b3.fx.slice(1) + ')*(' + sumTodos + ')/((' + sumTodos + ')-(' + sumNA + '));0)');
      else if (b3.setFormula) celda.setFormula(b3.fx);
      else celda.setValue(b3.fx);
      celda.setNumberFormat('0.00%');
    }
    registrar(area, sub, '', '%_APORTE_TAREA', '', filasNA.length ? 'peso repartido (' + filasNA.length + ' tarea/s No aplica)' : 'pesos originales');
    cambios++;
  }
  return cambios;
}


// ============================================================
//  v14 — CUMPLIMIENTO DE ENTREGA AL CLIENTE
// ============================================================
//  Por cada OP:
//   • FECHA_ORIGINAL : la que se puso al CREAR la OP (no se sobrescribe nunca).
//   • FECHA_VIGENTE  : la última acordada con el cliente (Editar OP). Cada cambio
//                      es una REPROGRAMACIÓN con motivo obligatorio.
//   • FECHA_REAL     : cuándo se entregó. La registra Comercial con el menú
//                      "🚚 Registrar entrega real". Queda fija (solo un usuario
//                      autorizado la corrige, y queda registrado).
//  La Maestra lee estas hojas y la App calcula el indicador.
// ------------------------------------------------------------
var HOJA_ENTREGAS = 'ENTREGAS_CLIENTE';
var HOJA_REPROG   = 'REPROGRAMACIONES_ENTREGA';
var ENC_ENTREGAS  = ['OP','NOMBRE_OP','CLIENTE','COMERCIAL','FECHA_ORIGINAL','FECHA_VIGENTE','REPROGRAMACIONES',
                     'FECHA_ENTREGA_REAL','OBSERVACION_ENTREGA','REGISTRADA_POR','FECHA_REGISTRO'];
var ENC_REPROG    = ['FECHA_HORA','USUARIO','OP','FECHA_ANTERIOR','FECHA_NUEVA','DIAS_CORRIDOS','MOTIVO','COMENTARIO'];
var MOTIVOS_REPROG = ['Solicitud del cliente','Causa interna (planta / procesos)','Materiales / proveedores','Cambio de alcance','Otro'];
// Correos que pueden corregir una fecha de entrega real ya registrada (queda en el registro)
var AUTORIZADOS_ENTREGA = [
  // 'gerencia@polyuprotec.com',
];

function _hojaEntregas(ss) {
  var sh = ss.getSheetByName(HOJA_ENTREGAS);
  if (!sh) {
    sh = ss.insertSheet(HOJA_ENTREGAS);
    sh.getRange(1, 1, 1, ENC_ENTREGAS.length).setValues([ENC_ENTREGAS]).setBackground('#2F75B5').setFontColor('#FFFFFF').setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('E:F').setNumberFormat('dd/mm/yyyy'); sh.getRange('H:H').setNumberFormat('dd/mm/yyyy'); sh.getRange('K:K').setNumberFormat('dd/mm/yyyy hh:mm');
    try { sh.protect().setDescription('Entregas al cliente (solo lo escribe el script)').setWarningOnly(true); } catch (_) {}
  }
  return sh;
}

function _hojaReprog(ss) {
  var sh = ss.getSheetByName(HOJA_REPROG);
  if (!sh) {
    sh = ss.insertSheet(HOJA_REPROG);
    sh.getRange(1, 1, 1, ENC_REPROG.length).setValues([ENC_REPROG]).setBackground('#2F75B5').setFontColor('#FFFFFF').setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm'); sh.getRange('D:E').setNumberFormat('dd/mm/yyyy');
    try { sh.protect().setDescription('Reprogramaciones de entrega (solo lo escribe el script)').setWarningOnly(true); } catch (_) {}
  }
  return sh;
}

/** {fila, valores} de la OP en ENTREGAS_CLIENTE (o null). */
function _filaEntrega(sh, op) {
  var last = sh.getLastRow();
  if (last < 2) return null;
  var ops = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
  for (var i = 0; i < ops.length; i++) if (String(ops[i][0]).trim() === String(op).trim())
    return { fila: i + 2, v: sh.getRange(i + 2, 1, 1, ENC_ENTREGAS.length).getValues()[0] };
  return null;
}

/** Crea o actualiza la fila de la OP. campos: {nombre, cliente, comercial, original, vigente, reprog, real, obs, por, registro} */
function _upsertEntrega(ss, op, c) {
  var sh = _hojaEntregas(ss), f = _filaEntrega(sh, op);
  var v = f ? f.v.slice() : [String(op), '', '', '', '', '', 0, '', '', '', ''];
  if (c.nombre !== undefined)    v[1] = c.nombre;
  if (c.cliente !== undefined)   v[2] = c.cliente;
  if (c.comercial !== undefined) v[3] = c.comercial;
  if (c.original !== undefined && !_esFecha(v[4])) v[4] = c.original;    // la original nunca se sobrescribe
  if (c.vigente !== undefined)   v[5] = c.vigente;
  if (c.reprog !== undefined)    v[6] = c.reprog;
  if (c.real !== undefined)      v[7] = c.real;
  if (c.obs !== undefined)       v[8] = c.obs;
  if (c.por !== undefined)       v[9] = c.por;
  if (c.registro !== undefined)  v[10] = c.registro;
  if (f) sh.getRange(f.fila, 1, 1, v.length).setValues([v]);
  else   sh.getRange(sh.getLastRow() + 1, 1, 1, v.length).setValues([v]);
  return v;
}

/** Pide el motivo (obligatorio) de una reprogramación. Devuelve {motivo, comentario} o null si cancela. */
function _pedirMotivoReprog(ui, op, antes, despues) {
  var lista = MOTIVOS_REPROG.map(function(m, i) { return (i + 1) + '. ' + m; }).join('\n');
  while (true) {
    var p = ui.prompt('📅 Reprogramación de la entrega · OP ' + op,
      'La fecha de entrega cambia de ' + _fmtFecha(antes) + ' a ' + _fmtFecha(despues) + '.\n\n' +
      'Motivo (obligatorio) — escribe el número:\n' + lista, ui.ButtonSet.OK_CANCEL);
    if (p.getSelectedButton() !== ui.Button.OK) return null;
    var n = parseInt(p.getResponseText(), 10);
    if (n >= 1 && n <= MOTIVOS_REPROG.length) {
      var motivo = MOTIVOS_REPROG[n - 1];
      var c = ui.prompt('📝 Comentario', 'Motivo: ' + motivo + '\nDetalle de la reprogramación' + (motivo === 'Otro' ? ' (obligatorio)' : ' (opcional)') + ':', ui.ButtonSet.OK_CANCEL);
      if (c.getSelectedButton() !== ui.Button.OK) return null;
      var com = c.getResponseText().trim();
      if (motivo === 'Otro' && !com) { ui.alert('Con el motivo "Otro" el comentario es obligatorio.'); continue; }
      return { motivo: motivo, comentario: com };
    }
    ui.alert('Escribe un número del 1 al ' + MOTIVOS_REPROG.length + '.');
  }
}

function _registrarReprog(ss, op, antes, despues, mot) {
  var sh = _hojaReprog(ss);
  var dias = (_esFecha(antes) && _esFecha(despues)) ? Math.round((despues - antes) / 86400000) : '';
  sh.getRange(sh.getLastRow() + 1, 1, 1, ENC_REPROG.length).setValues([[new Date(), _usuario(), String(op), antes, despues, dias, mot.motivo, mot.comentario]]);
}

/** Menú: registra la fecha de entrega REAL al cliente. */
function registrarEntregaReal() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi();
  var sugerida = _esHojaOP(ss.getActiveSheet()) ? ss.getActiveSheet().getName() : '';
  var p = ui.prompt('🚚 Registrar entrega real al cliente', 'Número de la OP' + (sugerida ? ' (vacío = ' + sugerida + ')' : '') + ':', ui.ButtonSet.OK_CANCEL);
  if (p.getSelectedButton() !== ui.Button.OK) return;
  var op = p.getResponseText().trim() || sugerida, ws = ss.getSheetByName(op);
  if (!_esHojaOP(ws)) { ui.alert('❌ No encontré la hoja de la OP "' + op + '".'); return; }
  var m = _leerMetaOP(ws), sh = _hojaEntregas(ss), f = _filaEntrega(sh, op);
  var yo = _usuario(), autorizado = AUTORIZADOS_ENTREGA.map(function(x) { return x.toLowerCase(); }).indexOf(String(yo).toLowerCase()) !== -1;
  var anterior = f && _esFecha(f.v[7]) ? f.v[7] : '';
  if (anterior && !autorizado) {
    ui.alert('🔒 Entrega ya registrada', 'La OP ' + op + ' ya tiene entrega real el ' + _fmtFecha(anterior) +
      ' (registrada por ' + (f.v[9] || '—') + ').\n\nEs línea base: solo un usuario autorizado puede corregirla.', ui.ButtonSet.OK);
    return;
  }
  var q = ui.prompt('📅 Fecha de entrega real · OP ' + op,
    'Fecha comprometida original: ' + _fmtFecha(f && _esFecha(f.v[4]) ? f.v[4] : m.fecha) +
    '\nFecha comprometida vigente: ' + _fmtFecha(m.fecha) +
    (anterior ? '\n⚠ Corrección: la registrada es ' + _fmtFecha(anterior) : '') +
    '\n\n¿Cuándo se entregó al cliente? (dd/mm/aaaa)', ui.ButtonSet.OK_CANCEL);
  if (q.getSelectedButton() !== ui.Button.OK) return;
  var real = _parseFecha(q.getResponseText().trim());
  if (!real) { ui.alert('❌ Fecha no válida. Usa dd/mm/aaaa.'); return; }
  var hoy = new Date(); hoy.setHours(23, 59, 59, 0);
  if (real > hoy) { ui.alert('❌ La entrega real no puede ser una fecha futura.'); return; }
  var o = ui.prompt('📝 Observación de la entrega', 'Opcional (remisión, acta, quién recibió…)' + (anterior ? '\nPara la corrección escribe el motivo (obligatorio):' : ':'), ui.ButtonSet.OK_CANCEL);
  if (o.getSelectedButton() !== ui.Button.OK) return;
  var obs = o.getResponseText().trim();
  if (anterior && !obs) { ui.alert('❌ Para corregir una entrega registrada el motivo es obligatorio.'); return; }

  _upsertEntrega(ss, op, { nombre: m.nombreOp, cliente: m.cliente, comercial: m.comercial,
    original: m.fecha, vigente: m.fecha, real: real, obs: obs, por: yo, registro: new Date() });
  var reg = _nuevoRegistro(op);
  reg.add('Entrega al cliente', '', '', '', anterior ? 'Fecha de entrega real (corrección autorizada)' : 'Fecha de entrega real', anterior, real);
  reg.guardar(ss);
  var fv = _filaEntrega(sh, op).v, ori = fv[4], vig = fv[5];
  var est = function(ref) { if (!_esFecha(ref)) return 'sin fecha comprometida'; var d = Math.round((real - ref) / 86400000); return d <= 0 ? '✅ a tiempo' : '🔴 ' + d + ' día/s tarde'; };
  ui.alert('✅ Entrega registrada · OP ' + op, 'Entrega real: ' + _fmtFecha(real) +
    '\n\nContra la fecha original (' + _fmtFecha(ori) + '): ' + est(ori) +
    '\nContra la fecha vigente (' + _fmtFecha(vig) + '): ' + est(vig), ui.ButtonSet.OK);
}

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
function _prepararRegistroEntregas(ss, ui) {
  var log = ss.getSheetByName(HOJA_REGISTRO), cambiosF = {};
  if (log && log.getLastRow() > 1) {
    log.getRange(2, 1, log.getLastRow() - 1, 10).getValues().forEach(function(r) {
      if (String(r[7]).trim() !== 'Fecha de entrega al cliente') return;
      var op = String(r[2]).trim();
      (cambiosF[op] = cambiosF[op] || []).push({ cuando: r[0], antes: r[8], despues: r[9] });
    });
  }
  var sh = _hojaEntregas(ss), nuevas = [], ya = 0;
  ss.getSheets().forEach(function(ws) {
    if (!_esHojaOP(ws)) return;
    var m = _leerMetaOP(ws), op = m.op;
    if (ws.getName() !== String(op)) return;   // v14.1: hojas de respaldo
    if (_filaEntrega(sh, op)) { ya++; return; }
    var cam = (cambiosF[op] || []).sort(function(a, b) { return a.cuando - b.cuando; });
    var original = cam.length ? (_parseFecha(String(cam[0].antes)) || m.fecha) : m.fecha;
    _upsertEntrega(ss, op, { nombre: m.nombreOp, cliente: m.cliente, comercial: m.comercial,
      original: _esFecha(original) ? original : '', vigente: _esFecha(m.fecha) ? m.fecha : '', reprog: cam.length });
    nuevas.push(op + (cam.length ? ' (' + cam.length + ' reprog.)' : ''));
  });
  _hojaReprog(ss);
  ui.alert('📅 Registro de entregas', '✅ OP agregadas: ' + nuevas.length + (nuevas.length ? '\n' + nuevas.join(', ') : '') +
    (ya ? '\n\nℹ️ Ya estaban: ' + ya : '') +
    '\n\nLas OP sin fecha de entrega quedan con la fecha vacía: complétala con Editar OP.', ui.ButtonSet.OK);
}


// ============================================================
//  v14.2 — BUSCAR O.P (ventana con buscador)
// ============================================================
function irABaseCreador() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), f = ss.getSheetByName('BASE_CREADOR');
  if (f) ss.setActiveSheet(f);
}

/** Lista de OP (solo hojas de OP, sin respaldos) con sus datos generales. v14.3: en caché. */
var CLAVE_CACHE_OPS = 'TC_LISTA_OP_v1';
function _invalidarListaOP() { try { CacheService.getDocumentCache().remove(CLAVE_CACHE_OPS); } catch (e) {} }
function _listaOPsBusqueda(forzar) {
  var cache = null;
  try { cache = CacheService.getDocumentCache(); } catch (e) {}
  if (cache && !forzar) { var c = cache.get(CLAVE_CACHE_OPS); if (c) { try { return JSON.parse(c); } catch (e) {} } }
  var lista = _leerListaOPs();
  if (cache) { try { cache.put(CLAVE_CACHE_OPS, JSON.stringify(lista), 21600); } catch (e) {} }
  return lista;
}
function _leerListaOPs() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), tz = Session.getScriptTimeZone(), out = [];
  ss.getSheets().forEach(function(ws) {
    var n = ws.getName();
    var mc = ws.getMaxColumns();
    if (n.indexOf('_respaldo_') !== -1 || mc < 36) return;
    var v = ws.getRange(1, 28, 1, Math.min(10, mc - 27)).getValues()[0];   // AB..AK (una sola lectura por hoja)
    if (String(v[8]).trim() === '') return;             // AJ vacía = no es hoja de OP (igual que _esHojaOP)
    out.push({ hoja: n, op: String(v[0] || n).trim(), nombre: String(v[1] || ''), cliente: String(v[2] || ''),
               comercial: String(v[3] || ''), sede: String(v[4] || ''),
               entrega: (v[9] instanceof Date && v[9].getFullYear() > 1900) ? Utilities.formatDate(v[9], tz, 'dd/MM/yyyy') : '' });
  });
  out.sort(function(a, b) { return (Number(b.op) || 0) - (Number(a.op) || 0) || a.op.localeCompare(b.op); });
  return out;
}

/** Desde la ventana: lista recién leída (botón ↻). */
function listaOPsFresca() { return _listaOPsBusqueda(true); }
/** Desde la ventana: carga la OP en el formulario para editarla. */
function editarDesdeBuscar(hoja) { cargarOPParaEditar(String(hoja)); }

/** Menú / botón: abre la ventana de búsqueda. */
function buscarOP() {
  var lista = _listaOPsBusqueda();
  var html = HtmlService.createHtmlOutput(_htmlBuscarOP(lista)).setWidth(560).setHeight(560);
  SpreadsheetApp.getUi().showModalDialog(html, '🔎 Buscar O.P');
}

/** Llamada desde la ventana: activa la hoja de la OP. */
function irAHojaOP(hoja) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), ws = ss.getSheetByName(hoja);
  if (!ws) { _invalidarListaOP(); throw new Error('La hoja "' + hoja + '" ya no existe. Pulsa ↻ para actualizar la lista.'); }
  ss.setActiveSheet(ws);   // v14.5: una sola llamada
  return true;
}

function _htmlBuscarOP(lista) {
  return '<!DOCTYPE html><html><head><base target="_top"><style>' +
    'body{margin:0;font-family:Arial,sans-serif;color:#2b2b40;font-size:13px}' +
    '.top{padding:12px 14px 10px;background:linear-gradient(100deg,#ee4d9e,#8763e8 55%,#4b6ef5)}' +
    '#q{width:100%;box-sizing:border-box;border:0;border-radius:22px;padding:11px 16px;font-size:15px;outline:none;box-shadow:0 4px 14px rgba(0,0,0,.15)}' +
    '.info{font-size:11px;color:#fff;opacity:.9;margin-top:7px}' +
    '#lst{height:440px;overflow:auto;padding:8px 10px}' +
    '.it{display:flex;gap:12px;align-items:center;padding:9px 12px;border:1px solid #edeef5;border-radius:10px;margin-bottom:6px;cursor:pointer;transition:all .12s}' +
    '.it:hover,.it.sel{border-color:#7c5cfc;background:#f1edfe}' +
    '.op{font-family:Consolas,Menlo,monospace;font-weight:bold;color:#7c5cfc;font-size:14px;min-width:58px}' +
    '.tx{flex:1;min-width:0}.nm{font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sb{font-size:11.5px;color:#8f9bb3;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.en{font-size:11px;color:#5a5a72;white-space:nowrap;background:#f7f7fc;border-radius:12px;padding:3px 8px}' +
    '.vacio{text-align:center;color:#8f9bb3;padding:40px 10px}mark{background:#ffe08a;color:inherit;border-radius:2px}' +
    '.ed{border:1px solid #dcdce8;background:#fff;border-radius:14px;padding:4px 10px;font-size:11px;font-weight:bold;color:#7c5cfc;cursor:pointer;white-space:nowrap}.ed:hover{border-color:#7c5cfc;background:#f1edfe}' +
    '#carga{position:fixed;inset:0;background:rgba(255,255,255,.88);display:none;align-items:center;justify-content:center;flex-direction:column;gap:14px;z-index:9}' +
    '#carga.on{display:flex}#ctx{font-weight:bold;font-size:15px;color:#2b2b40}#csub{font-size:12px;color:#8f9bb3}' +
    '.barra{width:70%;height:8px;border-radius:6px;background:#edeef5;overflow:hidden;position:relative}' +
    '.barra:after{content:"";position:absolute;top:0;left:-40%;width:40%;height:100%;border-radius:6px;background:linear-gradient(100deg,#ee4d9e,#8763e8 55%,#4b6ef5);animation:mv 1.1s ease-in-out infinite}' +
    '@keyframes mv{0%{left:-40%}100%{left:100%}}' +
    '.fila{display:flex;gap:8px;align-items:center}#rf{border:0;background:rgba(255,255,255,.25);color:#fff;border-radius:50%;width:38px;height:38px;font-size:17px;cursor:pointer;flex-shrink:0}' +
    '</style></head><body>' +
    '<div class="top"><div class="fila"><input id="q" placeholder="Número de OP, proyecto, cliente o comercial…" autocomplete="off" autofocus>' +
    '<button id="rf" title="Actualizar la lista" onclick="refrescar()">↻</button></div>' +
    '<div class="info" id="info"></div></div><div id="lst"></div>' +
    '<div id="carga"><div id="ctx">Abriendo…</div><div class="barra"></div><div id="csub">Google está abriendo la hoja, espera un momento</div></div>' +
    '<script>' +
    'var L=' + JSON.stringify(lista) + ',vis=[],sel=0;' +
    'function n(s){return String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase();}' +
    'function e(s){return String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;");}' +
    'function hl(s,q){s=e(s);if(!q)return s;var i=n(s).indexOf(q);return i<0?s:s.slice(0,i)+"<mark>"+s.slice(i,i+q.length)+"</mark>"+s.slice(i+q.length);}' +
    'function pinta(){var q=n(document.getElementById("q").value.trim());' +
    'vis=L.filter(function(o){return !q||[o.op,o.nombre,o.cliente,o.comercial,o.sede].some(function(v){return n(v).indexOf(q)!==-1;});});' +
    'if(q)vis.sort(function(a,b){return (n(b.op).indexOf(q)===0)-(n(a.op).indexOf(q)===0);});' +
    'sel=0;document.getElementById("info").textContent=vis.length+" de "+L.length+" O.P · Enter abre la primera · ↑↓ para moverte";' +
    'document.getElementById("lst").innerHTML=vis.length?vis.map(function(o,i){return \'<div class="it\'+(i===0?" sel":"")+\'" onclick="ir(\'+i+\')"><span class="op">\'+hl(o.op,q)+\'</span><div class="tx"><div class="nm">\'+hl(o.nombre||"—",q)+\'</div><div class="sb">👤 \'+hl(o.cliente||"—",q)+\' · 💼 \'+hl(o.comercial||"—",q)+(o.sede?" · 📍 "+e(o.sede):"")+\'</div></div>\'+(o.entrega?\'<span class="en">🏁 \'+o.entrega+"</span>":"")+\'<button class="ed" title="Cargar en el formulario para editar" onclick="event.stopPropagation();editar(\'+i+\')">✏️ Editar</button></div>\';}).join(""):\'<div class="vacio">No hay O.P que coincidan</div>\';}' +
    'function marca(){var it=document.querySelectorAll(".it");it.forEach(function(x,i){x.classList.toggle("sel",i===sel);});if(it[sel])it[sel].scrollIntoView({block:"nearest"});}' +
    'function carga(t,sub){var c=document.getElementById("carga");if(!t){c.classList.remove("on");return;}document.getElementById("ctx").textContent=t;document.getElementById("csub").textContent=sub;c.classList.add("on");}' +
    'function ir(i){var o=vis[i];if(!o)return;carga("Abriendo O.P "+o.op+"…","Google está abriendo la hoja, espera un momento");' +
    'google.script.run.withSuccessHandler(function(){google.script.host.close();}).withFailureHandler(function(er){carga(null);document.getElementById("info").textContent="❌ "+er.message;}).irAHojaOP(o.hoja);}' +
    'function editar(i){var o=vis[i];if(!o)return;carga("Cargando O.P "+o.op+" en el formulario…","Se llenan los datos de BASE_CREADOR para editarla");' +
    'google.script.run.withSuccessHandler(function(){google.script.host.close();}).withFailureHandler(function(er){carga(null);document.getElementById("info").textContent="❌ "+er.message;}).editarDesdeBuscar(o.hoja);}' +
    'function refrescar(){document.getElementById("info").textContent="Actualizando la lista…";google.script.run.withSuccessHandler(function(l){L=l;pinta();}).listaOPsFresca();}' +
    'document.getElementById("q").addEventListener("input",pinta);' +
    'document.getElementById("q").addEventListener("keydown",function(ev){if(document.getElementById("carga").classList.contains("on")){ev.preventDefault();return;}if(ev.key==="Enter"){ev.preventDefault();ir(sel);}else if(ev.key==="ArrowDown"){ev.preventDefault();sel=Math.min(sel+1,vis.length-1);marca();}else if(ev.key==="ArrowUp"){ev.preventDefault();sel=Math.max(sel-1,0);marca();}else if(ev.key==="Escape"){google.script.host.close();}});' +
    'pinta();setTimeout(function(){document.getElementById("q").focus();},100);' +
    '</script></body></html>';
}

// ============================================================
//  v14.7 — PRODUCCIÓN: Kg Fabricados + Entrega en negro (50% / 50%)
// ============================================================
var TAREAS_PRODUCCION_ANTIGUAS = ['Corte', 'Armado', 'Soldadura', 'Calidad', 'Entrega en negro'];
var PESOS_PRODUCCION_FILAS = [   // 'Assignees and Status' del archivo de Producción, filas 87-90
  ['Producción Tareas (Kg Fabricados / Entrega en negro)', '%', 'Assignees', 'Status'],
  ['Kg Fabricados',    50, 'Producción 1', ''],
  ['Entrega en negro', 50, 'Producción 2', ''],
  ['',                 '=SUM(B88:B89)', '', '']
];

function _MSG_PRODUCCION_ANTIGUA(op) {
  return '⚠ La OP ' + op + ' tiene la estructura antigua de Producción (Corte, Armado, Soldadura, Calidad, ' +
    'Entrega en negro).\n\nSi la OP sigue abierta, ejecuta una vez:\n' +
    '🚀 Torre de Control > 🔁 Migrar Producción a Kg Fabricados + Entrega en negro.\n\n' +
    'Las O.P que estaban terminadas al migrar conservan la estructura antigua y no se reenvían a las áreas.';
}

/** Escribe (una vez) los pesos 50/50 en 'Assignees and Status' del archivo de Producción. */
function _asegurarPesosProduccion(ssArea) {
  var sh = ssArea.getSheetByName('Assignees and Status');
  if (!sh) throw new Error('no existe la hoja "Assignees and Status" en el archivo de Producción');
  var f = AS_FILAS['Produccion']['Kg Fabricados'] - 1;   // 87
  if (sh.getMaxRows() < f + 3) sh.insertRowsAfter(sh.getMaxRows(), f + 3 - sh.getMaxRows());
  var rg = sh.getRange(f, 1, 4, 4), v = rg.getValues();
  if (_norm(v[1][0]) === _norm('Kg Fabricados') && _norm(v[2][0]) === _norm('Entrega en negro')) return false;
  var vacio = v.every(function(r) { return r.every(function(x) { return String(x).trim() === ''; }); });
  if (!vacio) throw new Error('las filas ' + f + ' a ' + (f + 3) + ' de "Assignees and Status" (Producción) no están vacías; revisar a mano');
  rg.setValues(PESOS_PRODUCCION_FILAS);
  sh.getRange(f, 1, 1, 4).setFontWeight('bold');
  return true;
}

/** true si el bloque de la OP en el Cronograma de Producción ya tiene las 2 tareas nuevas. */
function _esBloqueProduccionNuevo(tSheet, blk) {
  var T = TAREAS_AREA['Produccion'].length;
  if (blk.len % T !== 0) return false;
  var n = tSheet.getRange(blk.start, 14, blk.len, 1).getValues(), kg = 0;
  for (var i = 0; i < n.length; i++) if (_norm(n[i][0]) === _norm('Kg Fabricados')) kg++;
  return kg === blk.len / T;
}

/** Filas de un área en la hoja de la OP (una por tarea y subestructura). */
function _filasAreaEnHojaOP(ws, area) {
  var n = 0;
  _recorrerHojaOP(ws, function(fila, a) { if (a === area) n++; });
  return n;
}

/** true si la hoja de la OP todavía tiene Producción con 5 tareas por subestructura. */
function _produccionAntiguaEnHojaOP(ws, m) {
  if (m.areas.indexOf('Produccion') === -1) return false;
  return _filasAreaEnHojaOP(ws, 'Produccion') !== m.numSubs * TAREAS_AREA['Produccion'].length;
}

/**
 * Menú (una vez, se puede repetir): pasa las O.P NO terminadas a Kg Fabricados + Entrega en negro.
 *  - Hoja de la OP (Comercial): Producción queda con 2 filas por subestructura; lo que tenía la
 *    antigua "Entrega en negro" (planeado y real digitados) pasa a "Kg Fabricados".
 *  - Cronograma de Producción: el bloque se crea con las 2 tareas y "Kg Fabricados" recibe el
 *    ESTADO, KG, inicio y duración reales y OBSERVACIONES de la antigua "Entrega en negro".
 *    Corte, Armado, Soldadura y Calidad se retiran (copia en "Cronograma_respaldo_migracion").
 *  - Terminadas (todas sus tareas Terminado o No aplica): no se tocan.
 *  Si se acaba el tiempo de Google, se vuelve a ejecutar y sigue donde iba.
 */
// ============================================================
//  v14.9 — QUITAR #DIV/0! Y 01/01/1900 EN LOS CRONOGRAMAS DE LAS ÁREAS
//  Solo cambia fórmulas con la forma exacta que escribía el Comercial:
//    =100%/SUM(V9:V11)                → =IFERROR(100%/SUM(V9:V11),0)
//    =AH9/X9                          → =IFERROR(AH9/X9,"")
//    =WORKDAY(W9,1,DIAS_FESTIVOS!…)   → =IF(W9="","",WORKDAY(W9,1,DIAS_FESTIVOS!…))
//  Valores escritos a mano no se tocan. Lo ya corregido no vuelve a coincidir,
//  así que se puede ejecutar las veces que haga falta.
// ============================================================
function _colNumero(letras) {
  var n = 0; letras = String(letras).toUpperCase();
  for (var i = 0; i < letras.length; i++) n = n * 26 + (letras.charCodeAt(i) - 64);
  return n;
}
/**
 * v14.9 — Separador de argumentos del archivo (';' si el idioma usa coma decimal, como
 * los archivos de las áreas; ',' si no). Se prueba una sola vez por archivo y ejecución
 * con una hoja temporal. Las fórmulas se escriben con setValue, igual que el código
 * original escribía en las áreas las fórmulas con ';'.
 */
var _SEP_MEMO = {};
function _sepArchivo(ss) {
  var id = ss.getId();
  if (_SEP_MEMO[id]) return _SEP_MEMO[id];
  var sep = ';', tmp = null;
  try {
    tmp = ss.insertSheet('_prueba_separador_' + Date.now());
    tmp.getRange(1, 1).setValue('=SUM(1;2)');
    SpreadsheetApp.flush();
    sep = (tmp.getRange(1, 1).getValue() === 3) ? ';' : ',';
  } catch (e) {
  } finally {
    try { if (tmp) ss.deleteSheet(tmp); } catch (e2) {}
  }
  return (_SEP_MEMO[id] = sep);
}
/** Fórmula escrita con comas (sin comas dentro de textos) → con el separador del archivo. */
function _fx(hoja, f) {
  return _sepArchivo(hoja.getParent()) === ';' ? f.replace(/,/g, ';') : f;
}

var COLS_DURACION_AREA = ['V', 'AE', 'AF'];   // duración real (V) y planeada (AE, o AF con FECHA_ENTREGA_CLIENTE)
function _esColDuracion(l) { return COLS_DURACION_AREA.indexOf(String(l).toUpperCase()) !== -1; }
function _sumifNoAplica(col, a, b) {
  return 'SUMIF(P' + a + ':P' + b + ',"<>' + ESTADO_NO_APLICA + '",' + col + a + ':' + col + b + ')';
}
/** fila / col: celda donde está la fórmula (1-based). Devuelve la fórmula nueva o null. */
function _reglaFormulaArea(f, fila, col, sep) {
  if (!f) return null;
  var m;
  // Fórmulas de v14.9 escritas con ',' en un archivo que usa ';' (quedaron en #ERROR!): se reescriben
  if (sep === ';' && f.indexOf(',') !== -1 && (
      /^=IF\(W\d+="","",WORKDAY\(W\d+,1,DIAS_FESTIVOS!\$?A\$?\d+:\$?A\$?\d+\)\)$/i.test(f) ||
      /^=IFERROR\(100%\/SUM(?:IF)?\([^;]*\),0\)$/i.test(f) ||
      /^=SUMIF\(P\d+:P\d+,"<>No aplica",[A-Z]+\d+:[A-Z]+\d+\)$/i.test(f) ||
      /^=IF\(P\d+="No aplica",0,[A-Z]+\d+\*[A-Z]+\$\d+\)$/i.test(f) ||
      /^=IFERROR\([A-Z]+\d+\/X\d+,""\)$/i.test(f))) {
    var mm = f.match(/^=IFERROR\(100%\/SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\),0\)$/i);   // la primera versión, sin SUMIF
    if (mm && mm[1] === mm[3] && _esColDuracion(mm[1])) return '=IFERROR(100%/' + _sumifNoAplica(mm[1], mm[2], mm[4]) + ',0)';
    return f;
  }
  // % TAREA (real y planeada): =100%/SUM(V9:V11)  o ya envuelta en IFERROR(…,0)
  if ((m = f.match(/^=(?:IFERROR\()?100%\/SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)(?:,0\))?$/i)) && m[1] === m[3] && _esColDuracion(m[1]))
    return '=IFERROR(100%/' + _sumifNoAplica(m[1], m[2], m[4]) + ',0)';
  // TOTAL DÍAS (real X = SUM(V), planeado = SUM(duración planeada)): la celda está 2 columnas a la derecha
  if ((m = f.match(/^=SUM\(([A-Z]+)(\d+):([A-Z]+)(\d+)\)$/i)) && m[1] === m[3] && Number(m[2]) === fila &&
      col === _colNumero(m[1]) + 2 && _esColDuracion(m[1]))
    return '=' + _sumifNoAplica(m[1], m[2], m[4]);
  // % por tarea: =V9*Y$9  → 0 si la tarea es "No aplica"
  if ((m = f.match(/^=([A-Z]+)(\d+)\*([A-Z]+)\$(\d+)$/i)) && Number(m[2]) === fila)
    return '=IF(P' + fila + '="' + ESTADO_NO_APLICA + '",0,' + f.slice(1) + ')';
  if ((m = f.match(/^=([A-Z]+)(\d+)\/X(\d+)$/i)) && m[2] === m[3])
    return '=IFERROR(' + m[1] + m[2] + '/X' + m[3] + ',"")';
  if ((m = f.match(/^=WORKDAY\(W(\d+)\s*[,;]\s*1\s*[,;]\s*(DIAS_FESTIVOS!\$?A\$?\d+:\$?A\$?\d+)\)$/i)))
    return '=IF(W' + m[1] + '="","",WORKDAY(W' + m[1] + ',1,' + m[2] + '))';
  return null;
}

/**
 * Corrige un Cronograma. Escribe SOLO las celdas que cambian (tramos seguidos de celdas
 * que cambian), con setValues y el separador del archivo. Nunca toca valores.
 */
function _repararCronogramaArea(cron) {
  var sep = _sepArchivo(cron.getParent());
  var forms = cron.getDataRange().getFormulas();
  var filas = forms.length, cols = filas ? forms[0].length : 0, total = 0;
  var conv = function(f) { return sep === ';' ? f.replace(/,/g, ';') : f; };
  for (var c = 0; c < cols; c++) {
    var r = 0;
    while (r < filas) {
      var nueva = _reglaFormulaArea(forms[r][c], r + 1, c + 1, sep);
      if (!nueva) { r++; continue; }
      var ini = r, tramo = [];
      while (r < filas && nueva) {
        tramo.push([conv(nueva)]); total++; r++;
        nueva = r < filas ? _reglaFormulaArea(forms[r][c], r + 1, c + 1, sep) : null;
      }
      cron.getRange(ini + 1, c + 1, tramo.length, 1).setValues(tramo);
    }
  }
  return total;
}

function repararFormulasAreas() {
  var ui = SpreadsheetApp.getUi();
  var ok = ui.alert('🩹 Corregir fórmulas de las OP y las áreas',
    'Se revisan las hojas de las OP y la hoja "Cronograma" de cada área. Solo cambian estas fórmulas:\n\n' +
    '• TOTAL DÍAS (planeado y real): sin los días de las tareas "No aplica".\n' +
    '• % TAREA REAL / PLANEADA: muestra 0,00% en vez de #DIV/0! mientras no hay días.\n' +
    '• Columna AB: queda vacía en vez de #DIV/0!.\n' +
    '• FECHA_INICIO_TAREA_REAL antigua: queda vacía en vez de 01/01/1900 hasta que la tarea anterior tenga fin real.\n\n' +
    'Fechas, kg, estados y observaciones de las áreas no se tocan. Con datos reales el resultado es el mismo.\n\n¿Continuar?',
    ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  var t0 = Date.now(), LIMITE = 270000, lineas = [], pendientes = [];
  // Hojas de las OP (Comercial): solo las que tienen tareas No aplica
  var ss = SpreadsheetApp.getActiveSpreadsheet(), conNA = [];
  _listarOPs(ss).forEach(function(nombre) {
    try {
      var ws = ss.getSheetByName(nombre), meta = _leerMetaTareas(ws);
      if (meta.na.length) { _sumasNoAplicaOP(ws, meta); conNA.push(nombre); }
    } catch (e) { lineas.push('❌ OP ' + nombre + ': ' + e.message); }
  });
  lineas.push('✅ Hojas de OP con tareas No aplica' + (conNA.length ? ' (' + conNA.length + '): ' + conNA.join(', ') : ': ninguna'));
  var lista = [];
  Object.keys(IDS_AREAS).forEach(function(a) { _archivosArea(a).forEach(function(x) { lista.push(x); }); });
  lista.forEach(function(x) {
    if (!x.id || x.id.indexOf('PON_AQUI') !== -1) return;
    if (Date.now() - t0 > LIMITE) { pendientes.push(x.etiqueta); return; }
    try {
      var cron = SpreadsheetApp.openById(x.id).getSheetByName('Cronograma');
      if (!cron) { lineas.push('⚠️ ' + x.etiqueta + ': no tiene hoja "Cronograma"'); return; }
      var n = _repararCronogramaArea(cron);
      SpreadsheetApp.flush();
      lineas.push((n ? '✅ ' : '✔ ') + x.etiqueta + ': ' + (n ? n + ' fórmulas corregidas' : 'nada que corregir'));
    } catch (e) {
      lineas.push('❌ ' + x.etiqueta + ': ' + (_esErrorAccesoArchivo(e.message) ? 'sin acceso de Editor con ' + _usuario() : e.message));
    }
  });
  var msg = lineas.join('\n');
  if (pendientes.length) msg += '\n\n⏳ Se acabó el tiempo de Google. Faltan: ' + pendientes.join(', ') + '. Vuelve a ejecutar el menú para continuar.';
  ui.alert('🩹 Fórmulas de las áreas', msg, ui.ButtonSet.OK);
}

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

/** Migra UNA OP. Devuelve {grupo: 'migradas'|'terminadas'|'yaListas', retiradas: [...]} */
function _migrarProduccionOP(ss, ws, m, id, cron) {
  var T = TAREAS_AREA['Produccion'].length, TA = TAREAS_PRODUCCION_ANTIGUAS.length;
  var nHoja = _filasAreaEnHojaOP(ws, 'Produccion');
  var hojaAntigua = nHoja === m.numSubs * TA;
  if (!hojaAntigua && nHoja !== m.numSubs * T)
    throw new Error('la hoja de la OP tiene ' + nHoja + ' filas de Producción para ' + m.numSubs + ' subestructura/s (revisar a mano)');
  var blk = _bloqueOP(cron, m.op);
  var bloqueAntiguo = !!blk && !_esBloqueProduccionNuevo(cron, blk);
  if (!hojaAntigua && !bloqueAntiguo) return { grupo: 'yaListas' };

  // 1) Lo que registró Producción en el bloque antiguo
  var guardado = [], retiradas = [];
  if (bloqueAntiguo) {
    if (blk.len % TA !== 0) throw new Error('el bloque de Producción tiene ' + blk.len + ' filas y no cuadra con ' + TA + ' tareas (revisar a mano)');
    var v = cron.getRange(blk.start, 1, blk.len, 29).getValues();
    var estados = v.map(function(x) { return String(x[15]).trim(); });
    var terminada = estados.indexOf('Terminado') !== -1 &&
      estados.every(function(e) { return e === 'Terminado' || e === ESTADO_NO_APLICA; });
    if (terminada) return { grupo: 'terminadas' };
    for (var s = 0; s < blk.len / TA; s++) {
      var e = v[s * TA + TA - 1];   // antigua "Entrega en negro" = última tarea de la subestructura
      var ini = e[20] instanceof Date && e[20].getFullYear() >= 2000 ? e[20] : '';
      guardado.push({ estado: String(e[15]).trim(), kg: e[18], ini: ini, dur: e[21], obs: e[28] });
      for (var t = 0; t < TA - 1; t++) {
        var x = v[s * TA + t], est = String(x[15]).trim(), kg = parseFloat(x[18]) || 0, obs = String(x[28]).trim();
        if (kg > 0 || est === 'Terminado' || est === 'Reproceso' || obs)
          retiradas.push(m.op + '_' + (s + 1) + ' ' + String(x[13]).trim() + ': ' + (est || '—') + (kg ? ' · ' + kg + ' kg' : '') + (obs ? ' · con observación' : ''));
      }
    }
  }

  // 2) Hoja de la OP en Comercial (Producción con 2 filas por subestructura)
  if (hojaAntigua) {
    var d = { op: m.op, nombreOp: m.nombreOp, cliente: m.cliente, comercial: m.comercial, sede: m.sede,
              numSubs: m.numSubs, areas: m.areas, fechaEntrega: m.fecha };
    ws = _reconstruirHojaOP(ss, ws, d, m, function(datos, metaT) {
      var mover = {};
      Object.keys(datos.filas).forEach(function(k) {
        var p = k.split('|');
        if (p[0] !== 'Produccion') return;
        if (p[2] === 'Entrega en negro') mover[p[0] + '|' + p[1] + '|Kg Fabricados'] = datos.filas[k];
        delete datos.filas[k];
      });
      Object.keys(mover).forEach(function(k) { datos.filas[k] = mover[k]; });
      var esProd = function(k) { return k.indexOf('Produccion|') === 0; };
      metaT.na = metaT.na.map(function(k) {
        if (!esProd(k)) return k;
        var p = k.split('|');
        return Number(p[2]) === TA - 1 ? p[0] + '|' + p[1] + '|0' : null;   // antigua Entrega en negro → Kg Fabricados
      }).filter(function(k) { return k; });
      Object.keys(metaT.nom).forEach(function(k) { if (esProd(k)) delete metaT.nom[k]; });
      Object.keys(metaT.ant || {}).forEach(function(k) { if (esProd(k)) delete metaT.ant[k]; });
    });
  }

  // 3) Cronograma de Producción: bloque nuevo + datos de la antigua "Entrega en negro" en "Kg Fabricados"
  if (bloqueAntiguo) {
    var datosHoja = _leerDatosHojaOP(ws), offset = 0, slice = [];
    m.areas.forEach(function(area) {
      var Ta = (TAREAS_AREA[area] || TAREAS_AREA['Diseño']).length;
      var nS = AREAS_GENERALES.indexOf(area) !== -1 ? 1 : m.numSubs;
      if (area === 'Produccion') slice = datosHoja.slice(offset, offset + nS * Ta);
      offset += nS * Ta;
    });
    var kgTotal = 0;
    if (ws.getLastRow() >= 2) ws.getRange(2, 6, ws.getLastRow() - 1, 1).getValues().forEach(function(x) {
      var k = parseFloat(x[0]); if (!isNaN(k) && k > 0) kgTotal += k; });
    _enviarAPlantillaArea(id, 'Produccion', m.op, m.nombreOp, m.cliente, m.comercial, m.sede,
                          m.numSubs, m.numAreas, kgTotal, slice, m.fecha, cron);
    var nb = _bloqueOP(cron, m.op);
    guardado.forEach(function(g, s) {
      if (s * T >= nb.len) return;
      var r = nb.start + s * T;   // fila de "Kg Fabricados"
      if (g.estado) cron.getRange(r, 16).setValue(g.estado);
      if (g.kg !== '' && g.kg != null) cron.getRange(r, 19).setValue(g.kg);
      if (g.ini) cron.getRange(r, 21).setValue(g.ini).setNumberFormat('dd/mm/yyyy');
      if (g.dur !== '' && g.dur != null) cron.getRange(r, 22).setValue(g.dur);
      if (String(g.obs).trim()) cron.getRange(r, 29).setValue(g.obs);
    });
    var reg = _nuevoRegistro(m.op);
    _aplicarTareasEnArea(cron, 'Produccion', m.op, _leerMetaTareas(ws), function(area, sub, tarea, campo, antes, despues) {
      reg.add('Migración Producción', area, sub, tarea, campo, antes, despues);
    });
    reg.add('Migración Producción', 'Produccion', '', '', 'TAREAS', TAREAS_PRODUCCION_ANTIGUAS.join(', '),
            'Kg Fabricados 50% + Entrega en negro 50%');
    reg.guardar(ss);
  }
  return { grupo: 'migradas', retiradas: retiradas };
}

// ============================================================
//  v14.8 — DOS PLANTAS (Producción Bogotá / Producción Barranquilla)
// ============================================================
function _normPlanta(v) {
  var n = _norm(v);
  if (n === 'BOGOTA') return 'BOGOTÁ';
  if (n === 'BARRANQUILLA') return 'BARRANQUILLA';
  if (n === 'MIXTO' || n === 'MIXTA') return 'MIXTO';
  return '';
}
function _esPlanta(v) { var p = _normPlanta(v); return p === 'BOGOTÁ' || p === 'BARRANQUILLA'; }

/** true cuando ya hay dos archivos de Producción (el ID de Bogotá está configurado). */
function _hayDosPlantas() {
  var b = IDS_PRODUCCION_PLANTA['BOGOTÁ'], q = IDS_PRODUCCION_PLANTA['BARRANQUILLA'];
  return !!(b && q && b.indexOf('PON_AQUI') === -1 && b !== q);
}

/** Archivos de un área: [{id, planta, etiqueta}]. Producción con dos plantas → dos archivos. */
function _archivosArea(area) {
  if (area === 'Produccion' && _hayDosPlantas())
    return ['BOGOTÁ', 'BARRANQUILLA'].map(function(p) { return { id: IDS_PRODUCCION_PLANTA[p], planta: p, etiqueta: 'Produccion · ' + p }; });
  return [{ id: IDS_AREAS[area], planta: '', etiqueta: area }];
}

/** Archivos de Producción a los que va la OP según su Sede (MIXTO → los de sus subestructuras). */
function _destinosProduccion(sede, plantasSub) {
  if (!_hayDosPlantas()) return [{ id: IDS_AREAS['Produccion'], planta: '', etiqueta: 'Produccion' }];
  var p = _normPlanta(sede), lista = [];
  if (p === 'MIXTO') (plantasSub || []).forEach(function(x) { x = _normPlanta(x); if (_esPlanta(x) && lista.indexOf(x) === -1) lista.push(x); });
  else if (_esPlanta(p)) lista.push(p);
  return ['BOGOTÁ', 'BARRANQUILLA'].filter(function(x) { return lista.indexOf(x) !== -1; })
    .map(function(x) { return { id: IDS_PRODUCCION_PLANTA[x], planta: x, etiqueta: 'Produccion · ' + x }; });
}

/** Planta de cada subestructura (índice s): la Sede de la OP, o en MIXTO la columna G de la sección PRODUCCION. */
function _plantasSubOP(ws, m) {
  var out = [], p = _normPlanta(m.sede);
  for (var s = 0; s < m.numSubs; s++) out.push(_esPlanta(p) ? p : '');
  if (p !== 'MIXTO') return out;
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub, v) {
    if (area === 'Produccion' && inicioSub && s < out.length) out[s] = _esPlanta(v[6]) ? _normPlanta(v[6]) : '';
  });
  return out;
}

/** Mensaje si falta la planta (o la Sede no es una planta) y la OP va a Producción; '' si está bien. */
function _faltaPlantaProduccion(m, plantasSub) {
  if (m.areas.indexOf('Produccion') === -1 || !_hayDosPlantas()) return '';
  var p = _normPlanta(m.sede);
  if (!p) return 'La Sede de la OP ' + m.op + ' es "' + m.sede + '".\n\nPara enviarla a Producción la Sede debe ser BOGOTÁ, BARRANQUILLA o MIXTO.';
  if (p !== 'MIXTO') return '';
  var falta = [];
  plantasSub.forEach(function(x, s) { if (!x) falta.push(m.op + '_' + (s + 1)); });
  return falta.length ? 'La OP ' + m.op + ' es MIXTO. Indica en la hoja de la OP, sección PRODUCCION, columna Sede, ' +
    'si cada subestructura se fabrica en BOGOTÁ o en BARRANQUILLA.\n\nFalta: ' + falta.join(', ') : '';
}

/** Planta de la subestructura s para la columna Sede del Cronograma (solo cambia en OP MIXTO). */
function _sedeSubCtx(ctx, s) {
  if (ctx.sedesSub && _normPlanta(ctx.sede) === 'MIXTO' && _esPlanta(ctx.sedesSub[s])) return ctx.sedesSub[s];
  return ctx.sede;
}

/** OP MIXTO: en el archivo de una planta, las subestructuras de la otra quedan en gris. */
function _grisOtraPlanta(tSheet, op, planta, sede, plantasSub, T) {
  if (!planta || _normPlanta(sede) !== 'MIXTO') return;
  var blk = _bloqueOP(tSheet, op);
  if (!blk) return;
  for (var s = 0; s * T < blk.len; s++) {
    var otra = _esPlanta(plantasSub[s]) && plantasSub[s] !== planta;
    tSheet.getRange(blk.start + s * T, 1, T, 30).setFontColor(otra ? '#9e9e9e' : null);
  }
}

/** OP MIXTO recién creada: lista BOGOTÁ / BARRANQUILLA en la columna Sede de la sección PRODUCCION. */
function _prepararPlantasMixto(ws) {
  var regla = SpreadsheetApp.newDataValidation().requireValueInList(['BOGOTÁ', 'BARRANQUILLA'], true).setAllowInvalid(true).build();
  _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub) {
    if (area !== 'Produccion' || !inicioSub) return;
    ws.getRange(fila, 7).setValue('').setDataValidation(regla).setBackground('#fff2cc')
      .setNote('OP MIXTO: elige la planta que fabrica esta subestructura');
  });
}

// ════════════════════════════════════════════════════════════
//  v14.12 — ESTADO AUTOMÁTICO POR KG (todas las áreas menos Diseño y Dibujo)
// ════════════════════════════════════════════════════════════
var EKG = { COL_SUB: 11, COL_PESO: 12, COL_TAREA: 14, COL_ESTADO: 16, COL_KG: 19, COL_PCT: 20, FILA_INI: 5, HOJA: 'Cronograma',
  HOJA_REPORTE: 'REPORTE_ESTADOS_KG', TOL: 0.005,   // tolerancia de redondeo: medio gramo (no es aproximación de avance)
  NIVEL: { '': 0, 'Abierto': 0, 'En Proceso': 1, 'En pausa': 1, 'Terminado': 2 }, ESTADO: ['Abierto', 'En Proceso', 'Terminado'],   // v14.13 ('En pausa' = dato antiguo)
  NO_TOCAR: { 'No aplica': 1, 'Reproceso': 1 } };

/** Archivos que miden por kg: todas las áreas menos Diseño, Dibujo y Compras (v14.14), y Producción de las dos plantas. */
function _archivosEstadoKg() {
  var out = [];
  Object.keys(IDS_AREAS).forEach(function(a) {
    if (a === 'Diseño' || a === 'Dibujo' || a === 'Compras' || a === 'Produccion') return;   // v14.14: Compras pone sus estados a mano
    var id = IDS_AREAS[a]; if (id && !/PON_AQUI/.test(id)) out.push({ area: a, id: id });
  });
  Object.keys(IDS_PRODUCCION_PLANTA).forEach(function(p) { var id = IDS_PRODUCCION_PLANTA[p]; if (id && !/PON_AQUI/.test(id)) out.push({ area: 'Producción ' + p, id: id }); });
  return out;
}

function _numKg(v) {
  if (v === '' || v === null || v === undefined) return null;
  if (typeof v === 'number') return isFinite(v) ? v : null;
  var t = String(v).replace(/kg/ig, '').replace(/\s/g, ''); if (!t) return null;
  if (/,\d{1,2}$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
  var n = Number(t); return isFinite(n) ? n : null;
}

/** Estado que corresponde a los kg. {nivel, estado} o {pendiente:true} si el peso no es válido. */
function _estadoPorKg(kg, peso) {
  if (!(peso > 0)) return { pendiente: true };
  if (kg === null || kg <= 0) return { nivel: 0, estado: 'Abierto' };
  if (kg + EKG.TOL < peso) return { nivel: 1, estado: 'En Proceso' };   // v14.13
  return { nivel: 2, estado: 'Terminado' };
}

/** Fila de la subestructura de una tarea: se toma de la fórmula de la col T (=S12/L$9 → 9); si no, se busca hacia arriba. */
function _filaSubDe(formulaT, filas, i, base) {
  var m = String(formulaT || '').match(/\/\s*\$?L\$?(\d+)/i);
  if (m) return +m[1];
  for (var k = i; k >= 0; k--) { if (String(filas[k][EKG.COL_SUB - 1]).trim() || _numKg(filas[k][EKG.COL_PESO - 1]) !== null) return base + k; }
  return null;
}

/** Evalúa las filas [r1, r2] del Cronograma. Devuelve [{fila, op, sub, tarea, peso, kg, actual, nuevo, accion}]. */
function _evaluarEstadosKg(sh, r1, r2) {
  var last = sh.getLastRow(); if (last < EKG.FILA_INI) return [];
  r1 = Math.max(r1 || EKG.FILA_INI, EKG.FILA_INI); r2 = Math.min(r2 || last, last); if (r2 < r1) return [];
  // se leen también las filas de arriba para encontrar la subestructura y la OP
  var desde = Math.max(EKG.FILA_INI, r1 - 60), n = r2 - desde + 1, anchoV = EKG.COL_KG;
  var vals = sh.getRange(desde, 1, n, anchoV).getValues(), fT = sh.getRange(desde, EKG.COL_PCT, n, 1).getFormulas();
  var pesoFila = function(f) { if (f >= desde) return _numKg(vals[f - desde][EKG.COL_PESO - 1]); var v = sh.getRange(f, EKG.COL_PESO).getValue(); return _numKg(v); };
  var out = [], op = '', sub = '';
  for (var i = 0; i < n; i++) {
    var row = vals[i], fila = desde + i;
    if (String(row[1]).trim()) op = String(row[1]).trim();
    if (String(row[EKG.COL_SUB - 1]).trim()) sub = String(row[EKG.COL_SUB - 1]).trim();
    if (fila < r1) continue;
    var tarea = String(row[EKG.COL_TAREA - 1] || '').trim(), actual = String(row[EKG.COL_ESTADO - 1] || '').trim();
    if (!tarea || /^DESCRIPCION_TAREAS$/i.test(tarea) || /^ESTADO$/i.test(actual)) continue;   // fila de encabezados del Cronograma
    var kg = _numKg(row[EKG.COL_KG - 1]), fs = _filaSubDe(fT[i][0], vals, i, desde), peso = fs ? pesoFila(fs) : null;
    var r = { fila: fila, op: op, sub: sub, tarea: tarea, peso: peso, kg: kg, actual: actual, nuevo: '', accion: '' };
    if (EKG.NO_TOCAR[actual]) { r.accion = 'Sin cambio (' + actual + ')'; out.push(r); continue; }
    var e = _estadoPorKg(kg, peso);
    if (e.pendiente) { r.accion = 'PENDIENTE DE VALIDACIÓN: la subestructura no tiene un peso válido'; out.push(r); continue; }
    r.nuevo = e.estado;
    var nivAct = EKG.NIVEL.hasOwnProperty(actual) ? EKG.NIVEL[actual] : null;
    if (nivAct === null) r.accion = 'Sin cambio (estado "' + actual + '" no se ajusta por kg)';
    else if (e.nivel > nivAct) r.accion = 'CAMBIA: ' + (actual || '(vacío)') + ' → ' + e.estado;
    else if (e.nivel < nivAct) r.accion = 'REVISAR: el estado "' + actual + '" está más avanzado que los kg (' + (kg === null ? 'sin kg' : kg) + ' de ' + peso + ')';
    else r.accion = 'Sin cambio';
    out.push(r);
  }
  return out;
}

/** Aplica los cambios "solo avanza" y marca las celdas sin peso válido. Devuelve cuántas tareas cambió. */
function _aplicarEstadosKg(sh, evals) {
  var n = 0;
  evals.forEach(function(r) {
    var celdaKg = sh.getRange(r.fila, EKG.COL_KG);
    if (/^PENDIENTE/.test(r.accion)) { celdaKg.setNote('⚠ Peso de la subestructura vacío o en cero: el estado no se calcula por kg. Pendiente de validación.'); return; }
    if (/^CAMBIA/.test(r.accion)) { sh.getRange(r.fila, EKG.COL_ESTADO).setValue(r.nuevo); n++; }
    if (celdaKg.getNote && /Pendiente de validación/.test(celdaKg.getNote() || '')) celdaKg.setNote('');
  });
  return n;
}

/** Activador onEdit instalable (uno por archivo de área): ajusta el estado de las filas editadas. */
function _onEditEstadoKg(e) {
  try {
    if (!e || !e.range) return;
    var sh = e.range.getSheet(); if (sh.getName() !== EKG.HOJA) return;
    // v14.14: solo archivos que miden por kg (un activador viejo en Compras ya no hace nada)
    var idArch = e.source && e.source.getId ? e.source.getId() : '';
    if (idArch && !_archivosEstadoKg().some(function(x) { return x.id === idArch; })) return;
    var c1 = e.range.getColumn(), c2 = c1 + e.range.getNumColumns() - 1;
    // v14.14: solo reacciona a KG_AVANCE_ACUMULADO. Los cambios manuales de ESTADO los valida la Maestra (v4.13).
    var tocaKg = c1 <= EKG.COL_KG && c2 >= EKG.COL_KG;
    if (!tocaKg) return;
    var r1 = e.range.getRow(), r2 = Math.min(r1 + e.range.getNumRows() - 1, r1 + 500);
    if (r2 < EKG.FILA_INI) return;
    _aplicarEstadosKg(sh, _evaluarEstadosKg(sh, r1, r2));
  } catch (err) { console.error('Estado por kg: ' + err); }
}

/** Revisa todos los archivos y escribe el reporte. aplicar=true también cambia los estados (solo avanza). */
function _recorrerEstadosKg(aplicar) {
  var filas = [], resumen = {}, errores = [];
  _archivosEstadoKg().forEach(function(x) {
    try {
      var sh = SpreadsheetApp.openById(x.id).getSheetByName(EKG.HOJA);
      if (!sh) { errores.push(x.area + ': no tiene hoja "' + EKG.HOJA + '"'); return; }
      var ev = _evaluarEstadosKg(sh, EKG.FILA_INI, sh.getLastRow());
      var cambiadas = aplicar ? _aplicarEstadosKg(sh, ev) : 0;
      var R = resumen[x.area] = { tareas: ev.length, cambia: 0, revisar: 0, pendiente: 0, cambiadas: cambiadas };
      ev.forEach(function(r) {
        if (/^CAMBIA/.test(r.accion)) R.cambia++; else if (/^REVISAR/.test(r.accion)) R.revisar++; else if (/^PENDIENTE/.test(r.accion)) R.pendiente++;
        if (!/^Sin cambio/.test(r.accion)) filas.push([x.area, r.op, r.sub, r.tarea, r.peso === null ? '' : r.peso, r.kg === null ? '' : r.kg, r.actual, r.nuevo, r.accion, r.fila]);
      });
    } catch (err) { errores.push(x.area + ': ' + err.message); }
  });
  var ss = SpreadsheetApp.getActiveSpreadsheet(), rep = ss.getSheetByName(EKG.HOJA_REPORTE) || ss.insertSheet(EKG.HOJA_REPORTE);
  rep.clear();
  var tz = Session.getScriptTimeZone(), cab = [['Reporte de estados por kg — ' + (aplicar ? 'APLICADO (solo avanza)' : 'REVISIÓN, no se cambió nada') + ' — ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'), '', '', '', '', '', '', '', '', '']];
  var res = [['ÁREA', 'TAREAS', aplicar ? 'CAMBIADAS' : 'CAMBIARÍAN', 'A REVISAR (estado > kg)', 'PENDIENTES (sin peso)', '', '', '', '', '']];
  Object.keys(resumen).forEach(function(a) { var R = resumen[a]; res.push([a, R.tareas, aplicar ? R.cambiadas : R.cambia, R.revisar, R.pendiente, '', '', '', '', '']); });
  errores.forEach(function(t) { res.push(['⚠ ' + t, '', '', '', '', '', '', '', '', '']); });
  var enc = [['ÁREA', 'OP', 'SUBESTRUCTURA', 'TAREA', 'PESO_KG_SUBESTRUCTURA', 'KG_AVANCE_ACUMULADO', 'ESTADO ACTUAL', 'ESTADO SEGÚN KG', 'ACCIÓN', 'FILA']];
  var todo = cab.concat([['', '', '', '', '', '', '', '', '', '']], res, [['', '', '', '', '', '', '', '', '', '']], enc, filas);
  rep.getRange(1, 1, todo.length, 10).setValues(todo);
  rep.getRange(1, 1).setFontWeight('bold'); rep.getRange(3, 1, 1, 10).setFontWeight('bold'); rep.getRange(res.length + 4, 1, 1, 10).setFontWeight('bold');
  rep.setFrozenRows(res.length + 4);
  return { resumen: resumen, errores: errores, filas: filas.length };
}

function revisarEstadosKg() {
  var r = _recorrerEstadosKg(false), ui = SpreadsheetApp.getUi();
  var t = Object.keys(r.resumen).map(function(a) { var R = r.resumen[a]; return '• ' + a + ': ' + R.cambia + ' cambiarían, ' + R.revisar + ' a revisar, ' + R.pendiente + ' sin peso'; }).join('\n');
  ui.alert('⚖️ Revisión de estados por kg (no se cambió nada)', t + (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nDetalle en la hoja ' + EKG.HOJA_REPORTE + '.', ui.ButtonSet.OK);
}

function activarEstadosKg() {
  var ui = SpreadsheetApp.getUi();
  var ok = ui.alert('⚖️ Activar estados por kg', 'Desde ahora, cuando alguien escriba KG_AVANCE_ACUMULADO en el Cronograma de Galvanizado, Logística, Montaje, Pintura, Administración o Producción, el estado de esa tarea se ajustará solo (Abierto / En Proceso / Terminado).\n\nSolo avanza: nunca baja un estado que el área ya puso. Compras pone sus estados a mano; Diseño y Dibujo no cambian.\n\nAhora se aplicará también a lo que ya está escrito. ¿Continuar?', ui.ButtonSet.YES_NO);
  if (ok !== ui.Button.YES) return;
  ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === '_onEditEstadoKg') ScriptApp.deleteTrigger(t); });
  var activos = [], errores = [];
  _archivosEstadoKg().forEach(function(x) {
    try { ScriptApp.newTrigger('_onEditEstadoKg').forSpreadsheet(x.id).onEdit().create(); activos.push(x.area); }
    catch (err) { errores.push(x.area + ': ' + err.message); }
  });
  var r = _recorrerEstadosKg(true);
  var t = Object.keys(r.resumen).map(function(a) { var R = r.resumen[a]; return '• ' + a + ': ' + R.cambiadas + ' tareas actualizadas, ' + R.revisar + ' a revisar, ' + R.pendiente + ' sin peso'; }).join('\n');
  ui.alert('✅ Estados por kg activados', 'Vigilando: ' + activos.join(', ') + '\n\n' + t + (errores.concat(r.errores).length ? '\n\n⚠ ' + errores.concat(r.errores).join('\n⚠ ') : '') + '\n\nDetalle en la hoja ' + EKG.HOJA_REPORTE + '.', ui.ButtonSet.OK);
}

function desactivarEstadosKg() {
  var n = 0; ScriptApp.getProjectTriggers().forEach(function(t) { if (t.getHandlerFunction() === '_onEditEstadoKg') { ScriptApp.deleteTrigger(t); n++; } });
  SpreadsheetApp.getUi().alert(n ? '⛔ Estados por kg desactivados (' + n + ' archivos). Los estados ya escritos no cambian.' : 'No estaba activado.');
}

// ════════════════════════════════════════════════════════════
//  v14.13 — MIGRACIÓN «En pausa» → «En Proceso» (solo el nombre)
// ════════════════════════════════════════════════════════════
var MIG = { VIEJO: 'En pausa', NUEVO: 'En Proceso', HOJA_REPORTE: 'REPORTE_EN_PROCESO' };

/** Archivos a migrar: todas las áreas (incluye Diseño y Dibujo), Producción de las dos plantas y Comercial. */
function _archivosMigracion() {
  var vistos = {}, out = [];
  var add = function(nombre, id) { if (id && !/PON_AQUI/.test(id) && !vistos[id]) { vistos[id] = 1; out.push({ nombre: nombre, id: id }); } };
  Object.keys(IDS_AREAS).forEach(function(a) { add(a === 'Produccion' ? 'Producción BARRANQUILLA' : a, IDS_AREAS[a]); });
  Object.keys(IDS_PRODUCCION_PLANTA).forEach(function(p) { add('Producción ' + p, IDS_PRODUCCION_PLANTA[p]); });
  add('Comercial', SpreadsheetApp.getActiveSpreadsheet().getId());
  return out;
}
function _hojaMigrable(sh) { return !/^(RESPALDO|REPORTE)/i.test(sh.getName()); }
function _tieneViejoFx(t) { return /"en pausa"/i.test(String(t)); }
function _cambiarViejoFx(t) { return String(t).replace(/"en pausa"/ig, '"' + MIG.NUEVO + '"'); }

/** Cuenta (y si aplicar=true, cambia) un archivo. Devuelve {valores, formulas, formato, validaciones}. */
function _migrarArchivo(ss, aplicar) {
  var c = { valores: 0, formulas: 0, formato: 0, validaciones: 0 };
  ss.getSheets().filter(_hojaMigrable).forEach(function(sh) {
    if (sh.getLastRow() < 1) return;
    // 1) fórmulas que contienen "En pausa" (entre comillas): solo cambia el texto, mismo resultado
    var tfF = sh.createTextFinder('"En pausa"').matchFormulaText(true).matchCase(false);
    c.formulas += aplicar ? tfF.replaceAllWith('"' + MIG.NUEVO + '"') : tfF.findAll().length;
    // 2) valores EXACTAMENTE "En pausa" solo donde está el estado: Cronograma col P (ESTADO) y
    //    'Assignees and Status' col D (lista de estados). Observaciones y demás columnas no se tocan.
    var colEstado = sh.getName() === 'Cronograma' ? 16 : sh.getName() === 'Assignees and Status' ? 4 : 0, celdas = [];
    if (colEstado) {
      var tfV = sh.getRange(1, colEstado, sh.getLastRow(), 1).createTextFinder(MIG.VIEJO).matchEntireCell(true).matchCase(false).matchFormulaText(false);
      celdas = tfV.findAll().filter(function(r) { return !r.getFormula(); });
    }
    c.valores += celdas.length;
    if (aplicar) celdas.forEach(function(r) { r.setValue(MIG.NUEVO); });
    // 3) formato condicional (colores del Gantt del cronograma)
    var reglas = sh.getConditionalFormatRules(), cambio = false;
    var nuevas = reglas.map(function(rule) {
      var bc = rule.getBooleanCondition(); if (!bc) return rule;
      var tipo = bc.getCriteriaType(), vals = bc.getCriteriaValues();
      if (tipo === SpreadsheetApp.BooleanCriteria.CUSTOM_FORMULA && _tieneViejoFx(vals[0])) {
        c.formato++; cambio = true;
        return rule.copy().whenFormulaSatisfied(_cambiarViejoFx(vals[0])).build();
      }
      if ((tipo === SpreadsheetApp.BooleanCriteria.TEXT_EQUAL_TO || tipo === SpreadsheetApp.BooleanCriteria.TEXT_CONTAINS) && String(vals[0]).toLowerCase() === 'en pausa') {
        c.formato++; cambio = true;
        var b = rule.copy(); return (tipo === SpreadsheetApp.BooleanCriteria.TEXT_EQUAL_TO ? b.whenTextEqualTo(MIG.NUEVO) : b.whenTextContains(MIG.NUEVO)).build();
      }
      return rule;
    });
    if (aplicar && cambio) sh.setConditionalFormatRules(nuevas);
    // 4) validaciones con lista escrita (las que apuntan a 'Assignees and Status' se actualizan solas con el paso 2)
    var rg = sh.getDataRange(), dv = rg.getDataValidations(), cambiaDv = false;
    for (var i = 0; i < dv.length; i++) for (var j = 0; j < dv[i].length; j++) {
      var v = dv[i][j]; if (!v || v.getCriteriaType() !== SpreadsheetApp.DataValidationCriteria.VALUE_IN_LIST) continue;
      var lista = v.getCriteriaValues()[0] || [];
      if (!lista.some(function(x) { return String(x).toLowerCase() === 'en pausa'; })) continue;
      c.validaciones++; cambiaDv = true;
      dv[i][j] = v.copy().requireValueInList(lista.map(function(x) { return String(x).toLowerCase() === 'en pausa' ? MIG.NUEVO : x; }), v.getCriteriaValues()[1]).build();
    }
    if (aplicar && cambiaDv) rg.setDataValidations(dv);
  });
  return c;
}

function _migracionEnProceso(aplicar) {
  var filas = [], errores = [], tot = { valores: 0, formulas: 0, formato: 0, validaciones: 0 }, quedan = 0;
  _archivosMigracion().forEach(function(x) {
    try {
      var ss = SpreadsheetApp.openById(x.id), c = _migrarArchivo(ss, aplicar), resto = '';
      if (aplicar) { SpreadsheetApp.flush(); var v = _migrarArchivo(ss, false); var n = v.valores + v.formulas + v.formato + v.validaciones; quedan += n; resto = n ? '⚠ quedan ' + n : '✅ 0'; }
      Object.keys(tot).forEach(function(k) { tot[k] += c[k]; });
      filas.push([x.nombre, c.valores, c.formulas, c.formato, c.validaciones, resto]);
    } catch (err) { errores.push(x.nombre + ': ' + err.message); filas.push([x.nombre, '', '', '', '', '❌ ' + err.message]); }
  });
  var ss = SpreadsheetApp.getActiveSpreadsheet(), rep = ss.getSheetByName(MIG.HOJA_REPORTE) || ss.insertSheet(MIG.HOJA_REPORTE);
  rep.clear();
  var tz = Session.getScriptTimeZone();
  var datos = [['Migración «En pausa» → «En Proceso» — ' + (aplicar ? 'APLICADA' : 'REVISIÓN (no se cambió nada)') + ' — ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm'), '', '', '', '', ''],
    ['', '', '', '', '', ''], ['ARCHIVO', 'CELDAS CON VALOR «En pausa»', 'FÓRMULAS CON "En pausa"', 'REGLAS DE COLOR', 'VALIDACIONES CON LISTA', aplicar ? 'VERIFICACIÓN (lo que queda)' : '']]
    .concat(filas).concat([['TOTAL', tot.valores, tot.formulas, tot.formato, tot.validaciones, aplicar ? (quedan ? '⚠ quedan ' + quedan : '✅ 0') : '']]);
  rep.getRange(1, 1, datos.length, 6).setValues(datos);
  rep.getRange(1, 1).setFontWeight('bold'); rep.getRange(3, 1, 1, 6).setFontWeight('bold'); rep.getRange(datos.length, 1, 1, 6).setFontWeight('bold');
  return { tot: tot, errores: errores, quedan: quedan, filas: filas };
}

function revisarMigracionEnProceso() {
  var r = _migracionEnProceso(false), ui = SpreadsheetApp.getUi();
  ui.alert('🔁 Revisión «En pausa» → «En Proceso» (no se cambió nada)',
    'Se cambiarían:\n• ' + r.tot.valores + ' celdas con el valor «En pausa»\n• ' + r.tot.formulas + ' fórmulas\n• ' + r.tot.formato + ' reglas de color\n• ' + r.tot.validaciones + ' validaciones con lista' +
    (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nDetalle por archivo en la hoja ' + MIG.HOJA_REPORTE + '.', ui.ButtonSet.OK);
}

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


// ════════════════════════════════════════════════════════════
//  v14.15 — RETIRAR TAREAS ANTIGUAS DE PRODUCCIÓN (Corte, Armado, Soldadura, Calidad)
//  Solo toca bloques de O.P. cuyas subestructuras tienen TODAS la estructura antigua
//  (sin "Kg Fabricados" y terminando en "Entrega en negro"):
//   • QUITAR  (A) duplicado: la misma O.P. ya tiene en el archivo su bloque nuevo con las mismas subestructuras.
//   • QUITAR  (B) otra planta: todas sus subestructuras son de la otra planta (no se ven ni se sincronizan aquí).
//   • CONVERTIR (C) terminada: todas sus tareas Terminado / No aplica y no tiene bloque nuevo. Cada
//     subestructura queda con Kg Fabricados (fila de Corte, fechas reales de la primera a la última tarea de
//     fabricación) y Entrega en negro, con los pesos 50/50 de 'Assignees and Status' (filas 88 y 89).
//   • Lo demás se deja igual y sale en el reporte como REVISAR.
//  Antes de cambiar: hoja oculta "RESPALDO_TAREAS_ANTIGUAS · fecha" con el Cronograma completo, y el reporte
//  REPORTE_TAREAS_ANTIGUAS (aquí, en Comercial) con todas las columnas de cada fila retirada o convertida.
// ════════════════════════════════════════════════════════════
var RTA = { HOJA: 'Cronograma', FILA: 6, C_OP: 2, C_SUB: 11, C_PESO: 12, C_SEDE: 13, C_TAREA: 14, C_ASIG: 15, C_EST: 16,
  C_Q: 17, C_U: 21, C_V: 22, C_W: 23, C_AA: 27, C_AE: 31, C_AF: 32, C_AG: 33, C_AK: 37, ANCHO: 37,
  REPORTE: 'REPORTE_TAREAS_ANTIGUAS', RESPALDO: 'RESPALDO_TAREAS_ANTIGUAS · ' };

function _rtaOtraPlanta(sede, planta) {
  var s = _norm(sede).replace(/[^A-Z]/g, ''), p = _norm(planta).replace(/[^A-Z]/g, '');
  return !!s && s !== 'MIXTO' && s !== p;
}

/** Bloques de O.P. del Cronograma de Producción con su clasificación. */
function _rtaAnalizar(sh, planta) {
  var last = sh.getLastRow(); if (last < RTA.FILA) return [];
  var v = sh.getRange(RTA.FILA, 1, last - RTA.FILA + 1, RTA.ANCHO).getValues();
  var bloques = [], b = null, s = null;
  for (var i = 0; i < v.length; i++) {
    var fila = RTA.FILA + i, r = v[i], op = String(r[RTA.C_OP - 1]).trim().replace(/\.0$/, ''), tarea = String(r[RTA.C_TAREA - 1]).trim();
    if (op) { b = { op: op, ini: fila, fin: fila, subs: [] }; bloques.push(b); s = null; }
    if (!b) continue;
    if (!tarea && !String(r[RTA.C_SUB - 1]).trim()) continue;
    if (String(r[RTA.C_SUB - 1]).trim() || !s) {
      s = { nombre: String(r[RTA.C_SUB - 1]).trim(), sede: String(r[RTA.C_SEDE - 1]).trim(), ini: fila, fin: fila, tareas: [], estados: [], filas: [] };
      b.subs.push(s);
    }
    s.fin = fila; b.fin = fila; s.tareas.push(tarea); s.estados.push(String(r[RTA.C_EST - 1]).trim()); s.filas.push(i);
  }
  var nuevas = {};   // op → nombres de subestructuras con estructura nueva
  bloques.forEach(function(x) {
    x.subs.forEach(function(su) {
      su.nueva = su.tareas.some(function(t) { return _norm(t) === _norm('Kg Fabricados'); });
      su.antigua = !su.nueva && su.tareas.length >= 3 && _norm(su.tareas[su.tareas.length - 1]) === _norm('Entrega en negro');
      if (su.nueva) (nuevas[x.op] = nuevas[x.op] || {})[_norm(su.nombre)] = true;
    });
  });
  bloques.forEach(function(x) {
    var ant = x.subs.filter(function(su) { return su.antigua; });
    if (!ant.length) { x.accion = ''; return; }
    if (ant.length !== x.subs.length) { x.accion = 'REVISAR'; x.motivo = 'mezcla subestructuras antiguas y nuevas'; return; }
    if (x.subs.every(function(su) { return _rtaOtraPlanta(su.sede, planta); })) { x.accion = 'QUITAR'; x.grupo = 'B'; x.motivo = 'de la otra planta (no se ve ni se sincroniza en este archivo)'; return; }
    var nv = nuevas[x.op];
    if (nv && x.subs.every(function(su) { return nv[_norm(su.nombre)]; })) { x.accion = 'QUITAR'; x.grupo = 'A'; x.motivo = 'duplicado: la O.P. ya tiene su bloque con Kg Fabricados + Entrega en negro'; return; }
    var term = x.subs.every(function(su) { return su.estados.every(function(e) { return e === 'Terminado' || e === 'No aplica'; }); });
    var cinco = x.subs.every(function(su) { return su.tareas.length === 5; });
    if (term && cinco) { x.accion = 'CONVERTIR'; x.grupo = 'C'; x.motivo = 'terminada y sin bloque nuevo: queda con Kg Fabricados + Entrega en negro'; return; }
    x.accion = 'REVISAR'; x.motivo = term ? 'no tiene 5 tareas por subestructura' : 'no está terminada y no tiene bloque nuevo';
  });
  return bloques;
}

/** Días hábiles (lunes a viernes, sin festivos) entre dos fechas, ambas incluidas. */
function _rtaDiasHabiles(a, b, fest) {
  if (!(a instanceof Date) || !(b instanceof Date) || b < a) return null;
  var n = 0, d = new Date(a.getFullYear(), a.getMonth(), a.getDate()), fin = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  for (; d <= fin; d.setDate(d.getDate() + 1)) { var w = d.getDay(); if (w !== 0 && w !== 6 && !fest[d.toDateString()]) n++; }
  return n || null;
}
function _rtaMaxFecha(arr) { var m = null; arr.forEach(function(x) { if (x instanceof Date && x.getFullYear() >= 2000 && (!m || x > m)) m = x; }); return m; }

/** Convierte una subestructura antigua terminada (5 filas desde f) en Kg Fabricados + Entrega en negro. */
function _rtaConvertirSub(sh, f, fest) {
  var v = sh.getRange(f, 1, 5, RTA.ANCHO).getValues();
  var finReal = _rtaMaxFecha(v.slice(0, 4).map(function(r) { return r[RTA.C_W - 1]; }));
  var finPlan = _rtaMaxFecha(v.slice(0, 4).map(function(r) { return r[RTA.C_AG - 1]; }));
  var durReal = _rtaDiasHabiles(v[0][RTA.C_U - 1], finReal, fest), durPlan = _rtaDiasHabiles(v[0][RTA.C_AE - 1], finPlan, fest);
  sh.deleteRows(f + 1, 3);                                   // Armado, Soldadura y Calidad
  var a = AS_FILAS['Produccion'];
  sh.getRange(f, RTA.C_TAREA, 1, 2).setValues([['Kg Fabricados', 'Producción 1']]);
  sh.getRange(f, RTA.C_Q).setFormula("='Assignees and Status'!B" + a['Kg Fabricados'] + '%*T' + f);
  if (durReal) sh.getRange(f, RTA.C_V).setValue(durReal);
  if (durPlan) sh.getRange(f, RTA.C_AF).setValue(durPlan);
  sh.getRange(f + 1, RTA.C_ASIG).setValue('Producción 2');
  sh.getRange(f + 1, RTA.C_Q).setFormula("='Assignees and Status'!B" + a['Entrega en negro'] + '%*T' + (f + 1));
  sh.getRange(f + 1, RTA.C_AA).setFormula('=AA' + f + '+Z' + (f + 1));
  sh.getRange(f + 1, RTA.C_AK).setFormula('=AK' + f + '+AJ' + (f + 1));
}

function _rtaRecorrer(aplicar) {
  var filasRep = [], resumen = [], errores = [], tz = Session.getScriptTimeZone();
  Object.keys(IDS_PRODUCCION_PLANTA).forEach(function(planta) {
    var id = IDS_PRODUCCION_PLANTA[planta]; if (!id || /PON_AQUI/.test(id)) return;
    try {
      var ss = SpreadsheetApp.openById(id), sh = ss.getSheetByName(RTA.HOJA);
      if (!sh) { errores.push(planta + ': no tiene hoja "' + RTA.HOJA + '"'); return; }
      var bloques = _rtaAnalizar(sh, planta), acc = bloques.filter(function(x) { return x.accion; });
      var disp = acc.length ? sh.getRange(RTA.FILA, 1, sh.getLastRow() - RTA.FILA + 1, RTA.ANCHO).getDisplayValues() : [];
      var R = { planta: planta, quitar: 0, convertir: 0, revisar: 0, filas: 0 };
      acc.forEach(function(x) {
        R[x.accion === 'QUITAR' ? 'quitar' : x.accion === 'CONVERTIR' ? 'convertir' : 'revisar']++;
        if (x.accion !== 'REVISAR') R.filas += x.fin - x.ini + 1;
        for (var f = x.ini; f <= x.fin; f++)
          filasRep.push([planta, x.op, x.accion + (x.grupo ? ' (' + x.grupo + ')' : ''), x.motivo, f].concat(disp[f - RTA.FILA]));
      });
      if (aplicar && acc.some(function(x) { return x.accion !== 'REVISAR'; })) {
        var a = AS_FILAS['Produccion'], as = ss.getSheetByName('Assignees and Status');
        var okPesos = as && _norm(as.getRange(a['Kg Fabricados'], 1).getValue()) === _norm('Kg Fabricados') && _norm(as.getRange(a['Entrega en negro'], 1).getValue()) === _norm('Entrega en negro');
        var nom = RTA.RESPALDO + Utilities.formatDate(new Date(), tz, 'dd-MM-yyyy HH.mm');
        sh.copyTo(ss).setName(nom).hideSheet();
        var fest = {}, hf = ss.getSheetByName('DIAS_FESTIVOS');
        if (hf) hf.getRange(3, 1, 18, 1).getValues().forEach(function(r) { if (r[0] instanceof Date) fest[r[0].toDateString()] = true; });
        acc.slice().sort(function(p, q) { return q.ini - p.ini; }).forEach(function(x) {   // de abajo hacia arriba
          if (x.accion === 'QUITAR') sh.deleteRows(x.ini, x.fin - x.ini + 1);
          else if (x.accion === 'CONVERTIR') {
            if (!okPesos) { errores.push(planta + ' O.P. ' + x.op + ': no se convirtió, faltan Kg Fabricados / Entrega en negro en Assignees and Status (filas ' + a['Kg Fabricados'] + '-' + a['Entrega en negro'] + ')'); return; }
            x.subs.slice().reverse().forEach(function(su) { _rtaConvertirSub(sh, su.ini, fest); });
          }
        });
        SpreadsheetApp.flush();
        var quedan = _rtaAnalizar(sh, planta).filter(function(x) { return x.accion && x.accion !== 'REVISAR'; });
        R.verificacion = quedan.length ? '⚠ quedan ' + quedan.length + ' bloques' : 'OK, sin tareas antiguas fuera de REVISAR';
        R.respaldo = nom;
      }
      resumen.push(R);
    } catch (e) { errores.push(planta + ': ' + e.message); }
  });
  var ssC = SpreadsheetApp.getActiveSpreadsheet(), rep = ssC.getSheetByName(RTA.REPORTE) || ssC.insertSheet(RTA.REPORTE);
  rep.clear();
  var enc = ['PLANTA', 'O.P.', 'ACCIÓN', 'MOTIVO', 'FILA ORIGINAL'];
  for (var c = 1; c <= RTA.ANCHO; c++) enc.push('COL ' + _colLetraRTA(c));
  var cab = [['Retirar tareas antiguas de Producción — ' + (aplicar ? 'APLICADO' : 'REVISIÓN, no se cambió nada') + ' — ' + Utilities.formatDate(new Date(), tz, 'dd/MM/yyyy HH:mm')]];
  var res = resumen.map(function(R) { return R.planta + ': ' + R.quitar + ' bloques a quitar, ' + R.convertir + ' a convertir, ' + R.revisar + ' a revisar (' + R.filas + ' filas)' + (R.verificacion ? ' · verificación: ' + R.verificacion + ' · respaldo: hoja oculta "' + R.respaldo + '"' : ''); });
  var todo = [pad_(cab[0], enc.length)].concat(res.map(function(t) { return pad_([t], enc.length); }), errores.map(function(t) { return pad_(['⚠ ' + t], enc.length); }), [pad_([''], enc.length), enc], filasRep);
  rep.getRange(1, 1, todo.length, enc.length).setValues(todo);
  rep.getRange(1, 1).setFontWeight('bold'); rep.getRange(todo.length - filasRep.length, 1, 1, enc.length).setFontWeight('bold');
  return { resumen: resumen, errores: errores, texto: res.join('\n') };
  function pad_(arr, n) { var o = arr.slice(); while (o.length < n) o.push(''); return o; }
}
function _colLetraRTA(c) { var s = ''; while (c > 0) { var m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }

function revisarTareasAntiguasProduccion() {
  var r = _rtaRecorrer(false);
  SpreadsheetApp.getUi().alert('🧹 Tareas antiguas de Producción — revisión (no se cambió nada)',
    r.texto + (r.errores.length ? '\n\n⚠ ' + r.errores.join('\n⚠ ') : '') + '\n\nDetalle fila por fila en la hoja ' + RTA.REPORTE + '.', SpreadsheetApp.getUi().ButtonSet.OK);
}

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

// ============================================================
//  v14.17 — API para PolyPRO: crear la O.P. en Torre sin doble registro
//  Al registrar la O.P. en PolyPRO (nueva_factura.php), PolyPRO llama este
//  Web App por POST con los mismos datos que hoy se escriben a mano en
//  BASE_CREADOR, y aquí se crea la hoja interna de la O.P. con _crearHojaOP
//  (sin tocarla), ya con el nombre y kg reales de cada subestructura.
//  NO cambia crearNuevaOP ni _sincronizarOPConAreas: "📤 Enviar / Actualizar
//  OP en Áreas" se sigue haciendo a mano desde este Sheet, como hasta ahora.
// ============================================================

/** Menú 🔌: pega una sola vez el mismo token que PolyPRO guarda en TOKEN_API_POLYPRO (config/db.php). */
function configurarTokenApiPolyPro() {
  var ui = SpreadsheetApp.getUi();
  var pr = ui.prompt('🔌 Token API PolyPRO',
    'Pega aquí el mismo token que está en TOKEN_API_POLYPRO (config/db.php de PolyPRO).\n' +
    'Se guarda en Propiedades del script, no en el código.',
    ui.ButtonSet.OK_CANCEL);
  if (pr.getSelectedButton() !== ui.Button.OK) return;
  var tok = pr.getResponseText().trim();
  if (!tok) { ui.alert('No se guardó nada: el token no puede estar vacío.'); return; }
  PropertiesService.getScriptProperties().setProperty('TOKEN_API_POLYPRO', tok);
  ui.alert('✅ Token guardado (longitud ' + tok.length + ' caracteres).');
}

function _tokenApiPolyPro() {
  return PropertiesService.getScriptProperties().getProperty('TOKEN_API_POLYPRO') || '';
}

/** Punto de entrada del Web App (Implementar > Nueva implementación > Aplicación web). */
function doPost(e) {
  var salida = function(obj) {
    return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
  };
  var body;
  try { body = JSON.parse(e.postData.contents); } catch (err) {
    return salida({ ok: false, error: 'JSON inválido' });
  }
  var tokenGuardado = _tokenApiPolyPro();
  if (!tokenGuardado || body.token !== tokenGuardado) {
    return salida({ ok: false, error: 'Token inválido' });
  }
  if (body.accion === 'crearOP') return salida(_apiCrearOP(body));
  return salida({ ok: false, error: 'Acción no reconocida: ' + body.accion });
}

/** Mismo resultado que crear la OP a mano desde BASE_CREADOR, sin diálogos. */
function _apiCrearOP(body) {
  var lock = LockService.getDocumentLock();
  if (!lock.tryLock(30000)) return { ok: false, error: 'Otra persona está creando/enviando una OP en este momento. Intenta de nuevo en un minuto.' };
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var op        = String(body.op || '').trim();
    var nombreOp  = String(body.nombreOp || '').trim();
    var cliente   = String(body.cliente || '').trim();
    var comercial = String(body.comercial || '').trim();
    var sede      = _normPlanta(body.sede) || String(body.sede || '').trim();
    var areas     = Array.isArray(body.areas) ? body.areas.filter(String) : [];
    var subs      = Array.isArray(body.subestructuras) ? body.subestructuras : [];

    var faltan = [];
    if (!op) faltan.push('op');
    if (!nombreOp) faltan.push('nombreOp');
    if (!cliente) faltan.push('cliente');
    if (!comercial) faltan.push('comercial');
    if (!sede) faltan.push('sede');
    if (!areas.length) faltan.push('areas');
    if (!subs.length) faltan.push('subestructuras');
    if (faltan.length) return { ok: false, error: 'Faltan datos: ' + faltan.join(', ') };

    if (ss.getSheetByName(op)) return { ok: false, error: 'Ya existe una hoja con el número de OP ' + op + ' en Comercial.' };

    _ordenarAreas(areas);
    var numSubs = subs.length;
    var fechaEntrega = null;
    if (body.fechaEntrega) {
      var m = String(body.fechaEntrega).match(/^(\d{4})-(\d{2})-(\d{2})/);   // PolyPRO envía AAAA-MM-DD
      if (m) fechaEntrega = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    }

    var ws = _crearHojaOP(ss, op, nombreOp, cliente, comercial, sede, numSubs, 0, areas, areas.length, fechaEntrega);

    // Nombre y kg reales de cada subestructura (en vez de "Nombre 1" / 0 kg por defecto)
    _recorrerHojaOP(ws, function(fila, area, s, tarea, inicioSub) {
      if (!inicioSub) return;
      var sub = subs[s];
      if (!sub) return;
      ws.getRange(fila, 5).setValue(String(sub.nombre || ('Nombre ' + (s + 1))));
      ws.getRange(fila, 6).setValue(Number(sub.kg) || 0);
    });

    _invalidarListaOP();

    var reg = _nuevoRegistro(op);
    reg.add('API PolyPRO', '', '', '', 'OP', '', 'creada (' + areas.length + ' áreas, ' + numSubs + ' subestructuras)');
    reg.guardar(ss);
    try {
      _upsertEntrega(ss, op, { nombre: nombreOp, cliente: cliente, comercial: comercial, original: fechaEntrega, vigente: fechaEntrega, reprog: 0 });
    } catch (e2) {}

    var urlHoja = ss.getUrl() + '#gid=' + ws.getSheetId();
    var aviso;
    if (body.prueba === true) {
      // v14.17: una OP de PRUEBA nunca pasa por notificar_op.php (no le llega a "todos@" ni a las áreas).
      // Mismo mecanismo probado de _notificarNuevaOP (UrlFetchApp, sin MailApp), pero a un endpoint
      // de prueba que solo envía a jbuelvas@ y jdmonroy@, para no spamear a nadie más mientras se prueba.
      aviso = _avisoPruebaApiPolyPro(
        { op: op, nombreOp: nombreOp, cliente: cliente, comercial: comercial, sede: sede, numSubs: numSubs, fechaEntrega: fechaEntrega, areas: areas },
        urlHoja
      );
    } else {
      aviso = _notificarNuevaOP(
        { op: op, nombreOp: nombreOp, cliente: cliente, comercial: comercial, sede: sede, numSubs: numSubs, fechaEntrega: fechaEntrega, areas: areas },
        urlHoja
      );
    }

    return { ok: true, op: op, url: urlHoja, aviso: aviso || '' };
  } catch (err) {
    return { ok: false, error: err.message };
  } finally {
    lock.releaseLock();
  }
}

/** v14.17: endpoint de PRUEBA (mismo mecanismo que _notificarNuevaOP: UrlFetchApp, sin MailApp).
 *  Solo envía a jbuelvas@ y jdmonroy@, nunca pasa por notificar_op.php (todos@, áreas). */
var URL_NOTIFICAR_OP_PRUEBA = 'https://torredecontrol.polypro.space/torre_de_control_v2/notificar_op_prueba.php';

function _avisoPruebaApiPolyPro(d, urlHoja) {
  var token = _tokenCorreo();
  if (!token) return 'ℹ️ Correo de prueba no enviado: falta TOKEN_CORREO en Propiedades del script.';
  try {
    var resp = UrlFetchApp.fetch(URL_NOTIFICAR_OP_PRUEBA, {
      method: 'post',
      contentType: 'application/json',
      muteHttpExceptions: true,
      payload: JSON.stringify({
        token:        token,
        op:           d.op,
        nombre:       d.nombreOp,
        cliente:      d.cliente,
        comercial:    d.comercial,
        sede:         d.sede,
        subs:         d.numSubs,
        fechaEntrega: _esFecha(d.fechaEntrega) ? Utilities.formatDate(d.fechaEntrega, Session.getScriptTimeZone(), 'dd/MM/yyyy') : '',
        areas:        d.areas,
        creador:      '',
        urlHoja:      urlHoja || ''
      })
    });
    var r = {};
    try { r = JSON.parse(resp.getContentText()); } catch (_) {}
    if (resp.getResponseCode() === 200 && r.ok) return '✉️ ' + (r.mensaje || 'Correo de prueba enviado');
    return '⚠️ No se envió el correo de prueba: ' + (r.mensaje || ('HTTP ' + resp.getResponseCode()));
  } catch (e) {
    return '⚠️ No se envió el correo de prueba: ' + e.message;
  }
}
