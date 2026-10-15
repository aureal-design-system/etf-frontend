import type { HttpClient } from '../../../core/http/apiClient'
import type { FilaComposicion, Pcf, PcfDelDia, PcfVersion } from '../../../domain/pcf/types'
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

  cargar(etfId: string, filas: FilaComposicion[]) {
    return this.http.post<Pcf>(`/pcf/${encodeURIComponent(etfId)}`, { filas })
  }

  csv(pcfId: string) {
    return this.http.getTexto(`/pcf/versions/${encodeURIComponent(pcfId)}/csv`)
  }
}
