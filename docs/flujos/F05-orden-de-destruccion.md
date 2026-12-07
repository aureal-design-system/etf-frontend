# F05 — Orden de destrucción de UMC

## Objetivo
Que el AP registre su orden de destrucción (rescate) desde la plataforma, sabiendo qué canasta va a recibir, cuántas unidades de ETF tiene que tener en su cuenta y qué pasa después.

**Historias cubiertas:** HU-2.3 (registrar), HU-2.4 (validar), HU-2.5 (bloqueo vinculante). Caso de uso: CU-04.

Comparte estructura, componentes y reglas con F04. Este documento detalla **solo las diferencias**; todo lo no mencionado se comporta igual que en la creación (ventana, duplicado del día, modificar, cancelar, abandono, errores de red, vinculación).

## Permisos por rol
Idénticos a F04: solo el AP registra, modifica y cancela; Emisor y Caja consultan.

## Diferencias de regla respecto de la creación

| Tema | Creación (F04) | Destrucción (F05) |
| --- | --- | --- |
| PCF de referencia | PCF válido del día | **El mismo PCF** (S4). La UI dice "PCF de referencia", sin distinguir tipo |
| Cash in lieu | Aplica a especies sustituibles | **No aplica**: la canasta se entrega completa en especie. No se muestra la columna "sustituible" |
| Qué entrega el AP | Canasta + cash component | Unidades de ETF (UMC × unidades por UMC) |
| Qué recibe el AP | Unidades de ETF | Canasta + o − cash component |
| Lectura del cash component | Positivo = a cargo del AP | Se muestra con su sentido: "a favor del AP" (lo recibe) o "a cargo del AP" (lo paga) |
| Preparación previa | Comprar la canasta en secundario | Tener o comprar las unidades de ETF |
| Publicación del PCF | — | El de destrucción se publica antes de las 10:00 (CU-04) — con S4 es el mismo PCF |

## Punto de entrada
Órdenes → "Nueva orden" → "Destrucción"; Panel; PCF del día → "Cargar orden con este PCF" → elegir tipo.

## Flujo principal — registrar
1. **Inicio:** `/ordenes/nueva/destruccion`. Evaluación de ventana igual que F04.
2. **ETF:** mismo selector por alcance.
3. **PCF de referencia:** mismo bloque, con la leyenda "En destrucción la canasta se entrega completa en especie."
4. **Cantidad de UMC:** igual que F04. Debajo: "Vas a entregar 30.000 unidades de ARGTR".
5. **Resumen estimado:**
   - Unidades de ETF a entregar.
   - Canasta a recibir (nominal por especie × UMC), tabla colapsable.
   - Cash component estimado con su sentido.
   - Recordatorio informativo (no bloqueante, porque la plataforma no conoce las tenencias): "Asegurate de tener 30.000 unidades de ARGTR en tu cuenta comitente ETF para el ciclo de T1."
6. **"Revisar orden"** → diálogo de revisión con los mismos datos y la nota de vinculación.
7. **"Registrar orden"** → backend revalida (HU-2.4).
8. **Pantalla de confirmación** con "Qué sigue":
   1. Fondeá tu cuenta comitente ETF con las 30.000 unidades.
   2. A las 18:00 la orden es vinculante.
   3. En T1 el Emisor entrega la canasta; CVSA te la transfiere y cancela las unidades en el post-ciclo (20:30–22:00).
9. **Fin:** la orden figura en Órdenes → pestaña Destrucción con estado Registrada.

## Flujos alternativos y excepciones (solo los propios)

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| PCF publicado después de las 10:00 o no publicado | Igual que "sin PCF válido": operatoria suspendida para ese ETF | Ver PCF / Panel |
| Ya existe orden de **destrucción** del día para ese ETF | Mismo aviso que F04, con tipo destrucción. Una orden de creación del mismo ETF **no** bloquea la destrucción (`TODO-NEGOCIO` S3: ¿se netean?) | Modificar la existente |

## Diseño de pantalla — qué se le ofrece al usuario

Misma grilla de dos columnas que F04. Cambian los textos del resumen:
```
┌ Resumen estimado ────────────────────────┐
│ Entregás   30.000 unidades de ARGTR      │
│ Recibís    la canasta (12 especies)  ▾   │
│ Cash component   12.100,00               │
│   a favor del AP (estimado)              │
│ ⓘ Asegurate de tener las unidades en tu  │
│   cuenta comitente ETF para T1.          │
└──────────────────────────────────────────┘
```
El color de acento del tipo de orden (creación / destrucción) se usa solo en el encabezado y en el badge de tipo, siempre con texto, para que el AP no confunda los formularios.

## Componentes
Los mismos de F04, con `OrderEstimatePanel` en variante `destruccion`.

## Datos mock y puntos de integración
Mismos métodos de F04 con `tipo: 'DESTRUCCION'`. `TODO-BACKEND`: confirmar si la orden de destrucción referencia el mismo identificador de PCF que la creación (S4 vs `tipo_pcf` del DDL).

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Sección destrucción, "Nueva orden", formulario con ETF, cantidad de UMC y PCF (HU-2.3) | Alta de destrucción | Sí |
| Estado "Registrada" asociado al PCF vigente | Confirmación y detalle | Sí |
| Rechazo fuera de ventana con motivo | Igual que F04 | Sí |
| Rechazo si no es múltiplo de UMC o PCF no vigente (HU-2.4) | Carga en UMC + PCF fijado y revalidado | Sí |
| Impedir si no es AP del ETF | Alcance + 403 | Sí |
| Bloqueo al ser vinculante (HU-2.5) | Igual que F04 | Sí |
| En destrucción la canasta no se reemplaza por cash (Preguntas) | Sin columna sustituible, leyenda explícita | Sí |
| Disponibilidad de unidades como preparación del AP | Recordatorio informativo en resumen y "Qué sigue" | Sí |

## Puntos abiertos
- PCF único vs PCF de destrucción separado (S4).
- Netear creación y destrucción del mismo día (S3).
- Horario de vinculación (S1) y cancelación previa (S2).
