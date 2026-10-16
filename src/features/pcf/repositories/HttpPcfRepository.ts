import type { HttpClient } from '../../../core/http/apiClient'
import type { Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'
import { aPcf, aPcfDelDia, aPcfVersion, type PcfDelDiaDto, type PcfDto, type PcfVersionDto } from './contrato'
import type { PcfRepository } from './PcfRepository'

/** Implementación HTTP: pide a la API y traduce el DTO al modelo (`contrato.ts`). */
export class HttpPcfRepository implements PcfRepository {
  constructor(private readonly http: HttpClient) {}

  async delDia(etfId: string): Promise<PcfDelDia> {
    return aPcfDelDia(await this.http.get<PcfDelDiaDto>(`/pcf/${encodeURIComponent(etfId)}`))
  }

  async version(pcfId: string): Promise<PcfVersion> {
    return aPcfVersion(await this.http.get<PcfVersionDto>(`/pcf/versions/${encodeURIComponent(pcfId)}`))
  }

  async historial(etfId: string, desde?: string, hasta?: string): Promise<Pcf[]> {
    const lista = await this.http.get<(PcfDto & { esVigente?: boolean })[]>(`/pcf/${encodeURIComponent(etfId)}/history`, { desde, hasta })
    return lista.map((p) => ({ ...aPcf(p), esVigente: p.esVigente }))
  }

  csv(pcfId: string) {
    return this.http.getTexto(`/pcf/versions/${encodeURIComponent(pcfId)}/csv`)
  }
}
