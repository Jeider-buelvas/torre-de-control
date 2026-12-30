# Fabricación Especial — Producción V2 v4.12 · Maestra v4.18 · App (30/12/2026)

**Estado:**
- La migración se probó bien en la copia de Bogotá: los totales son iguales a los de su respaldo.
- **Producción V2 v4.12 está publicada en Bogotá y Barranquilla (30/12, 10:45).** Falta correr el menú de migración en cada archivo.
- La Maestra y la App siguen pendientes.

## 1. Qué cambia

### Hojas del mes (Producción Bogotá y Barranquilla)

**Bloque de 6 filas por O.P / subestructura**

| # | Fila | Color |
|---|---|---|
| 1 | OP n_s | — |
| 2 | PLANEADO | — |
| 3 | DIFERENCIA | — |
| 4 | PRODUCCIÓN EXTERNA | azul claro (`#ddebf7`) |
| 5 | **FABRICACIÓN ESPECIAL** | **morado claro (`#e6dcf5`)** |
| 6 | ENTREGA MATERIAL EN NEGRO | verde claro (`#e2efda`) |

**Columnas:** G PESO · H EMITIDOS · I REPORTE A LA FECHA (interna) · J PRODUCCION EXTERNA · **K FABRICACION ESPECIAL** · **L PENDIENTE**. Los días empiezan en M y las columnas fijas pasan de 11 a 12.

**Fórmulas de la fila de la O.P** (no se digitan):

| Columna | Fórmula |
|---|---|
| I | suma de la fila de la O.P (interna) |
| J | suma de la fila PRODUCCIÓN EXTERNA |
| K | suma de la fila FABRICACIÓN ESPECIAL |
| L | `=G − I − J − K` |

DIFERENCIA sigue siendo interna − planeado.

> Ejemplo del pedido: 10.000 kg = 4.000 interna + 2.000 externa + 1.500 especial. Total fabricado 7.500, pendiente 2.500, avance 75 %.

**Resumen del mes** (`s` = fila de TOTAL REAL INF. PRODUCCION):

| Fila | Rótulo | Qué es |
|---|---|---|
| s | TOTAL REAL INF. PRODUCCION | sigue siendo solo la interna |
| s+11 | TOTAL ENTREGA MATERIAL EN NEGRO | sin cambio |
| s+13 | TOTAL PRODUCCIÓN EXTERNA | sin cambio |
| s+14 | **TOTAL FABRICACIÓN ESPECIAL** | antes era "TOTAL PRODUCCIÓN INTERNA + EXTERNA" |
| s+15 | **TOTAL GENERAL FABRICADO** | interna + externa + especial. Revisado: la fila está vacía en las 4 hojas de Bogotá. |

Diferencia, % desviación, acumulado, proyección y real de cada semana ahora usan el TOTAL GENERAL.

**Las filas se buscan siempre por su rótulo, no por posición.** Así funciona igual con bloques de 4, 5 o 6 filas.

### Sincronización con el Cronograma
- **"Kg Fabricados"** = interna + externa + especial, sumando todos los meses y sin duplicar.
- La O.P completa (sin `_n`) se reparte por kg de cada subestructura, igual que antes.
- Las fechas de inicio y fin también cuentan los días con fabricación especial.
- **"Entrega en negro"** sigue siendo solo su fila. Se mantienen las 2 tareas al 50 %.
- El mensaje de la sincronización dice cuántos kg son de fabricación especial.
- **Trazabilidad (Galvanizado y Logística) no cambia:** lo especial no cuenta como entrega en negro.

### Maestra v4.18
- `PRODUCCION_DIARIA` agrega **al final** la columna `KG_ESPECIAL`. Las otras 13 columnas no se mueven.
- `doGet` devuelve el campo `esp`.
- Después de publicar se actualiza la implementación existente (`clasp deploy -i AKfycbyWt…`). **No se crea una implementación nueva.**

### App · Producción diaria
- **Indicadores nuevos:**
  - "Kg fabricación especial";
  - "Participación especial" (% del total fabricado).
- **Indicadores que ahora suman la especial:** "KG Fabricados del mes", promedio, proyección, cumplimiento, "Kg pendientes" y "OP con más kilos".
- **Gráfica diaria:** barras apiladas Interna + Externa + **Fabricación especial (morado `#b57edc`)**. Planeado va aparte.
- **Tabla:** columna "Especial mes". El acumulado y el avance incluyen la especial.
- **Embudo** (capacidad por planta) e **Histórico** también suman la especial.
- **Filtros y paginador sin cambio:** planta, comercial, búsqueda de O.P, subestructura, meses (varios meses o varios años) y línea.

## 2. Archivos

| Archivo | Versión | Cambio |
|---|---|---|
| `apps-script/produccion-v2/PRODUCCION_V2.gs` | 4.11 → **4.12** | El mismo archivo para BOG y BAQ |
| `apps-script/maestra/MAESTRA_POLYUPROTEC.gs` | 4.17 → **4.18** | `KG_ESPECIAL` y `esp` |
| `web/torre_de_control_v2/app.html`, `embudo.js`, `historico.js` | 20261216 → **20261230** | Indicadores, gráfica, tabla, embudo e histórico |
| `pruebas/prueba_fabricacion_especial.js` | nuevo | 49 pruebas de hojas, sincronización y Maestra |
| `pruebas/prueba_app_fabricacion_especial.js` | nuevo | 19 pruebas de la App (Playwright) |

**Funciones nuevas (Producción V2):**
- `tieneColEspecial_`, `esFilaAdicional_`;
- `agregarColumnaEspecial_`, `insertarFilaEspecial_`;
- `formulasFilaOP_`, `escribirTotalesAdicionales_`;
- `agregarFabricacionEspecialExistentes` (menú), `migrarHojaAdicionales_`.

**Funciones modificadas:**
- `onOpen` (menú) y `mostrarAyuda`;
- `escribirResumen_` (resumen de la hoja nueva), `agregarOP_` y `escribirTotales_`;
- `insertarFilaEntrega_`, `agregarFilaEntregaExistentes` e `insertarFilaExterna_`;
- `filasBloque_`, `leerDiario_`, `sincronizarDiarioACronograma`;
- `soltarFiltroMes_` y el filtro de `separarPorPlanta` (incluye las filas adicionales).

## 3. Procedimiento de migración (por cada archivo de Producción)

La migración se puede repetir: lo que ya tiene la fila o la columna no se toca.

1. Ya está hecha una copia de cada archivo en la carpeta de respaldos de Drive: "RESPALDO 2026-12-30 antes de FABRICACIÓN ESPECIAL · …".
2. Publico la v4.12 en el proyecto, cuando lo autorices.
3. Abre el archivo y ve a **🏗️ Torre de Control → ➕ Agregar FABRICACIÓN ESPECIAL (columna y fila) a las hojas del mes**. Para cada hoja del mes:
   1. guarda una copia oculta "RESPALDO_ESPECIAL · MES";
   2. quita el filtro y anota sus criterios;
   3. inserta la columna K (y la J si faltara);
   4. inserta la fila FABRICACIÓN ESPECIAL en cada bloque, de abajo hacia arriba;
   5. separa y vuelve a combinar LÍNEA en las 6 filas;
   6. escribe las fórmulas de la O.P y los totales;
   7. vuelve a poner el filtro con sus criterios, ampliado a las filas y columnas nuevas.
4. Mensaje esperado: "✅ FABRICACIÓN ESPECIAL agregada: NOVIEMBRE 2026: 1 columna/s + N fila/s …". Si lo corres otra vez: "✅ Todas las hojas del mes ya tienen FABRICACIÓN ESPECIAL".
5. Si una hoja que no se migró recibe una O.P nueva desde el formulario, se completa sola antes de escribir.
6. **No cambia ningún kg registrado.** Se conservan:
   - las fórmulas, porque Sheets corre las referencias al insertar;
   - las prioridades y el orden;
   - las celdas combinadas, el filtro y las protecciones.
7. Comprobación (la hago yo con la API de Sheets): kg por O.P antes y después, encabezados, 6 filas por bloque, resumen y "Kg Fabricados" del Cronograma sin cambios.

**Orden propuesto:**
1. Copia de prueba de Bogotá (ya tiene la v4.12).
2. Producción Bogotá.
3. Producción Barranquilla.
4. Maestra (publicar, actualizar la implementación y ejecutar "🏭 Actualizar Producción diaria").
5. Subir la App al hosting (cPanel → Extraer en `torre_de_control_v2/`).

## 4. Instalación / actualización

- **Apps Script:** publico yo con clasp, en el mismo proyecto de siempre, y verifico con pull + diff.
- **Implementación de la Maestra:** se actualiza la existente (`clasp deploy -i AKfycbyWt… -d "v4.18 fabricacion especial"`). **No se crea una nueva.**
- **Hosting:** subes tú el zip `subir_hosting_app_fabricacion_especial.zip` (app.html, embudo.js y historico.js con `?v=20261230`) con cPanel → Extraer en `torre_de_control_v2/`.
- **Orden de publicación:** la App puede subirse antes o después. Si la Maestra no envía `esp`, la App lo toma como 0.

## 5. Recuperación

- **Código:** los respaldos de la versión anterior están en `respaldos/especial/`:
  - `prod_bog_Código.js`, `prod_baq_Código.js`, `maestra_Código.js`;
  - `web/` (app.html, embudo.js, historico.js).

  Para volver: `clasp push` del respaldo, o en Apps Script → Historial de versiones.
- **Una hoja del mes:** está la copia oculta "RESPALDO_ESPECIAL · MES" en el mismo archivo. Se muestra, se borra la hoja migrada y se renombra la copia.
  - Ojo: si después de migrar se digitaron kg, hay que pasarlos a mano.
- **Archivo completo:** están las copias en Drive "RESPALDO 2026-12-30 antes de FABRICACIÓN ESPECIAL · Producción Bogotá / Barranquilla / Maestra".
- **App:** volver a subir los 3 archivos de `respaldos/especial/web/`.

## 6. Resultados de las pruebas (simulador + Playwright)

### `prueba_fabricacion_especial.js` · **49 ok / 0 fallas**

**Migración:**
- Una hoja como la de hoy (5 filas, filtro activo, kg registrados) queda en 6 filas, en el orden pedido y con el morado claro.
- Encabezados I:L correctos, días corridos una columna y columnas fijas de 11 a 12.
- Fórmulas J, K y L; DIFERENCIA = interna − plan; LÍNEA combinada en 6 filas.
- La O.P oculta por el filtro también quedó completa. El filtro vuelve con su criterio y ampliado.
- Se crea la copia oculta.
- Resumen: externa, especial y TOTAL GENERAL. Indicadores con el TOTAL GENERAL; TOTAL REAL sigue siendo interna.
- **Ningún kg cambió** (interna, externa, planeado, entrega y emitidos) y "Kg Fabricados" queda igual después de migrar.
- Repetir la migración no agrega nada. Los menús de externa y de entrega no duplican filas.

**Casos de kg:**

| Caso | Resultado |
|---|---|
| Ejemplo del pedido | 4.000 + 2.000 + 1.500 → pendiente 2.500 (75 %); "Kg Fabricados" 7.500 |
| Sincronizar dos veces | no duplica |
| Solo interna o solo interna + externa | igual que antes |
| O.P hecha toda como fabricación especial | Terminado |
| Entrega en negro | sigue sola |

**Más escenarios:**
- O.P nueva con 3 subestructuras en un mes nuevo: bloques de 6 filas con sus fórmulas y resumen.
- Varios meses: 4093 = interna 5.000 + externa 2.500 + especial 700 → 8.200.
- Varias subestructuras: cada una con su especial.
- ↕️ Ordenar mueve los bloques de 6 filas con sus kg.
- Trazabilidad: entrega y emitidos sin cambio.
- Maestra: `KG_ESPECIAL` al final; 4093 da 5.000 / 2.500 / 700.
- Hoja que no tenía ni externa (4 filas): una sola pasada deja 6 filas sin cambiar kg.
- O.P nueva en una hoja con externa y sin especial: la hoja se completa sola y deja su respaldo.

### `prueba_app_fabricacion_especial.js` · **19 ok / 0 fallas**

**Sin datos especiales:** indicadores, barras y tabla iguales a la versión anterior (más la columna nueva).

**Con datos especiales:**
- Interna 5.700 · externa 2.000 · especial 4.500 → total 12.200.
- Participación especial 36,9 % · externa 16,4 %. Pendientes 2.800.
- Barras apiladas con color propio; columnas de la tabla correctas.
- Ejemplo del pedido: 75 % de avance. O.P toda especial: 100 %.
- Funcionan el filtro de O.P y varios meses. Embudo e Histórico suman la especial.
- Sin errores en la página.

### Regresión

| Prueba | Resultado |
|---|---|
| `prueba_operativa_logistica` | 49 ok |
| `prueba_fase1` | 30 ok |
| `prueba_trazabilidad_v13` | 43 ok |
| `prueba_produccion_externa` con la v4.11 | 45 ok |

`prueba_produccion_externa` con la v4.12 da 40 ok y 5 diferencias **esperadas**: ahora las hojas y O.P nuevas salen con 6 filas, PENDIENTE pasa a L y el respaldo se llama RESPALDO_ESPECIAL.

## 7. Registro de cambios
- 30/12/2026:
  - Respaldo de todos los proyectos (pull) y de los archivos en Drive.
  - Producción V2 v4.12, Maestra v4.18 y App 20261230.
  - Pruebas nuevas.
  - Publicado **solo** en la copia de prueba de Bogotá (script `1FZ9…`, Trazabilidad desactivada).
- 30/12/2026 10:45: el usuario probó la migración en la copia y salió bien (NOVIEMBRE: TOTAL REAL 120.448 y entrega 100.202, iguales al respaldo). Se publicó la v4.12 en Producción Bogotá y Barranquilla y se verificó con pull + diff.
