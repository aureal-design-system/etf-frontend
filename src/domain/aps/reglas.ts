/**
 * Reglas de autorización de APs (F03) — funciones puras.
 *
 * Doble rol (decisión de negocio, 16/10/2026): el Emisor de un ETF NO
 * puede ser AP de ese mismo ETF; sí puede ser AP de otro ETF (p. ej.
 * Balanz: Emisor de BLZCD y AP en ARGTR).
 */
export const MOTIVO_EMISOR_DEL_ETF = 'Es el Emisor de este ETF'

/** `null` si la entidad puede ser AP del ETF; si no, el motivo. */
export function bloqueoComoAp(entidadId: string, etf: { emisorId: string }): string | null {
  return entidadId === etf.emisorId ? MOTIVO_EMISOR_DEL_ETF : null
}
