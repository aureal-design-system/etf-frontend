# F04 — Orden de creación de UMC

## Objetivo
Que el AP registre en la plataforma su orden de creación (reemplaza el correo a etf@byma.com.ar o el ticket de BYMA Point), con la certeza de que es válida antes de enviarla, sabiendo cuánto le va a costar y qué tiene que hacer después.

**Historias cubiertas:** HU-2.1 (registrar), HU-2.2 (validar contra PCF y UMC), HU-2.5 (bloqueo al ser vinculante), cash component estimado (HU-2.4 de la versión anterior). Caso de uso: CU-02.

## Permisos por rol

| Acción | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Registrar orden de creación | — | ✅ ETFs donde es AP activo | — |
| Modificar / cancelar antes de vinculante | — | ✅ propias (S2) | — |
| Ver la orden registrada | ✅ si es de sus ETFs | ✅ propias | ✅ |

## Reglas de negocio

| Regla | Fuente | Dónde se valida en la UI |
| --- | --- | --- |
| Solo ETFs donde el usuario es AP activo | Roles, HU-2.2 | El selector solo ofrece esos ETFs |
| El ETF tiene PCF válido hoy | HU-2.1, S6 | Al elegir ETF y al registrar |
| Ventana 10:30–18:00 de T0 | HU-2.1, S1 | Al entrar, en vivo, y al registrar |
| Cantidad entera de UMC, > 0 | HU-2.2 | En el campo |
| Referencia al PCF vigente | HU-2.2 | Se fija automáticamente; si cambia durante la carga, se avisa |
| Vinculante desde las 18:00 | CU-02, HU-2.5 | Bloqueo de edición/cancelación |
| Una orden por AP + ETF + día ("neto del día") | CU-02 2a, S3 | Al elegir ETF |

**Nota de diseño sobre la cantidad:** la orden se carga **en UMC** (entero). Así la regla "múltiplo de UMC" se cumple por construcción y se elimina el error más común. Al lado se muestra la equivalencia en unidades de ETF ("3 UMC = 30.000 unidades de ARGTR"). Si negocio prefiere cargar unidades, el campo cambia y se valida el múltiplo con el mensaje del catálogo.

## Punto de entrada
- Órdenes → "Nueva orden" → "Creación".
- Panel → tarea "Cargá tu orden…" o botón "Nueva orden".
- PCF del día → "Cargar orden con este PCF" (ETF precargado).

## Precondiciones
Sesión con rol AP activo; al menos un ETF con autorización activa.

## Flujo principal — registrar
1. **Inicio:** `/ordenes/nueva/creacion`. Se evalúa la ventana:
   - Abierta → formulario habilitado, con `TimeWindowBanner` "Podés registrar hasta las 18:00".
   - Fuera de horario → ver alternativos (no se muestra un formulario inútil).
2. **ETF:** selector con los ETFs del AP, cada uno con estado del PCF. Si hay uno solo, se fija. Los ETFs sin PCF válido aparecen deshabilitados con el motivo.
3. Al elegir el ETF se muestra el bloque **PCF de referencia**: versión, hora de recepción, badge Válido, unidades por UMC y link "Ver composición" (abre el PCF en un panel lateral sin perder el formulario).
4. **Cantidad de UMC:** campo numérico entero con botones −/+. Debajo, en vivo: "= 30.000 unidades de ARGTR".
5. **Resumen estimado** (se actualiza al cambiar la cantidad):
   - Canasta a integrar: nominal por especie × UMC (tabla compacta colapsable, con las especies no sustituibles señaladas).
   - Valor estimado de la canasta.
   - Cash component estimado con signo: "a cargo del AP: ARS 37.290,00" o "a favor del AP".
   - Leyenda: "Estimado con los valores del PCF. El cash component definitivo se determina con los precios de cierre de T0."
6. Presiona **"Revisar orden"**. Se validan todos los campos; si hay errores, se enfoca el primero.
7. **Diálogo de revisión:**
   ```
   Revisá tu orden de creación
   ETF               ARGTR — Argentina Total Return
   Cantidad          3 UMC (30.000 unidades)
   PCF de referencia 14/10/2026 · versión 1
   Cash component    ARS 37.290,00 a cargo del AP (estimado)
   ⓘ Podés modificarla o cancelarla hasta las 18:00 de hoy. Desde ese momento es vinculante.
                                              [Volver a editar] [Registrar orden]
   ```
8. Presiona **"Registrar orden"** (botón con estado de carga). El backend revalida todo (HU-2.2).
9. **Pantalla de confirmación** (no solo un toast, porque el AP necesita saber qué sigue):
   - "Orden de creación registrada" + número de orden + badge Registrada.
   - **Qué sigue**, en pasos (es una secuencia real, por eso numerada):
     1. Cargá las instrucciones DFP intraagente desde tu cuenta de liquidación hacia tu cuenta comitente ETF.
     2. A las 18:00 la orden pasa a ser vinculante.
     3. En T1 (17:30–20:30) se liquida: entregá la canasta y fondeá el cash component antes de la DVP.
   - Acciones: "Ver orden", "Ir a mis órdenes", "Ir al panel".
10. **Fin:** la orden aparece en Órdenes con estado Registrada y en el Panel ya no aparece la tarea "Cargá tu orden".

## Flujo — modificar (antes de vinculante, S2)
1. **Inicio:** detalle de la orden → **Modificar** (visible solo si `REGISTRADA` y antes de las 18:00) → `/ordenes/:id/editar`.
2. Mismo formulario con ETF fijo (no se cambia el ETF de una orden: se cancela y se carga otra) y cantidad editable.
3. "Revisar cambios" → diálogo con antes/después: "Cantidad: 3 UMC → 5 UMC".
4. **"Guardar cambios"**.
5. **Fin:** detalle de la orden con toast "Orden modificada".

## Flujo — cancelar (antes de vinculante, S2)
1. **Inicio:** detalle → **Cancelar orden**.
2. Diálogo: "¿Cancelar la orden #C-0012 de ARGTR (3 UMC)? Podés cargar una nueva mientras la ventana siga abierta." [Volver] [Cancelar orden] (botón danger).
3. **Fin:** orden en estado "Cancelada por el AP"; toast "Orden cancelada"; acción "Cargar una nueva" si la ventana sigue abierta.

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| Antes de las 10:30 | En lugar del formulario: "Las órdenes se habilitan a las 10:30. Mientras tanto podés revisar el PCF de hoy." | Ver PCF / Panel |
| Después de las 18:00 | "La ventana de hoy cerró a las 18:00. Podés cargar órdenes el próximo día hábil (jue 15/10) desde las 10:30." | Mis órdenes / Panel |
| Día no hábil | "Hoy no es día hábil. La próxima jornada es el lunes 19/10." | Panel |
| La ventana cierra mientras completa el formulario | 15 min antes: banner con cuenta regresiva. Al llegar a las 18:00 con el formulario abierto: alerta "Cerró la ventana. La orden no se registró." y el formulario queda en lectura | Mis órdenes |
| Ningún ETF con PCF válido hoy | "Ninguno de tus ETFs tiene PCF válido hoy, la operatoria está suspendida." | Ver PCF / Panel |
| Ya existe orden de creación del día para ese ETF (S3) | Al elegir el ETF: `InlineAlert` "Ya tenés una orden de creación de ARGTR para hoy (#C-0012, 3 UMC)." + [Modificarla] [Ver orden]. Se bloquea "Revisar orden" para ese ETF | Modificar la existente |
| Cantidad inválida | Mensaje inline del catálogo | Corrige |
| El PCF cambia entre que abrió el formulario y registra | Al registrar: el diálogo muestra "El PCF de ARGTR se actualizó (versión 2). Revisá el nuevo resumen." con el resumen recalculado; requiere confirmar de nuevo | Revisar y registrar |
| El PCF pasa a rechazado durante la carga | "El PCF de ARGTR ya no es válido. La operatoria quedó suspendida y la orden no se registró." | Panel |
| Le revocaron la autorización durante la carga | Error 403 en el diálogo: "Ya no estás autorizado como AP en ARGTR." | Panel |
| Error de red / 5xx al registrar | Error dentro del diálogo, nada se pierde: "No pudimos registrar la orden. No se guardó nada." + Reintentar. El reintento es seguro (`TODO-BACKEND`: clave de idempotencia para no duplicar) | Reintentar |
| Abandona con datos cargados (navega, cierra pestaña) | "Tenés una orden sin registrar. Si salís, se pierde." [Seguir editando] [Salir] (bloqueo de React Router + `beforeunload`) | Elige |
| Intenta modificar/cancelar después de las 18:00 | Acciones deshabilitadas con motivo: "La orden es vinculante desde las 18:00 y ya no se puede modificar." Por URL a `/editar` → redirige al detalle con ese aviso | Ver detalle |

## Diseño de pantalla — qué se le ofrece al usuario

```
Panel › Órdenes › Nueva orden de creación
Nueva orden de creación
Ventana abierta hasta las 18:00 · faltan 6 h 40 min

┌ Datos de la orden ─────────────────────────┐  ┌ Resumen estimado ──────────────────┐
│ ETF                                        │  │ 3 UMC = 30.000 unidades            │
│ [ARGTR — Argentina Total Return ▾]         │  │ Valor de canasta  38.497.710,00    │
│                                            │  │ Cash component       37.290,00     │
│ PCF de referencia                          │  │   a cargo del AP (estimado)        │
│ 14/10/2026 · versión 1 · 08:42 ✓ Válido    │  │ ─────────────────────────────────  │
│ 1 UMC = 10.000 unidades  [Ver composición] │  │ Canasta a integrar (12)        ▾   │
│                                            │  │ GGAL   3.600   ✓ sustituible       │
│ Cantidad de UMC                            │  │ YPFD   2.400   ✕ no sustituible    │
│ [ − ] [   3   ] [ + ]                      │  │ …                                  │
│ = 30.000 unidades de ARGTR                 │  │ El definitivo se calcula con los   │
│                                            │  │ precios de cierre de T0.           │
└────────────────────────────────────────────┘  └────────────────────────────────────┘
                                                   [Cancelar]  [Revisar orden]
```
- Dos columnas: datos a la izquierda, consecuencias a la derecha. El AP ve el impacto de la cantidad mientras la escribe.
- "Cancelar" (sale sin guardar, con confirmación si hay cambios) y "Revisar orden" siempre visibles al pie; en mobile, barra fija inferior.
- Mobile: una columna; el resumen pasa debajo de la cantidad, colapsado con el total visible.

## Componentes
`PageHeader`, `TimeWindowBanner`, `EtfSelector`, `PcfReferenceCard`, `NumberStepper`, `OrderEstimatePanel`, `DataTable` compacta, `SidePanel` (composición), `ConfirmDialog`, `InlineAlert`, `DisabledReason`, `SuccessScreen` con `NextSteps`, `UnsavedChangesGuard`.

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getEtfsEnAlcance('ordenes.cargar')` | ETFs donde el AP está activo, con estado del PCF | — |
| `getPcfDelDia(etfId, fecha)` | `mocks/pcf.js` | — |
| `getOrdenDelDia(etfId, 'CREACION')` | Busca en `mocks/orders.js` (S3) | Consulta de orden existente del AP para ETF + tipo + fecha |
| `estimarOrden(etfId, umc)` | Cálculo en `domain/orderRules.js` con datos del PCF mock | A definir si el estimado lo calcula el backend |
| `registrarOrden({ tipo, etfId, umc, pcfId })` | Valida (ventana, UMC, PCF vigente, alcance, duplicado) y agrega a `mocks/orders.js` | Alta + validación HU-2.2 en backend, idempotencia |
| `modificarOrden(id, { umc })` / `cancelarOrden(id)` | Valida vinculación con `clock` | Sujeto a S2 |

Las validaciones viven en `domain/orderRules.js` (funciones puras: `isWithinWindow`, `isBinding`, `validateUmc`) y las usan tanto el formulario como el mock. Al integrar, el front sigue validando para dar feedback inmediato, pero la decisión es del backend.

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Sección de órdenes, botón "Nueva orden", formulario con ETF, cantidad de UMC y referencia al PCF (HU-2.1) | Pantalla de alta | Sí |
| Acciones registrar y volver/cancelar, mensaje de resultado | Botones al pie + pantalla de confirmación | Sí |
| Queda "Registrada" asociada al ETF y al PCF vigente | Confirmación y detalle muestran ambos | Sí |
| Rechazo fuera de ventana con motivo | Estado de ventana antes del formulario + validación al registrar | Sí |
| Rechazo si no es múltiplo de UMC (HU-2.2) | Carga en UMC enteras + mensaje del catálogo | Sí |
| Rechazo si el PCF no es el vigente | PCF fijado automáticamente + aviso si cambia | Sí |
| Impedir registrar si no es AP del ETF | Selector por alcance + 403 manejado | Sí |
| Bloqueo de edición/baja al ser vinculante e informar (HU-2.5) | Acciones deshabilitadas con motivo, guard en `/editar` | Sí |
| Cash component estimado para anticipar el fondeo | Panel de resumen + revisión | Sí |
| Neto del día, sin solicitudes parciales sueltas (CU-02) | Una orden por ETF y día, se modifica | Sí, con supuesto S3 |

## Puntos abiertos
- 17:30 vs 18:00 (S1). Cancelación y modificación antes de la vinculación (S2).
- Si "neto del día" implica netear creación contra destrucción (S3).
- Si el cash component estimado lo calcula el backend y con qué precios.
- Unidad de carga preferida por negocio: UMC o unidades.
