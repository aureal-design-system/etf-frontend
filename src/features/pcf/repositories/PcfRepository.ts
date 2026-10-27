import type { Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'

export interface PcfRepository {
  delDia(etfId: string): Promise<PcfDelDia>
  version(pcfId: string): Promise<PcfVersion>
  historial(etfId: string, desde?: string, hasta?: string): Promise<Pcf[]>
  // Sin `csv`: la descarga del PCF se arma en el navegador con lo que muestra
  // la pantalla (PcfPage, `csvDeLaVersion`). TODO-NEGOCIO: si el archivo
  // tiene que ser el oficial del Emisor, vuelve a ser un endpoint.
}
