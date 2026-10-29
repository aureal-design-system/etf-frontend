/**
 * Formato es-AR — doc 02 §8.
 * `1.234.567,89`, fechas `dd/mm/aaaa`, horas `HH:mm` 24 h, montos con
 * moneda explícita. Las pantallas nunca formatean a mano: pasan por acá.
 *
 * Fechas: el front trabaja con strings ISO locales (`2026-10-14` y
 * `2026-10-14T11:05`) para no depender de la zona horaria del navegador.
 */

const numero2 = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const entero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })
const porcentaje1 = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export const fmtNumero = (n) => (n == null || Number.isNaN(n) ? '—' : numero2.format(n))
export const fmtEntero = (n) => (n == null || Number.isNaN(n) ? '—' : entero.format(n))
export const fmtPct = (n) => (n == null ? '—' : `${porcentaje1.format(n)} %`)

/** «$ 37.290,00». El signo lo explica el texto («a cargo del AP»), no el número.
 *  «$» y no «ARS»: es como escriben los montos los diseños en alta (Órdenes,
 *  PCF, modales); antes convivían los dos en la misma app. */
export const fmtMonto = (n, moneda = '$') => (n == null ? '—' : `${moneda} ${numero2.format(Math.abs(n))}`)

/** Monto con signo explícito, para tablas donde no hay leyenda al lado. */
export const fmtMontoConSigno = (n, moneda = '$') => {
  if (n == null) return '—'
  const signo = n < 0 ? '−' : ''
  return `${signo}${moneda} ${numero2.format(Math.abs(n))}`
}

/* ─── Fechas ───────────────────────────────────────────────────── */

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const DIAS_CORTOS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const pad = (n) => String(n).padStart(2, '0')

/** ISO local → Date (sin zona horaria). Acepta `YYYY-MM-DD` y `YYYY-MM-DDTHH:mm`. */
export function aDate(iso) {
  if (iso instanceof Date) return iso
  const [fecha, hora = '00:00'] = String(iso).split('T')
  const [y, m, d] = fecha.split('-').map(Number)
  const [hh, mm] = hora.split(':').map(Number)
  return new Date(y, m - 1, d, hh || 0, mm || 0)
}

/** Date → `YYYY-MM-DD`. */
export const isoFecha = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
/** Date → `YYYY-MM-DDTHH:mm`. */
export const isoFechaHora = (date) => `${isoFecha(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`

/** `14/10/2026` */
export const fmtFecha = (iso) => {
  if (!iso) return '—'
  const d = aDate(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
/** `14/10` */
export const fmtFechaCorta = (iso) => {
  if (!iso) return '—'
  const d = aDate(iso)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`
}
/** `mié 14/10` */
export const fmtDiaCorto = (iso) => `${DIAS_CORTOS[aDate(iso).getDay()]} ${fmtFechaCorta(iso)}`
/** `miércoles 14/10/2026` */
export const fmtDiaLargo = (iso) => `${DIAS[aDate(iso).getDay()]} ${fmtFecha(iso)}`
/** `Miércoles 14/10/2026` */
export const fmtDiaLargoTitulo = (iso) => {
  const s = fmtDiaLargo(iso)
  return s.charAt(0).toUpperCase() + s.slice(1)
}
/** `11:05` */
export const fmtHora = (isoOrDate) => {
  if (!isoOrDate) return '—'
  const d = aDate(isoOrDate)
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`
}
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const MESES_CORTOS = ['ene.', 'feb.', 'mar.', 'abr.', 'may.', 'jun.', 'jul.', 'ago.', 'sep.', 'oct.', 'nov.', 'dic.']

/** `14 de octubre de 2026` (Inicio del AP, Figma 2388:5081). */
export const fmtFechaLarga = (iso) => {
  if (!iso) return '—'
  const d = aDate(iso)
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`
}
/** `miércoles 14 de octubre de 2026` */
export const fmtDiaFechaLarga = (iso) => (iso ? `${DIAS[aDate(iso).getDay()]} ${fmtFechaLarga(iso)}` : '—')
/** `14 oct. 2026` */
export const fmtFechaMes = (iso) => {
  if (!iso) return '—'
  const d = aDate(iso)
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]} ${d.getFullYear()}`
}
/**
 * `9:42 a.m.` / `6:00 p.m.` — la hora como la escribe el Inicio del AP
 * (Figma 2388:5081). Acepta una fecha ISO, un Date o una hora `HH:mm`
 * (las de `REGLAS`). El resto de la app sigue en 24 h (`fmtHora`).
 */
export const fmtHora12 = (valor) => {
  if (!valor) return '—'
  const d = typeof valor === 'string' && /^\d{1,2}:\d{2}$/.test(valor) ? aDate(`2000-01-01T${valor}`) : aDate(valor)
  const h = d.getHours()
  return `${h % 12 || 12}:${pad(d.getMinutes())} ${h < 12 ? 'a.m.' : 'p.m.'}`
}

/** `14/10/2026 11:05` */
export const fmtFechaHora = (iso) => (iso ? `${fmtFecha(iso)} ${fmtHora(iso)}` : '—')
/** `14/10 11:05` */
export const fmtFechaHoraCorta = (iso) => (iso ? `${fmtFechaCorta(iso)} ${fmtHora(iso)}` : '—')

/** «6 h 40 min», «12 min», «menos de 1 min». */
export function fmtDuracion(ms) {
  if (ms <= 0) return '0 min'
  const totalMin = Math.floor(ms / 60000)
  if (totalMin < 1) return 'menos de 1 min'
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** «14:59» → minutos desde las 00:00. */
export const minutosDe = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Fecha ISO + «HH:mm» → Date. */
export const enHora = (isoDia, hhmm) => aDate(`${isoDia}T${hhmm}`)

/** Hace cuánto, en palabras cortas: «hace 5 min», «ayer», «09/10». */
export function fmtHace(iso, ahora) {
  const d = aDate(iso)
  const diff = ahora.getTime() - d.getTime()
  if (diff < 60000) return 'recién'
  const min = Math.floor(diff / 60000)
  if (min < 60) return `hace ${min} min`
  const h = Math.floor(min / 60)
  if (isoFecha(d) === isoFecha(ahora)) return `hace ${h} h`
  const ayer = new Date(ahora)
  ayer.setDate(ayer.getDate() - 1)
  if (isoFecha(d) === isoFecha(ayer)) return `ayer ${fmtHora(d)}`
  return fmtFechaHoraCorta(isoFechaHora(d))
}

/** «14/10/2026» (lo que se escribe en un campo de fecha) → «2026-10-14». `null` si no está completa. */
export function aIso(ddmmaaaa: string | null | undefined): string | null {
  const m = String(ddmmaaaa ?? '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}
