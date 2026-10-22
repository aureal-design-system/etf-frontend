/**
 * Aviso de la ventana de carga en «Órdenes de los AP» (Emisor), según la
 * hora operativa. Función pura: recibe la jornada (`ventanaDe`) y decide
 * el texto del Message de arriba de la tabla.
 *
 * Es la versión del Emisor de `avisosOrdenes` (AP): el Emisor no carga
 * órdenes, así que habla de lo que pueden hacer «los AP», no «vos».
 *
 *   Día no hábil ....... no hay carga; próxima ventana
 *   Antes de abrir ..... la ventana abre a las 10:30
 *   Abierta ............ «Ventana de carga de los AP abierta hasta las 18:00
 *                        de T0 (…). Hasta ese horario los AP pueden
 *                        modificar o dar de baja sus órdenes.» (captura)
 *   Desde las 18:00 .... las órdenes de hoy ya son vinculantes
 */
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import { fmtDiaCorto, fmtFecha } from '../../shared/format/format'

export function avisoVentanaEmisor(v: Ventana): string {
  const t0 = fmtFecha(v.fecha)
  const { VENTANA_APERTURA: abre, VENTANA_CIERRE: cierra } = REGLAS
  switch (v.fase) {
    case 'NO_HABIL':
      return `Hoy no es día hábil: los AP no cargan órdenes. La próxima ventana de carga abre el ${v.proxima ? fmtDiaCorto(v.proxima) : 'próximo día hábil'} a las ${abre}.`
    case 'PRE_APERTURA':
      return `La ventana de carga de los AP de T0 (${t0}) abre a las ${abre} y cierra a las ${cierra}. Hasta el cierre los AP pueden modificar o dar de baja sus órdenes.`
    case 'ABIERTA':
      return `Ventana de carga de los AP abierta hasta las ${cierra} de T0 (${t0}). Hasta ese horario los AP pueden modificar o dar de baja sus órdenes.`
    default:
      return `La ventana de carga de los AP de T0 (${t0}) cerró a las ${cierra}: las órdenes de hoy son vinculantes y ya no se pueden modificar ni dar de baja.`
  }
}
