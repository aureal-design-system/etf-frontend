/**
 * Aviso de la ventana de carga en «Órdenes» (AP), según la hora operativa.
 *
 * Función pura: recibe la jornada (`ventanaDe`) y decide el texto y el
 * componente. Lo informativo va en un Message del kit (el del maquetado,
 * arriba del título); lo que pide atención, en un Alert.
 *
 *   Día no hábil ............ Message · no se cargan órdenes; próxima ventana
 *   Antes de las 10:30 ...... Message · la ventana abre a las 10:30
 *   10:30 a 17:45 ........... Message · ventana abierta hasta las 18:00 (diseño)
 *   17:45 a 18:00 ........... Alert warning · cierra, con cuenta regresiva
 *   Desde las 18:00 ......... Message · las órdenes de hoy ya son vinculantes
 */
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import { fmtDiaCorto, fmtFecha } from '../../shared/format/format'
import { faltan } from '../pcf/avisosPcf'

export type AvisoOrdenes =
  | { componente: 'message'; texto: string }
  | { componente: 'alert'; feedback: 'warning'; titulo: string; texto: string }

export interface AvisosOrdenes {
  aviso: AvisoOrdenes
  /** ¿Se puede abrir «Nueva orden»? */
  puedeCargar: boolean
}

export function avisosDeOrdenes(v: Ventana): AvisosOrdenes {
  const t0 = fmtFecha(v.fecha)
  const proxima = v.proxima ? fmtDiaCorto(v.proxima) : 'el próximo día hábil'
  const { VENTANA_APERTURA: abre, VENTANA_CIERRE: cierra } = REGLAS

  switch (v.fase) {
    case 'NO_HABIL':
      return {
        aviso: { componente: 'message', texto: `Hoy no es día hábil: no se cargan órdenes. La próxima ventana de carga abre el ${proxima} a las ${abre}.` },
        puedeCargar: false,
      }
    case 'PRE_APERTURA':
      return {
        aviso: {
          componente: 'message',
          texto: `La ventana de carga de T0 (${t0}) abre a las ${abre} y cierra a las ${cierra}. Hasta el cierre vas a poder modificar o dar de baja tus órdenes; después quedan vinculantes.`,
        },
        puedeCargar: false,
      }
    case 'ABIERTA':
      return {
        aviso: v.porCerrar
          ? {
              componente: 'alert',
              feedback: 'warning',
              titulo: `La ventana de carga cierra a las ${cierra}: faltan ${faltan(v.restanteMs ?? 0)}.`,
              texto: `Después de las ${cierra} tus órdenes de hoy quedan vinculantes: ya no se pueden modificar ni dar de baja.`,
            }
          : {
              componente: 'message',
              texto: `Ventana de carga abierta hasta las ${cierra} de T0 (${t0}). Hasta ese horario podés modificar o dar de baja tus órdenes; después quedan vinculantes.`,
            },
        puedeCargar: true,
      }
    default:
      return {
        aviso: {
          componente: 'message',
          texto: `La ventana de carga de T0 (${t0}) cerró a las ${cierra}: tus órdenes de hoy ya son vinculantes. La próxima abre el ${proxima} a las ${abre}.`,
        },
        puedeCargar: false,
      }
  }
}
