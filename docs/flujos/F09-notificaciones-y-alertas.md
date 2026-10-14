# F09 — Notificaciones y alertas

## Objetivo
Avisar a cada rol de los eventos que requieren su atención sin que tenga que estar mirando el monitor: órdenes diferidas, caídas o en falla, PCF rechazado o no publicado, resultado de autorizaciones. Cada notificación lleva directo al lugar donde se actúa.

**Historias cubiertas:** HU-5.3 (notificar caída a AP y Emisor), HU-5.4 (alerta operativa de falla total), HU-1.2 (alerta por PCF inválido), HU-0.1 (resultado de la autorización). El canal externo (correo, Dynatrace/Zabbix) es backend y está fuera del front.

## Qué recibe cada rol

| Evento | Emisor | AP | Caja |
| --- | --- | --- | --- |
| PCF rechazado / no publicado a la hora | ✅ sus ETFs | ✅ ETFs donde es AP ("operatoria suspendida") | ✅ |
| Orden pendiente de fondeo | — | ✅ propias | ✅ |
| Orden diferida (cada reintento) | ✅ sus ETFs | ✅ propias | ✅ |
| Orden caída (HU-5.3) | ✅ | ✅ | ✅ |
| Falla total (HU-5.4) | ✅ | ✅ propia | ✅ alerta operativa |
| Destrucción reprogramada | ✅ | ✅ | ✅ |
| Autorización solicitada | — | — | ✅ |
| Autorización aprobada / rechazada | ✅ | ✅ (aprobada: "Ya podés operar ARGTR") | — |
| Orden a 15 min de volverse vinculante | — | ✅ propias registradas | — |

## Flujo principal
1. **Inicio:** campana en la barra superior con contador de no leídas (`aria-label="Notificaciones, 3 sin leer"`).
2. Al abrir: panel con las últimas 10, agrupadas por "Requiere acción" y "Informativas". Cada una: ícono por severidad, texto, hora, link.
3. Tocar una notificación la marca leída y navega al destino (detalle de orden, PCF, autorizaciones).
4. "Marcar todas como leídas" y "Ver todas" (`/notificaciones`, con filtros por tipo y estado leído).
5. **Fin:** el usuario está en la pantalla donde resuelve el evento.

Los eventos danger (Caída, Falla total) además muestran un banner persistente en el Panel hasta que se abren.

## Excepciones
| Caso | Comportamiento |
| --- | --- |
| Sin notificaciones | "No tenés notificaciones." |
| El destino ya no está en el alcance (ej. revocaron el rol) | Acceso denegado con salida al Panel |
| Error al cargar | Mensaje dentro del panel + Reintentar; la app sigue usable |

## Componentes
`NotificationBell`, `NotificationPanel` (popover accesible, `Esc` cierra, foco gestionado), `NotificationItem`, `PageHeader`, `FilterBar`, `EmptyState`.

## Datos mock y puntos de integración
| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getNotificaciones(filtros)` | `mocks/notifications.js` + las generadas por acciones mock (aprobar, diferir) | Origen, persistencia y estado leído |
| `marcarLeida(id)` / `marcarTodasLeidas()` | En memoria | — |
| Actualización | Polling mock 60 s | Polling o push a definir |

## Verificación
| Pedido | Cumple |
| --- | --- |
| Notificar al AP y al Emisor cuando una orden cae (HU-5.3) | Sí |
| Alerta operativa por falla total (HU-5.4) | Sí, en el front; el canal operativo externo es backend |
| Alerta por PCF inválido (HU-1.2) | Sí |
| Cada notificación lleva a resolver | Sí |
