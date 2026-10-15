/**
 * Calendario de días hábiles — supuesto S9: lunes a viernes, menos los
 * feriados. Funciones puras: reciben la lista de feriados, no la buscan.
 *
 * TODO-BACKEND: el calendario de días hábiles debe venir del servidor
 * (DDL `MAE_DIA_HABIL`); hoy los feriados salen de `feriados.ts`.
 */
import { FERIADOS } from './feriados'
import { aDate, isoFecha } from '../../shared/format/format'

export function esHabil(iso, feriados = FERIADOS) {
  const d = aDate(iso)
  const dia = d.getDay()
  if (dia === 0 || dia === 6) return false
  return !feriados.some((f) => f.fecha === isoFecha(d))
}

export function feriadoDe(iso, feriados = FERIADOS) {
  return feriados.find((f) => f.fecha === iso) ?? null
}

/** Próximo día hábil estrictamente posterior. */
export function siguienteHabil(iso) {
  const d = aDate(iso)
  do d.setDate(d.getDate() + 1)
  while (!esHabil(isoFecha(d)))
  return isoFecha(d)
}

/** Día hábil anterior. */
export function anteriorHabil(iso) {
  const d = aDate(iso)
  do d.setDate(d.getDate() - 1)
  while (!esHabil(isoFecha(d)))
  return isoFecha(d)
}

/** El mismo día si es hábil; si no, el próximo hábil. */
export function habilDesde(iso) {
  return esHabil(iso) ? iso : siguienteHabil(iso)
}

/** Suma `n` días hábiles (n ≥ 0). `sumarHabiles(T1, 0) === T1`. */
export function sumarHabiles(iso, n) {
  let actual = habilDesde(iso)
  for (let i = 0; i < n; i += 1) actual = siguienteHabil(actual)
  return actual
}

/** Días hábiles en el intervalo cerrado [desde, hasta]. */
export function habilesEntre(desde, hasta) {
  if (desde > hasta) return 0
  let n = 0
  let actual = desde
  while (actual <= hasta) {
    if (esHabil(actual)) n += 1
    const d = aDate(actual)
    d.setDate(d.getDate() + 1)
    actual = isoFecha(d)
  }
  return n
}
