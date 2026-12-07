# F07 — Monitor de liquidación (ciclo T1)

## Objetivo
Dar visibilidad del ciclo de liquidación de T1 instrucción por instrucción: qué liquidó, qué está pendiente, qué quedó diferido y qué falló, dentro del alcance de cada rol. Es la vista operativa de la Fase 3 (camino feliz) y la Fase 4 (variantes y excepciones). La lógica de liquidación es del backend; el front la **muestra** y la hace entendible.

**Historias cubiertas:** HU-3.1 a HU-3.4 (creación, camino feliz), HU-4.1 a HU-4.3 (destrucción, camino feliz), HU-5.1 a HU-5.6 (cash in lieu, cash negativo, diferimiento, falla total, cash en destrucción, reprogramación), HU-6.2 (filtros y contadores). Visión §6.5.

## Permisos por rol

| Elemento | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Alcance | Órdenes de sus ETFs | Sus órdenes | Todas |
| Contadores por estado | ✅ de lo visible | ✅ de lo visible | ✅ |
| Filtro tipo de operación | ✅ | ✅ | ✅ |
| Filtro "Cargada por" (rol interviniente) | ✅ | ✅ | ✅ |
| Filtro ETF | ✅ sus ETFs | ✅ sus ETFs | ✅ |
| Filtro AP | ✅ | — | ✅ |
| Acciones sobre instrucciones | — (el MVP es de lectura; las instrucciones se cargan en los sistemas de CVSA/BYMA) | — | — |

## Punto de entrada
Menú "Liquidación"; link desde el detalle de una orden ("Ver en el monitor"); notificaciones de diferimiento o falla.

## Flujo principal
1. **Inicio:** `/liquidacion`. Fecha de liquidación por defecto: la jornada T1 actual (si es T0, muestra las órdenes que liquidan mañana con instrucciones en "No cargada").
2. **Contadores por estado de instrucción** (Visión §6.5): No cargada · Pendiente · Matcheada · Liquidada · Diferida · Cancelada. Tocar uno filtra la tabla. Los contadores reflejan solo lo visible para el rol (HU-6.2).
3. **Resumen por orden** (lista agrupada): cada orden con su estado, progreso ("5 de 7 instrucciones liquidadas") y la situación actual en una línea. Se expande para ver sus instrucciones.
4. **Filtros** (combinables por defecto; `TODO-NEGOCIO`: confirmar combinación): tipo (creación / destrucción), cargada por (BYMA / AP / CVSA / Emisor), ETF, AP, estado.
5. Vista alternativa **"Todas las instrucciones"** (tabla plana) con las columnas de HU-6.1: Paso, Instrucción, Cargada por, Origen, Destino, Especies, Cash, Matching, Estado + columna Orden.
6. El usuario abre una orden → detalle (F06).
7. **Fin:** el usuario identifica qué está trabado y quién debe actuar, y sale al detalle de la orden o a las notificaciones.

## Qué muestra la UI en cada escenario

| Historia | Escenario | Estado de orden | Qué ve el usuario |
| --- | --- | --- | --- |
| HU-3.1 | Canasta entregada completa | Canasta matcheada | DFP/RFP en Matcheada → Liquidada |
| HU-3.1 | Canasta con diferencia | Pendiente de entrega | Matching "Discrepancia" con detalle por especie (esperado vs recibido, cuenta) |
| HU-3.2 | Emisión | ETF emitido | Instrucción Issuance (8888/888801 → 1300) liquidada, con UMC |
| HU-3.3 | AP fondeado | Liquidada | DVP de entrega liquidada; ETF entregado |
| HU-3.3 | AP sin fondeo | Pendiente de fondeo | DVP Pendiente; situación: "Falta fondear ARS 37.290,00"; marca "Requiere tu acción" al AP |
| HU-3.4 | Cierre | Cerrada | ITC + DFOP al Emisor liquidadas; leyenda "Cuenta 1300 en posición nula para esta orden" |
| HU-4.1 | Verificación OK | Verificada, lista para liquidar | Dos condiciones con check: canasta del Emisor conforme al PCF · unidades ETF del AP fondeadas |
| HU-4.1 | Falta una condición | Pendiente de verificación | La condición faltante con ✕ y texto: "Falta la canasta del Emisor" |
| HU-4.2 | Entrega de canasta | Liquidada | Cantidades solicitada / recibida del Emisor / entregada (= mínimo), en columnas visibles |
| HU-4.3 | Burn | Cerrada | Instrucción Burn en post-ciclo, unidades canceladas, posición nula |
| HU-5.1 | Integración parcial con cash in lieu | (según avance) | Desglose por especie: entregada en especie / integrada en cash (precio T0 + margen) / no sustituible pendiente. Horario de corte DFOP mostrado ("Corte 17:00", `TODO-NEGOCIO`) |
| HU-5.1 | Faltante no sustituible | Diferida | Especie no sustituible señalada como causa del diferimiento |
| HU-5.2 | Cash component negativo en creación | (según avance) | Importe con signo y sentido; instrucciones de cash según mecanismo. `TODO-NEGOCIO`: mecanismo no definido → se muestra el importe y la leyenda "Mecanismo de liquidación a definir" |
| HU-5.3 | Diferimiento por falta de fondeo | Diferida · día N de 5 | Contador de días hábiles, fecha límite, próximo reintento. Al pasar el 5.º día → Caída |
| HU-5.3 | Caída | Caída | Badge danger, fecha de caída, notificación enviada a AP y Emisor (F09) |
| HU-5.4 | Falla total | Falla total | Badge danger + alerta operativa (Caja) |
| HU-5.5 | Cash a favor del AP en destrucción | (según avance) | DVP/ITC con sentido "al AP" |
| HU-5.5 | Cash en contra del AP sin fondeo | Pendiente de fondeo | La canasta no se entrega hasta cobrar; situación lo explica |
| HU-5.6 | Falla del AP o del Emisor en destrucción | Reprogramada para dd/mm | Parte fallida (AP / Emisor), fecha de reprogramación, vínculo con la orden original |

## Simulación en modo mock (solo `VITE_USE_MOCKS=true`)
Para poder recorrer los escenarios con negocio sin backend (Visión §5):
- El **reloj simulado** (doc 02 §3.4) avanza la fase: al pasar a T1 17:30 las instrucciones van cambiando según la plantilla.
- En el detalle de cada orden mock aparece, solo en modo mock y rotulado "Simulación", un selector **Escenario**: Liquidación normal · Falta de fondeo · Faltante no sustituible · Falla total · Falla del Emisor. Cambia el destino de la orden al avanzar el reloj.
- Botón "Reiniciar simulación" en el control del reloj.
- `// MOCK:` todo esto se elimina al integrar; con backend la fase sale de la hora real.

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| T0, todavía no hay ciclo | Banner "El ciclo de liquidación de estas órdenes es mañana (15/10) de 17:30 a 20:30." Instrucciones en No cargada | Ver órdenes |
| Sin órdenes en el alcance | "No hay órdenes para liquidar en esta fecha." + cambiar fecha | Cambiar fecha / Órdenes |
| Filtros sin resultados | "Ninguna instrucción coincide." + Limpiar filtros | Limpiar |
| Actualización en vivo durante el ciclo | Refresco periódico (mock 15 s, `TODO-BACKEND`); los cambios se resaltan brevemente; respeta `prefers-reduced-motion` | — |
| Error al cargar | `ErrorState` + Reintentar; los filtros se conservan | Reintentar |

## Diseño de pantalla — qué se le ofrece al usuario

```
Liquidación                                    Liquidación del 15/10/2026 (T1) [📅]
Ciclo de liquidación en curso · 17:30–20:30

No cargada 4   Pendiente 6   Matcheada 3   Liquidada 18   Diferida 2   Cancelada 0
Tipo [Todas ▾]  Cargada por [Todos ▾]  ETF [Todos ▾]  AP [Todos ▾]   [Por orden | Todas las instrucciones]

▸ C-0012  Creación  ARGTR  Santander  3 UMC  ◷ Pendiente de fondeo   5/7  Falta fondear ARS 37.290,00
▸ C-0009  Creación  ARGTR  Macro      2 UMC  ⚠ Diferida · día 2/5    4/7  Vence el 21/10
▾ D-0004  Destrucción BLZCD Santander 1 UMC  ◷ Pendiente de verif.  1/5  Falta la canasta del Emisor
    Paso Instrucción  Cargada por Origen        Destino   Especies Cash  Matching       Estado
    3.3  DFP canasta  Emisor      Depositaria   1300      15       —     Sin contraparte Pendiente
    …
```
- Los contadores son la primera lectura: cuánto falta y dónde hay problemas.
- La vista "por orden" es la default porque responde "¿qué operación está trabada?"; la tabla plana sirve a Caja para trabajar por instrucción.
- Los estados de atención (Diferida, Pendiente de fondeo, Caída, Falla) ordenan primero por defecto.
- Mobile: contadores en scroll horizontal; órdenes como tarjetas; instrucciones como stepper.

## Componentes
`PageHeader`, `DatePicker`, `StatCounter` (filtro), `FilterBar`, `SegmentedControl` (vista), `OrderGroupRow` expandible, `InstructionsTable`, `ConditionChecklist` (verificación de destrucción), `CashBreakdown` (cash in lieu), `DeferralMeter` (día N de 5), `StatusBadge`, `EmptyState`, `ErrorState`, `SimulationControls` (solo mock).

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getMonitorLiquidacion(fecha, filtros)` | Órdenes + instrucciones del alcance, estados derivados de reloj y escenario | Estado de instrucciones del ciclo con matching y discrepancias |
| `getContadoresInstrucciones(fecha, filtros)` | Derivado | A definir si lo calcula el backend |

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Contadores por estado y filtros por tipo o rol (HU-6.2) | Contadores + `FilterBar` | Sí |
| Contadores reflejan lo visible; filtros no amplían el alcance | Todo se calcula sobre el conjunto del rol | Sí |
| Resultado del matching visible con detalle de discrepancias (HU-3.1) | Columna Matching + detalle | Sí |
| Issuance, DVP, ITC, DFOP visibles en el seguimiento (HU-3.2 a 3.4) | Instrucciones por orden | Sí |
| Distinguir liquidada de pendiente de fondeo (HU-3.3) | Estado + situación actual | Sí |
| Verificación de destrucción con detalle de lo faltante (HU-4.1) | `ConditionChecklist` | Sí |
| Mínimo entre solicitado y recibido (HU-4.2) | Columnas de cantidades | Sí |
| Burn y posición nula (HU-4.3) | Instrucción Burn + leyenda | Sí |
| Cash in lieu con margen y precio del PCF (HU-5.1) | `CashBreakdown` | Sí |
| Diferida / Caída con reintentos y plazo de 5 días (HU-5.3) | `DeferralMeter` + notificación | Sí |
| Falla total con alerta (HU-5.4) | Estado + alerta en F09 | Sí |
| Reprogramación con vínculo a la orden original (HU-5.6) | Estado + parte fallida + fecha | Sí |
| Cash negativo (HU-5.2) | Importe y sentido visibles | Parcial: mecanismo de negocio sin definir |

## Puntos abiertos
- Filtros finales y si se combinan (HU-6.2).
- Mecanismo de cash negativo (HU-5.2), cash en destrucción (HU-5.5), penalidades (HU-5.3), procedimiento de reprogramación (HU-5.6).
- Horario de corte DFOP (HU-5.1).
