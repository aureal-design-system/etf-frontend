# ETF Mercado Primario — `etf-frontend`

Plataforma de creación y destrucción de unidades de ETF (BYMA). SPA con las pantallas de los flujos **F00 a F09** de la documentación funcional ([`docs/`](./docs/README.md)), construida con los componentes del design system **AUREAL** e íconos **Material Symbols**.

Es una app **autocontenida**: trae el kit AUREAL adentro (`src/shared/ui`, `src/index.css`, `src/assets`), igual que `projects/pool-liquidez`. TypeScript, datos con **TanStack Query** y una **API mock con MSW**: las pantallas piden a `/api` como en producción.

| Pieza | Versión |
|---|---|
| React | **19.3.0** (SPA) |
| Vite | **7.1.5** — dev server en **5173**, proxy `/api` → `http://localhost:8080` |
| React Router | **7.9.3** (paquete `react-router`) — `createBrowserRouter`, rutas anidadas, guards, `useBlocker`, `ScrollRestoration` |
| pnpm | **9.15.0** (`packageManager` en `package.json`, lockfile `pnpm-lock.yaml`) |
| Node.js | 20.19+ o 22.12+ — lo pide Vite 7 (`engines`, `.nvmrc`) |
| TypeScript | 5.9 — `pnpm typecheck` (el build lo corre antes de compilar) |
| TanStack Query | 5 — caché de datos del servidor (`core/query`) |
| MSW | 2 — la API mock en el navegador (`src/mocks`, worker en `public/mockServiceWorker.js`) |
| `@okta/okta-auth-js` | 7 — instalado, **no integrado** (esqueleto en `src/features/auth/okta/oktaClient.ts`) |

Las versiones de React, Vite y React Router están fijadas exactas (sin `^`) para que todos instalen lo mismo.

```bash
corepack enable   # una vez: toma la versión de pnpm de `packageManager`
pnpm install
pnpm dev          # http://localhost:5173
pnpm typecheck    # tsc --noEmit
pnpm build        # typecheck + dist/
pnpm preview
```

Sin corepack: `npx pnpm@9.15.0 install`. Sólo `esbuild` corre su script de instalación (`pnpm.onlyBuiltDependencies`).

Variables en `.env` (ver `.env.example` y [doc 02 §10](./docs/02-arquitectura-frontend.md)): `VITE_USE_MOCKS=true`, `VITE_AUTH_MODE=mock`, `VITE_OKTA_*` vacías.

---

## Probarlo

**Usuarios de prueba** (contraseña de todos: `etf2026`; en el login, «Usuarios de prueba» abre un panel y tocar una tarjeta completa los campos):

| Usuario | Qué permite probar |
|---|---|
| `emisor.quinto` | Emisor de ARGBL: «PCF del día» e «Historial de PCF» del diseño en alta. Los estados del PCF de hoy (recibido, sin recibir, inválido, nueva versión) se eligen en «Hora simulada › PCF de ARGBL». Camino con error (Alerts, no Toasts): «Simular error de carga» con la pantalla abierta → «No pudimos actualizar…»; recargando la página → «No pudimos cargar…»; en el historial, abrir el detalle con el error activo → alerta en el modal; «Inválido» / «Sin recibir» → aviso en el historial de por qué falta el PCF de hoy |
| `emisor.quinto` (Órdenes) | «Órdenes de los AP» y «Historial de órdenes» del Emisor: órdenes de cuatro AP de ARGBL (Santander, Invertir Online, Adcap; Cocos sin órdenes, para el filtro sin resultados), detalle en modal de sólo lectura, notificaciones que abren ese modal. Error: «Hora simulada › Simular error de carga» |
| `emisor.galicia` | Emisor de ARGTR (PCF válido) y ARGBND (PCF rechazado: operatoria suspendida); historial de PCF |
| `ap.santander` | AP en ARGBL, ARGTR y BLZCD: alta, modificación y cancelación de órdenes. ARGBL trae el contenido del maquetado del PCF del AP |
| `ap.macro` | Segundo AP de ARGTR: no ve las órdenes de Santander |
| `balanz.operador` | Multi-rol (Emisor de BLZCD · AP en ARGTR): selección y cambio de rol |
| `ap.allaria` | AP pendiente de Caja: estado vacío guiado. Si Caja lo aprueba, en la próxima carga ya opera |
| `caja.operador` | Lectura total y aprobación / rechazo de autorizaciones |

**Hora simulada.** Con mocks, la jornada arranca el **mié 14/10/2026 a las 11:05** y avanza en tiempo real. El botón circular con el reloj en el Header («Hora simulada») lleva a cada fase: 09:00 pre-apertura · 11:00 ventana abierta · 17:50 por cerrar · 18:30 vinculante · **T1 19:00 ciclo de liquidación** · T1 21:00 post-ciclo · sábado (día no hábil). Ahí también: avanzar 15 min / 1 h, **reiniciar la simulación**, forzar un error de carga o de acción (para ver los estados de error) y vencer la sesión.

En el detalle de cada orden, el selector **Escenario** (rotulado «Simulación») define cómo termina al avanzar la hora: liquidación normal, falta de fondeo, faltante no sustituible, falla total o falla del Emisor.

**Entrada directa (mock).** `?usuario=emisor.galicia` entra con ese usuario de prueba sin pasar por el login (`?usuario=ninguno` abre sin sesión; `&rol=AP` elige el rol del multi-rol). Lo usa la documentación del design system, que embebe esta app en «Pantallas › ETF Mercado Primario» (la levanta sola en el puerto 5175 con su `npm run dev`). Se quita de la URL al entrar.

**Tema.** ETF abre siempre en oscuro. Sólo el switch «Modo oscuro» del menú del Profile Chip lo pasa a claro; esa elección se recuerda (`localStorage` → `etf-tema`) hasta que se vuelva a cambiar desde ahí. Ni `?tema=` ni el `aureal-theme` del kit lo mueven (`src/app/tema.ts`). Lo verifica `pnpm test:e2e` (`e2e/tema.spec.ts`).

Los datos de la API mock (órdenes, autorizaciones, PCF cargados, notificaciones leídas) viven en `sessionStorage`: sobreviven al recargo y se reinician con «Reiniciar simulación» o en una pestaña nueva.

---

## Pantallas

| Flujo | Ruta | Pantalla | Componentes del kit |
|---|---|---|---|
| F00 | `/login` | Login temporal + usuarios de prueba | Header, Panel, Input (`inputProps` password), Checkbox, Button, Card S clickeable, Tag, Alert |
| F00 | `/seleccionar-rol` | Elegir rol (multi-rol) | Panel, Radiobutton, Checkbox, Button |
| F00 | `/acceso-denegado` · `*` | Acceso denegado · 404 | ErrorState (`no access`, `error 404`) |
| F01 | `/panel` | Panel de Emisor y Caja | Alert (alertas críticas), Panel M/S, Card S, Link, Button, Table, EmptyState |
| F01 | `/panel` (AP) | Inicio del AP (Figma «HOME - AP» 2431:15822): estado del día, «Requiere tu atención», «Agenda de hoy», órdenes recientes; variante sin PCF (A1) | Input selector, Button, Alert, StatusSummary, Panel M/S + ActionList / StatusTracker, Table, NuevaOrdenModal, OrdenModal |
| F02 | `/pcf`, `/pcf/:etfId` | PCF del día | Table (búsqueda, orden), Panel, Alert, Tag, ButtonDropdown (ETF, Descargar) |
| F02 | `/pcf/:etfId/version/:pcfId` | Versión histórica (lectura) | Ídem + Alert «No es el vigente» |
| F02 | `/pcf/:etfId/historial` | Historial de PCF | Table (filtros fecha desde/hasta + estado, fila clickeable) |
| F03 | `/gestion-aps` | Gestión de APs (sin rol desde HU v2: se administra en OKTA) | Table, Drawer, Searchbar, Radiobutton, Tag, Modal |
| F03 | `/autorizaciones` | Autorizaciones (Caja) | Tabs, Table (filtros), Button, Modal, Input textArea |
| F04/F05 | `/ordenes/nueva/:tipo` | Nueva orden de creación / destrucción | Radiobutton, Input + CircularButton (−/+), Accordion, Drawer, Table, Alert, Modal, Panel |
| F04 | `/ordenes/:id/editar` | Modificar orden | Ídem, con antes / después |
| F06 | `/ordenes` | Órdenes (filtros en la URL) | Tabs, Table (Chips de filtro, fila clickeable), Tag |
| F06 | `/ordenes/:id` | Detalle con instrucciones e historial | Table, Panel, Alert, Tag, ButtonDropdown (simulación), Modal |
| F07 | `/liquidacion` | Monitor de liquidación T1 | DatePickerInput, Chip (contadores), TextSwitch, Table colapsable, Alert |
| F08 | `/cronograma` | Cronograma T0 → T1 + cuentas | Panel, Switch, Tag |
| F09 | `/notificaciones` + campana | Centro de notificaciones | NotificationModal (popover), Tabs, Table |

Chrome en todas las pantallas internas: **Header** (marca en texto, «Cambiar de rol» para multi-rol, campana, hora simulada en modo mock, Profile Chip con el nombre y el rol activo, «Modo oscuro» y «Cerrar sesión») → **Sidebar 2.0** por rol: rail de 76 px que se expande a 260 superpuesto, con PCF y Órdenes como secciones (PCF del día · Historial; Órdenes · Historial) que en el rail abren su flyout, contador de pendientes para Caja y la versión al pie. Sin Footer ni barra de jornada. Funciona en modo claro y oscuro.

Cada pantalla trae en su cabecera la ficha de la skill `aureal-front-generate`: requerimiento textual, trazabilidad, supuestos con su origen, piezas sin componente y pendientes.

---

## Arquitectura

La de [doc 02](./docs/02-arquitectura-frontend.md), organizada así:

```
src/
  main.tsx                 entry: aplica el tema (siempre oscuro, salvo elección del usuario), arranca MSW (sólo con mocks), lee ?usuario, sincroniza la hora y monta React
  index.css                tokens Aureal + tema BYMA (claro/oscuro): el style.css del kit
  app/                     shell: App, router, providers
    providers/             Theme, Query, Dependencies (+ dependencies.ts: un repositorio por feature)
    router/                rutas de las pantallas, guards (RequireAuth, RequirePermission), raíz, error y 404
  core/                    infra transversal: env, HTTP (apiClient + EtfError), QueryClient, clock (hora del servidor)
  domain/                  modelos y reglas puras (sin UI ni I/O)
    etf/                   instrumento y especies
    pcf/                   canasta, cash in lieu, márgenes y NAV (valuación, estado del día, validación)
    orders/                orden y estado funcional (reglas de alta / edición, catálogo de estados)
    jornada/               ventana de carga, ciclo T1, calendario hábil, reglas S1–S10
    access/                roles y permisos (can / scopeEtfs): el rol es de la relación usuario + ETF
    aps/                   estados de una autorización de AP
  features/                casos de uso, cada uno con repositories/ (interfaz + Http*Repository), hooks/ y pages/
    auth/                  usuario autenticado (/auth/me), sesión, login, selección de rol, acceso denegado
    etf/                   ETFs del alcance (/instruments) y ETF activo
    panel/                 Inicio (/dashboard/tareas · pcf · contadores)
    orders/                listado, filtros, detalle y alta / modificación / cancelación (/orders)
    pcf/                   PCF del día, historial, versiones, carga y CSV (/pcf/{ticker})
    aps/                   gestión de APs del Emisor y autorizaciones de Caja (/instruments/{ticker}/aps, /authorizations)
    liquidacion/           monitor del ciclo T1 (/settlement)
    cronograma/            cronograma T0 → T1 (/schedule)
    notificaciones/        notificaciones (/notifications) y su popover
    simulacion/            MOCK: hora simulada, escenarios, usuarios de prueba (/__sim/*)
  layouts/                 Layout (Header + SectionNav), SectionNav, ThemeToggle, AuthLayout, navigation (menú por rol)
  shared/                  UI, formateadores y queryKeys genéricos
    ui/                    el design system AUREAL (copia del kit, JS; tipos en index.d.ts)
    components/            piezas de la app sobre el kit: Icon, StatusBadge, PageHeader, KeyValue, ConfirmDialog…
    format/ · hooks/ · styles/screens.css · queryKeys.ts
  mocks/                   API mock (MSW)
    browser.ts             setupWorker; lo importa sólo main.tsx
    handlers/              handlers HTTP por recurso
    db.ts                  estado mutable, acceso (alcance usuario–ETF–rol) y alta
    http/                  contrato de error, sesión del pedido, hora simulada y controles de simulación
    data/                  fixtures: usuarios, entidades, instrumentos, PCF, órdenes, autorizaciones, cronograma
    engine/                lo que el backend deriva: ciclo de liquidación y notificaciones
```

- **Una sola dirección de dependencias:** `pages → hooks → repositorios → apiClient`. Las pantallas no llaman a `fetch` ni crean repositorios: los piden con `useDependencies()`. Para integrar, el backend real tiene que cumplir los contratos de `features/*/repositories/*Repository.ts`.
- **Nada importa `src/mocks/`** salvo `main.tsx`, con un import dinámico y sólo con `VITE_USE_MOCKS=true`: con la API real, el mock no entra al bundle. El filtro por alcance se aplica en el mock (`db.ts`), como lo hará el backend.
- **TanStack Query:** sin reintentos automáticos (el error se ve con su «Reintentar»); toda mutación exitosa invalida la caché; los datos en vivo se refrescan con `refetchInterval` (órdenes 30 s, monitor 15 s, notificaciones 60 s). Cambiar de rol o de usuario vacía la caché.
- **La hora operativa es la del servidor** (`GET /time`): `clock.now()` es la única fuente de hora para reglas de negocio. Con mocks, MSW responde la hora simulada.
- **Sesión:** el token y el rol activo viajan en cada pedido (`Authorization`, `X-Etf-Rol`). Los pares ETF–rol salen de `/auth/me` y se re-leen solos (si Caja aprueba una autorización, el AP la ve sin volver a entrar).
- Para ver todo lo que hay que reemplazar al integrar:
  ```bash
  grep -rn "MOCK:\|TODO-BACKEND:\|TODO-NEGOCIO\|TODO-OKTA" src/ --exclude-dir=ui
  ```
- **Okta:** con `VITE_AUTH_MODE=mock`, la librería ni entra en el bundle (import dinámico).
- **Sincronizar el kit:** `src/components/ui` del repo → `src/shared/ui` (y regenerar `index.d.ts` si hay exports nuevos); `src/styles/style.css` → `src/index.css` (corrigiendo las rutas de los `@import`); el resto de `src/styles` → `src/shared/ui/styles`.

---

## Agregados al kit AUREAL

Hechos en el design system (`src/components/ui` del repo) y copiados acá (`src/shared/ui`). Opcionales y retrocompatibles, documentados en `docs/Input.md`, `docs/Modal.md` y `docs/Notifications.md` del kit:

| Componente | Agregado | Por qué |
|---|---|---|
| `Input` | `inputProps` al control nativo; `aria-describedby` al feedback y `aria-invalid` en error | Contraseña, teclado numérico, `onBlur`/Enter; errores leídos por el lector de pantalla |
| `Modal` | `primaryLoading`, `primaryType` | «Registrar orden» con carga sin cerrar el diálogo; confirmaciones destructivas |
| `NotificationModal` | `onSelect(item)` | Tocar una notificación la marca leída y navega (F09) |
| `useOverlayEffects` | Pila de overlays | Con un Modal sobre un Drawer, Escape cerraba los dos |
| `Drawer` | El contenido scrollea dentro del Drawer | En el Drawer fijo, lo que pasaba del alto del viewport quedaba inalcanzable |
| `Input` | Modo selector: con `options` + `inputProps.readOnly`, tocar el campo (o Enter / Espacio / ↓) abre el panel | «ETF activo» del PCF del AP: un select con label |
| `Table` | Con `pagination={false}` se muestran todas las filas | Antes ocultaba el paginador pero seguía cortando en `pageSize`: las filas de más se perdían |
| `Accordion` | `inert` por la propiedad del DOM | Con React 19 la cadena vacía (el truco de React 18) dejaba de aplicarse; ahora anda igual en las dos versiones |
| `Table` | Estática (`interactive={false}`) con `rowActions`: la columna de acciones también es fija a la derecha, con su sombra al scrollear | «Mis órdenes recientes» del Inicio del AP (Figma «TableTH · fija», 2388:5249): la columna se iba con el scroll horizontal |

---

## Integración con el backend

Los contratos de las pantallas del AP (endpoints, ejemplos, quién calcula qué y códigos de error) están en [`docs/contratos-api/pcf-del-dia.md`](./docs/contratos-api/pcf-del-dia.md) y [`docs/contratos-api/ordenes.md`](./docs/contratos-api/ordenes.md). Cada feature tiene su `repositories/contrato.ts` (endpoints, DTO y mapper): la pantalla consume el modelo y nunca el DTO. La API mock responde exactamente ese contrato; para conectar el backend real: `VITE_USE_MOCKS=false` (proxy `/api` → `localhost:8080`). Con esa variable en `false`, `src/mocks/` no se genera en el bundle.

## Avisos del PCF según la hora (AP)

Los decide `features/pcf/avisosPcf.ts` (función pura) y se actualizan solos (la pantalla re-evalúa cada 15 s y el PCF se re-pide cada 30 s):

| Franja | Aviso | «Crear orden» | Tabla |
|---|---|---|---|
| Día no hábil | informative · no hay PCF ni se cargan órdenes; próxima jornada | deshabilitado | vacía |
| Sin PCF, antes de las 10:00 | informative · el Emisor todavía no lo publicó | deshabilitado | vacía |
| Sin PCF (o rechazado), desde las 10:00 | error · operatoria suspendida | deshabilitado | vacía |
| PCF vigente, antes de las 10:30 | informative · las órdenes se habilitan a las 10:30 (cuenta regresiva) | deshabilitado | canasta |
| 10:30 a 17:45 | — | habilitado | canasta |
| 17:45 a 18:00 | warning · la ventana cierra (cuenta regresiva) | habilitado | canasta |
| Desde las 18:00 | informative · las órdenes de hoy ya son vinculantes; próxima ventana | deshabilitado | canasta |

El modal «Nueva orden» también sigue la hora: avisa cuando la ventana está por cerrar y, si cierra con el modal abierto, lo dice y deshabilita «Registrar orden». Para verlas, usar los atajos de «Hora simulada»; BLZCD no publica PCF el jueves 15/10 (operatoria suspendida).

---

## Decisiones de negocio confirmadas (16/10/2026)

| # | Tema | Decisión | Dónde vive |
|---|---|---|---|
| 1 | Modelo de estados | Único, en dos niveles: estados de la orden y de la instrucción, con la regla de agregación | `domain/orders/estados.ts` |
| 2 | Permisos | Matriz por pantalla y acción (no sólo por rol) | `domain/access/permissions.ts` |
| 3 | Horario de vinculación | **18:00** | `REGLAS.VENTANA_CIERRE` |
| 4 | Cash in lieu | El **AP declara** cuántos nominales de cada especie sustituible integra en cash; el **sistema calcula** el monto (nominales × cierre T0 con el margen del PCF). En el modal (diseño) el AP elige los **títulos** y cada uno va completo: los nominales de la orden (`cashInLieuPorTitulos`) | `domain/orders/orderRules.ts` · modal «Nueva orden» |
| 5 | Carga del PCF | **Sólo por API** del Emisor: la plataforma no lo carga ni lo modifica (se eliminó la pantalla de carga) | `mocks/handlers/pcf.ts` |
| 6 | Asignación de roles | La maneja **Okta** (se solicitan usuarios); no hay rol administrador | TODO-OKTA |
| 7 | Doble rol | El Emisor de un ETF **no** puede ser AP del mismo ETF; sí de otro | `domain/aps/reglas.ts` |
| 8 | PCF de otros días | Emisor y Caja consultan historial y versiones, además del vigente | permiso `pcf.historial` |

---

## Decisiones respecto de la documentación funcional

| Doc | Decisión | Motivo |
|---|---|---|
| F03 «Combobox con opciones deshabilitadas y motivo» | Searchbar + Radiobutton por candidato, con el motivo debajo | El ComboBox del kit es multiselección con checkbox y no deshabilita opciones con motivo. **Pedido al kit.** |
| F00 «mostrar contraseña con `aria-pressed`» | No está | No está en el diseño del login (Figma 2050:6149) y el Input del kit no tiene esa acción. **Pedido al kit.** |
| F00 «tarjetas seleccionables» (rol) | Radiobutton | El kit no tiene Card con selección de radio. |
| doc 02 §5 Mobile (< 768) | Parcial | Debajo de 1280 px no es alcance del kit (Quick Start §11.10). «El menú pasa a un drawer con botón `menu`»: con el Sidebar 2.0 el menú es el rail de 76 en todos los anchos y su «Expandir menú» lo abre superpuesto, que cumple ese papel (antes había un drawer propio para el Sidebar 1.0 de 152). Las tablas usan la forma compacta propia de la Table del kit. ⚠️ Pendiente con diseño. |
| doc 02 §8 tooltip de glosario la primera vez | No implementado | ⚠️ Pendiente: definir con negocio el glosario (PCF, UMC, NAV, DVP…). |
| doc 02 «carpetas `base.css`, `utilities.css`» | `style.css` del kit + `screens.css` | Los tokens y la base son los del kit AUREAL. |

Las reglas y los supuestos que quedan abiertos están centralizados en `src/domain/jornada/reglas.ts` y los puntos abiertos, en [`docs/README.md`](./docs/README.md).

---

## Verificación

- Las 20 rutas con los 6 usuarios (120 combinaciones): cada rol ve y opera sólo lo de la matriz de doc 01 §3, el resto va a «Acceso denegado». Consola sin errores ni warnings `[AUREAL/…]`.
- Flujos con interacción real (clicks y teclado en Chrome): alta con la regla de una orden por día, validaciones, revisión, confirmación con «Qué sigue»; modificación con antes / después y guardia de cambios sin guardar; cancelación; autorizar / revocar APs; aprobar / rechazar (motivo obligatorio); el AP aprobado opera en su próxima carga; cambio de rol; notificaciones; ciclo T1 simulado (pendiente de fondeo → diferida día 1 de 5 → cerrada); sesión vencida que conserva la ruta.
- CSS de pantalla: sin hex, sin `px` de tipografía, sin `font-family` literal, sin `!important`.
