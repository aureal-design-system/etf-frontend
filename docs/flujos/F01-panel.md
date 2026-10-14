# F01 — Panel

## Objetivo
Que cada usuario, al entrar, sepa **qué está pasando hoy y qué tiene que hacer**, sin buscar. No es un tablero decorativo: cada bloque responde una pregunta concreta del rol y lleva a la pantalla donde se actúa.

**Historias cubiertas:** Visión §6.1 (resumen de la rueda); métricas de negocio de la versión anterior (órdenes por estado, cumplimiento de horarios); entrada a HU-1.4/1.5/1.6, HU-2.6/2.7/2.8.

## Permisos por rol

| Bloque | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Estado del día (ventana, fase) | ✅ | ✅ | ✅ |
| Estado del PCF de hoy por ETF | ✅ sus ETFs | ✅ ETFs donde es AP | ✅ todos |
| Mis tareas / pendientes | Autorizaciones rechazadas, PCF rechazado | Órdenes por registrar, pendientes de fondeo, diferidas | Autorizaciones por aprobar, fallas, diferidas |
| Contadores de órdenes por estado | ✅ de sus ETFs | ✅ propias | ✅ todas |
| Acceso rápido "Nueva orden" | — | ✅ | — |
| Valuación (NAV por unidad, valor de canasta, cash component por UMC) | ✅ | ✅ | ✅ |

## Punto de entrada
Destino por defecto después del login y al cambiar de rol. Ítem "Panel" del menú.

## Flujo principal
1. **Inicio:** el usuario llega al Panel.
2. Lee el **estado del día** arriba (fecha operativa, fase, tiempo restante de la ventana).
3. Lee **"Para hoy"**: lista corta (máximo 5) de cosas que requieren su acción, cada una con un botón que lleva directo al lugar.
4. Revisa el **estado del PCF** de cada ETF de su alcance (tarjeta por ETF): Válido / Rechazado / Sin PCF, hora de recepción, valuación y botón "Ver PCF".
5. Revisa los **contadores de órdenes** por estado; tocar un contador abre Órdenes con ese filtro aplicado.
6. **Fin:** el usuario sale hacia la pantalla donde actúa (PCF, Nueva orden, Órdenes, Autorizaciones). El Panel nunca es un callejón: todo bloque tiene destino.

## "Para hoy" según el rol (reglas)

| Rol | Ítem | Condición | Acción |
| --- | --- | --- | --- |
| AP | "Cargá tu orden de ARGTR antes de las 18:00" | Ventana abierta, ETF con PCF válido, sin orden del día | Nueva orden |
| AP | "Tu orden de creación de ARGTR vence su edición en 12 min" | Orden `REGISTRADA`, faltan ≤ 15 min | Ver orden |
| AP | "Fondeá la cuenta ETF para la orden #C-0012" | Orden `PENDIENTE_FONDEO` | Ver detalle |
| AP | "Orden #C-0009 diferida, día 2 de 5" | Orden `DIFERIDA` | Ver detalle |
| Emisor | "PCF de ARGBND rechazado hoy: la operatoria está suspendida" | PCF `RECHAZADO` o `SIN_PCF` | Ver PCF |
| Emisor | "Caja rechazó la autorización de Allaria en ARGTR" | Autorización `RECHAZADA` sin ver | Gestión de APs |
| Caja | "3 autorizaciones de AP esperan tu aprobación" | Autorizaciones `PENDIENTE_CAJA` | Autorizaciones |
| Caja | "Falla total en orden #C-0007 de ARGTR" | Orden `FALLA_TOTAL` | Ver detalle |
| Todos | "Hoy no se reciben órdenes: día no hábil" | Calendario | Ver cronograma |

Si no hay nada: "No tenés tareas pendientes por ahora." con link a Órdenes.

## Diseño de pantalla — qué se le ofrece al usuario

```
Panel                                                     [Nueva orden ▾]  (solo AP)
Miércoles 14/10/2026 · T0 · Ventana abierta hasta las 18:00 (faltan 6 h 55 min)

┌ Para hoy ─────────────────────────────────────────────────────────────────┐
│ ⚠ Cargá tu orden de ARGTR antes de las 18:00                 [Nueva orden]│
│ ⓘ Orden #C-0009 diferida, día 2 de 5                         [Ver detalle]│
└───────────────────────────────────────────────────────────────────────────┘

PCF de hoy
┌ ARGTR ───────────────┐ ┌ BLZCD ───────────────┐ ┌ ARGBND ───────────────┐
│ ✓ Válido · 08:42     │ │ ✓ Válido · 08:55     │ │ ✕ Rechazado · 09:10   │
│ NAV/unidad 1.284,50  │ │ NAV/unidad 842,10    │ │ Operatoria suspendida │
│ Cash comp. 12.430,00 │ │ Cash comp. -3.120,00 │ │ hoy                   │
│ [Ver PCF]            │ │ [Ver PCF]            │ │ [Ver detalle]         │
└──────────────────────┘ └──────────────────────┘ └───────────────────────┘

Órdenes de hoy            Registradas 4 · Vinculantes 0 · Liquidadas 0 · Diferidas 1
                          (cada contador abre Órdenes filtrado)
```

- La acción principal del rol (Nueva orden para AP) está en el encabezado y en "Para hoy".
- Tarjetas de PCF: el estado va primero porque es lo que decide si se puede operar.
- Un único ETF en alcance → la tarjeta se expande con las 5 posiciones principales del PCF (Visión §6.1).
- Mobile: bloques apilados en el mismo orden de prioridad.

## Estados de pantalla

| Estado | Qué se ve |
| --- | --- |
| Cargando | Skeleton por bloque; cada bloque carga independiente (si falla uno, los demás se ven) |
| Error en un bloque | El bloque muestra "No pudimos cargar el estado del PCF." + Reintentar |
| AP sin ETFs activos | Bloque único: explicación de la autorización pendiente, quién la aprueba (Caja) y link a Cronograma |
| Día no hábil | Estado del día lo indica; "Para hoy" muestra la próxima jornada hábil; los datos del último día se muestran rotulados "Última jornada: vie 09/10" |

## Componentes
`PageHeader`, `TimeWindowBanner`, `TaskList`, `PcfStatusCard`, `StatCounter` (link), `KeyValue`, `Skeleton`, `ErrorState`, `EmptyState`.

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getJornada()` | `mocks/schedule.js` + `clock` | Fecha operativa, día hábil, fase actual desde el servidor |
| `getPcfResumenHoy()` | `mocks/pcf.js` filtrado por alcance | Estado del PCF de hoy por ETF del alcance + valuación |
| `getTareasPendientes()` | Derivadas en el mock con las reglas de arriba | A definir si las calcula el backend o el front con datos de órdenes/autorizaciones |
| `getContadoresOrdenes()` | `mocks/orders.js` | Conteo por estado dentro del alcance |

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Resumen de la rueda: NAV, canasta, cash component, operaciones, estado agregado (Visión §6.1) | Tarjetas de PCF + contadores | Sí |
| Métricas por estado y cumplimiento de horarios | Contadores + estado de la jornada | Sí, en lo que corresponde al front |
| Cada rol ve solo su alcance | Datos filtrados por alcance en `etfApi` | Sí |
| No mostrar información del día anterior como vigente | "Sin PCF" explícito; datos de días previos rotulados con su fecha | Sí |
| El usuario no se pierde | "Para hoy" con acción directa; todos los bloques navegan | Sí |

## Puntos abiertos
- Qué métricas de cumplimiento de horarios T0/T1 quiere ver negocio en detalle.
