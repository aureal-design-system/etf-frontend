import type { HttpClient } from '../../../core/http/apiClient'
import type { NuevaOrden, Orden, TipoOrden } from '../../../domain/orders/types'
import type { FiltrosOrdenes, OrdersRepository } from './OrdersRepository'

export class HttpOrdersRepository implements OrdersRepository {
  constructor(private readonly http: HttpClient) {}

  listar(filtros: FiltrosOrdenes = {}) {
    return this.http.get<Orden[]>('/orders', { ...filtros })
  }

  obtener(id: string) {
    return this.http.get<Orden>(`/orders/${encodeURIComponent(id)}`)
  }

  delDia(etfId: string, tipo: TipoOrden) {
    return this.http.get<Orden | null>('/orders/del-dia', { etf: etfId, tipo })
  }

  registrar(datos: NuevaOrden) {
    return this.http.post<Orden>('/orders', datos)
  }

  modificar(id: string, cambios: { umc: number }) {
    return this.http.patch<Orden>(`/orders/${encodeURIComponent(id)}`, cambios)
  }

  cancelar(id: string) {
    return this.http.post<Orden>(`/orders/${encodeURIComponent(id)}/cancel`)
  }
}
