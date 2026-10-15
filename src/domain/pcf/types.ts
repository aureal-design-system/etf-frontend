/**
 * PCF (Portfolio Composition File): canasta, cash in lieu, márgenes y NAV.
 */
import type { Etf, Especie } from '../etf/types'

export type EstadoPcf = 'VALIDO' | 'RECHAZADO' | 'REEMPLAZADO' | 'SIN_PCF'
export type EstadoDistribucion = 'DISTRIBUIDO' | 'PENDIENTE' | 'ERROR'

export interface Pcf {
  id: string
  etfId: string
  fecha: string
  version: number
  recibidoAt: string
  estado: EstadoPcf
  motivoRechazo: string | null
  especiesAfectadas: string[]
  distribucion: EstadoDistribucion | null
  detalleDistribucion?: string | null
  /** Cash component por UMC (positivo: lo paga el AP en creación). */
  cashComponentPorUmc: number
  composicion: Especie[]
  origen: string
  esVigente?: boolean
}

/** Una especie valuada: valor, % del portfolio y valor de integración en cash. */
export interface EspecieValuada extends Especie {
  valor: number | null
  pct: number | null
  valorCash: number | null
}

/** Valuación por UMC (NAV = canasta + cash component). */
export interface Valuacion {
  filas: EspecieValuada[]
  valorCanasta: number
  cashComponentPorUmc: number
  navUmc: number
  navUnidad: number
  unidadesPorUmc: number
  especies: number
  sustituibles: number
  noSustituibles: number
}

/** PCF del día de un ETF, como lo ve el rol activo (F02). */
export interface PcfDelDia {
  etf: Etf
  fecha: string
  habil: boolean
  estado: EstadoPcf
  pcf: Pcf | null
  valuacion: Valuacion | null
  versionesDelDia: Pcf[]
  /** HU-1.3: el último válido de otro día, rotulado «No vigente». */
  ultimoValido: Pcf | null
}

/** Una versión puntual del PCF (historial, en modo lectura). */
export interface PcfVersion {
  etf: Etf
  pcf: Pcf
  valuacion: Valuacion
  esHoy: boolean
}

/** Una fila de la composición leída de un archivo (carga del Emisor, S5). */
export type FilaComposicion = Omit<Especie, 'faltantes'>
