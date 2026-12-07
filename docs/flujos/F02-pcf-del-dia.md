# F02 — PCF del día

## Objetivo
Que cada rol consulte la composición de la canasta vigente de los ETFs de su alcance desde una única fuente de verdad, sepa con certeza si el PCF de hoy es válido, lo descargue y (Emisor y Caja) revise su historial. Para el AP es el insumo para armar la orden.

**Historias cubiertas:** HU-1.1 (carga por Emisor, detrás de flag), HU-1.2 (resultado de validación), HU-1.3 (estado de distribución a BYMA), HU-1.4 (AP), HU-1.5 (Emisor), HU-1.6 (Caja), historial de la versión anterior (HU-1.4 "Historial de PCFs"), descarga (Preguntas Ingesta).

## Permisos por rol

| Acción | Emisor | AP | Caja |
| --- | --- | --- | --- |
| Ver PCF de hoy | ✅ sus ETFs | ✅ ETFs donde es AP activo | ✅ todos |
| Ver valuación y régimen de cash in lieu | ✅ | ✅ | ✅ |
| Ver estado de validación y distribución | ✅ | Solo "Válido / Sin PCF" (no ve detalle técnico de rechazos) | ✅ con detalle |
| Descargar PCF | ✅ | ✅ | ✅ |
| Ver historial de versiones | ✅ | — | ✅ |
| Cargar PCF | ✅ solo si `FEATURE_PCF_UPLOAD` | — | — |
| Modificar un PCF ingestado | — (nadie; S5) | — | — |

## Reglas de negocio que la pantalla refleja

- Un único PCF por ETF y día, usado en creación y destrucción (S4). En destrucción los activos no se reemplazan por cash.
- Una vez consumido, el PCF está fijo: no se corrige desde la plataforma (Preguntas Ingesta). Ante un cambio del Emisor hay reingesta forzada y el anterior queda `RECHAZADO`/`REEMPLAZADO`: la pantalla muestra la versión nueva y la anterior pasa al historial.
- Un PCF con cualquier campo obligatorio faltante queda inválido completo (HU-1.2) y **no reemplaza** al último válido. Pero el último válido de un día anterior **no es vigente hoy** (HU-1.3): la pantalla nunca lo presenta como tal.
- Sin PCF válido hoy → operatoria suspendida para ese ETF (S6).
- Campos mínimos por especie (HU-1.2): ticker / código local, código de Caja de Valores, cantidad nominal por UMC, % del portfolio, fecha de vigencia, integrable en cash (Sí/No) y margen (si aplica).

## Punto de entrada
Menú "PCF del día"; tarjetas de PCF en el Panel; link "Ver PCF vigente" dentro del formulario de orden.

## Flujo principal — consultar (los tres roles)
1. **Inicio:** `/pcf`. Si el rol tiene un único ETF en alcance, redirige a `/pcf/:etfId`. Si tiene varios, abre el primero con PCF válido y muestra el `EtfSelector` (cada opción con su estado: "ARGTR · Válido", "ARGBND · Rechazado").
2. El encabezado muestra ETF, fecha operativa, versión, hora de recepción y estado (badge). Para Emisor y Caja, también el estado de distribución a BYMA.
3. El bloque **Valuación por UMC** muestra: valor de la canasta, cash component (con signo y leyenda "a favor del AP" / "a cargo del AP"), NAV por UMC, NAV por unidad, unidades por UMC.
4. La **tabla de composición** muestra una fila por especie: ticker y descripción, código CV, nominal por UMC, precio de cierre T0, valor, % del portfolio, integrable en cash (Sí/No con ícono), margen, valor de integración en cash, fecha de vigencia. Ordenable; búsqueda por ticker.
5. El bloque **Régimen de cash in lieu** explica en dos líneas: los títulos marcados "No" no son sustituibles; si faltan, la creación se difiere. Esas filas se distinguen con ícono y texto, no solo con gris.
6. El usuario puede **Descargar** (menú: CSV / PDF — formatos `TODO-NEGOCIO`).
7. Rol AP con ventana abierta: botón secundario **"Cargar orden con este PCF"** que lleva al alta con ETF y PCF precargados.
8. **Fin:** el usuario conoce la canasta vigente; sale hacia Nueva orden (AP), Historial (Emisor/Caja) u otra sección.

## Flujo — ver historial (Emisor, Caja)
1. **Inicio:** botón "Historial" en el encabezado → `/pcf/:etfId/historial`.
2. Filtros: ETF (dentro del alcance) y rango de fechas (default: últimos 30 días; retención `TODO-NEGOCIO`).
3. Tabla: fecha, versión, hora de recepción, estado (Válido / Rechazado / Reemplazado), motivo de rechazo, estado de distribución.
4. Tocar una fila abre esa versión en modo lectura con una franja fija: "Estás viendo el PCF del 09/10/2026 (versión 1). No es el vigente." + link "Volver al PCF de hoy".
5. **Fin:** vuelve al PCF de hoy o descarga la versión consultada.

## Flujo — cargar PCF (Emisor, solo con `FEATURE_PCF_UPLOAD`)
> La carga manual está en duda (HU-1.1 punto abierto; Roles y Preguntas indican ingesta por API sin edición). Se diseña completa para validarla con negocio, y se apaga con el flag sin tocar el resto.

1. **Inicio:** botón "Cargar PCF" en `/pcf` (solo Emisor) → `/pcf/cargar`.
2. **Paso 1 — ETF y archivo:** selector de ETF (solo los suyos), fecha operativa (hoy, no editable; PCF con vigencia futura `TODO-NEGOCIO`), zona de arrastrar o elegir archivo. Formato `TODO-NEGOCIO`.
3. **Paso 2 — Revisión:** la grilla muestra lo leído. Se ejecuta la validación de campos mínimos (HU-1.2) en el front como ayuda; el resultado oficial lo da el backend.
   - Con errores: resumen arriba ("3 especies con datos faltantes. El PCF no se puede confirmar."), filas marcadas y celda faltante señalada. Acciones: "Elegir otro archivo" / "Cancelar". No hay edición en grilla (el PCF no se corrige en la plataforma).
   - Sin errores: resumen de valuación calculada.
4. **Paso 3 — Confirmar:** diálogo: "Vas a cargar el PCF de ARGTR para el 14/10/2026. Una vez confirmado no se puede modificar desde la plataforma." [Volver] [Confirmar carga].
5. Resultado: badge de validación y de distribución a BYMA ("Distribución pendiente" → "Distribuido" o "Error de distribución").
6. **Fin:** vuelve a `/pcf/:etfId` con el PCF nuevo y toast "PCF cargado".

Si ya existe un PCF válido hoy para ese ETF, el paso 1 lo advierte: "ARGTR ya tiene PCF válido (versión 1, 08:42). Si cargás otro, se aplica la regla de versionado." (`TODO-NEGOCIO`: regla de versionado).

## Flujos alternativos y excepciones

| Caso | Comportamiento | Salida |
| --- | --- | --- |
| Sin PCF publicado todavía hoy | Estado vacío explícito: "Todavía no hay PCF de ARGTR para hoy (14/10). Mientras no haya un PCF válido no se pueden cargar órdenes." No se muestra el del día anterior | "Ver historial" (Emisor/Caja), "Ir al panel" |
| PCF de hoy rechazado (ARGBND) | Emisor/Caja: badge Rechazado + motivo + especies afectadas; banner "Operatoria suspendida hoy". AP: mismo mensaje que "sin PCF", sin detalle técnico | Historial / Panel |
| PCF válido con error de distribución | Badge de validación Válido + badge de distribución en error (Emisor/Caja). Se puede operar (la distribución a BYMA no bloquea la plataforma `TODO-NEGOCIO`) | — |
| El PCF cambia mientras se está viendo | Aviso no intrusivo: "Hay una nueva versión del PCF." [Actualizar] — nunca se reemplaza la tabla sin avisar | Actualizar |
| AP entra a un ETF fuera de su alcance por URL | Acceso denegado | Volver al panel |
| Error al cargar | `ErrorState` con Reintentar; el selector de ETF sigue usable | Reintentar / otro ETF |
| Error en la descarga | Toast de error con Reintentar | — |
| Día no hábil | "Hoy no es día hábil." + último PCF rotulado con su fecha y la leyenda "No vigente" | Historial |

## Diseño de pantalla — qué se le ofrece al usuario

```
Panel › PCF del día › ARGTR
PCF del día — ARGTR Argentina Total Return        [Historial] [Descargar ▾] [Cargar orden]
14/10/2026 · versión 1 · recibido 08:42   ✓ Válido   ✓ Distribuido a BYMA (Emisor/Caja)
ETF: [ARGTR · Válido ▾]

┌ Valuación por UMC ──────────────┐  ┌ Régimen de cash in lieu ──────────────────┐
│ Unidades por UMC     10.000     │  │ 9 de 12 especies se pueden integrar en    │
│ Valor de canasta  12.832.570,00 │  │ cash (precio de cierre T0 + margen).      │
│ Cash component       12.430,00  │  │ 3 especies no son sustituibles: si faltan,│
│   a cargo del AP                │  │ la creación se difiere.                   │
│ NAV por UMC       12.845.000,00 │  │ En destrucción no aplica cash in lieu.    │
│ NAV por unidad         1.284,50 │  └───────────────────────────────────────────┘
└─────────────────────────────────┘
Composición (12 especies)                                   [Buscar ticker____]
Ticker  Descripción     Cód. CV  Nominal/UMC  Precio T0  Valor   %    En cash  Margen
GGAL    Grupo Galicia   ...      1.200        ...        ...    12,4  ✓ Sí     2,0 %
YPFD    YPF             ...        800        ...        ...    10,1  ✕ No      —
```

- El estado del PCF está en el encabezado, a la altura del título: es lo primero que el usuario necesita saber.
- La valuación y el régimen de cash in lieu van antes de la tabla porque responden "cuánto cuesta" y "qué puedo sustituir".
- Cifras tabulares alineadas a la derecha; porcentajes con un decimal.
- Mobile: valuación arriba, tabla como lista de tarjetas (ticker, nominal por UMC, % y "En cash"), con detalle expandible.

## Validaciones y mensajes
Ver `03-estados-mensajes-y-errores.md` §2 y §7. Específicos:
- Carga: "Falta la cantidad nominal por UMC en GGAL (fila 3)." — un mensaje por fila, con fila y campo.
- Carga con PCF de otro ETF: "El archivo corresponde a BLZCD; elegiste ARGTR."

## Componentes
`PageHeader`, `EtfSelector`, `StatusBadge`, `KeyValue`, `InlineAlert`, `DataTable`, `SearchField`, `DownloadMenu`, `FileDropzone`, `Stepper` (carga), `ConfirmDialog`, `EmptyState`, `ErrorState`, `VersionBanner`.

## Datos mock y puntos de integración

| Método `etfApi` | Mock | `TODO-BACKEND` |
| --- | --- | --- |
| `getEtfsEnAlcance(accion)` | `mocks/etfs.js` filtrado por sesión | Lista de ETFs del usuario para esa acción |
| `getPcfDelDia(etfId, fecha)` | `mocks/pcf.js`: ARGTR y BLZCD válidos; ARGBND rechazado | Cabecera, valuación, composición, estados |
| `getPcfHistorial(etfId, desde, hasta)` | 10 versiones mock con un reemplazo y un rechazo | Versiones con estado y motivo |
| `descargarPcf(etfId, fecha, formato)` | Genera CSV en el navegador | Formato y origen del archivo a definir |
| `cargarPcf(etfId, archivo)` | Valida en el mock y responde válido / inválido | Canal, formato e idempotencia (id único del PCF, pregunta abierta) |

## Verificación contra lo pedido

| Pedido | Cómo lo resuelve | Cumple |
| --- | --- | --- |
| AP ve la composición completa: especie, cantidad por UMC, %, integrable en cash, margen (HU-1.4) | Tabla de composición | Sí |
| Resumen: precio de cierre, valor por UMC, NAV, cash component, régimen cash in lieu (HU-1.4) | Bloques de valuación y régimen | Sí |
| Sin PCF hoy, decirlo claramente sin mostrar el del día anterior (HU-1.3 anterior) | Estado vacío explícito; históricos rotulados "No vigente" | Sí |
| Emisor ve solo sus ETFs; Caja todos; AP solo donde es AP (HU-1.4/1.5/1.6) | `EtfSelector` y datos por alcance | Sí |
| Nadie modifica el PCF desde la consulta | Sin acciones de edición en ninguna vista | Sí |
| Validación de campos mínimos e invalidez total (HU-1.2) | Resultado visible en carga e historial; filas señaladas | Sí |
| PCF inválido no reemplaza al último válido | El vigente se mantiene; el rechazado va al historial | Sí |
| Estado de distribución a BYMA, sin mostrar éxito si falló (HU-1.3) | Badge de distribución independiente | Sí |
| Historial con versión, horario de recepción y estado | Pantalla de historial | Sí |
| Descarga del PCF (Preguntas Ingesta) | Menú Descargar | Sí, formato a confirmar |
| Emisor carga el PCF (HU-1.1) | Flujo completo detrás de flag | Parcial: depende de confirmación de negocio |

## Puntos abiertos
- Si el Emisor carga el PCF en la plataforma. Formato del archivo y canal de ingesta.
- Formatos de descarga. Retención del historial. PCF con vigencia futura. Regla de versionado.
- Si un error de distribución a BYMA debe bloquear la operatoria.
