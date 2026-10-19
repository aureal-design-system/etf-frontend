/**
 * Orden de creación / destrucción y su estado funcional.
 */
import type { Etf } from '../etf/types'

export type TipoOrden = 'CREACION' | 'DESTRUCCION'

export type EstadoOrden =
  | 'REGISTRADA'
  | 'VINCULANTE'
  | 'CANCELADA'
  | 'PENDIENTE_ENTREGA'
  | 'CANASTA_MATCHEADA'
  | 'ETF_EMITIDO'
  | 'PENDIENTE_FONDEO'
  | 'PENDIENTE_VERIFICACION'
  | 'VERIFICADA'
  | 'LIQUIDADA'
  | 'CERRADA'
  | 'DIFERIDA'
  | 'REPROGRAMADA'
  | 'CAIDA'
  | 'FALLA_TOTAL'

export interface InstruccionLiquidacion {
  id: string
  ordenId: string
  paso: number
  nombre: string
  cargadaPor: string
  origen: string
  destino: string
  especies: string | null
  unidades: number | null
  cash: number | null
  estado: string
  matching: string | null
  discrepancia: string | null
  cargadaAt: string | null
  liquidadaAt?: string | null
  [extra: string]: any
}

export interface HitoHistorial {
  estado: EstadoOrden
  at: string
  origen: string
  detalle: string
}

/**
 * Lo que el backend deriva de la orden a la hora operativa: estado,
 * coreografía de instrucciones, historial, situación y excepciones.
 */
export interface OrdenDerivada {
  estado: EstadoOrden
  t1: string
  unidades: number
  cash: { monto: number; aCargoDelAp: boolean; texto: string }
  cashTotal: number
  especies: number
  vinculanteAt: string
  instrucciones: InstruccionLiquidacion[]
  historial: HitoHistorial[]
  situacion: string
  requiereAccionDe: string[]
  progreso?: { liquidadas: number; total: number }
  escenario?: string
  diferimiento?: any
  reprogramacion?: any
  verificacion?: any
  cantidades?: any
  cashInLieu?: any
  [extra: string]: any
}

export interface Orden {
  id: string
  tipo: TipoOrden
  etfId: string
  apId: string
  apNombre?: string
  umc: number
  umcOriginal?: number
  fechaT0: string
  registradaAt: string
  registradaPor: string
  pcfId: string
  escenario?: string
  cashInLieu?: Record<string, number>
  canceladaAt?: string
  canceladaPor?: string
  modificaciones?: { at: string; por: string; antes: number; despues: number }[]
  etf?: Etf
  derivada: OrdenDerivada
}

/** Alta de una orden (F04, F05). `pcfId`: el PCF con el que se estimó (409 si cambió). */
export interface NuevaOrden {
  tipo: TipoOrden
  etfId: string
  umc: number
  pcfId: string | null
  /** Creación: nominales por especie sustituible que el AP integra en cash (cash in lieu, opcional). */
  cashInLieu?: Record<string, number>
}

/**
 * Modificación de una orden registrada (S2: hasta las 18:00 de T0): la
 * cantidad y, en creación, los títulos que el AP integra en efectivo.
 */
export interface CambiosOrden {
  umc: number
  /** Creación: nominales por especie sustituible integrados en cash. `{}` quita los que tenía; sin el campo, no se tocan. */
  cashInLieu?: Record<string, number>
}

export interface ContadoresOrdenes {
  total: number
  registradas: number
  vinculantes: number
  enLiquidacion: number
  liquidadas: number
  diferidas: number
  fallidas: number
}
