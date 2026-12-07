# 01 — Roles y permisos en el frontend

## 1. El modelo en una frase

El rol **no es del usuario**: es de la relación **usuario + ETF**. Un mismo usuario puede ser AP en un ETF y Emisor en otro, pero nunca las dos cosas en el mismo ETF. Cada ETF tiene un único Emisor. Caja tiene alcance sobre todos los ETFs.

Para el frontend esto significa que **todo permiso se evalúa con tres datos**: quién es el usuario, sobre qué ETF quiere actuar y con qué rol. Nunca alcanza con "el usuario es AP".

```js
// src/auth/permissions.js  (firma de referencia)
can(session, action, etfId?)  // → true | false
scopeEtfs(session, action)    // → lista de ETF ids sobre los que puede hacer esa acción
```

## 2. Qué puede y qué no puede hacer cada rol

### 2.1 Emisor — alcance: los ETFs de los que es emisor

**Puede**
- Ver el PCF del día, su estado de validación y de distribución, y el historial, solo de sus ETFs.
- Descargar el PCF de sus ETFs.
- Cargar el PCF de sus ETFs (**solo si `FEATURE_PCF_UPLOAD` está activo**; ver supuesto S5).
- Ver todas las órdenes que cargaron los APs de sus ETFs, con su detalle de instrucciones.
- Ver el monitor de liquidación filtrado a sus ETFs.
- Solicitar la autorización de un AP para uno de sus ETFs, cancelar una solicitud que todavía está pendiente de Caja y revocar un AP activo (revocación: supuesto S7).
- Recibir notificaciones de órdenes caídas o en falla de sus ETFs, de PCF rechazado y del resultado de las autorizaciones.

**No puede**
- Cargar, modificar ni cancelar órdenes (no ve el botón "Nueva orden").
- Modificar un PCF ya ingestado: si hay un error, se gestiona fuera de la plataforma con reingesta forzada.
- Ver nada de ETFs de otros emisores: ni PCF, ni órdenes, ni APs.
- Habilitar por sí solo a un AP: la autorización queda pendiente hasta que Caja la apruebe.
- Autorizar como AP a un usuario que ya es Emisor de ese mismo ETF.

### 2.2 AP (Participante Autorizado) — alcance: los ETFs donde está autorizado y activo

**Puede**
- Ver y descargar el PCF del día de los ETFs donde es AP.
- Registrar órdenes de creación y de destrucción, solo en esos ETFs y dentro de la ventana horaria.
- Modificar o cancelar su orden mientras no sea vinculante (supuesto S2, detrás de flags).
- Ver **solo las órdenes que él mismo cargó**, con su detalle de instrucciones.
- Ver el monitor de liquidación limitado a sus propias órdenes.
- Recibir notificaciones de sus órdenes (diferida, caída, falla, pendiente de fondeo).

**No puede**
- Ver órdenes de otros APs, aunque sean del mismo ETF.
- Ver PCF ni operar ETFs donde no está autorizado, o donde su autorización está pendiente, rechazada o revocada.
- Modificar el PCF.
- Modificar ni cancelar una orden vinculante.
- Registrar órdenes si el ETF no tiene PCF válido hoy (operatoria suspendida).

### 2.3 Caja — alcance: todos los ETFs

**Puede**
- Ver el PCF, su estado y el historial de todos los ETFs. Descargarlo.
- Ver todas las órdenes de todos los ETFs y su detalle.
- Ver el monitor de liquidación completo.
- Aprobar o rechazar (con motivo) las autorizaciones de AP que solicitan los Emisores.
- Recibir alertas operativas: falla total, diferimientos, caídas, PCF rechazado o no publicado.

**No puede**
- Cargar ni modificar PCF (replica lo que carga el Emisor).
- Cargar, modificar ni cancelar órdenes.
- Iniciar una autorización de AP (solo aprueba o rechaza lo que inicia el Emisor).

## 3. Matriz por pantalla y acción

Leyenda: ✅ disponible · 🔒 visible pero bloqueado por regla de negocio con motivo · — no se muestra.

| Pantalla / acción | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Panel | ✅ sus ETFs | ✅ sus ETFs y sus órdenes | ✅ todos |
| PCF del día: ver | ✅ sus ETFs | ✅ ETFs donde es AP | ✅ todos |
| PCF: descargar | ✅ | ✅ | ✅ |
| PCF: historial de versiones | ✅ sus ETFs | ✅ sus ETFs: sólo los publicados (válidos), uno por día — 19/10/2026 | ✅ todos |
| PCF: cargar | ✅ si flag activo | — | — |
| Órdenes: listado | ✅ las de los APs de sus ETFs | ✅ solo las propias | ✅ todas |
| Órdenes: columna "AP" | ✅ | — (son todas suyas) | ✅ |
| Órdenes: nueva creación / destrucción | — | ✅ / 🔒 fuera de horario o sin PCF | — |
| Orden: modificar / cancelar | — | ✅ antes de vinculante / 🔒 después | — |
| Orden: detalle e instrucciones | ✅ | ✅ | ✅ |
| Monitor de liquidación | ✅ sus ETFs | ✅ sus órdenes | ✅ todo |
| Monitor: filtro por AP | ✅ | — | ✅ |
| Gestión de APs | — (HU v2 R1: se administra en OKTA, 20/10/2026) | — | — |
| Autorizaciones de AP (aprobar/rechazar) | — | — | ✅ |
| Cronograma | — (se sacó, 03/12/2026) | — | — |
| Notificaciones | ✅ | ✅ | ✅ |

## 4. Cómo se comporta la navegación según el rol

| Menú | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Panel | ✅ | ✅ | ✅ |
| PCF del día | ✅ | ✅ | ✅ |
| Órdenes | ✅ (lectura) | ✅ (con "Nueva orden") | ✅ (lectura) |
| Liquidación | ✅ | ✅ | ✅ |
| Gestión de APs | — (OKTA) | — | — |
| Autorizaciones | — | — | ✅ con contador de pendientes |
| Cronograma | — (se sacó, 03/12/2026) | — | — |

Los ítems que el rol no tiene **no se renderizan**. Si el usuario llega por URL directa a una ruta sin permiso, el guard lo manda a `/acceso-denegado`, que explica qué rol se necesita y ofrece volver al panel (ver F00).

## 5. Usuarios con más de un rol (supuesto S8)

Ejemplo de los datos mock: el usuario de Balanz es **Emisor de BLZCD** y **AP de ARGTR**.

Mezclar ambos roles en una misma vista genera confusión (¿esta orden la cargué yo o la estoy supervisando?). Por eso:

1. Al ingresar, si el usuario tiene más de un rol, elige con cuál operar (`/seleccionar-rol`). Se ofrece recordar la elección para la próxima vez.
2. La barra superior muestra siempre el rol activo ("Operando como AP · Balanz") con un selector para cambiarlo.
3. Al cambiar de rol: se recalcula el menú, se vuelve al Panel (para no dejar al usuario en una ruta que el nuevo rol no tiene) y se muestra un aviso "Ahora operás como Emisor".
4. Dentro de cada contexto los permisos siguen evaluándose por ETF: como Emisor ve solo BLZCD; como AP opera solo ARGTR.

Usuario con un solo rol: el selector no aparece y la pantalla de selección se saltea.

## 6. Reglas de asignación que la UI debe reflejar (HU-0.2)

| Regla | Comportamiento en pantalla |
| --- | --- |
| Un rol por par usuario–ETF | En Gestión de APs, el buscador marca como no seleccionables a las entidades que ya tienen rol en ese ETF, con el motivo. |
| No se puede ser Emisor y AP del mismo ETF | La entidad emisora del ETF aparece deshabilitada: "Es el Emisor de este ETF". |
| Un AP puede serlo en varios ETFs, de distintos emisores | Se permite; el chip "También es AP en 2 ETFs" es informativo, no bloqueante. |
| Un único Emisor por ETF | No hay pantalla de asignación de Emisor en el MVP; se valida en backend. |
| La autorización requiere aprobación de Caja | El AP queda "Pendiente de Caja" y no aparece en el alcance del AP hasta quedar "Activa". |

## 7. Lo que el frontend NO garantiza

El ocultamiento de botones y rutas es **experiencia de usuario, no seguridad**. Toda restricción tiene que validarse también en el backend con el token. Cada lugar donde el front filtra por alcance está marcado `TODO-BACKEND: el backend debe devolver solo lo que este usuario puede ver`, y cuando exista integración el filtrado del front queda como defensa adicional.
