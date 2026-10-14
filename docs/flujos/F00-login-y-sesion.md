# F00 — Login temporal, selección de rol y sesión

## Objetivo
Permitir entrar a la plataforma con usuarios de prueba que representan cada rol (y combinaciones de roles), para revisar todas las vistas antes de que exista la integración con Okta. La pieza está aislada para que reemplazarla por Okta no toque las pantallas.

**Historias cubiertas:** no hay HU de login (Okta está fuera del MVP según la Visión §8). Da soporte a HU-0.2 (alcance usuario–ETF–rol) y a todas las HU de consulta por rol.

## Permisos por rol
Todos los roles pasan por el mismo login. Lo que cambia es lo que se carga en la sesión: la lista de pares ETF–rol de ese usuario.

## Usuarios de prueba (MOCK)

Contraseña de todos: `etf2026`. Archivo: `src/mocks/users.js`, marcado `// MOCK: usuarios temporales, se elimina al integrar Okta`.

| Usuario | Entidad | Roles por ETF | Qué permite probar |
| --- | --- | --- | --- |
| `emisor.galicia` | Galicia Asset Management | Emisor de ARGTR y ARGBND | Emisor con dos ETFs, uno con PCF válido y otro rechazado; gestión de APs |
| `ap.santander` | Santander Valores | AP en ARGTR y BLZCD | AP de dos ETFs de emisores distintos; alta de órdenes |
| `ap.macro` | Macro Securities | AP en ARGTR | Segundo AP del mismo ETF: verifica que no ve las órdenes de Santander |
| `balanz.operador` | Balanz Capital | Emisor de BLZCD · AP en ARGTR | Usuario multi-rol: selección y cambio de rol |
| `ap.allaria` | Allaria | AP en ARGTR **pendiente de Caja** | AP sin ETFs activos: estado vacío guiado, sin quedar atascado |
| `caja.operador` | Caja de Valores | Caja (todos los ETFs) | Lectura total y aprobación de autorizaciones |

ETFs mock: **ARGTR** (Argentina Total Return, emisor Galicia, 1 UMC = 10.000 unidades, PCF válido), **ARGBND** (Argentina Bonos, emisor Galicia, 1 UMC = 5.000, PCF de hoy rechazado → operatoria suspendida), **BLZCD** (Balanz Cedears, emisor Balanz, 1 UMC = 20.000, PCF válido).

## Punto de entrada
- Cualquier URL sin sesión → `/login?redirect=<url>`.
- Botón "Cerrar sesión" desde el menú de usuario.

## Precondiciones
`VITE_AUTH_MODE=mock`. Con `okta`, esta pantalla no se muestra y el flujo se delega en Okta (`TODO-OKTA`).

## Flujo principal — ingresar
1. **Inicio:** el usuario llega a `/login`.
2. Ve el formulario (usuario y contraseña) y, debajo, el bloque **"Usuarios de prueba"** con una tarjeta por usuario mock: nombre, entidad y roles en lenguaje simple ("Emisor de ARGTR y ARGBND").
3. Completa usuario y contraseña, o toca una tarjeta (completa los campos y enfoca el botón "Ingresar"; no ingresa solo, para que el usuario vea qué cuenta usa).
4. Presiona **Ingresar**. El botón pasa a "Ingresando…" con `aria-busy`.
5. Credenciales válidas:
   - Un solo rol → va a `redirect` o a `/panel`.
   - Más de un rol → va a `/seleccionar-rol`.
6. **Fin:** el usuario está en el Panel (o en la pantalla a la que quería ir) con la barra superior mostrando su nombre, entidad y rol activo.

## Flujo — seleccionar rol (usuario multi-rol)
1. **Inicio:** `/seleccionar-rol`. Título: "¿Con qué rol querés operar?".
2. Una opción por rol, con lo que habilita: "**AP** en ARGTR — consultar PCF y cargar órdenes" / "**Emisor** de BLZCD — supervisar órdenes y gestionar APs".
3. Casilla "Recordar mi elección en este navegador" (guarda solo el código de rol, nunca credenciales).
4. Elige y presiona **Continuar**.
5. **Fin:** Panel del rol elegido. Desde la barra superior puede cambiar de rol en cualquier momento.

## Flujo — cambiar de rol
1. **Inicio:** menú "Operando como AP ▾" en la barra.
2. Elige el otro rol. Si hay un formulario con cambios sin guardar, se pide confirmación: "Tenés una orden sin registrar. Si cambiás de rol, se pierde." [Seguir editando] [Cambiar de rol].
3. Se recalcula el menú y se navega a `/panel`.
4. **Fin:** toast "Ahora operás como Emisor."

## Flujo — cerrar sesión
1. **Inicio:** menú de usuario → **Cerrar sesión**.
2. Si hay cambios sin guardar, misma confirmación que arriba.
3. Se limpia la sesión (memoria + `sessionStorage`).
4. **Fin:** `/login` con aviso "Cerraste sesión."

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| Usuario o contraseña vacíos | Error en el campo al enviar | Corrige y reintenta |
| Credenciales incorrectas | `InlineAlert` arriba del formulario: "Usuario o contraseña incorrectos." Se vacía solo la contraseña y el foco va a ella. No se dice cuál de los dos falló. | Reintenta o usa una tarjeta |
| Usuario sin ningún ETF activo (`ap.allaria`) | Ingresa igual. El Panel explica: "Tu autorización como AP en ARGTR está pendiente de aprobación de Caja. Cuando se apruebe vas a poder ver el PCF y cargar órdenes." | Ver Cronograma, cerrar sesión |
| Ya tiene sesión y entra a `/login` | Redirige a `/panel` | — |
| Sesión vencida (mock: 8 h; `TODO-OKTA`: vencimiento real del token) | Modal "Tu sesión venció." con botón "Ingresar de nuevo". Se conserva la ruta | Vuelve a la misma pantalla |
| Ruta sin permiso | `/acceso-denegado`: "Esta sección es para el rol Emisor. Estás operando como AP." | "Volver al panel" y, si tiene ese rol, "Cambiar a Emisor" |
| Rol recordado ya no existe (le quitaron el rol) | Se ignora la preferencia y se muestra la selección | Elige otro rol |
| `ap.allaria` toca un link a `/ordenes/nueva/creacion` | Acceso denegado con el mismo texto del Panel | Volver al panel |

## Diseño de pantalla — qué se le ofrece al usuario

**Login**
```
┌──────────────────────────────┬─────────────────────────────────────┐
│                              │  Ingresar                            │
│  ETF Mercado Primario        │  Usuario        [______________]     │
│  Creación y destrucción de   │  Contraseña     [______________] 👁  │
│  unidades de ETF.            │                 [   Ingresar    ]    │
│                              │                                      │
│  Jornada mié 14/10/2026      │  Usuarios de prueba                  │
│  Órdenes de 10:30 a 18:00    │  Acceso temporal hasta integrar Okta │
│                              │  ┌──────────┐ ┌──────────┐ ┌───────┐ │
│                              │  │Galicia AM│ │Santander │ │ Caja  │ │
│                              │  │Emisor ·2 │ │AP · 2 ETF│ │Todos  │ │
│                              │  └──────────┘ └──────────┘ └───────┘ │
└──────────────────────────────┴─────────────────────────────────────┘
```
- El panel izquierdo da contexto del producto y de la jornada (el usuario sabe antes de entrar si hoy se opera).
- El bloque "Usuarios de prueba" está visualmente separado y rotulado como temporal: nadie lo confunde con el login definitivo. Se oculta automáticamente si `VITE_AUTH_MODE !== 'mock'`.
- Mostrar/ocultar contraseña con botón accesible (`aria-pressed`).
- `Enter` envía. El foco inicial está en "Usuario".
- Mobile: una columna; el contexto pasa arriba en una franja compacta.

**Seleccionar rol:** tarjetas grandes seleccionables (radio group accesible), una por rol, con lo que habilita.

**Acceso denegado:** ícono `lock`, título claro, rol necesario vs rol actual, acciones.

## Componentes
`AuthLayout`, `TextField`, `PasswordField`, `Button`, `InlineAlert`, `DemoUserCard`, `RoleOptionCard`, `ConfirmDialog`, `RoleSwitcher` (barra), `UserMenu`.

## Datos mock y puntos de integración

| Pieza | Hoy | Al integrar |
| --- | --- | --- |
| `mocks/users.js` | `// MOCK:` usuarios, contraseñas y roles por ETF | Se elimina |
| `auth/mockAuthProvider.js` | `login(user, pass)` contra `users.js`; sesión en `sessionStorage` | Se deja solo para desarrollo local o se elimina |
| `auth/oktaAuthProvider.js` | Esqueleto con `@okta/okta-auth-js` sin activar | `TODO-OKTA:` configurar issuer, clientId, redirectUri; definir si la validación es en front o en BFF (comentario abierto en Arquitectura §6) |
| `auth/authService.js` | Elige proveedor por `VITE_AUTH_MODE` | Sin cambios |
| Roles por ETF | Vienen en el usuario mock | `TODO-BACKEND / TODO-OKTA:` definir de dónde salen los pares ETF–rol (claims del token o consulta al orquestador). No se asume estructura |

Forma de la sesión que consumen las pantallas (definida por el front; el adaptador de Okta debe producir lo mismo):
```js
{
  user: { id, username, displayName, entityId, entityName },
  assignments: [ { etfId, role: 'EMISOR' | 'AP' | 'CAJA', status: 'ACTIVA' | 'PENDIENTE_CAJA' } ],
  activeRole: 'EMISOR' | 'AP' | 'CAJA',
  expiresAt
}
```

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Login temporal con datos hardcodeados | Usuarios en `mocks/users.js`, contraseña común, tarjetas de acceso rápido | Sí |
| Ver la vista de todos los roles | Un usuario por rol + multi-rol + AP sin alcance | Sí |
| Reemplazable por Okta después | Proveedor intercambiable por `VITE_AUTH_MODE`, misma forma de sesión | Sí, pendiente de definición de Okta |
| Rol por par usuario–ETF (Roles §5) | `assignments` por ETF, no rol global | Sí |
| Un usuario puede ser AP en un ETF y Emisor en otro | `balanz.operador` + selección y cambio de rol | Sí (UX con supuesto S8) |
| El usuario no queda atascado | Acceso denegado con salidas, AP sin ETFs con explicación, sesión vencida conserva ruta | Sí |

## Puntos abiertos
- Estrategia Okta (front vs BFF), scopes y claims para roles por ETF.
- Si el usuario multi-rol debe poder ver una vista combinada en lugar de elegir contexto (S8).
- Tiempo de sesión e inactividad definidos por Seguridad.
