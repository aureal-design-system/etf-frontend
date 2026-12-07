import type { HttpClient } from '../../../core/http/apiClient'
import type { Orden } from '../../../domain/orders/types'
import type { SettlementRepository } from './SettlementRepository'

export class HttpSettlementRepository implements SettlementRepository {
  constructor(private readonly http: HttpClient) {}

  async fechaPorDefecto() {
    const { fecha } = await this.http.get<{ fecha: string }>('/settlement/default-date')
    return fecha
  }

  monitor(fechaT1: string) {
    return this.http.get<Orden[]>('/settlement', { fecha: fechaT1 })
  }
}
