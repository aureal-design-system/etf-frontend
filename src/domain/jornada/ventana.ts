/**
 * Jornada operativa — ventana de carga de órdenes y ciclo de liquidación
 * (doc 03 §6). Funciones puras: reciben la hora, no la leen.
 */
import type { Feriado } from './feriados'
import { REGLAS } from './reglas'
import { esHabil, feriadoDe, siguienteHabil, anteriorHabil } from './calendario'
import { enHora, fmtDiaCorto, fmtDuracion, isoFecha, minutosDe } from '../../shared/format/format'

/* ─── Jornada ─────────────────────────────────────────────────────── */

export type FaseVentana = 'NO_HABIL' | 'PRE_APERTURA' | 'ABIERTA' | 'VINCULANTE'

/** Estado de la ventana del día. Los campos opcionales dependen de la fase. */
export interface Ventana {
  fase: FaseVentana
  fecha: string
  proxima: string
  abierta: boolean
  feriado?: Feriado | null
  apertura?: Date
  cierre?: Date
  /** PRE_APERTURA: cuánto falta para abrir. */
  faltaMs?: number
  /** ABIERTA: cuánto falta para el cierre. */
  restanteMs?: number
  /** ABIERTA: dentro del aviso de cierre (REGLAS.AVISO_CIERRE_MIN). */
  porCerrar?: boolean
}

export type FaseCiclo = 'NO_HABIL' | 'ANTES' | 'EN_CURSO' | 'POST_CICLO' | 'TERMINADO'

export interface Ciclo {
  fase: FaseCiclo
  fecha: string
  t0?: string
}

/**
 * Estado de la ventana de carga de órdenes del día (doc 03 §6).
 * fase: NO_HABIL · PRE_APERTURA · ABIERTA · VINCULANTE
 */
export function ventanaDe(ahora: Date): Ventana {
  const fecha = isoFecha(ahora)
  const proxima = siguienteHabil(fecha)
  if (!esHabil(fecha)) {
    return { fase: 'NO_HABIL', fecha, proxima, feriado: feriadoDe(fecha), abierta: false }
  }
  const apertura = enHora(fecha, REGLAS.VENTANA_APERTURA)
  const cierre = enHora(fecha, REGLAS.VENTANA_CIERRE)
  const base = { fecha, proxima, apertura, cierre }
  if (ahora < apertura) return { ...base, fase: 'PRE_APERTURA', abierta: false, faltaMs: apertura.getTime() - ahora.getTime() }
  if (ahora < cierre) {
    const restanteMs = cierre.getTime() - ahora.getTime()
    return {
      ...base,
      fase: 'ABIERTA',
      abierta: true,
      restanteMs,
      porCerrar: restanteMs <= REGLAS.AVISO_CIERRE_MIN * 60000,
    }
  }
  return { ...base, fase: 'VINCULANTE', abierta: false }
}

/**
 * Ciclo de liquidación de T1 para las órdenes del día hábil anterior.
 * fase: NO_HABIL · ANTES · EN_CURSO · POST_CICLO · TERMINADO
 */
export function cicloDe(ahora: Date): Ciclo {
  const fecha = isoFecha(ahora)
  if (!esHabil(fecha)) return { fase: 'NO_HABIL', fecha }
  const m = ahora.getHours() * 60 + ahora.getMinutes()
  const t0 = anteriorHabil(fecha)
  if (m < minutosDe(REGLAS.CICLO_INICIO)) return { fase: 'ANTES', fecha, t0 }
  if (m < minutosDe(REGLAS.CICLO_FIN)) return { fase: 'EN_CURSO', fecha, t0 }
  if (m < minutosDe(REGLAS.POST_CICLO_FIN)) return { fase: 'POST_CICLO', fecha, t0 }
  return { fase: 'TERMINADO', fecha, t0 }
}

/** Texto del estado de la ventana del día (doc 03 §6). */
export function textoVentana(v: Ventana): string {
  switch (v.fase) {
    case 'NO_HABIL':
      return `Día no hábil${v.feriado ? ` (${v.feriado.nombre})` : ''}. La próxima jornada es el ${fmtDiaCorto(v.proxima)}.`
    case 'PRE_APERTURA':
      return `Las órdenes se habilitan a las ${REGLAS.VENTANA_APERTURA}.`
    case 'ABIERTA':
      return v.porCerrar
        ? `La ventana cierra a las ${REGLAS.VENTANA_CIERRE}: faltan ${fmtDuracion(v.restanteMs)}.`
        : `Ventana abierta hasta las ${REGLAS.VENTANA_CIERRE}.`
    case 'VINCULANTE':
      return 'Las órdenes de hoy ya son vinculantes.'
    default:
      return ''
  }
}

export function textoCiclo(c: Ciclo): string | null {
  if (c.fase === 'EN_CURSO') return `Ciclo de liquidación en curso (${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}).`
  if (c.fase === 'POST_CICLO') return `Post-ciclo: distribución y cancelación de unidades (hasta las ${REGLAS.POST_CICLO_FIN}).`
  return null
}

export const isWithinWindow = (ahora: Date): boolean => ventanaDe(ahora).abierta

