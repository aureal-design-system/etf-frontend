# F03 — Gestión y autorización de APs

## Objetivo
Que el Emisor defina qué APs pueden operar cada uno de sus ETFs, y que Caja apruebe o rechace esas autorizaciones antes de que el AP quede habilitado. Es la puerta de entrada al alcance del AP: hasta que no está "Activa", el AP no ve el PCF ni carga órdenes de ese ETF.

**Historias cubiertas:** HU-0.1 (autorizar AP por ETF), HU-0.2 (validación de unicidad usuario–ETF–rol). Aprobación de Caja: supuesto S7.

## Permisos por rol

| Acción | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Ver APs de un ETF | ✅ sus ETFs | — | ✅ todos (desde Autorizaciones) |
| Solicitar autorización de un AP | ✅ | — | — |
| Cancelar una solicitud pendiente | ✅ | — | — |
| Revocar un AP activo | ✅ (S7) | — | — |
| Aprobar / rechazar | — | — | ✅ |

## Flujo A — Emisor solicita la autorización de un AP

1. **Inicio:** menú "Gestión de APs" → `/gestion-aps`.
2. Selecciona el ETF (si tiene uno solo, se muestra fijo). La grilla lista los APs del ETF: entidad, estado (badge), solicitado el, resuelto el, resuelto por (Caja), motivo de rechazo.
3. Presiona **"Autorizar AP"**. Se abre un panel lateral (desktop) o pantalla completa (mobile).
4. Busca la entidad en el `Combobox` (por nombre o código). La lista muestra cada candidato con su situación:
   - Disponible.
   - "Ya autorizado en este ETF" / "Pendiente de Caja en este ETF" → no seleccionable.
   - "Es el Emisor de este ETF" → no seleccionable (HU-0.2).
   - Chip informativo "AP en otros 2 ETFs" (permitido).
5. Elige la entidad y presiona **"Solicitar autorización"**.
6. Diálogo de confirmación: "Vas a solicitar que Santander Valores opere como AP en ARGTR. Va a quedar pendiente hasta que Caja la apruebe." [Volver] [Solicitar autorización].
7. Validación final (HU-0.2) en el momento de confirmar. Si pasa: la fila aparece en la grilla con "Pendiente de Caja" y se resalta brevemente.
8. **Fin:** toast "Autorización solicitada. Queda pendiente de aprobación de Caja." El Emisor ve el estado en la grilla y recibirá una notificación cuando Caja resuelva (F09).

## Flujo B — Caja aprueba o rechaza

1. **Inicio:** menú "Autorizaciones" (con contador de pendientes) → `/autorizaciones`. También desde la tarea en el Panel o la notificación.
2. Pestañas: **Pendientes** (default) / **Resueltas**. Filtros: ETF, Emisor.
3. Cada fila: ETF, Emisor que solicita, AP propuesto, solicitado el, otros ETFs donde ese AP ya opera.
4. **Aprobar:** diálogo "Aprobar a Santander Valores como AP de ARGTR (emisor Galicia AM). Desde ese momento podrá ver el PCF y cargar órdenes de ARGTR." [Volver] [Aprobar].
5. **Rechazar:** diálogo con campo **Motivo** obligatorio (mín. 10 caracteres): "El Emisor va a ver este motivo." [Volver] [Rechazar].
6. La fila pasa a Resueltas con el resultado.
7. **Fin:** toast "Autorización aprobada" / "Autorización rechazada". Se notifica al Emisor; si se aprueba, el AP ve el ETF en su alcance en su próxima carga de datos.

## Flujo C — Emisor cancela una solicitud pendiente
1. **Inicio:** en la grilla, fila "Pendiente de Caja" → menú de acciones → **Cancelar solicitud**.
2. Confirmación: "La solicitud deja de estar disponible para Caja." [Volver] [Cancelar solicitud].
3. **Fin:** fila en "Solicitud cancelada"; puede volver a solicitarla.

## Flujo D — Emisor revoca un AP activo (supuesto S7)
1. **Inicio:** fila "Activa" → **Revocar**.
2. Confirmación con consecuencia explícita y conteo: "Santander Valores deja de poder cargar órdenes de ARGTR. Las 2 órdenes que ya registró hoy no se ven afectadas." (`TODO-NEGOCIO`: qué pasa con órdenes registradas y no vinculantes).
3. **Fin:** fila en "Revocada".

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| El Emisor no tiene ETFs | No ocurre por definición del rol; si llegara vacío: "No tenés ETFs asignados como Emisor." | Ir al panel |
| ETF sin APs | Estado vacío: "Todavía no hay APs autorizados en ARGTR. Sin APs nadie puede cargar órdenes de este ETF." + "Autorizar AP" | Autorizar AP |
| La búsqueda no encuentra la entidad | "No encontramos entidades con ese nombre." `TODO-NEGOCIO`: cómo se da de alta una entidad nueva (no es parte del MVP) | Cambiar búsqueda |
| Validación de unicidad falla al confirmar (otro usuario autorizó al mismo AP en paralelo) | El diálogo no se cierra: "Santander Valores ya tiene una autorización en ARGTR." + Actualizar grilla | Actualizar |
| Caja intenta resolver una solicitud que el Emisor canceló | "Esta solicitud fue cancelada por el Emisor." La fila pasa a Resueltas | — |
| Rechazo sin motivo | Error en el campo | Completar motivo |
| Error de red al confirmar | Error dentro del diálogo, se conserva lo cargado | Reintentar |

## Diseño de pantalla — qué se le ofrece al usuario

**Emisor — Gestión de APs**
```
Gestión de APs                                                       [Autorizar AP]
APs que pueden operar tus ETFs. Cada autorización necesita la aprobación de Caja.
ETF: [ARGTR · 3 APs activos ▾]

Entidad            Estado              Solicitado     Resuelto        Acciones
Santander Valores  ✓ Activa            02/10 10:14    02/10 15:20     ⋮ Revocar
Macro Securities   ✓ Activa            02/10 10:15    03/10 09:02     ⋮ Revocar
Allaria            ◷ Pendiente de Caja 13/10 16:40    —               ⋮ Cancelar solicitud
Invertir Online    ✕ Rechazada         10/10 11:00    10/10 17:30     Motivo: "Documentación…"
```
- La explicación de que Caja interviene está en el subtítulo: el Emisor sabe desde el principio que no es inmediato.
- Los rechazos muestran el motivo en la fila (sin abrir nada).

**Caja — Autorizaciones**
```
Autorizaciones de AP                   [Pendientes (3)] [Resueltas]
ETF [Todos ▾]  Emisor [Todos ▾]
ETF    Emisor         AP propuesto   Solicitado   También opera en     Acciones
ARGTR  Galicia AM     Allaria        13/10 16:40  —                    [Rechazar] [Aprobar]
BLZCD  Balanz Capital Santander      14/10 09:12  ARGTR                [Rechazar] [Aprobar]
```
- Aprobar y Rechazar visibles en la fila (es la tarea principal de Caja en esta pantalla); "Rechazar" como botón secundario, no rojo, para no sobredimensionarlo.

## Componentes
`PageHeader`, `EtfSelector`, `DataTable`, `StatusBadge`, `SidePanel`, `Combobox` con opciones deshabilitadas y motivo, `ConfirmDialog`, `TextArea`, `Tabs`, `EmptyState`, `Toast`, `RowActionsMenu`.

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getApsDeEtf(etfId)` | `mocks/authorizations.js` | Autorizaciones por ETF con estado y auditoría |
| `buscarEntidadesCandidatas(etfId, texto)` | Lista de entidades mock con su situación respecto del ETF | Búsqueda de entidades habilitables |
| `solicitarAutorizacionAp(etfId, entidadId)` | Valida HU-0.2 en el mock, crea `PENDIENTE_CAJA` | Alta + validación de unicidad en backend |
| `cancelarSolicitudAp(id)` / `revocarAp(id)` | Cambia estado | — |
| `getAutorizacionesPendientes(filtros)` | Filtra `PENDIENTE_CAJA` | — |
| `resolverAutorizacion(id, decision, motivo)` | Cambia estado y genera notificación mock | Persistencia + notificación |

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| Selector de ETF, búsqueda de AP, grilla con relación y estado, acción y confirmación (HU-0.1) | Pantalla Gestión de APs | Sí |
| Asignación por ETF, no global | La grilla y la solicitud son siempre por ETF | Sí |
| APs distintos por ETF | Cada ETF tiene su grilla | Sí |
| Requiere autorización de Caja | Estado Pendiente de Caja + pantalla de Caja | Sí (estados supuestos S7) |
| El AP autorizado no modifica el PCF | Fuera de alcance del AP en F02 | Sí |
| Impedir Emisor y AP del mismo ETF; un rol por par (HU-0.2) | Candidatos no seleccionables con motivo + validación al confirmar | Sí |
| Un AP puede serlo en varios ETFs | Permitido, se informa | Sí |
| Mensaje de validación junto al campo o en alerta | Motivo en la opción + error en diálogo | Sí, textos a validar |

## Puntos abiertos
- Pasos y estados definitivos de la aprobación de Caja; si existe revocación.
- Qué pasa con las órdenes de un AP revocado que todavía no son vinculantes.
- Alta de entidades nuevas (fuera del MVP).
