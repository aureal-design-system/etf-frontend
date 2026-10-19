# Reglas de negocio — Órdenes de creación y destrucción

Reglas que gobiernan la carga, modificación y baja de órdenes del AP. Cada una dice **qué** se exige, **de dónde sale** (confirmación de negocio o supuesto), **quién la hace cumplir** (backend y front) y **qué ve el usuario**.

> El backend es la autoridad: el front avisa y bloquea para que el AP no llegue al error, pero cada regla también la valida la API (y responde con un `code` estable). Las constantes viven en `src/domain/jornada/reglas.ts`; los textos, en las pantallas que se indican.

| # | Regla | Estado |
| --- | --- | --- |
| RN-01 | Una orden de creación y una de destrucción por AP + ETF + día | **Confirmada** 19/10/2026 |
| RN-02 | Ventana de carga de 10:30 a 18:00 de T0; vinculante desde las 18:00 | **Confirmada** 16/10/2026 (S1) |
| RN-03 | Modificar o dar de baja sólo antes de las 18:00 de T0 | Supuesto S2 |
| RN-04 | Cantidad: entero de UMC, de 1 a 9.999 | HU-2.2 |
| RN-05 | Sin PCF válido del día, no se cargan órdenes de ese ETF | Supuesto S6 |
| RN-06 | Cash in lieu: sólo en creación, sobre sustituibles, con los nominales que declara el AP por título | **Confirmada** 16/10/2026 · nominales por título 19/10/2026 |
| RN-07 | En día no hábil no se cargan órdenes | Supuesto S9 |

---

## RN-01 — Unicidad: una orden de cada tipo por ETF y por día

**Regla.** Un AP puede tener, por cada ETF y por cada día operativo (T0), **una orden de creación y una orden de destrucción**. No puede cargar una segunda del mismo tipo para el mismo ETF ese día: si necesita otra cantidad, **modifica** la que ya tiene.

| Pregunta | Respuesta (negocio, 19/10/2026) |
| --- | --- |
| ¿El límite es por ETF o por día en total? | **Por ETF.** Un AP que opera ARGBL y ARGTR puede tener, el mismo día, una creación y una destrucción de cada uno. |
| ¿Creación y destrucción se bloquean entre sí? | **No.** Cada tipo tiene su propio cupo: tener la creación de hoy no impide cargar la destrucción, y al revés. |
| ¿Una orden dada de baja ocupa el cupo? | **No.** Si el AP la da de baja antes de las 18:00, puede cargar otra del mismo tipo ese día. |

Sigue abierto (no cambia la regla de carga): si la creación y la destrucción del mismo ETF y día **se netean** en la liquidación (F04 y F05, «Puntos abiertos»).

**Clave de unicidad:** AP (entidad) + ETF + tipo de orden + fecha T0, sobre órdenes **no dadas de baja**.

### Quién la hace cumplir

| Capa | Cómo |
| --- | --- |
| Backend | `POST /api/orders` con una orden activa del mismo AP + ETF + tipo + T0 → **409 `ETF_DUPLICATE`**: «Ya tenés una orden de creación de ARGBL para hoy. Modificala en lugar de cargar otra.» (ver [contratos-api/ordenes.md](./contratos-api/ordenes.md)). Hoy lo responde la API mock (`mocks/handlers/orders.ts`, `registrarOrden`). |
| Front — consulta | `GET /api/orders/del-dia?etf=&tipo=` por **los dos tipos** al abrir «Nueva orden» o cambiar de ETF (`useOrdenDelDia`). |
| Front — bloqueo | Ver la tabla siguiente. |

### Qué ve el AP

| Situación | «Nueva orden» |
| --- | --- |
| Siempre | Debajo de «Tipo de orden», la regla a la vista: «Una sola orden de cada tipo por ETF y por día: una de creación y una de destrucción.» También en el «i» del título de la tabla de Órdenes. |
| Ya cargó la de **un** tipo para ese ETF | Esa opción del selector «Creación \| Destrucción» queda **deshabilitada** y se elige sola la otra. La línea de la regla suma «Hoy ya cargaste la de creación de ARGBL (#CR-0106).» |
| Ya cargó **la de creación y la de destrucción** para ese ETF | Alert de advertencia «Ya cargaste tu orden de creación y tu orden de destrucción de hoy para ARGBL.» con los dos números de orden; el selector, la cantidad y los títulos quedan deshabilitados y «Registrar orden» también. Puede elegir otro ETF. |
| Llega igual al backend (otra pestaña, carrera) | El 409 se muestra en el Alert de error del modal con el `message` del backend; la orden no se registra. |

Desde «Órdenes», el aviso de orden existente ofrece «Modificar orden», que abre esa orden en el modal de modificación (en lugar de ir a una página de detalle).

**Dónde está en el código:** `NuevaOrdenModal.tsx` (selector, aviso y bloqueo, función `reglaUnicidad`), `avisosOrdenes.ts` (texto del «i»), `REGLAS.UNA_ORDEN_POR_DIA`. El selector usa la prop `disabledOptions` del `TextSwitch` del kit.

---

## RN-02 — Ventana de carga

Las órdenes se cargan de **10:30 a 18:00 de T0**; a las 18:00 quedan **vinculantes**. Fuera de la ventana «Nueva orden» está deshabilitado y el «i» de la tabla dice cuándo abre o que ya cerró. Entre las 17:45 y las 18:00 aparece un Alert con cuenta regresiva. Backend: **422 `ETF_OUT_OF_WINDOW`**. Constantes: `VENTANA_APERTURA`, `VENTANA_CIERRE`, `AVISO_CIERRE_MIN`.

## RN-03 — Modificar y dar de baja

Mientras la orden está **Registrada** y antes de las 18:00 de T0, el AP puede modificar la cantidad (y, en creación, los títulos en efectivo) o darla de baja. Las dos acciones piden confirmación y muestran el resultado en un Toast. Después de las 18:00, «Modificar» y «Dar de baja» quedan deshabilitadas en el menú de la fila. Backend: **409 `ETF_ORDER_BINDING`**. Supuesto S2 (flags `ALLOW_EDIT_BEFORE_BINDING`, `ALLOW_CANCEL_BEFORE_BINDING`).

## RN-04 — Cantidad

Número **entero de UMC, mayor a cero y hasta 9.999**. Las unidades del ETF son UMC × unidades por UMC del PCF. Front: `validateUmc` al confirmar. Backend: **422 `ETF_INVALID_UMC`**.

## RN-05 — PCF válido

Sin PCF **válido** del día para el ETF no se cargan órdenes de ese ETF («Registrar orden» deshabilitado, con el motivo). La orden se registra contra el PCF con el que se estimó: si cambió mientras se cargaba, **409 `ETF_PCF_CHANGED`**. Backend: **422 `ETF_PCF_INVALID`**. Supuesto S6.

## RN-06 — Cash in lieu: títulos y nominales a integrar en efectivo

**Regla.** En una orden de **creación**, el AP puede integrar en efectivo (en lugar de entregar la especie) parte de la canasta, sólo sobre especies **sustituibles** del PCF de T0. Para cada título que elige, **declara cuántos nominales** integra en efectivo. En **destrucción** no aplica: la canasta se entrega completa en especie. Confirmado por negocio el 16/10/2026; la carga de nominales por título, pedida el 19/10/2026.

| | |
| --- | --- |
| Qué elige el AP | Los títulos (sólo sustituibles del PCF de T0), en «Títulos a integrar en efectivo». Es opcional. |
| Qué declara por título | Los **nominales** que integra en efectivo, en un campo numérico por título («Nominales a integrar en efectivo»). |
| Validación de cada campo | Obligatorio si el título está elegido · número **entero** · **mayor a cero** · como máximo **los nominales de la orden** para ese título. |
| Nominales de la orden (tope) | Nominal por UMC de la especie en el PCF × cantidad de UMC de la orden. Si cambia la cantidad, cambia el tope (y un valor que lo supere pasa a error). |
| Monto por título | Nominales declarados × precio de cierre de T0 × (1 + margen del PCF). Ej.: 14.400 nominales de GGAL × $ 8.312,50 × 1,05 = $ 125.685.000. |
| Cash estimado a integrar | Cash component por UMC × UMC **+** la suma de los montos de cada título. Se recalcula mientras el AP escribe. |
| Quitar un título | Lo saca de la orden y descarta sus nominales. |

### Quién la hace cumplir

| Capa | Cómo |
| --- | --- |
| Backend | `POST /api/orders` y `PATCH /api/orders/{id}` reciben `cashInLieu: { ticker: nominales }` y validan sustituible, entero y tope → **422 `ETF_CASH_IN_LIEU`**. El monto definitivo lo calcula el backend con el cierre de T0. |
| Front | `validarNominalesPorTitulo` (obligatorio, entero, > 0, tope) y `declaradoDesdeNominales` (lo que se manda) en `domain/orders/orderRules.ts`; `estimarCashConCashInLieu` para el estimado. |

### Qué ve el AP

En «Nueva orden» (creación) y en «Modificar orden», debajo de la cantidad, la sección **«Títulos a integrar en efectivo · opcional»** (Figma 07i, `2220:26909` / `2220:27125`):

- Un buscador «Buscar título» (por ticker o especie).
- Una tabla con **todos los títulos sustituibles** del PCF de T0: casilla · «Título» (ticker · especie) · «Cantidad nominal».
- Mientras el título no está marcado, su campo está deshabilitado y muestra el tope como texto de ayuda («Hasta 7.200»). Al marcarlo, el campo se habilita para cargar los nominales; al desmarcarlo, se borran.
- Debajo de la tabla, **«Cash estimado a integrar»** («Cash component + cash in lieu»), que se recalcula mientras se escribe.
- Un valor mal escrito se marca enseguida en su fila; un campo marcado y vacío, al intentar registrar o modificar. Al modificar, la tabla arranca con los títulos y nominales que la orden ya tenía declarados.
- En **destrucción** la sección no aparece: el cash estimado es sólo el cash component («Cash estimado a recibir» si es a favor del AP).

**Dónde está en el código:** `TitulosEnEfectivo.tsx` (buscador y tabla: Table del kit sin su Panel, Checkbox e Input del kit), `NuevaOrdenModal.tsx` y `OrdenModal.tsx` (los usan).

## RN-07 — Días hábiles

En un día no hábil no se cargan órdenes; el «i» indica cuándo abre la próxima ventana. Hoy lunes a viernes; los feriados vendrán del calendario del backend. Supuesto S9.
