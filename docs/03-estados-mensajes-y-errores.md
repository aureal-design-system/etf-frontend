# 03 — Estados, mensajes y errores

Catálogo único. Vive en `src/domain/statusCatalog.js` y lo consumen `StatusBadge`, filtros y contadores. Si cambia un nombre, cambia en un solo lugar.

Los códigos internos de estado son **del front** y están marcados `TODO-BACKEND: alinear con los valores reales`. Donde el DDL v0 ya define valores, se usan esos.

## 1. Tonos visuales

Cada estado tiene tono + ícono + texto. El color nunca es el único indicador.

| Tono | Uso | Ícono base |
| --- | --- | --- |
| `neutral` | Registrado, sin actividad todavía | `radio_button_unchecked` |
| `info` | En curso, esperando a un tercero | `schedule` |
| `success` | Completado correctamente | `check_circle` |
| `warning` | Requiere atención, con plazo | `warning` |
| `danger` | Falló o cayó | `error` |
| `muted` | Fuera de uso (reemplazado, cancelado) | `block` |

## 2. PCF

| Código | Etiqueta | Tono | Significado para el usuario | ¿Habilita órdenes? |
| --- | --- | --- | --- | --- |
| `VALIDO` (DDL) | Válido | success | Composición vigente del día | Sí |
| `RECHAZADO` (DDL) | Rechazado | danger | Falló la validación; no se usa | No |
| `REEMPLAZADO` (DDL) | Reemplazado | muted | Hubo una versión posterior válida | No (solo historial) |
| `SIN_PCF` (front) | Sin PCF publicado | warning | No hay PCF válido hoy | No → operatoria suspendida (S6) |

Estado de distribución a BYMA (HU-1.3), mostrado aparte: `Distribuido`, `Distribución pendiente`, `Error de distribución`. Un PCF con error de distribución **nunca** se presenta como distribuido.

## 3. Orden (creación y destrucción)

`TODO-BACKEND:` el DDL define `estado_actual VARCHAR2(30)` sin valores. Esta lista sale de las HU y del monitor de la Visión.

| Código front | Etiqueta | Tono | Aplica a | Origen |
| --- | --- | --- | --- | --- |
| `REGISTRADA` | Registrada | neutral | ambas | HU-2.1 / 2.3 — editable antes de vinculante |
| `VINCULANTE` | Vinculante | info | ambas | HU-2.5 — desde el horario de vinculación |
| `CANCELADA` | Cancelada por el AP | muted | ambas | S2 |
| `PENDIENTE_ENTREGA` | Pendiente de entrega de canasta | info | creación | HU-3.1 |
| `CANASTA_MATCHEADA` | Canasta matcheada | info | creación | HU-3.1 |
| `ETF_EMITIDO` | ETF emitido, pendiente de entrega al AP | info | creación | HU-3.2 |
| `PENDIENTE_FONDEO` | Pendiente de fondeo | warning | creación / destrucción con cash en contra | HU-3.3, HU-5.5 |
| `PENDIENTE_VERIFICACION` | Pendiente de verificación | info | destrucción | HU-4.1 — muestra qué condición falta |
| `VERIFICADA` | Verificada, lista para liquidar | info | destrucción | HU-4.1 |
| `LIQUIDADA` | Liquidada | success | ambas | HU-3.3, HU-4.2 |
| `CERRADA` | Cerrada (cuenta 1300 en posición nula) | success | ambas | HU-3.4, HU-4.3 |
| `DIFERIDA` | Diferida · día N de 5 | warning | creación | HU-5.3 |
| `REPROGRAMADA` | Reprogramada para dd/mm | warning | destrucción | HU-5.6 |
| `CAIDA` | Caída | danger | creación | HU-5.3 — superó el 5.º día hábil |
| `FALLA_TOTAL` | Falla total | danger | creación | HU-5.4 |

Una orden rechazada por validación **no se guarda**: el rechazo se muestra en el formulario, no como estado.

## 4. Instrucción de liquidación

Valores tomados del monitor de la Visión §6.5.

| Código | Etiqueta | Tono |
| --- | --- | --- |
| `NO_CARGADA` | No cargada | neutral |
| `PENDIENTE` | Pendiente | info |
| `MATCHEADA` | Matcheada | info |
| `LIQUIDADA` | Liquidada | success |
| `DIFERIDA` | Diferida | warning |
| `CANCELADA` | Cancelada | muted |

Matching (columna aparte): `Sin contraparte`, `Matcheada`, `Prematcheada`, `Discrepancia` (con el detalle: especie, cantidad o cuenta).

## 5. Autorización de AP (supuesto S7)

| Código | Etiqueta | Tono | Quién la mueve |
| --- | --- | --- | --- |
| `PENDIENTE_CAJA` | Pendiente de Caja | info | Emisor la crea |
| `ACTIVA` | Activa | success | Caja aprueba |
| `RECHAZADA` | Rechazada por Caja | danger | Caja rechaza (motivo obligatorio) |
| `CANCELADA` | Solicitud cancelada | muted | Emisor cancela mientras está pendiente |
| `REVOCADA` | Revocada | muted | Emisor revoca una activa |

## 6. Ventana de la jornada (barra superior)

| Estado | Condición (con supuesto S1) | Texto |
| --- | --- | --- |
| Día no hábil | sábado, domingo o feriado | "Día no hábil. La próxima jornada es el lunes 19/10." |
| Pre-apertura | antes de 10:30 | "Las órdenes se habilitan a las 10:30." |
| Ventana abierta | 10:30–17:59 | "Ventana abierta hasta las 18:00." (cuenta regresiva en los últimos 15 min) |
| Vinculante | desde 18:00 de T0 | "Las órdenes de hoy ya son vinculantes." |
| Ciclo de liquidación | T1 17:30–20:30 | "Ciclo de liquidación en curso." |
| Post-ciclo | T1 20:30–22:00 | "Post-ciclo: distribución y cancelación de unidades." |

## 7. Mensajes de feedback

Voz de la interfaz: directa, en presente, sin disculpas, dice qué pasó y qué hacer.

### Éxito (toast)
| Acción | Mensaje |
| --- | --- |
| Registrar orden | "Orden de creación registrada. Podés modificarla hasta las 18:00." |
| Modificar orden | "Orden modificada." |
| Cancelar orden | "Orden cancelada." |
| Solicitar autorización | "Autorización solicitada. Queda pendiente de aprobación de Caja." |
| Aprobar / rechazar | "Autorización aprobada." / "Autorización rechazada." |
| Descargar PCF | "Descargando PCF de ARGTR del 14/10/2026." |
| Cambiar rol | "Ahora operás como Emisor." |

### Validación en formulario (inline)
| Regla | Mensaje |
| --- | --- |
| Cantidad vacía | "Ingresá la cantidad de UMC." |
| Cantidad no entera o ≤ 0 | "La cantidad tiene que ser un número entero mayor a cero." |
| No múltiplo de UMC (HU-2.2) | "La cantidad tiene que ser un número entero de UMC. 1 UMC = 10.000 unidades de ARGTR." |
| Fuera de ventana | "Fuera de horario: las órdenes se cargan de 10:30 a 18:00." |
| Sin PCF válido | "ARGTR no tiene PCF válido hoy. La operatoria está suspendida." |
| PCF cambió durante la carga | "El PCF de ARGTR se actualizó mientras cargabas la orden. Revisá la nueva composición antes de registrar." |
| ETF fuera de alcance | "No estás autorizado como AP en este ETF." |
| Orden duplicada (S3) | "Ya tenés una orden de creación de ARGTR para hoy. Modificala en lugar de cargar otra." |
| Rechazo sin motivo (Caja) | "Escribí el motivo del rechazo; el Emisor lo va a ver." |

### Errores de sistema (por `code`)

`TODO-BACKEND:` códigos provisorios del front; reemplazar por el catálogo `EtfErrorCodes`.

| Código provisorio | Texto en pantalla | Acción ofrecida |
| --- | --- | --- |
| `ETF_NETWORK` | "No hay conexión con el servidor. Revisá tu conexión." | Reintentar |
| `ETF_UNAVAILABLE` (503) | "El servicio no está disponible en este momento." | Reintentar / Ir al panel |
| `ETF_UNAUTHORIZED` (401) | "Tu sesión venció." | Ingresar de nuevo |
| `ETF_FORBIDDEN` (403) | "No tenés permiso para ver esto con tu rol actual." | Volver al panel / Cambiar de rol (si tiene otro) |
| `ETF_NOT_FOUND` (404) | "No encontramos lo que buscás." | Volver |
| `ETF_CONFLICT` (409) | "Otra persona o el sistema cambió este dato. Actualizá para ver la versión actual." | Actualizar |
| `ETF_ORDER_BINDING` | "La orden ya es vinculante y no se puede modificar." | Ver detalle |
| `ETF_UNKNOWN` | "Ocurrió un error inesperado." + id de referencia para soporte | Reintentar |

## 8. Reglas de presentación de errores

- Error de campo → debajo del campo, en el momento de salir del campo o al intentar enviar.
- Error del formulario completo (ej. fuera de horario) → `InlineAlert` arriba del formulario, con foco movido ahí.
- Error de carga de pantalla → `ErrorState` en el área de contenido; el menú y la barra siguen funcionando.
- Error de acción (registrar, aprobar) → el diálogo no se cierra, muestra el error y mantiene lo cargado.
- Nunca se pierde lo que el usuario escribió por un error.
