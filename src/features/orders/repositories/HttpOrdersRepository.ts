import type { HttpClient } from '../../../core/http/apiClient'
import type { CambiosOrden, NuevaOrden, Orden, TipoOrden } from '../../../domain/orders/types'
import { aModificarOrdenDto, aNuevaOrdenDto, aOrden, ENDPOINTS_ORDENES as E, type OrdenDto } from './contrato'
import type { FiltrosOrdenes, OrdersRepository } from './OrdersRepository'

/**
 * Implementación HTTP de órdenes: pide a la API (`ENDPOINTS_ORDENES`) y
 * traduce el DTO al modelo. Con `VITE_USE_MOCKS=true` responde la API
 * mock (MSW, `mocks/handlers/orders.ts`) con el mismo contrato: para
 * integrar el backend real no hay que tocar este archivo.
 */
export class HttpOrdersRepository implements OrdersRepository {
  constructor(private readonly http: HttpClient) {}

  async listar(filtros: FiltrosOrdenes = {}): Promise<Orden[]> {
    return (await this.http.get<OrdenDto[]>(E.listar, { ...filtros })).map(aOrden)
  }

  async obtener(id: string): Promise<Orden> {
    return aOrden(await this.http.get<OrdenDto>(E.detalle(id)))
  }

  async delDia(etfId: string, tipo: TipoOrden): Promise<Orden | null> {
    const dto = await this.http.get<OrdenDto | null>(E.delDia, { etf: etfId, tipo })
    return dto ? aOrden(dto) : null
  }

  async registrar(datos: NuevaOrden): Promise<Orden> {
    return aOrden(await this.http.post<OrdenDto>(E.alta, aNuevaOrdenDto(datos)))
  }

  async modificar(id: string, cambios: CambiosOrden): Promise<Orden> {
    return aOrden(await this.http.patch<OrdenDto>(E.modificar(id), aModificarOrdenDto(cambios)))
  }

  async cancelar(id: string): Promise<Orden> {
    return aOrden(await this.http.post<OrdenDto>(E.cancelar(id)))
  }
}
