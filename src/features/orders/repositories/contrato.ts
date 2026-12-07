/**
 * Contrato de la API de órdenes — endpoints, lo que el backend tiene que
 * devolver (DTO) y su traducción al modelo del dominio.
 *
 * Las pantallas consumen el MODELO (`domain/orders/types`), nunca el DTO:
 * si el backend real difiere en algo (decimales como texto, campos
 * opcionales, nombres), se ajusta acá y en ningún otro lado.
 * Contrato completo con ejemplos y errores: docs/contratos-api/ordenes.md.
 *
 * Quién calcula qué: el BACKEND decide el estado de la orden y deriva sus
 * instrucciones, historial y situación (la orden avanza sola con el ciclo
 * de liquidación). El front sólo muestra y decide si se puede editar con
 * la hora operativa (`edicionDeOrden`).
 */
import type { CambiosOrden, EstadoOrden, NuevaOrden, Orden, OrdenDerivada, TipoOrden } from '../../../domain/orders/types'
import { aEtf, type EtfDto, type NumeroApi } from '../../pcf/repositories/contrato'

/** Rutas de la API de órdenes (prefijo `/api` lo agrega el cliente HTTP). */
export const ENDPOINTS_ORDENES = {
  /** `GET` — órdenes del alcance (AP: las propias). Query opcional: `fecha`, `tipo`, `desde` y `hasta` (T0, ISO, inclusive). */
  listar: '/orders',
  /** `GET` — una orden con su derivada (instrucciones, historial, situación). */
  detalle: (id: string) => `/orders/${encodeURIComponent(id)}`,
  /** `GET` — S3: la orden del día del AP para ETF + tipo, o `null`. Query: `etf`, `tipo`. */
  delDia: '/orders/del-dia',
  /** `POST` — alta. Cuerpo: `NuevaOrdenDto`. */
  alta: '/orders',
  /** `PATCH` — modificar la cantidad y el cash in lieu (antes de las 18:00 de T0). Cuerpo: `ModificarOrdenDto`. */
  modificar: (id: string) => `/orders/${encodeURIComponent(id)}`,
  /** `POST` — dar de baja (antes de las 18:00 de T0). */
  cancelar: (id: string) => `/orders/${encodeURIComponent(id)}/cancel`,
} as const

/** Lo que el backend deriva de la orden a la hora operativa. */
export interface OrdenDerivadaDto {
  estado: EstadoOrden
  /** ISO `YYYY-MM-DD`: el día del ciclo de liquidación. */
  t1: string
  unidades: NumeroApi
  cash: { monto: NumeroApi; aCargoDelAp: boolean; texto: string }
  cashTotal: NumeroApi
  especies: number
  vinculanteAt: string
  instrucciones: OrdenDerivada['instrucciones']
  historial: OrdenDerivada['historial']
  situacion: string
  requiereAccionDe: string[]
  progreso?: { liquidadas: number; total: number }
  escenario?: string
  diferimiento?: unknown
  reprogramacion?: unknown
  verificacion?: unknown
  cantidades?: unknown
  cashInLieu?: unknown
}

export interface OrdenDto {
  id: string
  tipo: TipoOrden
  etfId: string
  apId: string
  apNombre?: string
  umc: NumeroApi
  umcOriginal?: NumeroApi
  /** ISO `YYYY-MM-DD`. */
  fechaT0: string
  /** ISO local `YYYY-MM-DDTHH:mm`. */
  registradaAt: string
  registradaPor: string
  /** El PCF con el que se registró. */
  pcfId: string
  cashInLieu?: Record<string, NumeroApi>
  canceladaAt?: string
  canceladaPor?: string
  modificaciones?: { at: string; por: string; antes: NumeroApi; despues: NumeroApi }[]
  etf?: EtfDto
  derivada: OrdenDerivadaDto
}

/** Cuerpo de `POST /api/orders`. */
export interface NuevaOrdenDto {
  tipo: TipoOrden
  etfId: string
  umc: number
  pcfId: string | null
  /** Nominales por especie sustituible integrados en cash (sólo creación). */
  cashInLieu?: Record<string, number>
}

/**
 * Cuerpo de `PATCH /api/orders/:id`. `cashInLieu` reemplaza el declarado
 * completo (`{}` lo quita); si no viene, el backend conserva el que tenía.
 * El backend vuelve a validar los nominales contra el PCF de T0
 * (ETF_CASH_IN_LIEU) y la hora de corte (ETF_ORDER_BINDING).
 */
export interface ModificarOrdenDto {
  umc: number
  cashInLieu?: Record<string, number>
}

/* ─── Traducción DTO ↔ dominio ──────────────────────────────────────── */

const num = (v: NumeroApi): number => (typeof v === 'number' ? v : Number(String(v).replace(',', '.')))

const aDerivada = (d: OrdenDerivadaDto): OrdenDerivada => ({
  ...d,
  estado: d.estado as EstadoOrden,
  unidades: num(d.unidades),
  cashTotal: num(d.cashTotal),
  cash: { ...d.cash, monto: num(d.cash.monto) },
  instrucciones: d.instrucciones ?? [],
  historial: d.historial ?? [],
  requiereAccionDe: d.requiereAccionDe ?? [],
})

export const aOrden = (o: OrdenDto): Orden => ({
  id: o.id,
  tipo: o.tipo,
  etfId: o.etfId,
  apId: o.apId,
  apNombre: o.apNombre,
  umc: num(o.umc),
  umcOriginal: o.umcOriginal === undefined ? undefined : num(o.umcOriginal),
  fechaT0: o.fechaT0,
  registradaAt: o.registradaAt,
  registradaPor: o.registradaPor,
  pcfId: o.pcfId,
  cashInLieu: o.cashInLieu ? Object.fromEntries(Object.entries(o.cashInLieu).map(([t, n]) => [t, num(n)])) : undefined,
  canceladaAt: o.canceladaAt,
  canceladaPor: o.canceladaPor,
  modificaciones: o.modificaciones?.map((m) => ({ ...m, antes: num(m.antes), despues: num(m.despues) })),
  etf: o.etf ? aEtf(o.etf) : undefined,
  derivada: aDerivada(o.derivada),
})

export const aNuevaOrdenDto = (n: NuevaOrden): NuevaOrdenDto => ({
  tipo: n.tipo,
  etfId: n.etfId,
  umc: n.umc,
  pcfId: n.pcfId,
  ...(n.tipo === 'CREACION' && n.cashInLieu && Object.keys(n.cashInLieu).length ? { cashInLieu: n.cashInLieu } : null),
})

export const aModificarOrdenDto = (c: CambiosOrden): ModificarOrdenDto => ({
  umc: c.umc,
  ...(c.cashInLieu ? { cashInLieu: c.cashInLieu } : null),
})
