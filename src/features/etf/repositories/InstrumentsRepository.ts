import type { Accion } from '../../../domain/access/permissions'
import type { EtfConPcfHoy } from '../../../domain/etf/types'

export interface InstrumentsRepository {
  /** ETFs del alcance del usuario para una acción, con el estado del PCF de hoy. */
  enAlcance(accion: Accion): Promise<EtfConPcfHoy[]>
}
