import type { FilaComposicion, Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'

export interface PcfRepository {
  delDia(etfId: string): Promise<PcfDelDia>
  version(pcfId: string): Promise<PcfVersion>
  historial(etfId: string, desde?: string, hasta?: string): Promise<Pcf[]>
  /** S5: carga manual del Emisor. Responde la versión nueva (válida o rechazada). */
  cargar(etfId: string, filas: FilaComposicion[]): Promise<Pcf>
  /** Archivo CSV de una versión (F02). TODO-NEGOCIO: formatos (CSV / PDF). */
  csv(pcfId: string): Promise<string>
}
