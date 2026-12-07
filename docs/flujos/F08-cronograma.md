# F08 — Cronograma T0 → T1

> **Sección sacada el 03/12/2026 en todos los roles** (menú, ruta `/cronograma`, permiso `cronograma.ver`, endpoint mock `/schedule` y los «Ver cronograma»). Este documento queda como referencia.

## Objetivo
Mostrar la línea de tiempo completa de la operatoria, quién actúa en cada ventana y qué hace, marcando dónde está la jornada ahora. Sirve de referencia para todos los roles y como onboarding para usuarios nuevos. Incluye el glosario de cuentas intervinientes.

**Historias cubiertas:** Visión §6.6 (Manual §4 y §1.6). No hay HU específica; es soporte de comprensión para todas las demás.

## Permisos por rol
Todos ven lo mismo. Se resaltan con "Te toca" las filas donde actúa el rol activo.

## Flujo principal
1. **Inicio:** menú "Cronograma" o link desde estados de ventana ("Ver cronograma").
2. Ve dos columnas de tiempo, **T0** y **T1**, con las ventanas en orden; la ventana actual está marcada con "Ahora" y la hora operativa.
3. Cada ventana: horario, rol que actúa, qué hace, referencia al Manual.
4. Filtro "Solo mi rol" para ver únicamente las filas del rol activo.
5. Sección **Cuentas intervinientes** (70000/10000 BYMA, 70XXX liquidación del AP, comitente ETF del AP, 1300/XXXXXXXX intermediación CVSA, 8888/888801 emisión, depositaria del Emisor) con descripción breve.
6. **Fin:** vuelve a la pantalla de origen (breadcrumb) o al Panel.

## Contenido mínimo (con los supuestos vigentes)

| Momento | Ventana | Rol | Qué pasa |
| --- | --- | --- | --- |
| T0 | antes de 10:00 | Emisor | Publica el PCF (S4: uno solo para creación y destrucción) |
| T0 | 10:30–18:00 | AP | Registra órdenes de creación / destrucción |
| T0 | 18:00 | Sistema | Las órdenes del día pasan a vinculantes |
| T0 | cierre de rueda | Sistema | Se determina el cash component con precios de cierre |
| T1 | hasta 17:00 | AP | Carga DFOP de la canasta (corte cash in lieu, `TODO-NEGOCIO`) |
| T1 | 17:00 | Emisor | Entrega la canasta en destrucción |
| T1 | 17:30–20:30 | CVSA / BYMA / AP | Ciclo de liquidación |
| T1 | 20:30–22:00 | CVSA | Post-ciclo: distribución al Emisor y burn de unidades |

`TODO-BACKEND / TODO-NEGOCIO:` horarios definitivos; idealmente servidos por configuración para que cronograma, barra de jornada y validaciones usen la misma fuente.

## Diseño
Línea de tiempo vertical (es una secuencia real, por eso se numera), dos bloques T0 y T1, marcador "Ahora". Mobile: una sola columna. Accesible como lista ordenada con `aria-current="time"` en la ventana actual.

## Componentes
`PageHeader`, `Timeline`, `TimelineItem`, `Toggle` ("Solo mi rol"), `GlossaryList` (`<dl>`).

## Datos mock y puntos de integración
`etfApi.getCronograma()` → `mocks/schedule.js` (`// MOCK`). `TODO-BACKEND`: horarios configurables.

## Verificación
| Pedido | Cumple |
| --- | --- |
| Línea de tiempo T0 → T1 con ventana, rol y acción (Visión §6.6) | Sí |
| Glosario de cuentas (§1.6) | Sí |
| Saber dónde está la jornada | Sí, marcador "Ahora" |
