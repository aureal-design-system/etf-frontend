/**
 * Catálogo único de estados — doc 03.
 * Lo consumen StatusBadge, filtros y contadores. Si cambia un nombre,
 * cambia acá y en ningún otro lado.
 *
 * Cada estado tiene tono + ícono + texto: el color nunca es el único
 * indicador (WCAG 1.4.1).
 *
 * TODO-BACKEND: los códigos son del front; alinear con los valores reales.
 * Donde el DDL v0 ya los define (PCF), se usan esos.
 */

/** Tono → color del Tag del kit + ícono base (Material Symbols).
 *  `corto` es la etiqueta del badge cuando la completa no entra en un Tag
 *  (256px máx.); la completa va en el detalle y en el `title`. */
export const TONOS = {
  neutral: { color: 'blue', icono: 'radio_button_unchecked' },
  info: { color: 'light-blue', icono: 'schedule' },
  success: { color: 'green', icono: 'check_circle' },
  warning: { color: 'yellow', icono: 'warning' },
  danger: { color: 'red', icono: 'error' },
  muted: { color: 'gray', icono: 'block' },
}

/* ─── PCF ─────────────────────────────────────────────────────────── */
export const ESTADOS_PCF = {
  VALIDO: { label: 'Válido', tono: 'success', icono: 'check_circle', habilitaOrdenes: true },
  RECHAZADO: { label: 'Rechazado', tono: 'danger', icono: 'cancel', habilitaOrdenes: false },
  REEMPLAZADO: { label: 'Reemplazado', tono: 'muted', icono: 'history', habilitaOrdenes: false },
  SIN_PCF: { label: 'Sin PCF publicado', tono: 'warning', icono: 'warning', habilitaOrdenes: false },
}

/** HU-1.3: distribución a BYMA, mostrada aparte de la validación. */
export const ESTADOS_DISTRIBUCION = {
  DISTRIBUIDO: { label: 'Distribuido a BYMA', tono: 'success', icono: 'cloud_done' },
  PENDIENTE: { label: 'Distribución pendiente', tono: 'info', icono: 'cloud_sync' },
  ERROR: { label: 'Error de distribución', tono: 'danger', icono: 'cloud_off' },
}

/* ─── Orden ───────────────────────────────────────────────────────── */
export const ESTADOS_ORDEN = {
  REGISTRADA: { label: 'Registrada', tono: 'neutral', icono: 'radio_button_unchecked' },
  VINCULANTE: { label: 'Vinculante', tono: 'info', icono: 'lock_clock' },
  CANCELADA: { label: 'Cancelada por el AP', corto: 'Cancelada', tono: 'muted', icono: 'block' },
  PENDIENTE_ENTREGA: { label: 'Pendiente de entrega de canasta', corto: 'Pendiente de entrega', tono: 'info', icono: 'schedule' },
  CANASTA_MATCHEADA: { label: 'Canasta matcheada', tono: 'info', icono: 'join_inner' },
  ETF_EMITIDO: { label: 'ETF emitido, pendiente de entrega al AP', corto: 'ETF emitido', tono: 'info', icono: 'add_card' },
  PENDIENTE_FONDEO: { label: 'Pendiente de fondeo', tono: 'warning', icono: 'account_balance_wallet' },
  PENDIENTE_VERIFICACION: { label: 'Pendiente de verificación', corto: 'Pendiente de verif.', tono: 'info', icono: 'fact_check' },
  VERIFICADA: { label: 'Verificada, lista para liquidar', corto: 'Verificada', tono: 'info', icono: 'task_alt' },
  LIQUIDADA: { label: 'Liquidada', tono: 'success', icono: 'check_circle' },
  CERRADA: { label: 'Cerrada', tono: 'success', icono: 'verified' },
  DIFERIDA: { label: 'Diferida', tono: 'warning', icono: 'event_repeat' },
  REPROGRAMADA: { label: 'Reprogramada', tono: 'warning', icono: 'event_upcoming' },
  CAIDA: { label: 'Caída', tono: 'danger', icono: 'error' },
  FALLA_TOTAL: { label: 'Falla total', tono: 'danger', icono: 'dangerous' },
}

/** Estados que piden atención: ordenan primero en el monitor (F07). */
export const ESTADOS_ATENCION = ['FALLA_TOTAL', 'CAIDA', 'DIFERIDA', 'PENDIENTE_FONDEO', 'REPROGRAMADA']

/** Estados finales: la orden ya no se mueve. */
export const ESTADOS_FINALES = ['CERRADA', 'CANCELADA', 'CAIDA', 'FALLA_TOTAL']

/* ─── Instrucción de liquidación (Visión §6.5) ───────────────────── */
export const ESTADOS_INSTRUCCION = {
  NO_CARGADA: { label: 'No cargada', tono: 'neutral', icono: 'radio_button_unchecked' },
  PENDIENTE: { label: 'Pendiente', tono: 'info', icono: 'schedule' },
  MATCHEADA: { label: 'Matcheada', tono: 'info', icono: 'join_inner' },
  LIQUIDADA: { label: 'Liquidada', tono: 'success', icono: 'check_circle' },
  DIFERIDA: { label: 'Diferida', tono: 'warning', icono: 'event_repeat' },
  CANCELADA: { label: 'Cancelada', tono: 'muted', icono: 'block' },
}

export const MATCHING = {
  SIN_CONTRAPARTE: { label: 'Sin contraparte', tono: 'neutral', icono: 'link_off' },
  PREMATCHEADA: { label: 'Prematcheada', tono: 'info', icono: 'hourglass_top' },
  MATCHEADA: { label: 'Matcheada', tono: 'success', icono: 'link' },
  DISCREPANCIA: { label: 'Discrepancia', tono: 'danger', icono: 'rule' },
}

/* ─── Autorización de AP (supuesto S7) ───────────────────────────── */
export const ESTADOS_AUTORIZACION = {
  PENDIENTE_CAJA: { label: 'Pendiente de Caja', tono: 'info', icono: 'schedule' },
  ACTIVA: { label: 'Activa', tono: 'success', icono: 'check_circle' },
  RECHAZADA: { label: 'Rechazada por Caja', tono: 'danger', icono: 'cancel' },
  CANCELADA: { label: 'Solicitud cancelada', tono: 'muted', icono: 'block' },
  REVOCADA: { label: 'Revocada', tono: 'muted', icono: 'person_remove' },
}

/* ─── Tipos de orden ─────────────────────────────────────────────── */
export const TIPOS_ORDEN = {
  CREACION: { label: 'Creación', slug: 'creacion', prefijo: 'C', icono: 'add_circle', color: 'teal' },
  DESTRUCCION: { label: 'Destrucción', slug: 'destruccion', prefijo: 'D', icono: 'remove_circle', color: 'orange' },
}
export const tipoDesdeSlug = (slug) =>
  Object.keys(TIPOS_ORDEN).find((k) => TIPOS_ORDEN[k].slug === slug) ?? null

/* ─── Roles ──────────────────────────────────────────────────────── */
export const ROLES = {
  EMISOR: { label: 'Emisor', articulo: 'el Emisor', icono: 'domain' },
  AP: { label: 'AP', largo: 'Participante Autorizado', articulo: 'el AP', icono: 'badge' },
  CAJA: { label: 'Caja', largo: 'Caja de Valores', articulo: 'Caja', icono: 'account_balance' },
}

/** «Cargada por» — rol interviniente de una instrucción (F07). */
export const INTERVINIENTES = ['BYMA', 'AP', 'CVSA', 'Emisor']

/* ─── Severidad de notificaciones ────────────────────────────────── */
export const SEVERIDADES = {
  danger: { label: 'Crítica', icono: 'error', tono: 'danger' },
  warning: { label: 'Atención', icono: 'warning', tono: 'warning' },
  info: { label: 'Informativa', icono: 'info', tono: 'info' },
  success: { label: 'Resuelta', icono: 'check_circle', tono: 'success' },
}
