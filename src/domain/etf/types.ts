/**
 * Instrumento (ETF) y sus especies — modelo del dominio.
 * TODO-BACKEND: maestro de ETFs con su emisor y unidades por UMC.
 */
import type { EstadoPcf, Valuacion } from '../pcf/types'

export interface Etf {
  /** Ticker del ETF. */
  id: string
  nombre: string
  emisorId: string
  /** Nombre del Emisor (lo resuelve el backend). */
  emisor?: string
  unidadesPorUmc: number
  moneda: string
  depositaria: string
}

/** Una especie de la canasta (composición del PCF). */
export interface Especie {
  ticker: string
  isin: string | null
  descripcion: string
  codigoCV: string
  nominalPorUmc: number | null
  precioCierre: number
  integrableCash: boolean
  margen: number | null
  fechaVigencia: string
  /** Campos mínimos que faltan (HU-1.2). */
  faltantes?: string[]
}

/** Un ETF del alcance con el estado de su PCF de hoy (Panel, PCF, alta de órdenes). */
export interface EtfConPcfHoy extends Etf {
  pcfHoy: {
    estado: EstadoPcf
    recibidoAt: string | null
    version: number | null
    distribucion: string | null
    valuacion: Valuacion | null
  }
}
