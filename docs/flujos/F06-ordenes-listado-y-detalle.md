# F06 — Órdenes: listado y detalle

## Objetivo
Que cada rol siga las órdenes dentro de su alcance y entienda, para cada una, en qué paso está, quién tiene que actuar y qué falta. El detalle es la vista donde se lee la operación completa: datos de la orden, línea de estados y la coreografía de instrucciones de liquidación.

**Historias cubiertas:** HU-2.6 (AP: propias), HU-2.7 (Emisor: APs de sus ETFs), HU-2.8 (Caja: todas), HU-6.1 (detalle e instrucciones), HU-2.5 (acciones condicionadas por vinculación). Tablero del día de la versión anterior (HU-2.7 / HU-3.7).

## Permisos por rol

| Elemento | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Listado | Órdenes de los APs de sus ETFs | Solo las que cargó él | Todas |
| Columna "AP" y filtro por AP | ✅ | — | ✅ |
| Filtro por ETF | Sus ETFs | ETFs donde es AP | Todos |
| Botón "Nueva orden" | — | ✅ | — |
| Modificar / cancelar en el detalle | — | ✅ antes de vinculante | — |
| Ver instrucciones | ✅ | ✅ | ✅ |
| Resaltado "Te toca" en instrucciones | Pasos que carga el Emisor | Pasos que carga el AP | Pasos que carga CVSA |

## Punto de entrada
Menú "Órdenes"; contadores del Panel (abren con filtro); notificaciones; confirmación de alta.

## Flujo principal — listado
1. **Inicio:** `/ordenes`. Pestañas: **Todas** · **Creación** · **Destrucción** (patrón de la Visión: Creación y Destrucción como vistas). La pestaña y los filtros se reflejan en la URL (`?tipo=creacion&estado=DIFERIDA&fecha=2026-10-14`) para poder compartir y volver.
2. Filtros: fecha (default: hoy; incluye órdenes diferidas o reprogramadas de días anteriores que siguen abiertas, rotuladas con su fecha de origen), ETF, estado (multi), AP (solo Emisor/Caja). "Limpiar filtros" visible cuando hay alguno activo.
3. Tabla: N.º de orden, tipo (badge), ETF, AP (Emisor/Caja), UMC, estado (badge), vinculante (Sí/No con hora), cash component, última actualización, acción "Ver".
4. Fila con estado que pide acción del rol actual → marca "Requiere tu acción" (ej. AP con `PENDIENTE_FONDEO`).
5. El usuario abre una orden.
6. **Fin:** detalle de la orden. Desde el detalle, "Volver a órdenes" conserva filtros y posición.

## Flujo principal — detalle
1. **Inicio:** `/ordenes/:id`.
2. **Encabezado:** "Orden de creación #C-0012", badges de tipo y estado, ETF, AP, UMC (y unidades), PCF de referencia (link), fecha T0, fecha de liquidación T1, hora de registro.
3. **Acciones** (solo AP dueño): Modificar, Cancelar. Antes de las 18:00 habilitadas; después, deshabilitadas con el motivo "La orden es vinculante desde las 18:00." (HU-2.5). Emisor y Caja no ven acciones.
4. **Bloque "Situación actual"** en lenguaje simple: qué pasó, qué falta y quién tiene que actuar. Ejemplos:
   - "Esperando que el AP fondee el cash component (ARS 37.290,00) para liquidar la DVP."
   - "Diferida: día 2 de 5. Si no se fondea antes del 21/10, la creación cae."
   - "Pendiente de verificación: falta la canasta del Emisor."
5. **Línea de estados** (historial): cada cambio con fecha, hora y origen (Sistema / Usuario) — DDL `ORD_ESTADO_HIST`.
6. **Importes:** cash component (definitivo o estimado, rotulado), cash in lieu por especie si aplica (HU-5.1), neto.
7. **Instrucciones de liquidación** (HU-6.1): tabla con columnas **Paso, Instrucción, Cargada por, Origen, Destino, Especies, Cash, Matching, Estado**. En mobile, `Stepper` vertical con los mismos datos por paso. Una discrepancia de matching se muestra en la fila con su detalle ("Cantidad esperada 3.600 GGAL, recibida 3.000").
8. **Fin:** el usuario entiende el estado de la operación y vuelve al listado, al monitor o al Panel.

### Coreografía de instrucciones que se muestra (Visión §6.3–6.4, Manual §2.4 y §3.3)

Creación (pasos 2.3 → 2.9): DVP Trade CCP (BYMA 70000 → AP 70XXX) · DFP intraagente (AP 70XXX → comitente ETF) · DFP / RFP (AP → CVSA 1300) · Issuance (CVSA 8888 → 1300) · DVP de entrega (1300 → AP contra cash component) · ITC (1300 → depositaria del Emisor) · DFOP canasta (1300 → depositaria del Emisor).

Destrucción (pasos 3.3 → 3.6): fondeo de unidades ETF del AP · DFP / RFP canasta (Emisor → CVSA 1300) · ITC cash si corresponde · DVP o DFOP de entrega de canasta (1300 → AP) · Burn de unidades (post-ciclo).

`TODO-BACKEND:` la lista concreta de instrucciones de cada orden viene del backend; el mock la genera a partir de estas plantillas.

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| AP sin órdenes | "Todavía no cargaste órdenes." + "Nueva orden" (si la ventana está abierta) o "Las órdenes se cargan de 10:30 a 18:00" | Nueva orden / PCF |
| Emisor sin órdenes en sus ETFs | "Los APs de tus ETFs todavía no cargaron órdenes hoy." + link Gestión de APs | Gestión de APs |
| Filtros sin resultados | "Ninguna orden coincide con los filtros." + "Limpiar filtros" | Limpiar |
| Orden fuera de alcance por URL (ej. `ap.macro` abre una de Santander) | Acceso denegado sin revelar si existe | Volver a órdenes |
| Orden inexistente | 404 "No encontramos la orden #C-9999." | Volver a órdenes |
| El estado cambia mientras se mira | Refresco periódico en el detalle (mock: cada 30 s; `TODO-BACKEND`: polling o push a definir). Si cambió: aviso "La orden se actualizó" con resaltado del cambio, sin mover el scroll | — |
| Se vuelve vinculante con el detalle abierto | Las acciones pasan a deshabilitadas y aparece el motivo, sin recargar | — |
| Orden cancelada | Detalle en modo lectura con fecha y hora de cancelación; sin instrucciones | Volver |
| Error al cargar | `ErrorState` + Reintentar | Reintentar |

## Diseño de pantalla — qué se le ofrece al usuario

**Listado (Caja)**
```
Órdenes                                         [Todas] [Creación] [Destrucción]
Fecha [14/10/2026] ETF [Todos ▾] Estado [Todos ▾] AP [Todos ▾]   Limpiar filtros
N.º     Tipo         ETF    AP          UMC  Estado               Vinc.  Act.   
C-0012  Creación     ARGTR  Santander    3   ◷ Registrada          18:00  11:05  Ver
D-0004  Destrucción  BLZCD  Santander    1   ◷ Registrada          18:00  10:48  Ver
C-0009  Creación     ARGTR  Macro        2   ⚠ Diferida · día 2/5  Sí     ayer   Ver
```

**Detalle (AP)**
```
Órdenes › #C-0012
Orden de creación #C-0012      [Creación] ◷ Registrada        [Cancelar orden] [Modificar]
ARGTR · 3 UMC (30.000 unidades) · PCF 14/10 v1 · T0 14/10 · liquida T1 15/10
ⓘ Podés modificarla hasta las 18:00. Después es vinculante.

┌ Situación actual ────────────────────────────────────────────────┐
│ Registrada. A las 18:00 pasa a vinculante. Mientras tanto cargá   │
│ el DFP intraagente de la canasta hacia tu cuenta comitente ETF.   │
└───────────────────────────────────────────────────────────────────┘
Instrucciones de liquidación
Paso Instrucción     Cargada por  Origen        Destino       Especies Cash     Matching   Estado
2.3  DVP Trade CCP   BYMA         70000/10000   70XXX         12       —        —          No cargada
2.4  DFP intraagente AP  (te toca) 70XXX         Comitente ETF 12       —        —          No cargada
…
```

## Componentes
`PageHeader`, `Tabs`, `FilterBar` (sincronizada con URL), `DataTable`, `StatusBadge`, `TypeBadge`, `KeyValue`, `SituationCard`, `StatusTimeline`, `InstructionsTable` / `InstructionsStepper`, `DisabledReason`, `ConfirmDialog`, `EmptyState`, `ErrorState`.

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getOrdenes(filtros)` | `mocks/orders.js` filtrado por alcance (AP: propias; Emisor: sus ETFs; Caja: todas) | El backend debe devolver solo lo del alcance |
| `getOrden(id)` | Orden + historial de estados | Ídem, con 403 si está fuera de alcance |
| `getInstruccionesDeOrden(id)` | `mocks/instructions.js` generadas por plantilla y fase del reloj | Instrucciones reales con matching |

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| AP ve solo las propias, no las de otros APs del mismo ETF (HU-2.6) | Filtro por alcance en `etfApi`; probado con `ap.macro` vs `ap.santander` | Sí |
| Emisor ve las de los APs de sus ETFs, con columna AP, sin cargar (HU-2.7) | Listado de lectura con columna y filtro AP | Sí |
| Caja ve todas sin acciones de carga (HU-2.8) | Listado global de lectura | Sí |
| Tabla con ETF, tipo, UMC, estado y acceso al detalle | Columnas definidas | Sí |
| Detalle con columnas Paso, Instrucción, Cargada por, Origen, Destino, Especies, Cash, Matching, Estado (HU-6.1) | `InstructionsTable` | Sí |
| Reconocer el estado de cada instrucción | Badge por instrucción + "Situación actual" | Sí |
| Acciones condicionadas por vinculación con mensaje (HU-2.5) | `DisabledReason` + guard | Sí |
| Organización por creación y destrucción | Pestañas | Sí |

## Puntos abiertos
- Mecanismo de actualización en vivo (polling vs push).
- Plazo durante el cual se muestran órdenes cerradas por defecto.

---

## Vista del Emisor (diseño en alta, 20/10/2026)

Reemplaza, para el Emisor, el listado de gestión de arriba. Desde el 22/10/2026 Caja usa las mismas pantallas (ver «Vista de Caja» abajo). Fuente: capturas del diseño en alta y HU-2.7, HU-2.11, HU-6.1 (Historias de usuario v2).

| Pantalla | Ruta | Componente |
| --- | --- | --- |
| Órdenes de los AP | `/ordenes` | `features/orders/components/OrdenesConsulta.tsx` |
| Historial de órdenes (últimos 30 días) | `/ordenes/historial` | `features/orders/components/OrdenesHistorialConsulta.tsx` |
| Detalle (modal, sólo lectura, «Cerrar») | `/ordenes?orden=:id` | `features/orders/components/OrdenConsultaModal.tsx` |

- Sólo consulta: sin «Nueva orden», «Modificar» ni «Dar de baja». La única acción de fila es el ícono de documento.
- Columnas: Nº de orden · Tipo · AP (nombre de la entidad) · UMC · Unidades ETF · PCF de referencia (`PCF-D-…` en destrucción, como las capturas del Emisor) · Fecha de registro · Hora de registro · Edición (Historial: Liquidación) · Estado.
- El filtro «AP» ofrece los AP autorizados del ETF, también los que no tienen órdenes («X no registró órdenes en ARGBL»).
- Arriba de la tabla, un `Message` con la ventana de carga contada al Emisor («los AP pueden modificar o dar de baja…»).
- `/ordenes/:id` del Emisor (destino de las notificaciones) redirige a `/ordenes?orden=:id`: el detalle se abre como modal sobre la tabla.
- Camino con error: sin datos, el ErrorState de la tabla («No pudimos cargar las órdenes» + «Reintentar»); con datos, un Alert warning. Nunca Toast.
- Notificaciones del Emisor: PCF validado, orden pendiente de fondeo, diferida, caída, falla total y liquidada (última semana).

---

## Vista de Caja (diseño en alta, 22/10/2026)

Reemplaza, para Caja, el listado de gestión de arriba. Son las mismas pantallas de consulta del Emisor (`OrdenesConsulta`, `OrdenesHistorialConsulta`, `OrdenConsultaModal`, con `rol="CAJA"`). Fuente: capturas del diseño en alta (listado con datos y con el panel de notificaciones, filtro ETF sin resultados, error de carga, detalle registrada / falla total / liquidada e historial).

| Pantalla | Ruta | Diferencia con el Emisor |
| --- | --- | --- |
| Órdenes de todos los ETF | `/ordenes` | Todos los ETF, sin selector «ETF activo». Columna y filtro «ETF · AP» (el filtro ofrece ETF y AP). Aviso: «Ventana de carga abierta hasta las 18:00 de T0 (…) para todos los ETF…». |
| Historial de órdenes (últimos 30 días) | `/ordenes/historial` | «Órdenes de ruedas anteriores de todos los ETF · últimos 30 días». |
| Detalle (modal, sólo lectura, «Cerrar») | `/ordenes?orden=:id` | La bajada nombra ETF y AP: «Creación · ARGTR · <AP> · Registrada el … · Solo consulta». |

- Filtro sin resultados por ETF: «ARGCR no tiene órdenes registradas en el período. Probá con otro ETF o quitá el filtro.»
- `/ordenes/:id` de Caja (notificaciones) redirige a `/ordenes?orden=:id`.
- Notificaciones de Caja (mock): «Falla total en CR-0098 (ARGTR)», «Orden CR-0099 caída (ARGBL)», «PCF inválido recibido para ARGEN», «Orden RD-0103 pendiente de unidades», «Orden CR-0101 liquidada».
- Supuesto: «ETF · AP» lleva el nombre de la entidad del AP; las capturas muestran el número de participante («Part. 265»).

