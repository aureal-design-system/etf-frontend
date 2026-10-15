import type { NuevaOrden, Orden, TipoOrden } from '../../../domain/orders/types'

export interface FiltrosOrdenes {
  fecha?: string
  tipo?: TipoOrden
}

export interface OrdersRepository {
  listar(filtros?: FiltrosOrdenes): Promise<Orden[]>
  obtener(id: string): Promise<Orden>
  /** S3: la orden del día del AP para ETF + tipo (o `null`). */
  delDia(etfId: string, tipo: TipoOrden): Promise<Orden | null>
  registrar(datos: NuevaOrden): Promise<Orden>
  modificar(id: string, cambios: { umc: number }): Promise<Orden>
  cancelar(id: string): Promise<Orden>
}
