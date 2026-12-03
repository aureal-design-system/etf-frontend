# Contrato de API — PCF del día (AP)

Lo que la pantalla **PCF del día** (`/pcf/:etfId`, rol AP) y su modal **Nueva orden** le piden al backend. Hoy lo responde la API mock (MSW, `src/mocks/handlers/`) con **exactamente** este contrato: para integrar, el backend real tiene que responder lo mismo y alcanza con apagar los mocks.

- Tipos y traducción DTO → modelo: [`src/features/pcf/repositories/contrato.ts`](../../src/features/pcf/repositories/contrato.ts). Si el backend difiere en algo menor (decimales como texto, campos opcionales ausentes), se ajusta ahí y no en la pantalla.
- Repositorios: `HttpPcfRepository`, `HttpInstrumentsRepository`, `HttpOrdersRepository`, `HttpAuthRepository`.

## Cómo conectar el backend real

```bash
# .env.local
VITE_USE_MOCKS=false        # MSW no arranca y src/mocks/ no entra al bundle
VITE_AUTH_MODE=okta         # o mock, mientras exista POST /api/auth/login
```

Vite redirige `/api` a `http://localhost:8080` (`vite.config.ts`). En producción, el mismo prefijo `/api` detrás del gateway.

## Convenciones

| Tema | Regla |
|---|---|
| Prefijo | `/api` |
| Autenticación | `Authorization: Bearer <token>` en todos los pedidos (salvo login) |
| Rol activo | `X-Etf-Rol: AP \| EMISOR \| CAJA`. El backend filtra por alcance con usuario + ETF + rol (doc 01) |
| Fechas | `YYYY-MM-DD` · fecha y hora local `YYYY-MM-DDTHH:mm` (hora operativa de Buenos Aires) |
| Números | `number` JSON con punto decimal. Se aceptan decimales en texto (`"8312.50"`, `"8312,50"`), **sin** separador de miles |
| Errores | Cuerpo `{ message, status, code, detalle? }` con el status HTTP correspondiente (ver abajo) |

## Endpoints

### 1. `GET /api/time` — hora operativa

Los avisos por franja horaria (ventana 10:30–18:00, aviso de cierre 17:45, publicación del PCF antes de las 10:00) se calculan contra **esta** hora, no contra el reloj del navegador. Sin el endpoint, el front usa la hora del navegador.

```json
{ "ahora": 1791986703746 }
```

`ahora`: epoch en milisegundos.

### 2. `GET /api/auth/me` — usuario y pares ETF–rol

```json
{
  "user": { "id": "u-ap-santander", "username": "ap.santander", "displayName": "Martín Gómez", "email": "mgomez@santander.demo", "entityId": "santander", "entityName": "Santander Valores" },
  "assignments": [
    { "etfId": "ARGBL", "role": "AP", "status": "ACTIVA" },
    { "etfId": "ARGTR", "role": "AP", "status": "ACTIVA" }
  ]
}
```

`status`: `ACTIVA | PENDIENTE_CAJA`. El Emisor de un ETF **no** puede figurar como AP del mismo ETF.

### 3. `GET /api/instruments?scope=pcf.ver` — ETFs del alcance (selector «ETF activo»)

Lista de ETFs sobre los que el usuario puede hacer la acción `scope`, con el estado de su PCF de hoy.

```json
[
  {
    "id": "ARGBL", "nombre": "Argentina Blue Chip ETF", "emisorId": "quinto", "emisor": "Quinto Asset Management S.A.G.F.C.I.",
    "unidadesPorUmc": 5000, "moneda": "ARS", "depositaria": "Banco de Valores (depositaria)",
    "pcfHoy": { "estado": "VALIDO", "recibidoAt": "2026-10-14T08:35", "version": 1, "distribucion": "DISTRIBUIDO", "valuacion": { "...": "igual que en el endpoint 4" } }
  }
]
```

### 4. `GET /api/pcf/{ticker}` — PCF del día

La pantalla se refresca sola cada 30 s con este endpoint: cuando el Emisor publica, el PCF aparece sin recargar.

```json
{
  "etf": { "id": "ARGBL", "nombre": "Argentina Blue Chip ETF", "emisorId": "quinto", "emisor": "Quinto Asset Management S.A.G.F.C.I.", "unidadesPorUmc": 5000, "moneda": "ARS", "depositaria": "Banco de Valores (depositaria)" },
  "fecha": "2026-10-14",
  "habil": true,
  "estado": "VALIDO",
  "pcf": {
    "id": "PCF-ARGBL-20261014-1", "etfId": "ARGBL", "fecha": "2026-10-14", "version": 1, "recibidoAt": "2026-10-14T08:35",
    "estado": "VALIDO", "motivoRechazo": null, "especiesAfectadas": [], "distribucion": "DISTRIBUIDO", "detalleDistribucion": null,
    "cashComponentPorUmc": 128450.75, "origen": "API del Emisor",
    "totalCuotapartes": 1250000, "fechaLiquidacion": "2026-10-15", "aforo": 10, "etapa": "INICIO_JORNADA",
    "composicion": [
      { "ticker": "GGAL", "isin": "ARP495251018", "descripcion": "Grupo Financiero Galicia", "codigoCV": "02510", "nominalPorUmc": 7200, "precioCierre": 8312.5, "integrableCash": true, "margen": 5, "fechaVigencia": "2026-10-14", "faltantes": [] }
    ]
  },
  "valuacion": {
    "filas": [
      { "ticker": "GGAL", "isin": "ARP495251018", "descripcion": "Grupo Financiero Galicia", "codigoCV": "02510", "nominalPorUmc": 7200, "precioCierre": 8312.5, "integrableCash": true, "margen": 5, "fechaVigencia": "2026-10-14", "faltantes": [], "valor": 59850000, "pct": 24.667137890743334, "valorCash": 62842500 }
    ],
    "valorCanasta": 242630500, "cashComponentPorUmc": 128450.75, "navUmc": 242758950.75, "navUnidad": 48551.79,
    "unidadesPorUmc": 5000, "especies": 6, "sustituibles": 4, "noSustituibles": 2
  },
  "versionesDelDia": [],
  "ultimoValido": null
}
```

**Lo calcula el backend** (el front sólo formatea):

| Campo | Cálculo |
|---|---|
| `valuacion.filas[].valor` | nominal por UMC × precio de cierre T0 |
| `valuacion.filas[].pct` | valor / valor de la canasta × 100 |
| `valuacion.filas[].valorCash` | valor × (1 + margen / 100), sólo en las integrables |
| `valuacion.valorCanasta` | Σ valor |
| `valuacion.navUmc` | valor de la canasta + cash component por UMC |
| `valuacion.navUnidad` | NAV por UMC / unidades por UMC |
| `estado` | `VALIDO` (última versión válida del día) · `RECHAZADO` · `SIN_PCF`. **Al AP un rechazo le llega como `SIN_PCF`**, con `pcf: null` y `versionesDelDia: []` (HU-1.3: sin detalle técnico) |
| `valuacion` | `null` si no hay PCF válido |
| `habil` | `false` en días no hábiles (feriados del calendario operativo) |

**Campos de la V2 del AP** (Analista Funcional, Figma «Versión 2 · PCF del día (AP)»). ⚠️ Nombres y forma **a confirmar con backend**; son opcionales en el DTO y, si no llegan, la pantalla muestra «—»:

| Campo | Tipo | Se muestra como |
|---|---|---|
| `pcf.totalCuotapartes` | número | «Total cuotapartes en circulación» · `1.250.000` |
| `pcf.fechaLiquidacion` | ISO `YYYY-MM-DD` | «Fecha de liquidación» · `15/10/2026` |
| `pcf.aforo` | número (%) | «Aforo» · `10 %` |
| `pcf.etapa` | `INICIO_JORNADA` · `FIN_JORNADA` | «Etapa» · «Inicio jornada» / «Fin jornada» |
| `pcf.composicion[].isin` | texto (12) | columna «ISIN» |

La «Versión» de la valuación es `pcf.version`. El AP ya no ve «NAV / unidad» ni «Cash in lieu» (el backend puede seguir mandando `navUnidad`: lo usan Emisor y Caja). El historial del AP (`GET /api/pcf/{ticker}/history`, Figma «Versión 2 · Historial de PCF (AP)») tampoco muestra «NAV / unidad» y suma la columna y el filtro «Etapa», con el mismo `pcf.etapa` de cada PCF: el de hoy `INICIO_JORNADA`, los de días anteriores `FIN_JORNADA`.

Estados que la pantalla muestra a partir de esto: ver «Avisos del PCF según la hora» en el [README](../../README.md).

### 5. `GET /api/orders/del-dia?etf={ticker}&tipo={CREACION|DESTRUCCION}` — orden del día (modal)

Regla S3 (una orden por AP + ETF + tipo + día). Responde la orden existente o `null`.

```json
null
```

### 6. `POST /api/orders` — registrar la orden (modal)

```json
{
  "tipo": "CREACION",
  "etfId": "ARGBL",
  "umc": 2,
  "pcfId": "PCF-ARGBL-20261014-1",
  "cashInLieu": { "GGAL": 7200 }
}
```

- `pcfId`: el PCF con el que el AP estimó la orden. Si cambió, responder **409 `ETF_PCF_CHANGED`** con `detalle: { pcfId, version }` del nuevo.
- `cashInLieu` (sólo creación, opcional): **nominales** por especie sustituible que el AP integra en cash. El backend valida (entero, especie sustituible, ≤ nominal por UMC × UMC) y **calcula el monto** (nominales × cierre T0 × (1 + margen)).
- Responde la orden creada (misma forma que `GET /api/orders/{id}`), con `id` (`C-0015`).

## Errores

Cuerpo común: `{ "message": "…", "status": "ERROR", "code": "ETF_…", "detalle": … }`. El `message` se muestra tal cual en los avisos de error de negocio.

| HTTP | `code` | Cuándo | Qué muestra el front |
|---|---|---|---|
| 401 | `ETF_UNAUTHORIZED` | Token vencido o inválido | Modal «Tu sesión venció.» y vuelve al login conservando la ruta |
| 403 | `ETF_FORBIDDEN` | ETF fuera del alcance del rol | «Acceso denegado» |
| 404 | `ETF_NOT_FOUND` | Ticker inexistente | `{"message": "No encontramos el ETF ARGTRX.", "code": "ETF_NOT_FOUND"}` |
| 409 | `ETF_PCF_CHANGED` | El PCF cambió mientras se cargaba la orden | Alert en el modal; se recalcula con el nuevo |
| 409 | `ETF_DUPLICATE` | Ya hay una orden de ese tipo hoy | Alert en el modal |
| 422 | `ETF_OUT_OF_WINDOW` | Fuera de 10:30–18:00 | Alert en el modal |
| 422 | `ETF_PCF_INVALID` | Sin PCF válido hoy | Alert en el modal |
| 422 | `ETF_INVALID_UMC` | UMC no entero / ≤ 0 / > 9.999 | Alert en el modal |
| 422 | `ETF_CASH_IN_LIEU` | Cash in lieu inválido | Alert en el modal |
| 503 | `ETF_UNAVAILABLE` | Servicio caído | ErrorState con «Reintentar» |

## Tabla de composición: filtros y orden

Los filtros (uno por columna, Chips + Drawer), la búsqueda, el orden y la paginación se resuelven **en el front** sobre `valuacion.filas`: una canasta tiene decenas de especies, no miles. Si alguna vez hiciera falta paginar en el servidor, la Table del kit tiene `mode="server"` (docs/Table.md §2.3) y los mismos filtros pasan a ser parámetros del endpoint.

## Pendientes del backend

- `GET /api/time` y los horarios (ventana, aviso de cierre, límite de publicación) servidos por configuración, para que front y validación del servidor usen la misma fuente (hoy viven en `domain/jornada/reglas.ts`).
- Calendario de días hábiles (hoy `domain/jornada/feriados.ts`).
- Clave de idempotencia en `POST /api/orders`.
- Campos de la V2 del AP: `totalCuotapartes`, `fechaLiquidacion`, `aforo`, `etapa` (cabecera del PCF) e `isin` (por especie). Ver §4.
