# ETF Mercado Primario — `etf-frontend`

Plataforma de creación y destrucción de unidades de ETF (BYMA). SPA con las pantallas de los flujos **F00 a F09** de la documentación funcional ([`docs/`](./docs/README.md)), construida con los componentes del design system **AUREAL** e íconos **Material Symbols**.

Es una app **autocontenida**: trae el kit AUREAL adentro (`src/components/ui`, `src/styles`, `src/assets`), igual que `projects/pool-liquidez`.

| Pieza | Versión |
|---|---|
| React | **19.3.0** (SPA) |
| Vite | **7.1.5** — dev server en **5173**, proxy `/api` → `http://localhost:8080` |
| React Router | **7.9.3** (paquete `react-router`) — `createBrowserRouter`, rutas anidadas, guards, `useBlocker`, `ScrollRestoration` |
| pnpm | **9.15.0** (`packageManager` en `package.json`, lockfile `pnpm-lock.yaml`) |
| Node.js | 20.19+ o 22.12+ — lo pide Vite 7 (`engines`, `.nvmrc`) |
| `@okta/okta-auth-js` | 7 — instalado, **no integrado** (esqueleto en `src/auth/oktaAuthProvider.js`) |

Las versiones de React, Vite y React Router están fijadas exactas (sin `^`) para que todos instalen lo mismo.

```bash
corepack enable   # una vez: toma la versión de pnpm de `packageManager`
pnpm install
pnpm dev          # http://localhost:5173
pnpm build        # → dist/
pnpm preview
```

Sin corepack: `npx pnpm@9.15.0 install`. Sólo `esbuild` corre su script de instalación (`pnpm.onlyBuiltDependencies`).

Variables en `.env` (ver `.env.example` y [doc 02 §10](./docs/02-arquitectura-frontend.md)): `VITE_USE_MOCKS=true`, `VITE_AUTH_MODE=mock`, `VITE_FEATURE_PCF_UPLOAD=true`, `VITE_OKTA_*` vacías.

---

## Probarlo

**Usuarios de prueba** (contraseña de todos: `etf2026`; en el login, tocar una tarjeta completa los campos):

| Usuario | Qué permite probar |
|---|---|
| `emisor.galicia` | Emisor de ARGTR (PCF válido) y ARGBND (PCF rechazado: operatoria suspendida); gestión de APs; carga de PCF |
| `ap.santander` | AP en ARGTR y BLZCD: alta, modificación y cancelación de órdenes |
| `ap.macro` | Segundo AP de ARGTR: no ve las órdenes de Santander |
| `balanz.operador` | Multi-rol (Emisor de BLZCD · AP en ARGTR): selección y cambio de rol |
| `ap.allaria` | AP pendiente de Caja: estado vacío guiado. Si Caja lo aprueba, en la próxima carga ya opera |
| `caja.operador` | Lectura total y aprobación / rechazo de autorizaciones |

**Hora simulada.** Con mocks, la jornada arranca el **mié 14/10/2026 a las 11:05** y avanza en tiempo real. El botón flotante con el reloj, abajo a la derecha («Hora simulada»), lleva a cada fase: 09:00 pre-apertura · 11:00 ventana abierta · 17:50 por cerrar · 18:30 vinculante · **T1 19:00 ciclo de liquidación** · T1 21:00 post-ciclo · sábado (día no hábil). Ahí también: avanzar 15 min / 1 h, **reiniciar la simulación**, forzar un error de carga o de acción (para ver los estados de error) y vencer la sesión.

En el detalle de cada orden, el selector **Escenario** (rotulado «Simulación») define cómo termina al avanzar la hora: liquidación normal, falta de fondeo, faltante no sustituible, falla total o falla del Emisor.

**Entrada directa (mock).** `?usuario=emisor.galicia` entra con ese usuario de prueba sin pasar por el login (`?usuario=ninguno` abre sin sesión; `&rol=AP` elige el rol del multi-rol) y `?tema=dark|light` fija el tema. Los usa la documentación del design system, que embebe esta app en «Pantallas › ETF Mercado Primario» (la levanta sola en el puerto 5175 con su `npm run dev`). Se quitan de la URL al entrar.

Los datos de la demo (órdenes, autorizaciones, PCF cargados, notificaciones leídas) viven en `sessionStorage`: sobreviven al recargo y se reinician con «Reiniciar simulación» o en una pestaña nueva.

---

## Pantallas

| Flujo | Ruta | Pantalla | Componentes del kit |
|---|---|---|---|
| F00 | `/login` | Login temporal + usuarios de prueba | Header, Panel, Input (`inputProps` password), Checkbox, Button, Card S clickeable, Tag, Alert |
| F00 | `/seleccionar-rol` | Elegir rol (multi-rol) | Panel, Radiobutton, Checkbox, Button |
| F00 | `/acceso-denegado` · `*` | Acceso denegado · 404 | ErrorState (`no access`, `error 404`) |
| F01 | `/panel` | Panel por rol | Alert (alertas críticas), Panel M/S, Card S, Link, Button, ButtonDropdown, Table, EmptyState |
| F02 | `/pcf`, `/pcf/:etfId` | PCF del día | Table (búsqueda, orden), Panel, Alert, Tag, ButtonDropdown (ETF, Descargar) |
| F02 | `/pcf/:etfId/version/:pcfId` | Versión histórica (lectura) | Ídem + Alert «No es el vigente» |
| F02 | `/pcf/:etfId/historial` | Historial de PCF | Table (filtros fecha desde/hasta + estado, fila clickeable) |
| F02 | `/pcf/cargar` | Carga de PCF (Emisor, flag S5) | Radiobutton, Input, DragAndDrop, Archive, Table, Alert, Modal |
| F03 | `/gestion-aps` | Gestión de APs (Emisor) | Table, Drawer, Searchbar, Radiobutton, Tag, Modal |
| F03 | `/autorizaciones` | Autorizaciones (Caja) | Tabs, Table (filtros), Button, Modal, Input textArea |
| F04/F05 | `/ordenes/nueva/:tipo` | Nueva orden de creación / destrucción | Radiobutton, Input + CircularButton (−/+), Accordion, Drawer, Table, Alert, Modal, Panel |
| F04 | `/ordenes/:id/editar` | Modificar orden | Ídem, con antes / después |
| F06 | `/ordenes` | Órdenes (filtros en la URL) | Tabs, Table (Chips de filtro, fila clickeable), Tag |
| F06 | `/ordenes/:id` | Detalle con instrucciones e historial | Table, Panel, Alert, Tag, ButtonDropdown (simulación), Modal |
| F07 | `/liquidacion` | Monitor de liquidación T1 | DatePickerInput, Chip (contadores), TextSwitch, Table colapsable, Alert |
| F08 | `/cronograma` | Cronograma T0 → T1 + cuentas | Panel, Switch, Tag |
| F09 | `/notificaciones` + campana | Centro de notificaciones | NotificationModal (popover), Tabs, Table |

Chrome en todas las pantallas internas: **Header** (marca en texto, «Cambiar de rol» para multi-rol, campana, Profile Chip con el nombre y el rol activo, «Modo oscuro» y «Cerrar sesión») → **Sidebar** por rol (con contador de pendientes para Caja y, al pie, la jornada: fecha, hora y estado de la ventana) → **Footer** de 3 grupos. Funciona en modo claro y oscuro.

Cada pantalla trae en su cabecera la ficha de la skill `aureal-front-generate`: requerimiento textual, trazabilidad, supuestos con su origen, piezas sin componente y pendientes.

---

## Arquitectura

La de [doc 02](./docs/02-arquitectura-frontend.md), con estas precisiones:

```
src/
├── main.jsx · App.jsx · router.jsx      arranque, rutas y guards (errorElement dentro del shell)
├── config/      env · businessRules (S1–S9) · navigation (menú por rol)
├── auth/        AuthContext · authService · mock/okta providers · permissions (can / scopeEtfs) · guards
├── services/    etfApi (ÚNICA puerta de datos) · apiClient · clock (hora operativa) · errors (EtfError)
├── mocks/       users · entities · etfs · pcf · orders · authorizations · schedule
│                simulation (estado e instrucciones derivados de la hora y el escenario)
│                notifications (derivadas de los eventos) · store (estado mutable de la demo) · index (el «backend»)
├── domain/      orderRules · pcfRules · calendario · format (es-AR) · statusCatalog (doc 03)
├── components/  piezas de la app sobre el kit: Icon (Material Symbols), StatusBadge, PageHeader,
│                KeyValue, ConfirmDialog, DisabledReason, Stepper, NumberStepper, Toaster, useCarga
│   └── ui/      el design system AUREAL (copia del kit)
├── layouts/     AppShell · AuthLayout · Jornada · ClockControl · NotificacionesPopover · ErrorRuta
├── pages/       una carpeta por flujo (auth, panel, pcf, aps, ordenes, liquidacion, cronograma, notificaciones)
└── styles/      el kit (tokens, typography, style, components) + screens.css (sólo esta app)
```

- **Las páginas sólo hablan con `etfApi`.** El filtro por alcance (usuario–ETF–rol) se aplica dentro del mock, como lo hará el backend.
- **Ningún endpoint está inventado:** cada método de `etfApi` dice qué necesita la pantalla y lleva su `TODO-BACKEND`. Para ver todo lo que hay que reemplazar al integrar:
  ```bash
  grep -rn "MOCK:\|TODO-BACKEND:\|TODO-NEGOCIO\|TODO-OKTA" src/ --exclude-dir=ui
  ```
- **`clock.now()` es la única fuente de hora** para reglas de negocio.
- **Okta:** con `VITE_AUTH_MODE=mock`, la librería ni entra en el bundle (import dinámico). La sesión que produce el proveedor mock (`construirSesion`) es la forma que tiene que producir Okta.

---

## Agregados al kit AUREAL

Hechos en el design system (`src/components/ui` del repo) y copiados acá. Opcionales y retrocompatibles, documentados en `docs/Input.md`, `docs/Modal.md` y `docs/Notifications.md` del kit:

| Componente | Agregado | Por qué |
|---|---|---|
| `Input` | `inputProps` al control nativo; `aria-describedby` al feedback y `aria-invalid` en error | Contraseña, teclado numérico, `onBlur`/Enter; errores leídos por el lector de pantalla |
| `Modal` | `primaryLoading`, `primaryType` | «Registrar orden» con carga sin cerrar el diálogo; confirmaciones destructivas |
| `NotificationModal` | `onSelect(item)` | Tocar una notificación la marca leída y navega (F09) |
| `useOverlayEffects` | Pila de overlays | Con un Modal sobre un Drawer, Escape cerraba los dos |
| `Accordion` | `inert` por la propiedad del DOM | Con React 19 la cadena vacía (el truco de React 18) dejaba de aplicarse; ahora anda igual en las dos versiones |

---

## Decisiones respecto de la documentación funcional

| Doc | Decisión | Motivo |
|---|---|---|
| F03 «Combobox con opciones deshabilitadas y motivo» | Searchbar + Radiobutton por candidato, con el motivo debajo | El ComboBox del kit es multiselección con checkbox y no deshabilita opciones con motivo. **Pedido al kit.** |
| F00 «mostrar contraseña con `aria-pressed`» | Checkbox «Mostrar contraseña» | El Input del kit no tiene esa acción. **Pedido al kit.** |
| F00 «tarjetas seleccionables» (rol) | Radiobutton | El kit no tiene Card con selección de radio. |
| doc 02 §5 Mobile (< 768) | No implementado | Debajo de 1280 px no es alcance del kit (Quick Start §11.10). Las tablas usan la forma compacta propia de la Table del kit. ⚠️ Pendiente con diseño. |
| doc 02 §8 tooltip de glosario la primera vez | No implementado | ⚠️ Pendiente: definir con negocio el glosario (PCF, UMC, NAV, DVP…). |
| doc 02 «carpetas `base.css`, `utilities.css`» | `style.css` del kit + `screens.css` | Los tokens y la base son los del kit AUREAL. |

Los supuestos S1–S10 están centralizados en `src/config/businessRules.js` y los puntos abiertos, en [`docs/README.md`](./docs/README.md).

---

## Verificación

- Las 20 rutas con los 6 usuarios (120 combinaciones): cada rol ve y opera sólo lo de la matriz de doc 01 §3, el resto va a «Acceso denegado». Consola sin errores ni warnings `[AUREAL/…]`.
- Flujos con interacción real (clicks y teclado en Chrome): alta con la regla de una orden por día, validaciones, revisión, confirmación con «Qué sigue»; modificación con antes / después y guardia de cambios sin guardar; cancelación; autorizar / revocar APs; aprobar / rechazar (motivo obligatorio); el AP aprobado opera en su próxima carga; cambio de rol; notificaciones; ciclo T1 simulado (pendiente de fondeo → diferida día 1 de 5 → cerrada); sesión vencida que conserva la ruta.
- CSS de pantalla: sin hex, sin `px` de tipografía, sin `font-family` literal, sin `!important`.
