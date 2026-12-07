import type { EtfConPcfHoy } from '../../../domain/etf/types'
import type { ContadoresOrdenes } from '../../../domain/orders/types'

/** Una tarea de «Para hoy» con su acceso directo (F01). */
export interface Tarea {
  id: string
  tono: 'danger' | 'warning' | 'info'
  texto: string
  accion: string
  destino: string
  autorizacionId?: string
}

export interface DashboardRepository {
  tareas(): Promise<Tarea[]>
  pcfDeHoy(): Promise<EtfConPcfHoy[]>
  /** `etfId`: sólo las órdenes de ese ETF (Emisor con más de uno: el ETF activo de Órdenes). */
  contadores(etfId?: string | null): Promise<ContadoresOrdenes>
}
