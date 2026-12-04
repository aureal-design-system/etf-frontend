/** Estados de la orden, de sus instrucciones de liquidación y tipos de orden (doc 03). */
import type { DefEstado } from '../catalogo'

export const ESTADOS_ORDEN = {
  REGISTRADA: { label: 'Registrada', tono: 'neutral', icono: 'radio_button_unchecked' },
  VINCULANTE: { label: 'Vinculante', tono: 'info', icono: 'lock_clock' },
  // «Dada de baja» (Figma 07h): el nombre del diseño en toda la app. Antes el
  // catálogo decía «Cancelada por el AP» y «Órdenes» lo pisaba: dos nombres
  // para lo mismo según la pantalla.
  CANCELADA: { label: 'Dada de baja', tono: 'muted', icono: 'block' },
  PENDIENTE_ENTREGA: { label: 'Pendiente de entrega de canasta', corto: 'Pendiente de entrega', tono: 'info', icono: 'schedule' },
  CANASTA_MATCHEADA: { label: 'Canasta matcheada', tono: 'info', icono: 'join_inner' },
  ETF_EMITIDO: { label: 'ETF emitido, pendiente de entrega al AP', corto: 'ETF emitido', tono: 'info', icono: 'add_card' },
  PENDIENTE_FONDEO: { label: 'Pendiente de fondeo', tono: 'warning', icono: 'account_balance_wallet' },
  PENDIENTE_VERIFICACION: { label: 'Pendiente de verificación', corto: 'Pendiente de verif.', tono: 'info', icono: 'fact_check' },
  VERIFICADA: { label: 'Verificada, lista para liquidar', corto: 'Verificada', tono: 'info', icono: 'task_alt' },
  LIQUIDADA: { label: 'Liquidada', tono: 'success', icono: 'check_circle' },
  CERRADA: { label: 'Cerrada', tono: 'success', icono: 'verified' },
  DIFERIDA: { label: 'Diferida', tono: 'attention', icono: 'event_repeat' },
  REPROGRAMADA: { label: 'Reprogramada', tono: 'warning', icono: 'event_upcoming' },
  CAIDA: { label: 'Caída', tono: 'danger', icono: 'error' },
  FALLA_TOTAL: { label: 'Falla total', tono: 'danger', icono: 'dangerous' },
} satisfies Record<string, DefEstado>

/** Estados que piden atención: ordenan primero en el monitor (F07). */
export const ESTADOS_ATENCION = ['FALLA_TOTAL', 'CAIDA', 'DIFERIDA', 'PENDIENTE_FONDEO', 'REPROGRAMADA']

/** Estados finales: la orden ya no se mueve. */
export const ESTADOS_FINALES = ['CERRADA', 'CANCELADA', 'CAIDA', 'FALLA_TOTAL']

export const ESTADOS_INSTRUCCION = {
  NO_CARGADA: { label: 'No cargada', tono: 'neutral', icono: 'radio_button_unchecked' },
  PENDIENTE: { label: 'Pendiente', tono: 'info', icono: 'schedule' },
  MATCHEADA: { label: 'Matcheada', tono: 'info', icono: 'join_inner' },
  LIQUIDADA: { label: 'Liquidada', tono: 'success', icono: 'check_circle' },
  DIFERIDA: { label: 'Diferida', tono: 'warning', icono: 'event_repeat' },
  REPROGRAMADA: { label: 'Reprogramada', tono: 'warning', icono: 'event_repeat' },
  CANCELADA: { label: 'Cancelada', tono: 'muted', icono: 'block' },
} satisfies Record<string, DefEstado>

export const MATCHING = {
  SIN_CONTRAPARTE: { label: 'Sin contraparte', tono: 'neutral', icono: 'link_off' },
  PREMATCHEADA: { label: 'Prematcheada', tono: 'info', icono: 'hourglass_top' },
  MATCHEADA: { label: 'Matcheada', tono: 'success', icono: 'link' },
  DISCREPANCIA: { label: 'Discrepancia', tono: 'danger', icono: 'rule' },
} satisfies Record<string, DefEstado>

export const TIPOS_ORDEN = {
  CREACION: { label: 'Creación', slug: 'creacion', prefijo: 'CR', icono: 'add_circle', color: 'teal' },
  DESTRUCCION: { label: 'Destrucción', slug: 'destruccion', prefijo: 'RD', icono: 'remove_circle', color: 'orange' },
}

/** «Cargada por» — rol interviniente de una instrucción (Monitor de T1, Figma 2571:1807). */
export const INTERVINIENTES = ['AP', 'Caja', 'Emisor', 'Sistema']

/** Estados en curso: una orden de una rueda anterior que sigue en alguno
 *  todavía es «de hoy» (F06 §2: se muestra con su fecha de origen). */
export const ESTADOS_EN_CURSO = ['DIFERIDA', 'REPROGRAMADA', 'PENDIENTE_FONDEO', 'VINCULANTE', 'PENDIENTE_ENTREGA', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'LIQUIDADA']

/**
 * «REGISTRADA,VINCULANTE» (el `?estado=` que arma el Inicio) → los códigos
 * que existen en el catálogo, sin repetir. Un código desconocido se ignora:
 * un link viejo o mal escrito no deja la tabla filtrando por algo que no hay.
 */
export function estadosDesdeTexto(texto: string | null | undefined): string[] {
  return [...new Set(String(texto ?? '').split(',').map((e) => e.trim().toUpperCase()))].filter((e) => e in ESTADOS_ORDEN)
}

export const tipoDesdeSlug = (slug) =>
  Object.keys(TIPOS_ORDEN).find((k) => TIPOS_ORDEN[k].slug === slug) ?? null
