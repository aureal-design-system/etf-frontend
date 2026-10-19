# Contrato de API — Órdenes (AP)

Lo que la pantalla **Órdenes** (`/ordenes`, rol AP), el **detalle** (`/ordenes/:id`), el modal **Nueva orden** y el modal **Orden** (ver, modificar o dar de baja desde el ícono de la tabla) le piden al backend. Hoy lo responde la API mock (MSW, `src/mocks/handlers/orders.ts`) con **este** contrato y con las órdenes del maquetado como datos fijos: para integrar, el backend real tiene que responder lo mismo y se apagan los mocks (`VITE_USE_MOCKS=false`).

Convenciones generales (prefijo `/api`, `Authorization`, `X-Etf-Rol`, fechas, números, cuerpo de error): ver [pcf-del-dia.md](./pcf-del-dia.md#convenciones).

## Dónde está cada pieza en el front

| Capa | Archivo | Qué hace |
|---|---|---|
| Endpoints, DTO y mapper | [`features/orders/repositories/contrato.ts`](../../src/features/orders/repositories/contrato.ts) | `ENDPOINTS_ORDENES`, `OrdenDto`, `NuevaOrdenDto`, `ModificarOrdenDto`, `aOrden`, `aNuevaOrdenDto`, `aModificarOrdenDto` |
| Repositorio (interfaz) | `features/orders/repositories/OrdersRepository.ts` | Lo que la app necesita, sin HTTP |
| Repositorio HTTP | `features/orders/repositories/HttpOrdersRepository.ts` | Llama a los endpoints y traduce DTO → modelo |
| Hooks (TanStack Query) | `features/orders/hooks/useOrdenes.ts` | `useOrdenes`, `useOrden`, `useOrdenDelDia`, `useRegistrarOrden`… |
| Pantalla | `features/orders/components/OrdenesAp.tsx` + `tablaOrdenesAp.tsx` | Sólo consume hooks; columnas y filtros en un archivo aparte |
| Modal «Orden» | `features/orders/components/OrdenModal.tsx` + `mensajesOrden.ts` | Ver / modificar / dar de baja con confirmación y Toast; textos en un archivo aparte |
| Reglas | `domain/orders/orderRules.ts` | `edicionDeOrden` (columna «Edición»), `validateUmc`, cash in lieu |
| Avisos por hora | `features/orders/avisosOrdenes.ts` | Mensaje de la ventana de carga según la hora operativa |

**Para conectar el backend no hay que tocar ni la pantalla ni los hooks**: si el backend difiere del contrato, se ajusta el mapper de `contrato.ts`.

## Endpoints

### 1. `GET /api/orders` — órdenes del alcance

El backend filtra por alcance: **al AP sólo sus órdenes** (Emisor: las de sus ETFs; Caja: todas). Query opcional: `fecha` (`YYYY-MM-DD`, incluye las abiertas de días anteriores) y `tipo` (`CREACION | DESTRUCCION`). La pantalla del AP pide sin filtros y filtra en el front (ETF, estado, fecha, tipo): son decenas de órdenes por AP, no miles. Se refresca cada 30 s.

```json
[
  {
    "id": "CR-0106",
    "tipo": "CREACION",
    "etfId": "ARGBL",
    "apId": "santander",
    "apNombre": "Santander Valores",
    "umc": 2,
    "fechaT0": "2026-10-14",
    "registradaAt": "2026-10-14T10:42",
    "registradaPor": "Martín Gómez",
    "pcfId": "PCF-ARGBL-20261014-1",
    "etf": { "id": "ARGBL", "nombre": "Argentina Blue Chip ETF", "emisorId": "quinto", "unidadesPorUmc": 5000, "moneda": "ARS", "depositaria": "Banco de Valores (depositaria)" },
    "derivada": {
      "estado": "REGISTRADA",
      "t1": "2026-10-15",
      "unidades": 10000,
      "cash": { "monto": 256901.5, "aCargoDelAp": true, "texto": "a cargo del AP" },
      "cashTotal": 256901.5,
      "especies": 6,
      "vinculanteAt": "2026-10-14T18:00",
      "situacion": "Registrada. A las 18:00 pasa a vinculante. …",
      "requiereAccionDe": [],
      "instrucciones": [ "… ver detalle …" ],
      "historial": [ { "estado": "REGISTRADA", "at": "2026-10-14T10:42", "origen": "Usuario", "detalle": "Registrada por Martín Gómez (2 UMC)." } ]
    }
  }
]
```

| Campo | Lo usa | Nota |
|---|---|---|
| `id` | Nº de orden | `CR-NNNN` creación · `RD-NNNN` destrucción, una sola numeración |
| `umc`, `derivada.unidades` | UMC · Unidades ETF | unidades = UMC × unidades por UMC del ETF |
| `fechaT0`, `etfId` | PCF de referencia | se muestra `PCF-{fechaT0}-{etfId}`; `pcfId` es el id real |
| `registradaAt` | Registrada | `14/10/2026 · 10:42`; orden por defecto: la más reciente primero |
| `derivada.estado` | Estado | catálogo de `domain/orders/estados.ts` (Registrada, Vinculante, Canasta matcheada, Pendiente de fondeo, Diferida, Liquidada, Cerrada…) |
| `fechaT0` + estado | Edición | «Editable hasta 18:00» si es `REGISTRADA` y no pasaron las 18:00 de T0; si no, «Vinculante». Lo calcula el front con la hora del servidor (`GET /api/time`) |

**Lo calcula el backend**: `derivada` completa (estado, instrucciones de liquidación, historial, situación, cash). La orden avanza sola con el ciclo de liquidación de T1.

### 2. `GET /api/orders/{id}` — detalle

La misma forma que un elemento del listado, con `derivada.instrucciones` y `derivada.historial` completos. Fuera del alcance: **403** (sin revelar si existe). Inexistente: **404**.

### 3. `GET /api/orders/del-dia?etf={ticker}&tipo={CREACION|DESTRUCCION}` — regla S3

La orden del AP para ese ETF, tipo y día, o `null`. El modal la usa para avisar «Ya tenés una orden…» antes de registrar.

### 4. `POST /api/orders` — alta (modal «Nueva orden»)

```json
{ "tipo": "CREACION", "etfId": "BLZCD", "umc": 1, "pcfId": "PCF-BLZCD-20261014-1", "cashInLieu": { "AAPL": 40 } }
```

`cashInLieu`: nominales por ticker sustituible. En el modal el AP elige los **títulos** («Títulos a integrar en efectivo») y escribe, por cada uno, **cuántos nominales** integra en efectivo (entero, > 0, hasta los de la orden = nominal por UMC × UMC — RN-06 en [reglas-de-negocio.md](../reglas-de-negocio.md)); el monto lo calcula el backend. Con 2 UMC de ARGBL y 14.400 nominales de GGAL: `{ "GGAL": 14400 }` → cash estimado $ 125.941.901,50 (cash component $ 256.901,50 + GGAL 14.400 × 8.312,50 × 1,05). Con 7.200: `{ "GGAL": 7200 }`.

Responde la orden creada (forma del listado). Reglas que valida el backend: ventana 10:30–18:00, PCF válido y el mismo `pcfId`, UMC entero 1–9.999, una orden por ETF + tipo + día, cash in lieu sólo en creación y sobre sustituibles (≤ nominales de la orden).

### 5. `PATCH /api/orders/{id}` — modificar (modal «Modificar orden», botón «Modificar»)

```json
{ "umc": 3, "cashInLieu": { "GGAL": 21600 } }
```

- `umc`: la cantidad nueva (entero 1–9.999).
- `cashInLieu` (sólo creación): **reemplaza** el declarado completo, con la misma forma que el alta (los nominales que el AP escribió por cada título elegido). `{}` quita los títulos que tenía; si el campo no viene, el backend conserva el declarado (así lo manda el formulario de `/ordenes/:id/editar`, que sólo cambia la cantidad).

Responde la orden actualizada (forma del listado). Reglas: estado `REGISTRADA` y antes de las 18:00 de T0 (si no, **409 `ETF_ORDER_BINDING`**), PCF válido de T0, cash in lieu sobre sustituibles y ≤ nominales de la orden (**422 `ETF_CASH_IN_LIEU`**).

### 6. `POST /api/orders/{id}/cancel` — dar de baja (modal «Orden», «Dar de baja»)

Sin cuerpo. Responde la orden con `derivada.estado = "CANCELADA"` y `canceladaAt` / `canceladaPor`. Sólo antes de las 18:00 de T0; después, **409 `ETF_ORDER_BINDING`**. En la sección Órdenes el estado `CANCELADA` se muestra como «Dada de baja» (sólo es texto del front: el contrato no cambia).

Las dos acciones piden una segunda confirmación en el front; al confirmar, la modal se cierra y el resultado (éxito o error, con el `message` del backend) va en un Toast. Con `ETF_ORDER_BINDING` el Toast dice que la orden ya es vinculante.

## Tabla de órdenes: filtros, búsqueda y orden

Un filtro por columna (Chips arriba de la tabla + Drawer «Filtros»), el buscador y el orden se resuelven **en el front** sobre `GET /api/orders` (`filtrosOrdenesAp` en `tablaOrdenesAp.tsx`):

| Columna | Filtro |
|---|---|
| Nº de orden | contiene (texto) |
| Tipo | Creación / Destrucción (varios) |
| ETF | ticker (varios) |
| UMC · Unidades ETF | rango desde / hasta |
| PCF de referencia | contiene (texto) |
| Registrada | rango de fechas desde / hasta |
| Edición | «Editable hasta 18:00» / «Vinculante» |
| Estado | estados presentes en la lista (varios) |

Las opciones de ETF, Edición y Estado salen de las órdenes recibidas: no se ofrece un valor que no filtra nada. Si algún día el volumen lo pide, la Table del kit tiene `mode="server"` y estos filtros pasan a ser query params de `GET /api/orders`.

## Errores

| HTTP | `code` | Ejemplo de `message` |
|---|---|---|
| 409 | `ETF_DUPLICATE` | «Ya tenés una orden de creación de ARGBL para hoy. Modificala en lugar de cargar otra.» |
| 409 | `ETF_PCF_CHANGED` | «El PCF de ARGBL se actualizó mientras cargabas la orden. Revisá la nueva composición antes de registrar.» (`detalle: { pcfId, version }`) |
| 409 | `ETF_ORDER_BINDING` | «La orden ya es vinculante y no se puede modificar.» |
| 422 | `ETF_OUT_OF_WINDOW` | «Fuera de horario: las órdenes se cargan de 10:30 a 18:00.» |
| 422 | `ETF_PCF_INVALID` | «ARGBL no tiene PCF válido hoy. La operatoria está suspendida.» |
| 422 | `ETF_INVALID_UMC` | «La cantidad tiene que ser un número entero mayor a cero.» |
| 422 | `ETF_CASH_IN_LIEU` | «Máximo 14.400 nominales (los de la orden).» |
| 403 | `ETF_FORBIDDEN` | «Ya no estás autorizado como AP en ARGBL.» |
| 404 | `ETF_NOT_FOUND` | «No encontramos la orden #CR-9999.» |

El `message` se muestra tal cual: en el modal «Nueva orden» («No pudimos registrar la orden») y en el Toast de error del modal «Orden» («No pudimos modificar la orden #CR-0107.» + `message`).

## Datos de la demo (API mock)

Las órdenes de `ap.santander` en ARGBL son las del maquetado: CR-0106 y RD-0105 (hoy, editables), CR-0104 (Canasta matcheada), RD-0103 (Pendiente de fondeo), CR-0102 (Diferida), CR-0101 (Liquidada) y un historial cerrado, 20 órdenes en total. Las que en el diseño están a mitad del ciclo de T1 quedan **congeladas** en ese momento (`congeladaAl` en `mocks/data/orders.ts`), con historial e instrucciones coherentes. Como ARGBL ya tiene la creación y la destrucción del día, para probar un alta usá BLZCD (creación) o ARGTR (destrucción).
