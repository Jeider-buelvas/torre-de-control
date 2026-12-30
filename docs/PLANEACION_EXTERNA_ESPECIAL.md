# Planeación externa y especial: Producción V2 v4.13 · Maestra v4.19 · App 20261231 (30/12/2026)

**Estado:** publicado y migrado en Producción Bogotá y Barranquilla. La Maestra está publicada y su implementación actualizada (@22). Falta subir la App al hosting.

## Qué cambia

**Bloque de 8 filas.** El orden es:

1. OP
2. PLANEADO
3. DIFERENCIA
4. PRODUCCIÓN EXTERNA
5. **PLANEACIÓN EXTERNA** (azul más suave, `#f0f6fc`)
6. FABRICACIÓN ESPECIAL
7. **PLANEACIÓN ESPECIAL** (morado más suave, `#f4effb`)
8. ENTREGA MATERIAL EN NEGRO

Las filas nuevas empiezan en 0. No se repartió nada de la planeación interna.

**Lo planeado nunca suma avance:**
- "Kg Fabricados" = interna + externa + especial (solo las filas reales).
- Se mantienen las 2 tareas al 50 %.
- Entrega en negro sigue sola.

**DIFERENCIA del bloque:** sigue siendo interna − PLANEADO. No se agregaron columnas.

**Resumen del mes (s = TOTAL REAL INF. PRODUCCION):**
- TOTAL REAL INF. PRODUCCION y TOTAL PLANEADO siguen siendo la interna.
- s+13 a s+15 (TOTAL EXTERNA, TOTAL ESPECIAL y TOTAL GENERAL FABRICADO) quedan igual que en la versión anterior.
- Nuevas:
  - s+16: TOTAL PLANEACIÓN EXTERNA
  - s+17: TOTAL PLANEACIÓN ESPECIAL
  - s+18: TOTAL GENERAL PLANEADO
  - s+19: DIFERENCIA GENERAL
  - s+20: CUMPLIMIENTO GENERAL (vacío si no hay planeación)
- DIFERENCIA, % DESVIACIÓN, PLANEADO SEMANA y CUMPLIMIENTO SEMANA comparan el general fabricado contra el general planeado. Antes comparaban el total fabricado contra el planeado interno, lo que inflaba el resultado.
- Si debajo del resumen hay notas, se insertan filas en vez de escribir encima.

**Trazabilidad (Galvanizado y Logística):**
- FECHA_INICIO y FECHA_FIN previstas: primer y último día con planeación > 0 en cualquiera de las 3 categorías, en todos los meses.
- KG_PLANEADOS: suma de las 3 planeaciones.
- Emitidos, recepción en negro y % de entrega no cambian.

**Maestra:**
- PRODUCCION_DIARIA agrega al final KG_PLAN_EXTERNO y KG_PLAN_ESPECIAL.
- doGet envía `planExt` y `planEsp`.

**App · Producción diaria:**
- Filtro **Tipo de fabricación**: Todas, Interna, Externa o Especial. Se suma a los filtros que ya existían.
- Tarjetas por categoría: real, plan, **cumplimiento a la fecha** y participación.
  - El cumplimiento cuenta solo lo planeado hasta la fecha de corte.
  - Muestra "—" si no hay plan.
  - Conserva valores mayores a 100 %.
- Gráfica: columna Real apilada (interna, externa y especial) y columna Planeado apilada (las 3 planeaciones, en tonos claros).
- Tabla: una celda por categoría con "real / plan" y su %, más el Total.
  - Con el filtro de categoría, la tabla muestra solo esa columna.
  - El paginador no cambia.
- Pendientes = peso − lo fabricado. Lo planeado no cuenta.

**Corrección incluida:** "🧹 Borrar OP que no vienen de comercial" ahora borra el bloque completo. Antes borraba 3 o 4 filas fijas y dejaba filas sueltas desde la versión de 5 filas.

**Migración:** menú **🏗️ Torre de Control → ➕ Agregar PLANEACIÓN EXTERNA y ESPECIAL (filas) a las hojas del mes**.
- Se puede repetir sin duplicar filas.
- Guarda una copia oculta "RESPALDO_PLANEACION · MES".
- Respeta el filtro.
- Si Google llega a su límite de tiempo, se detiene en orden y avisa "⏳ … vuelve a ejecutar este mismo menú".
- La fila nueva se inserta dentro del bloque: Sheets alarga solo la celda combinada de LÍNEA, y así la migración es más rápida.

## Ejecución en los archivos reales (30/12)

| Archivo | Resultado |
|---|---|
| Copia de prueba | NOV y DIC en 8 filas; kg y totales iguales al respaldo; filtro y LÍNEA combinada (8 filas) correctos; O.P 4160 nueva con 10 subestructuras en 8 filas |
| Producción Bogotá | 2 ejecuciones (la 1.ª se detuvo por tiempo, como estaba previsto). NOV 31, DIC 27, ENE 13 y FEB 12 bloques en 8 filas; **0 diferencias** de kg contra RESPALDO_PLANEACION en los 4 meses |
| Producción Barranquilla | NOV 17 y DIC 20 bloques: 0 diferencias. ENE 14 bloques, que no tenían ni Fabricación Especial (la migración anterior se había detenido por tiempo): se completaron en una 2.ª ejecución, con 0 diferencias contra RESPALDO_ESPECIAL · ENERO 2027 |
| Maestra | v4.19 publicada, implementación @22 y "🏭 Actualizar Producción diaria" ejecutado |

**Pendiente de decidir:** en Barranquilla, ENERO 2027 tiene debajo del resumen dos filas viejas ("TOTAL PRODUCCIÓN EXTERNA" y "TOTAL PRODUCCIÓN INTERNA + EXTERNA") que ya estaban antes de hoy (se ven en el respaldo). Son totales repetidos de una versión anterior. Propuesta: borrarlas.

## Pruebas

| Prueba | Resultado |
|---|---|
| `pruebas/prueba_planeacion.js` | **47 ok** |
| `pruebas/prueba_app_planeacion.js` | **27 ok** |
| Regresión (fase1, trazabilidad, operativa logística) | 30 / 43 / 49 ok |

**`prueba_planeacion.js` cubre:**
- migración de 6 a 8 filas con filtro activo y nota bajo el resumen;
- repetición de la migración;
- planeación solo interna, solo externa, solo especial y en las tres;
- fabricación sin planeación, planeación sin fabricación y fabricación mayor a lo planeado;
- varios meses y años, y varias subestructuras;
- O.P nueva en mes nuevo y en hoja de 6 filas;
- hoja de 4 filas;
- trazabilidad: fechas y KG_PLANEADOS;
- Maestra, Ordenar y Borrar O.P;
- corte por tiempo con continuación.

**`prueba_app_planeacion.js` cubre:**
- igualdad con la versión anterior cuando no hay planeación nueva;
- cumplimiento a la fecha general y por categoría;
- filtro Tipo de fabricación;
- gráfica, tabla, filtros, varios meses y paginador.

## Recuperación

- **Código:** `respaldos/planeacion/` (v4.12 de Producción y v4.18 de la Maestra; App 20261230). Se recupera con `clasp push` o desde el Historial de versiones.
- **Hoja:** copia oculta RESPALDO_PLANEACION · MES. En Barranquilla ENERO también está RESPALDO_ESPECIAL · ENERO 2027.
- **Archivos completos:** en Drive, "RESPALDO 2026-12-30 antes de PLANEACIÓN EXT-ESP · Producción Bogotá / Barranquilla / Maestra".
