# ETF Mercado Primario — Documentación funcional de frontend

Documentación para construir las pantallas del `etf-frontend` (React 19.3 + Vite 7.1 + React Router 7.9 + pnpm 9.15, componentes y CSS propios, Material Symbols). Consolida y optimiza los Casos de Uso CU-01 a CU-05, las Historias de Usuario (versión por rol: HU-0.x a HU-6.x), el documento de Roles y Permisos, la Visión de negocio del MVP y las respuestas de "Preguntas Ingesta PCF".

Cada flujo tiene un **inicio y un final explícitos**, dice **qué puede y qué no puede hacer cada rol**, detalla **qué le ofrece la pantalla al usuario** y termina con una **tabla de verificación** contra lo que pidió el cliente.

## Cómo leer esta carpeta

| Archivo | Para qué sirve |
| --- | --- |
| `01-roles-y-permisos.md` | Modelo usuario–ETF–rol, matriz completa por pantalla y acción, cambio de contexto para usuarios con más de un rol. |
| `02-arquitectura-frontend.md` | Estructura de carpetas, capa de datos mock/real, convención de marcas `MOCK` / `TODO-BACKEND`, guards, componentes reutilizables, reloj simulado, accesibilidad. |
| `03-estados-mensajes-y-errores.md` | Catálogo único de estados (PCF, orden, instrucción, autorización), colores, textos de feedback y manejo de errores. |
| `reglas-de-negocio.md` | Reglas de las órdenes (unicidad por ETF y día, ventana, modificar y dar de baja, cantidad, PCF, cash in lieu): estado, quién las hace cumplir y qué ve el usuario. |
| `flujos/F00-login-y-sesion.md` | Login temporal con usuarios hardcodeados, selección de rol, sesión, logout, acceso denegado. |
| `flujos/F01-panel.md` | Pantalla de inicio por rol: qué tiene que hacer hoy cada usuario. |
| `flujos/F02-pcf-del-dia.md` | Consulta, descarga, historial y (pendiente de confirmar) carga del PCF. HU-1.1 a 1.6. |
| `flujos/F03-gestion-de-aps.md` | Autorización de APs por ETF (Emisor) y aprobación (Caja). HU-0.1, HU-0.2. |
| `flujos/F04-orden-de-creacion.md` | Alta, validación, edición y cancelación de órdenes de creación. HU-2.1, 2.2, 2.5. |
| `flujos/F05-orden-de-destruccion.md` | Ídem para destrucción. HU-2.3, 2.4, 2.5. |
| `flujos/F06-ordenes-listado-y-detalle.md` | Listado por alcance de rol y detalle con instrucciones. HU-2.6, 2.7, 2.8, 6.1. |
| `flujos/F07-monitor-de-liquidacion.md` | Seguimiento del ciclo T1, camino feliz y excepciones. HU-3.x, 4.x, 5.x, 6.2. |
| `flujos/F08-cronograma.md` | Línea de tiempo T0 → T1 y cuentas intervinientes. **Sección sacada el 03/12/2026 en todos los roles.** |
| `flujos/F09-notificaciones-y-alertas.md` | Centro de notificaciones: diferidas, caídas, fallas, PCF rechazado, autorizaciones. |

El login temporal está especificado en `flujos/F00-login-y-sesion.md` (usuarios de prueba, forma de la sesión y puntos de reemplazo por Okta).

## Plantilla común de cada flujo

Todos los archivos de `flujos/` siguen el mismo orden, para que dev, QA y negocio encuentren lo mismo en el mismo lugar: objetivo, historias cubiertas, permisos por rol, punto de entrada, precondiciones, flujo principal (numerado de inicio a fin), alternativos, excepciones, salidas posibles, diseño de pantalla (qué se le ofrece al usuario), estados de pantalla (carga, vacío, error, sin permiso), validaciones y mensajes, componentes, datos mock y puntos de integración, verificación contra el cliente, puntos abiertos.

## Principios de experiencia que aplican a todo

1. **Nadie queda atascado.** Toda pantalla tiene una salida visible: volver, ir al panel o reintentar. No existen pantallas en blanco: siempre hay un estado de carga, vacío o error con una acción.
2. **Nunca un botón deshabilitado mudo.** Si una acción no se puede hacer, se explica por qué y desde cuándo/hasta cuándo se podrá (por ejemplo, "Fuera de horario: las órdenes se cargan de 10:30 a 18:00").
3. **Lo que no podés hacer, no se muestra como si pudieras.** Las acciones fuera del permiso del rol no se renderizan; las acciones que el rol tiene pero que hoy están bloqueadas por regla de negocio se muestran deshabilitadas con el motivo.
4. **El tiempo es protagonista.** La operatoria depende de horarios (10:30, 18:00, 17:30–20:30). La barra superior siempre muestra la hora operativa y el estado de la ventana del día.
5. **Confirmación antes de lo vinculante.** Todo lo que compromete al usuario (registrar una orden, solicitar una autorización, aprobar/rechazar) pasa por un paso de revisión con el resumen y la consecuencia escrita.
6. **El dato del día anterior nunca se muestra como vigente** (HU-1.3). Si no hay PCF válido hoy, se dice explícitamente.
7. **Mismo nombre de acción en todo el flujo.** El botón "Registrar orden" produce el mensaje "Orden registrada"; no se mezclan "enviar", "guardar" y "confirmar" para lo mismo.

## Decisiones tomadas para poder avanzar (supuestos a validar)

Estas decisiones no están cerradas en la documentación fuente. Se tomaron para que las pantallas sean navegables y están centralizadas en configuración (`src/config/businessRules.js`) para cambiarlas sin tocar pantallas.

| # | Supuesto | Fuente del conflicto o vacío | Dónde impacta |
| --- | --- | --- | --- |
| S1 | Ventana de carga de órdenes: 10:30–18:00 de T0; vinculante desde las 18:00. | HU-2.1 y 2.3 dejan abierto 17:30 vs 18:00. | F04, F05, F06 |
| S2 | El AP puede **modificar y cancelar** su orden antes del horario vinculante. | CU-02 y HU-2.5 lo dejan abierto. Detrás de flags `ALLOW_EDIT_BEFORE_BINDING` y `ALLOW_CANCEL_BEFORE_BINDING`. | F04, F05, F06 |
| S3 | **Confirmado 19/10/2026 → [RN-01](./reglas-de-negocio.md#rn-01--unicidad-una-orden-de-cada-tipo-por-etf-y-por-día).** Una orden de creación y una de destrucción por AP + ETF + día; cada tipo tiene su cupo y la dada de baja no cuenta. Si ya existe, el alta lleva a modificarla. | CU-02 2a: "no se acumulan solicitudes parciales". Sigue abierto si creación y destrucción se netean en la liquidación. | F04, F05 |
| S4 | **Un único PCF por ETF y día** sirve para creación y destrucción. En destrucción no aplica cash in lieu. | Preguntas Ingesta (respuesta más reciente) vs HU-2.3 y DDL (`tipo_pcf`). Se respeta la respuesta de negocio más reciente. | F02, F05 |
| S5 | El PCF **no se corrige** en la plataforma. La carga manual del Emisor queda diseñada pero detrás del flag `FEATURE_PCF_UPLOAD`. | HU-1.1 (carga por Emisor, abierta) vs Roles y Preguntas (ingesta por API, sin edición). | F02 |
| S6 | Sin PCF válido en el día, la operatoria del ETF queda **suspendida**: no se aceptan órdenes. | Preguntas Ingesta: "No se aceptan órdenes ese día. Suspendido." | F02, F04, F05, F01 |
| S7 | Estados de la autorización de AP: Pendiente de Caja → Activa / Rechazada; Activa → Revocada. | HU-0.1 deja abiertos los pasos de Caja. | F03 |
| S8 | Un usuario con roles distintos en ETFs distintos elige un **contexto de rol activo** (selector en la barra). | Roles §5 permite multi-rol; no define la UX. | F00, todos |
| S9 | Días operativos de lunes a viernes; feriados vendrán del calendario de días hábiles del backend. | Preguntas Ingesta (sin respuesta), DDL `MAE_DIA_HABIL`. | Reloj, F01, F04 |
| S10 | "Analista / Operador" de las HU anteriores se mapea al rol **Caja** (lectura total). | Roles reconoce solo Emisor, AP y Caja. | F02 (historial), F06, F07 |

## Puntos abiertos consolidados (bloquean el criterio final, no el diseño)

- Horario definitivo de vinculación (17:30 o 18:00) y si el AP puede cancelar antes (CU-02, HU-2.5).
- Si el Emisor carga el PCF en la plataforma o solo lo consulta (HU-1.1). Canal definitivo de ingesta y distribución a BYMA (HU-1.3).
- Identificador único del PCF para idempotencia, PCF con vigencia futura, retención del historial, ingesta de lunes a viernes (Preguntas Ingesta, sin respuesta).
- Pasos y estados de la aprobación de Caja en la autorización de APs (HU-0.1). Textos finales de validación de roles (HU-0.2).
- Mecanismo de cash component negativo en creación (HU-5.2), liquidación de cash en destrucción (HU-5.5), penalidades por diferimiento (HU-5.3), procedimiento de reprogramación (HU-5.6).
- Horario de corte de DFOP para cash in lieu (a priori 17:00, HU-5.1).
- Conjunto final de filtros del monitor y si se combinan (HU-6.2).
- Detalle de Okta: validación en front vs backend (BFF), scopes y estructura de claims para roles por ETF.
- Todos los endpoints y contratos de respuesta. **Ningún endpoint está inventado en esta documentación**: cada punto de integración está marcado como `TODO-BACKEND` con el dato que necesita la pantalla, no con una URL.

## Trazabilidad historia → pantalla

| Historia | Pantalla / flujo |
| --- | --- |
| HU-0.1, HU-0.2 | F03 Gestión de APs |
| HU-1.1, HU-1.2, HU-1.3 | F02 PCF del día (carga, validación, estado de distribución) |
| HU-1.4, HU-1.5, HU-1.6 | F02 PCF del día (consulta por rol) |
| HU-1.4 (versión anterior, historial) | F02 Historial de PCF |
| HU-2.1, HU-2.2 | F04 Orden de creación |
| HU-2.3, HU-2.4 | F05 Orden de destrucción |
| HU-2.4 (versión anterior, cash component estimado) | F04 resumen de la orden |
| HU-2.5 | F04, F05, F06 (bloqueo por vinculación) |
| HU-2.6, HU-2.7, HU-2.8, HU-6.1 | F06 Órdenes y detalle |
| HU-3.1 a HU-3.4, HU-4.1 a HU-4.3 | F07 Monitor + detalle de orden (camino feliz) |
| HU-5.1 a HU-5.6 | F07 Monitor + F09 Notificaciones (variantes y excepciones) |
| HU-6.2 | F07 filtros del monitor |
| Transversal de la versión anterior (métricas de negocio) | F01 Panel (contadores por estado) |
| Visión §6.6 | F08 Cronograma (sacada el 03/12/2026 en todos los roles) |
