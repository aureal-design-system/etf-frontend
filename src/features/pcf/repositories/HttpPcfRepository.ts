import type { HttpClient } from '../../../core/http/apiClient'
import type { Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'
import type { PcfRepository } from './PcfRepository'

export class HttpPcfRepository implements PcfRepository {
  constructor(private readonly http: HttpClient) {}

  delDia(etfId: string) {
    return this.http.get<PcfDelDia>(`/pcf/${encodeURIComponent(etfId)}`)
  }

  version(pcfId: string) {
    return this.http.get<PcfVersion>(`/pcf/versions/${encodeURIComponent(pcfId)}`)
  }

  historial(etfId: string, desde?: string, hasta?: string) {
    return this.http.get<Pcf[]>(`/pcf/${encodeURIComponent(etfId)}/history`, { desde, hasta })
  }

  csv(pcfId: string) {
    return this.http.getTexto(`/pcf/versions/${encodeURIComponent(pcfId)}/csv`)
  }
}
