import type { Orden } from '../../../domain/orders/types'

export interface SettlementRepository {
  /** La jornada T1 actual (la define el servidor). */
  fechaPorDefecto(): Promise<string>
  /** Órdenes del ciclo T1 con sus instrucciones, las que piden atención primero. */
  monitor(fechaT1: string): Promise<Orden[]>
}
