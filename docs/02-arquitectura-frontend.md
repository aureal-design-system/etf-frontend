# 02 — Arquitectura del frontend

Alineada con el documento de Arquitectura Técnica (§8, arquitectura híbrida) y la Guía para Desarrolladores: las páginas no saben de dónde vienen los datos; todo pasa por una fachada (`services/etfApi.js`) que hoy resuelve contra mocks y mañana contra el orquestador.

## 1. Stack

| Pieza | Versión / uso |
| --- | --- |
| React | 19.3.0, SPA |
| Vite | 7.1.5 — dev server en `5173`, proxy `/api` → `http://localhost:8080` |
| React Router | 7.9.3 (paquete `react-router`) — `createBrowserRouter` con rutas anidadas y guards |
| Gestor de paquetes | pnpm 9.15.0 |
| UI | Componentes propios + CSS propio con tokens (variables CSS) |
| Íconos | Material Symbols Outlined (Google Fonts) |
| Node | 20.19+ o 22.12+ |
| Auth | `@okta/okta-auth-js` instalado, **no integrado**; login temporal con usuarios mock |

## 2. Estructura de carpetas

```
src/
├── main.jsx
├── App.jsx                     # RouterProvider
├── router.jsx                  # definición de rutas y guards
├── config/
│   ├── env.js                  # lee VITE_* (USE_MOCKS, AUTH_MODE)
│   ├── businessRules.js        # horarios, flags de negocio (S1, S2, S5…)
│   └── navigation.js           # menú por rol
├── auth/
│   ├── AuthContext.jsx         # sesión + rol activo
│   ├── authService.js          # fachada: mock hoy, Okta mañana
│   ├── mockAuthProvider.js     # MOCK: usuarios hardcodeados
│   ├── oktaAuthProvider.js     # TODO-BACKEND: esqueleto Okta desactivado
│   ├── permissions.js          # can() / scopeEtfs()
│   ├── RequireAuth.jsx         # guard de sesión
│   └── RequirePermission.jsx   # guard de permiso por ruta
├── services/
│   ├── etfApi.js               # ÚNICA puerta de datos para las páginas
│   ├── apiClient.js            # fetch a /api con token y error estándar
│   └── clock.js                # hora operativa (real o simulada)
├── mocks/                      # MOCK: todo lo temporal vive acá
│   ├── users.js
│   ├── etfs.js
│   ├── pcf.js
│   ├── orders.js
│   ├── instructions.js
│   ├── authorizations.js
│   ├── notifications.js
│   └── schedule.js
├── domain/                     # lógica de negocio pura, testeable, sin React
│   ├── orderRules.js           # ventana horaria, múltiplo de UMC, vinculación
│   ├── pcfRules.js             # vigencia, estado, "sin PCF hoy"
│   └── statusCatalog.js        # estados, etiquetas, tonos (ver doc 03)
├── components/                 # reutilizables, sin lógica de negocio
├── layouts/
│   ├── AppShell.jsx            # barra superior + menú + contenido
│   └── AuthLayout.jsx
├── pages/                      # una carpeta por flujo F00…F09
└── styles/
    ├── tokens.css              # colores, tipografía, espaciado (reemplazables por tokens BYMA)
    ├── base.css
    └── utilities.css
```

## 3. Datos mock y puntos de integración

### 3.1 Convención de marcas en el código

Toda pieza temporal o pendiente lleva una marca buscable. Antes de integrar, un `grep` muestra exactamente qué hay que reemplazar.

| Marca | Significado | Ejemplo |
| --- | --- | --- |
| `// MOCK:` | Dato o comportamiento temporal. Se borra al integrar. | `// MOCK: PCF ficticio de ARGTR, 12 especies` |
| `// TODO-BACKEND:` | Punto exacto donde va la llamada real. Indica qué datos necesita la pantalla, **sin inventar URL ni contrato**. | `// TODO-BACKEND: obtener PCF vigente de un ETF para la fecha operativa. Endpoint y forma de respuesta a definir.` |
| `// TODO-NEGOCIO:` | Regla abierta, implementada con un supuesto. | `// TODO-NEGOCIO (S1): confirmar 17:30 vs 18:00` |
| `// TODO-OKTA:` | Pendiente de integración de autenticación. | `// TODO-OKTA: mapear claims a roles por ETF` |

```bash
grep -rn "MOCK:\|TODO-BACKEND:\|TODO-NEGOCIO:\|TODO-OKTA:" src/
```

### 3.2 La fachada `etfApi`

Las páginas llaman **solo** a `etfApi`. Cada método devuelve una promesa con la forma que la pantalla necesita (forma definida por el front, a reconciliar con el contrato real cuando exista).

```js
// src/services/etfApi.js
import { env } from '../config/env';
import * as mock from '../mocks';
import { apiClient } from './apiClient';

const delay = (ms = 350) => new Promise(r => setTimeout(r, ms)); // MOCK: simula latencia para ver estados de carga

export const etfApi = {
  async getPcfDelDia(etfId, fecha) {
    if (env.USE_MOCKS) {
      await delay();
      return mock.pcf.getVigente(etfId, fecha); // MOCK
    }
    // TODO-BACKEND: obtener el PCF vigente del ETF para la fecha operativa.
    // Necesario para la pantalla: cabecera (versión, hora de recepción, estado de validación y distribución),
    // valuación (NAV por UMC y por unidad, valor de canasta, cash component) y composición por especie.
    // Endpoint y contrato a definir con el orquestador.
    throw new Error('Integración pendiente: getPcfDelDia');
  },
  // …un método por necesidad de pantalla (ver la sección "Datos mock y puntos de integración" de cada flujo)
};
```

Reglas:
- **Un método por necesidad de pantalla**, nombrado por lo que hace (`registrarOrden`, `getOrdenes`), no por la URL.
- El filtro por alcance (usuario–ETF–rol) se aplica **dentro del mock**, imitando lo que deberá hacer el backend. La página nunca filtra por seguridad.
- Al integrar se cambia el cuerpo del método; la firma y lo que devuelve a la página se mantienen. Si el contrato real difiere, se adapta en un mapper dentro de `etfApi`, no en la página.
- `VITE_USE_MOCKS=true` por defecto.

### 3.3 Errores

El front ya espera el formato estándar del backend: `{ message, status, code }` con `code` estable (`ETF_…`). `apiClient` normaliza cualquier error (red, 5xx, 401, 403) a ese formato; los mocks también lanzan errores con esa forma para poder ver los estados de error en la demo.

```js
export class EtfError extends Error {
  constructor({ message, status = 'ERROR', code = 'ETF_UNKNOWN', httpStatus }) {
    super(message); Object.assign(this, { status, code, httpStatus });
  }
}
```

La pantalla muestra el **texto propio por `code`** definido en `03-estados-mensajes-y-errores.md`. Los códigos usados por el front son provisorios y están marcados `TODO-BACKEND: alinear con catálogo EtfErrorCodes`.

### 3.4 Reloj operativo simulado

Casi todas las reglas dependen de la hora (10:30, 18:00, ciclo T1). Para poder demostrarlas sin esperar al reloj real:

- `clock.now()` es la única fuente de hora en toda la app. Ningún componente usa `new Date()` directo para reglas de negocio.
- Con `VITE_USE_MOCKS=true` aparece un **control de simulación** (ícono `schedule` en la barra superior) con atajos: 09:00 (pre-apertura), 11:00 (ventana abierta), 17:50 (por cerrar), 18:30 (vinculante), T1 19:00 (ciclo de liquidación), T1 21:00 (post-ciclo). Se muestra con una etiqueta visible "Hora simulada" para que nadie la confunda con la real.
- `// TODO-BACKEND:` en producción la hora operativa y el calendario de días hábiles deben venir del servidor (no confiar en el reloj del navegador).

## 4. Rutas y guards

| Ruta | Pantalla | Guard |
| --- | --- | --- |
| `/login` | Login temporal | Solo sin sesión (si hay sesión → `/panel`) |
| `/seleccionar-rol` | Selección de rol activo | Sesión con más de un rol |
| `/panel` | Panel | Sesión |
| `/pcf` y `/pcf/:etfId` | PCF del día | `pcf.ver` sobre el ETF |
| `/pcf/:etfId/historial` | Historial | `pcf.historial` |
| `/pcf/cargar` | Carga de PCF | `pcf.cargar` + flag |
| `/ordenes` | Listado | `ordenes.ver` |
| `/ordenes/nueva/:tipo` | Alta creación / destrucción | `ordenes.cargar` |
| `/ordenes/:id` | Detalle | `ordenes.ver` sobre esa orden |
| `/ordenes/:id/editar` | Modificación | `ordenes.cargar` + no vinculante |
| `/liquidacion` | Monitor | `liquidacion.ver` |
| `/gestion-aps` | Gestión de APs | `aps.gestionar` |
| `/autorizaciones` | Aprobaciones de Caja | `aps.aprobar` |
| `/cronograma` | Cronograma | Sesión |
| `/notificaciones` | Centro de notificaciones | Sesión |
| `/acceso-denegado` | Sin permiso | — |
| `*` | No encontrado | — |

Comportamientos:
- Sin sesión en ruta protegida → `/login?redirect=<ruta>`; tras el login vuelve a donde iba.
- Orden o ETF fuera de alcance por URL → "Acceso denegado" (no "no encontrado", para no confundir; el texto no revela si el recurso existe).
- Rutas inexistentes → 404 con "Ir al panel".

## 5. Layout general (AppShell)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ETF Mercado Primario │ T0 · mié 14/10 · 11:05 · Ventana abierta hasta 18:00│
│                      │ [Hora simulada]  🔔3   Operando como AP ▾   Linda ▾│
├────────────┬─────────────────────────────────────────────────────────────┤
│ Panel      │ Panel › PCF del día › ARGTR                                 │
│ PCF del día│ ┌─────────────────────────────────────────────────────────┐ │
│ Órdenes    │ │ Título de la pantalla              [Acción principal]   │ │
│ Liquidación│ │ Subtítulo con contexto (ETF, fecha, estado)              │ │
│ Cronograma │ ├─────────────────────────────────────────────────────────┤ │
│            │ │ Contenido                                               │ │
│            │ └─────────────────────────────────────────────────────────┘ │
│ v0.1.0     │                                                             │
└────────────┴─────────────────────────────────────────────────────────────┘
```

- **Barra de jornada** (siempre visible): fecha operativa, hora, estado de la ventana (Pre-apertura · Ventana abierta hasta 18:00 · Órdenes vinculantes · Ciclo de liquidación · Post-ciclo · Día no hábil). Es la referencia temporal de todo el producto.
- **Breadcrumb** en todas las pantallas internas: siempre se sabe dónde se está y cómo volver.
- **Versión** del `package.json` en el pie del menú (Guía de desarrolladores §5).
- Mobile (< 768 px): el menú pasa a un drawer con botón `menu`; las tablas pasan a lista de tarjetas con los 3–4 datos clave y acceso al detalle.

## 6. Componentes reutilizables

Sin lógica de negocio: reciben datos y callbacks. Cada uno resuelve accesibilidad por sí mismo.

| Componente | Uso | Notas de accesibilidad |
| --- | --- | --- |
| `Button` | primary / secondary / ghost / danger, con `loading` | `aria-busy` en carga; nunca solo ícono sin `aria-label` |
| `Icon` | wrapper de Material Symbols | `aria-hidden` salvo que sea el único contenido |
| `TextField`, `NumberField`, `Select`, `Combobox` | formularios | label visible, error asociado con `aria-describedby`, `aria-invalid` |
| `StatusBadge` | estados de PCF, orden, instrucción, autorización | color + ícono + texto (nunca solo color) |
| `DataTable` | tablas ordenables, con estados vacío/carga/error integrados | `<table>` semántica, `scope` en encabezados, orden anunciado con `aria-sort` |
| `EtfSelector` | elige ETF dentro del alcance del rol | si hay un único ETF se muestra como texto fijo, no como selector |
| `TimeWindowBanner` | estado de la ventana horaria + cuenta regresiva | `role="status"`, cuenta regresiva no se anuncia cada segundo |
| `PageHeader` | título, subtítulo, breadcrumb y acciones | un único `<h1>` por pantalla |
| `EmptyState` | vacío con explicación y acción | — |
| `ErrorState` | error con causa y "Reintentar" | foco al título del error |
| `Skeleton` | carga | `aria-busy` en el contenedor |
| `ConfirmDialog` | revisión antes de acciones vinculantes | foco atrapado, `Esc` cierra, foco vuelve al disparador |
| `Toast` | confirmaciones breves | `role="status"`; errores van inline, no en toast |
| `InlineAlert` | info / advertencia / error dentro de la página | `role="alert"` solo para errores |
| `Tabs` | Creación / Destrucción / Todas | patrón WAI-ARIA tabs con flechas |
| `Stepper` | coreografía de instrucciones | lista ordenada semántica |
| `KeyValue` | resúmenes (NAV, cash component) | `<dl>` |
| `MoneyText`, `QuantityText` | formato es-AR, separadores, signo | cifras tabulares (`font-variant-numeric: tabular-nums`) |
| `DisabledReason` | botón deshabilitado + motivo visible debajo | el motivo se asocia con `aria-describedby` |

## 7. Estados que toda pantalla debe resolver

| Estado | Qué ve el usuario | Salida |
| --- | --- | --- |
| Cargando | Skeleton con la forma del contenido (no spinner a pantalla completa) | — |
| Vacío | Por qué está vacío + qué puede hacer | Acción principal o link útil |
| Error recuperable | Qué falló, en lenguaje de negocio | "Reintentar" + "Ir al panel" |
| Sin permiso | Qué rol se necesita | "Volver al panel" |
| Sesión expirada | Aviso modal, se conserva la ruta | "Ingresar de nuevo" → vuelve a la misma pantalla |
| Sin conexión | Banner superior persistente | Reintento automático al reconectar |

## 8. Formato y lenguaje

- Locale `es-AR`: `1.234.567,89`, fechas `dd/mm/aaaa`, horas `HH:mm` 24 h.
- Montos con moneda explícita (`ARS`). Cantidades de UMC como enteros; nominales con separador de miles.
- Sentence case en títulos y botones. Sin mayúsculas sostenidas en etiquetas.
- Terminología del manual (PCF, UMC, NAV, cash component, DVP, DFP…) con tooltip de glosario la primera vez que aparece en cada pantalla.

## 9. Accesibilidad (piso, no opcional)

WCAG 2.2 AA: contraste ≥ 4,5:1 en texto, foco visible en todo elemento interactivo, navegación completa por teclado, `prefers-reduced-motion` respetado, ningún dato comunicado solo por color, objetivos táctiles ≥ 24 px, mensajes de error asociados a su campo, títulos de página (`document.title`) actualizados por ruta.

## 10. Variables de entorno

| Variable | Default | Uso |
| --- | --- | --- |
| `VITE_USE_MOCKS` | `true` | `etfApi` resuelve contra `src/mocks/` |
| `VITE_AUTH_MODE` | `mock` | `mock` = login temporal · `okta` = Okta (no integrado) |
| `VITE_OKTA_ISSUER`, `VITE_OKTA_CLIENT_ID`, `VITE_OKTA_REDIRECT_URI` | vacío | `TODO-OKTA` |
| `VITE_FEATURE_PCF_UPLOAD` | `true` en mock | Muestra la carga de PCF del Emisor (S5) |
