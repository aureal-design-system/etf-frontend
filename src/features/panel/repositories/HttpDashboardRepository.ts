import type { HttpClient } from '../../../core/http/apiClient'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import type { ContadoresOrdenes } from '../../../domain/orders/types'
import type { DashboardRepository, Tarea } from './DashboardRepository'

export class HttpDashboardRepository implements DashboardRepository {
  constructor(private readonly http: HttpClient) {}

  tareas() {
    return this.http.get<Tarea[]>('/dashboard/tareas')
  }

  pcfDeHoy() {
    return this.http.get<EtfConPcfHoy[]>('/dashboard/pcf')
  }

  contadores() {
    return this.http.get<ContadoresOrdenes>('/dashboard/contadores')
  }
}
