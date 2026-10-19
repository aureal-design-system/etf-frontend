import type { CambiosOrden, NuevaOrden, Orden, TipoOrden } from '../../../domain/orders/types'

export interface FiltrosOrdenes {
  fecha?: string
  tipo?: TipoOrden
  /** Rango de T0 (ISO, inclusive): el historial pide los últimos 3 meses. */
  desde?: string
  hasta?: string
}

export interface OrdersRepository {
  listar(filtros?: FiltrosOrdenes): Promise<Orden[]>
  obtener(id: string): Promise<Orden>
  /** S3: la orden del día del AP para ETF + tipo (o `null`). */
  delDia(etfId: string, tipo: TipoOrden): Promise<Orden | null>
  registrar(datos: NuevaOrden): Promise<Orden>
  /** S2: cantidad y, en creación, títulos en efectivo — hasta las 18:00 de T0. */
  modificar(id: string, cambios: CambiosOrden): Promise<Orden>
  cancelar(id: string): Promise<Orden>
}
