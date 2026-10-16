/**
 * Avisos del PCF del día según la hora operativa (F02, doc 03 §6).
 *
 * Una sola función decide qué mensaje ve el AP y qué dice la tabla vacía,
 * a partir de la jornada (`ventanaDe`) y de si hay PCF vigente. Es pura:
 * recibe la hora, no la lee, así cada franja se puede verificar moviendo
 * la hora simulada.
 *
 *   Día no hábil ............................ informative · sin PCF ni órdenes
 *   Hábil, sin PCF, antes de las 10:00 ...... informative · el Emisor todavía no lo publicó
 *   Hábil, sin PCF, desde las 10:00 ......... error · operatoria suspendida
 *   PCF vigente, antes de las 10:30 ......... informative · las órdenes se habilitan a las 10:30
 *   PCF vigente, 10:30 a 17:45 .............. (sin aviso) · se opera
 *   PCF vigente, 17:45 a 18:00 .............. warning · la ventana cierra (cuenta regresiva)
 *   PCF vigente, desde las 18:00 ............ informative · las órdenes de hoy ya son vinculantes
 *
 * HU-1.3: sin PCF válido hoy no se muestra el de otro día; al AP no se le
 * da el detalle técnico de un rechazo (ve lo mismo que «sin PCF»).
 */
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import { fmtDiaCorto, fmtDuracion, minutosDe } from '../../shared/format/format'

export interface Aviso {
  feedback: 'informative' | 'warning' | 'error'
  titulo: string
  texto: string
}

export interface AvisosPcf {
  /** El Alert de la página (`null`: no hace falta decir nada). */
  aviso: Aviso | null
  /** Textos de la tabla vacía (sólo sin PCF vigente). */
  vacio: { titulo: string; texto: string }
  /** ¿Se puede abrir «Nueva orden»? */
  puedeCargar: boolean
}

interface Entrada {
  ahora: Date
  ventana: Ventana
  /** Hay PCF válido del día (con valuación). */
  vigente: boolean
  etfId: string
}

const VACIO_POR_DEFECTO = {
  titulo: 'Todavía no hay composición para mostrar',
  texto: 'La canasta aparece acá cuando el Emisor publique el PCF de T0 y supere la validación.',
}

const VENTANA = `de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}`

/** Cuenta regresiva: se redondea hacia arriba (a las 17:50:20 «faltan 10 min», no 9). */
export const faltan = (ms: number) => fmtDuracion(Math.ceil(ms / 60000) * 60000)

export function avisosDelPcf({ ahora, ventana: v, vigente, etfId }: Entrada): AvisosPcf {
  const minutos = ahora.getHours() * 60 + ahora.getMinutes()
  const proxima = v.proxima ? fmtDiaCorto(v.proxima) : 'el próximo día hábil'

  if (v.fase === 'NO_HABIL') {
    return {
      aviso: {
        feedback: 'informative',
        titulo: `Hoy no es día hábil${v.feriado ? ` (${v.feriado.nombre})` : ''}: no hay PCF ni se cargan órdenes.`,
        texto: `La próxima jornada es el ${proxima}: el Emisor publica el PCF antes de las ${REGLAS.PCF_LIMITE_PUBLICACION} y las órdenes se cargan ${VENTANA}.`,
      },
      vacio: { titulo: 'Hoy no hay composición para mostrar', texto: 'En los días no hábiles no se publica PCF.' },
      puedeCargar: false,
    }
  }

  if (!vigente) {
    if (minutos < minutosDe(REGLAS.PCF_LIMITE_PUBLICACION)) {
      return {
        aviso: {
          feedback: 'informative',
          titulo: `El PCF de ${etfId} de hoy todavía no se publicó.`,
          texto: `El Emisor lo publica antes de las ${REGLAS.PCF_LIMITE_PUBLICACION}; la pantalla se actualiza sola cuando llegue. Las órdenes se cargan ${VENTANA}.`,
        },
        vacio: VACIO_POR_DEFECTO,
        puedeCargar: false,
      }
    }
    return {
      aviso: {
        feedback: 'error',
        titulo: `${etfId} no tiene PCF válido hoy: la operatoria está suspendida.`,
        texto: `No se pueden cargar órdenes de ${etfId} hasta que el Emisor publique un PCF válido. Si llega más tarde, la pantalla se actualiza sola.`,
      },
      vacio: VACIO_POR_DEFECTO,
      puedeCargar: false,
    }
  }

  switch (v.fase) {
    case 'PRE_APERTURA':
      return {
        aviso: {
          feedback: 'informative',
          titulo: `Las órdenes se habilitan a las ${REGLAS.VENTANA_APERTURA}.`,
          texto: `Faltan ${faltan(v.faltaMs ?? 0)}. Mientras tanto podés consultar el PCF vigente.`,
        },
        vacio: VACIO_POR_DEFECTO,
        puedeCargar: false,
      }
    case 'ABIERTA':
      return {
        aviso: v.porCerrar
          ? {
              feedback: 'warning',
              titulo: `La ventana de órdenes cierra a las ${REGLAS.VENTANA_CIERRE}: faltan ${faltan(v.restanteMs ?? 0)}.`,
              texto: `Después de las ${REGLAS.VENTANA_CIERRE} las órdenes de hoy son vinculantes: ya no se pueden cargar, modificar ni dar de baja.`,
            }
          : null,
        vacio: VACIO_POR_DEFECTO,
        puedeCargar: true,
      }
    default:
      return {
        aviso: {
          feedback: 'informative',
          titulo: `La ventana de órdenes de hoy cerró a las ${REGLAS.VENTANA_CIERRE}.`,
          texto: `Las órdenes de hoy ya son vinculantes. La próxima ventana abre el ${proxima} a las ${REGLAS.VENTANA_APERTURA}.`,
        },
        vacio: VACIO_POR_DEFECTO,
        puedeCargar: false,
      }
  }
}
