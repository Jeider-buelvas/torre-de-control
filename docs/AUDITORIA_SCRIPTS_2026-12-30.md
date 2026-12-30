# Auditoría de scripts — Torre de Control (30/12/2026)

**Estado: PROPUESTA PARA APROBAR. No se ha borrado ni archivado nada todavía.**

## Alcance y método

- **Código revisado:** la versión publicada hoy de cada proyecto (descargada y respaldada en `respaldos/especial/`):
  - Producción V2 Bogotá y Barranquilla: el mismo código.
  - Maestra, Comercial, Galvanizado y Logística.
  - Trazabilidad v1.5.2: el mismo archivo en Producción BOG, Producción BAQ, Galvanizado y Logística.
- **Funciones contadas:**

  | Proyecto | Funciones |
  |---|---|
  | Producción V2 | 125 |
  | Maestra | 82 |
  | Comercial | 171 |
  | Galvanizado | 56 |
  | Logística | 56 |
  | **Total** | **490** |

- **Usos que se revisaron para cada función** (no basta con que no haya una llamada directa):
  - llamadas directas en todo el proyecto;
  - nombre como texto: menús (`addItem`), activadores (`newTrigger`) y botones;
  - `google.script.run` dentro de los diálogos HTML;
  - la App web (`app.html`, `embudo.js`, `historico.js`): `doGet` y `getDatos*`;
  - las otras copias de Trazabilidad;
  - las hojas de respaldo que deja cada migración (prueba de que ya se ejecutó).
- **Activadores instalados que se encuentran en el código:**
  - `sincronizarDiarioACronograma` (cada hora, Producción);
  - `_alEditarArea` y `_tareaProgramadaCambios` (protección, Maestra);
  - `_correoSemanalBitacora` (Maestra);
  - `_onEditEstadoKg` (Comercial);
  - los `onOpen` y `onEdit` simples.

  **Ninguna de las funciones propuestas abajo es un activador.** Antes de retirar algo, revisa también el panel ⏰ *Activadores* de cada proyecto. La API no me deja verlo desde aquí.
- **No se encontraron funciones con el mismo nombre dos veces dentro de un proyecto.**

## Resumen por clase

| Clase | Cantidad | Qué se propone |
|---|---|---|
| Operativas (menú diario, activadores, App, diálogos) | la gran mayoría | Mantener |
| Mantenimiento / recuperación (probar correo, reparar fórmulas, autorizar, limpiar) | 11 | Mantener |
| Instalación (una sola vez, pero sirven para un archivo nuevo o para reactivar) | 12 | Mantener |
| **Sin uso (código muerto)** | **3** | **Retirar y archivar** |
| **Migraciones ya ejecutadas** | **10** | **Quitar del menú, retirar y archivar** |
| Migración que se reemplaza con la nueva (Producción Externa) | 3 | Retirar **después** de migrar Fabricación Especial en BOG y BAQ |
| Uso desconocido (no está en GitHub) | 3 | **No tocar**. Preguntar quién lo hizo |
| Temporales / de prueba (archivos, no funciones) | 2 | Decisión tuya |

## A. Sin uso — retirar (riesgo bajo)

| Función | Archivo | Para qué era | Usos encontrados | Por qué es obsoleta | Riesgo | Acción |
|---|---|---|---|---|---|---|
| `_diasHabilesOperativa` | Maestra `Código.js` l.1508 | v4.15: convertía la fecha fin digitada en duración (días hábiles). | Ninguno: ni llamada, ni menú, ni activador, ni App. | En la v4.16 la fecha fin va directo a W y ya no se calcula duración. | Bajo | Retirar y archivar |
| `trazFestivos_` | `Trazabilidad.js` l.678 (4 copias) | v1.5.1: festivos de la plantilla para calcular la duración. | Ninguno en los 4 proyectos. | Mismo motivo (v1.5.2). | Bajo | Retirar y archivar |
| `trazDiasHabiles_` | `Trazabilidad.js` l.685 (4 copias) | v1.5.1: días hábiles entre dos fechas. | Ninguno en los 4 proyectos. | Mismo motivo. | Bajo | Retirar y archivar |

## B. Migraciones ya ejecutadas — quitar del menú, retirar y archivar

Cada una se ejecutó una sola vez y dejó su prueba en los archivos. Ninguna tiene funciones auxiliares exclusivas: las que usan siguen siendo necesarias para otras cosas y se quedan.

| Función (menú) | Archivo | Para qué era | Prueba de que ya se ejecutó | Dependencias | Riesgo | Acción |
|---|---|---|---|---|---|---|
| `separarPorPlanta` ("✂️ Separar por planta (una vez)") | Producción V2 | Repartir las O.P de un archivo único en BOG y BAQ. | Hojas `RESPALDO_SEP · …` en los dos archivos. | Solo el menú. | Bajo | Quitar del menú y archivar |
| `agregarFilaEntregaExistentes` ("➕ Agregar fila ENTREGA…") | Producción V2 | v4.4: agregar ENTREGA MATERIAL EN NEGRO a los bloques viejos. | Todos los bloques de NOV–FEB la tienen. Las O.P nuevas la traen sola (`insertarFilaEntrega_` se queda). | Solo el menú. | Bajo | Quitar del menú y archivar |
| `conectarProduccionBogota` ("🏭 Conectar Producción Bogotá (una sola vez)") | Maestra | Crear la hoja `PRODUCCION_BOGOTA` con su IMPORTRANGE. | La hoja existe y está conectada. | Solo el menú. | Medio: serviría si se borra la hoja. | Quitar del menú y archivar |
| `agregarCampoFechaEntrega` ("📅 Agregar campo Fecha de entrega (una sola vez)") | Comercial | Agregar el campo de fecha de entrega en BASE_CREADOR. | El campo está en uso en las O.P. | Solo el menú. | Bajo | Quitar del menú y archivar |
| `prepararRegistroEntregas` ("📅 Preparar registro de entregas (una sola vez)") | Comercial | Crear `ENTREGAS_CLIENTE` y `REPROGRAMACIONES_ENTREGA`. | Las dos hojas existen. | `_prepararRegistroEntregas` se queda (lo usa el registro de entregas). | Bajo | Quitar del menú y archivar |
| `migrarProduccionDosTareas` ("🔁 Migrar Producción a Kg Fabricados + Entrega en negro (una vez)") | Comercial | Pasar Producción a las 2 tareas al 50 %. | Todas las O.P tienen las 2 tareas. | Solo el menú. | Bajo | Quitar del menú y archivar |
| `revisarTareasAntiguasProduccion` y `aplicarTareasAntiguasProduccion` ("🧹 Producción: retirar tareas antiguas…") | Comercial | Quitar las tareas viejas de Producción. | `RESPALDO_TAREAS_ANTIGUAS · 30-11-2026` en Producción. | Solo el menú. | Bajo | Quitar del menú y archivar |
| `revisarMigracionEnProceso` y `aplicarMigracionEnProceso` ("🔁 Migrar «En pausa» → «En Proceso»…") | Comercial | Cambiar el estado "En pausa" por "En Proceso". | Se aplicó con la v14.13 (la App ya no usa "En pausa"). | Solo el menú. | Bajo. Antes de retirar se corre "revisar (no cambia nada)" una vez para confirmar 0 casos. | Quitar del menú y archivar |

## C. Se reemplazan con Fabricación Especial — retirar solo después de migrar BOG y BAQ

| Función | Archivo | Para qué era | Por qué deja de hacer falta | Riesgo | Acción |
|---|---|---|---|---|---|
| `agregarProduccionExternaExistentes` (menú "➕ Agregar PRODUCCIÓN EXTERNA…") | Producción V2 | v4.11: migrar las hojas a 5 filas. | Ya se ejecutó (hay `RESPALDO_EXTERNA · …` en los dos archivos). El nuevo menú de Fabricación Especial agrega también la externa si falta. | Bajo | Retirar cuando BOG y BAQ estén en 6 filas |
| `migrarHojaExterna_` | Producción V2 | Migración de una hoja a 5 filas. | En la v4.12 la reemplaza `migrarHojaAdicionales_`. Solo la llama el menú anterior. | Bajo | Igual |
| `escribirTotalesExterna_` | Producción V2 | Totales del resumen con interna + externa. | Solo se usa en hojas con externa y sin especial. Después de migrar no queda ninguna; se quita también esa rama de `escribirTotales_`. | Bajo | Igual |

**`agregarColumnaExterna_` se queda:** la usa `migrarHojaAdicionales_` con hojas que todavía no tengan la externa. En el respaldo va solo como referencia.

## D. Se mantienen (aunque no tengan llamada directa)

- **Instalación / reactivación:**
  - Producción: `prepararCronograma`, `activarSincronizacionAutomatica`, `configurarPlanta`, `configurarFormulario`.
  - Maestra: `instalarProteccion` y `desinstalarProteccion` (la protección está inactiva desde el 06/11 y falta reactivarla), `activarCorreoBitacora`, `crearHojaCapacidades`, `ampliarImportaciones` (su parte silenciosa la usa `actualizarLookerMaestra`).
  - Comercial: `activarEstadosKg`, `desactivarEstadosKg` y `revisarEstadosKg` (de ellas depende el activador `_onEditEstadoKg`), `configurarTokenApiPolyPro`.
- **Mantenimiento:**
  - Producción: `limpiarOPsSinComercial`.
  - Maestra: `probarCorreoCambios`, `probarCorreoBitacora`, `verHistorialCambios`, `verBitacora`.
  - Comercial: `repararFormulasAreas`, `autorizarAreas`, `probarCorreoNuevaOP`, `reenviarCorreoOP`, `ordenarListaAreas`, `verRegistroCambios`.
- **Diálogos** (los llama `google.script.run`): `guardarTareasOP`, `enviarOPDesdeTareas`, `listaOPsFresca`, `editarDesdeBuscar`, `irAHojaOP`.
- **Trazabilidad:** sus funciones que no usa un proyecto sí las usa otro (`trazPrepararColumnas_`, `trazAvisoFiltro_`, `trazHora_`, `trazLista_`, `trazPrepararOperativa_`, `trazOperativaOnEdit_`, `trazDesdeProduccion_`). El archivo debe seguir siendo igual en los 4 proyectos.

## E. Uso desconocido — no tocar

El **Comercial publicado no es igual al de GitHub (v14.16)**. Alguien agregó la **v14.17**, la conexión con PolyPRO:
- `doPost`: Web App que crea la hoja de la O.P cuando PolyPRO la registra;
- `configurarTokenApiPolyPro` y `_tokenApiPolyPro`;
- un ítem de menú nuevo.

No lo hice yo y no está en GitHub. Lo respaldé (`respaldos/especial/comercial_Código.js`) y **no lo cambié**.

Propongo guardarlo en GitHub tal cual, como v14.17, para que el repositorio quede igual a lo publicado. Confírmame quién lo hizo.

## F. Temporales / de prueba (archivos, no funciones)

- **Copia de prueba de Producción Bogotá:** script `1FZ9…` y hoja `1jemApGd…`. Hoy tiene la v4.12 para probar la migración. Se puede borrar cuando termines las pruebas. Lo haces tú: yo no borro archivos.
- **Hoja `PRUEBA_FIX_REDIRECT` en Comercial:** no la creé yo y no sé si alguien la usa. Solo la reporto.

## Cómo se haría la eliminación (después de tu aprobación)

1. Respaldo nuevo de cada proyecto (`clasp pull`) y del archivo en Drive.
2. Retirar del código solo lo aprobado y sus ítems de menú. Actualizar la ayuda y el manual donde se mencionen.
3. Publicar y comprobar (pull + diff). Abrir cada archivo y revisar que el menú cargue sin errores.
4. Pruebas de regresión. Revisar los activadores de cada proyecto.
5. Mover lo retirado al respaldo `apps-script/archivo/FUNCIONES_ARCHIVADAS_<fecha>.gs`.
   - La propuesta ya está lista: `apps-script/archivo/FUNCIONES_ARCHIVADAS_propuesta.gs`, con el código exacto de las 16 funciones propuestas más `agregarColumnaExterna_` como referencia.
6. **Recuperación:** copiar la función del archivo de respaldo a su proyecto y volver a poner su línea de menú. También se puede volver a la versión anterior del proyecto (Apps Script → Historial de versiones, o `clasp push` del respaldo).
