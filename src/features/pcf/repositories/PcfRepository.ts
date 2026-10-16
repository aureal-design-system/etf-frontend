import type { Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'

export interface PcfRepository {
  delDia(etfId: string): Promise<PcfDelDia>
  version(pcfId: string): Promise<PcfVersion>
  historial(etfId: string, desde?: string, hasta?: string): Promise<Pcf[]>
  /** Archivo CSV de una versión (F02). TODO-NEGOCIO: formatos (CSV / PDF). */
  csv(pcfId: string): Promise<string>
}
