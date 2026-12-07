/**
 * Aviso de la ventana de carga en «Órdenes» (AP), según la hora operativa.
 *
 * Función pura: recibe la jornada (`ventanaDe`) y decide los textos.
 *
 *   info ..... siempre: el estado de la ventana. Va en el Toggletip «i»
 *              junto al título de la tabla (mismo patrón que la tabla del
 *              PCF). Antes iba en un Message azul arriba del título.
 *   alerta ... sólo de 17:45 a 18:00: la ventana cierra, con cuenta
 *              regresiva. Pide atención, así que sigue en un Alert visible.
 *
 *   Día no hábil ............ no se cargan órdenes; próxima ventana
 *   Antes de las 10:30 ...... la ventana abre a las 10:30
 *   10:30 a 18:00 ........... ventana abierta hasta las 18:00 (diseño)
 *   17:45 a 18:00 ........... + Alert warning con cuenta regresiva
 *   Desde las 18:00 ......... las órdenes de hoy ya son vinculantes
 */
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import { fmtDiaCorto, fmtFecha } from '../../shared/format/format'
import { faltan } from '../pcf/avisosPcf'

export interface AlertaOrdenes {
  feedback: 'warning'
  titulo: string
  texto: string
}

export interface AvisosOrdenes {
  /** Estado de la ventana de carga, para el Toggletip del título. */
  info: { titulo: string; texto: string }
  /** Cierre inminente (17:45–18:00), para un Alert visible; si no, `null`. */
  alerta: AlertaOrdenes | null
  /** ¿Se puede abrir «Nueva orden»? */
  puedeCargar: boolean
}

const TITULO = 'Ventana de carga'
/** RN-01 (docs/reglas-de-negocio.md), para que el AP la sepa antes de intentar una segunda orden. */
const UNICIDAD = 'Una sola orden de cada tipo por ETF y por día: una de creación y una de destrucción.'

export function avisosDeOrdenes(v: Ventana): AvisosOrdenes {
  const t0 = fmtFecha(v.fecha)
  const proxima = v.proxima ? fmtDiaCorto(v.proxima) : 'el próximo día hábil'
  const { VENTANA_APERTURA: abre, VENTANA_CIERRE: cierra } = REGLAS

  switch (v.fase) {
    case 'NO_HABIL':
      return {
        info: { titulo: TITULO, texto: `Hoy no es día hábil: no se cargan órdenes. La próxima ventana de carga abre el ${proxima} a las ${abre}.` },
        alerta: null,
        puedeCargar: false,
      }
    case 'PRE_APERTURA':
      return {
        info: {
          titulo: TITULO,
          texto: `La ventana de carga de T0 (${t0}) abre a las ${abre} y cierra a las ${cierra}. Hasta el cierre vas a poder modificar o dar de baja tus órdenes; después quedan vinculantes. ${UNICIDAD}`,
        },
        alerta: null,
        puedeCargar: false,
      }
    case 'ABIERTA':
      return {
        info: {
          titulo: TITULO,
          texto: `Ventana de carga abierta hasta las ${cierra} de T0 (${t0}). Hasta ese horario podés modificar o dar de baja tus órdenes; después quedan vinculantes. ${UNICIDAD}`,
        },
        alerta: v.porCerrar
          ? {
              feedback: 'warning',
              titulo: `La ventana de carga cierra a las ${cierra}: faltan ${faltan(v.restanteMs ?? 0)}.`,
              texto: `Después de las ${cierra} tus órdenes de hoy quedan vinculantes: ya no se pueden modificar ni dar de baja.`,
            }
          : null,
        puedeCargar: true,
      }
    default:
      return {
        info: {
          titulo: TITULO,
          texto: `La ventana de carga de T0 (${t0}) cerró a las ${cierra}: tus órdenes de hoy ya son vinculantes. La próxima abre el ${proxima} a las ${abre}.`,
        },
        alerta: null,
        puedeCargar: false,
      }
  }
}
