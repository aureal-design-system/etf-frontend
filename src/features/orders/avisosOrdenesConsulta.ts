/**
 * Aviso de la ventana de carga en las órdenes de los roles que sólo
 * consultan (Emisor: «Órdenes de los AP»; Caja: «Órdenes de todos los
 * ETF»), según la hora operativa. Función pura: recibe la jornada
 * (`ventanaDe`) y decide el texto del Message de arriba de la tabla.
 *
 * Es la versión de consulta de `avisosOrdenes` (AP): ni el Emisor ni Caja
 * cargan órdenes, así que habla de lo que pueden hacer «los AP», no «vos».
 * Caja ve todos los ETF: su texto lo dice («para todos los ETF»).
 *
 *   Día no hábil ....... no hay carga; próxima ventana
 *   Antes de abrir ..... la ventana abre a las 10:30
 *   Abierta ............ Emisor: «Ventana de carga de los AP abierta hasta
 *                        las 18:00 de T0 (…). Hasta ese horario los AP
 *                        pueden modificar o dar de baja sus órdenes.»
 *                        Caja: «Ventana de carga abierta hasta las 18:00 de
 *                        T0 (…) para todos los ETF. Hasta ese horario…»
 *                        (capturas)
 *   Desde las 18:00 .... las órdenes de hoy ya son vinculantes
 */
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import { fmtDiaCorto, fmtFecha } from '../../shared/format/format'

export type RolConsulta = 'EMISOR' | 'CAJA'

export function avisoVentanaConsulta(v: Ventana, rol: RolConsulta): string {
  const t0 = fmtFecha(v.fecha)
  const { VENTANA_APERTURA: abre, VENTANA_CIERRE: cierra } = REGLAS
  const todos = rol === 'CAJA' ? ' para todos los ETF' : ''
  switch (v.fase) {
    case 'NO_HABIL':
      return `Hoy no es día hábil: los AP no cargan órdenes. La próxima ventana de carga abre el ${v.proxima ? fmtDiaCorto(v.proxima) : 'próximo día hábil'} a las ${abre}.`
    case 'PRE_APERTURA':
      return `La ventana de carga de los AP de T0 (${t0}) abre a las ${abre} y cierra a las ${cierra}${todos}. Hasta el cierre los AP pueden modificar o dar de baja sus órdenes.`
    case 'ABIERTA':
      return rol === 'CAJA'
        ? `Ventana de carga abierta hasta las ${cierra} de T0 (${t0}) para todos los ETF. Hasta ese horario los AP pueden modificar o dar de baja sus órdenes.`
        : `Ventana de carga de los AP abierta hasta las ${cierra} de T0 (${t0}). Hasta ese horario los AP pueden modificar o dar de baja sus órdenes.`
    default:
      return `La ventana de carga de los AP de T0 (${t0}) cerró a las ${cierra}${todos}: las órdenes de hoy son vinculantes y ya no se pueden modificar ni dar de baja.`
  }
}
