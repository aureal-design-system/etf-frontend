/**
 * PCF (Portfolio Composition File): canasta, cash in lieu, márgenes y NAV.
 */
import type { Etf, Especie } from '../etf/types'

export type EstadoPcf = 'VALIDO' | 'RECHAZADO' | 'REEMPLAZADO' | 'SIN_PCF'
export type EstadoDistribucion = 'DISTRIBUIDO' | 'PENDIENTE' | 'ERROR'
/** Etapa de la jornada en la que el Emisor publica el PCF (ver ETAPAS_PCF). */
export type EtapaPcf = 'INICIO_JORNADA' | 'FIN_JORNADA'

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
  /** Total de cuotapartes del ETF en circulación. */
  totalCuotapartes: number | null
  /** ISO `YYYY-MM-DD`. */
  fechaLiquidacion: string | null
  /** Aforo, en % (10 → «10 %»). */
  aforo: number | null
  etapa: EtapaPcf | null
  composicion: Especie[]
  origen: string
  /** Historial: es el PCF que «PCF del día» presenta como vigente (ver `esVigente` de PcfVersion). */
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
  /**
   * Es el PCF que «PCF del día» presenta como vigente para el rol: la
   * última versión válida de hoy; con el de hoy inválido o en día no hábil,
   * el último válido (HU-1.2: un inválido no reemplaza al último válido).
   * El AP no ve el rechazo: para él sólo es vigente el válido de hoy.
   */
  esVigente: boolean
}
