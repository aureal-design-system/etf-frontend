/**
 * MOCK: el 403 de una acción de AP sobre un ETF fuera de su alcance, con
 * el motivo que corresponde a su historia en ese ETF (no siempre «ya no»):
 *
 *   revocada            → «Ya no estás autorizado como AP en X.»
 *   pendiente de Caja   → «Tu autorización como AP en X está pendiente…»
 *   rechazada por Caja  → «Caja rechazó tu autorización como AP en X.»
 *   nunca la tuvo       → «No estás autorizado como AP en X.»
 *
 * Lo usa el alta de órdenes (`handlers/orders.ts`, `validarAlta`).
 */
import type { ContextoAcceso } from '../../domain/access/permissions'
import { autorizacionesVigentes } from '../db'
import { prohibido } from './errors'

export function sinAutorizacionAp(session: ContextoAcceso, etfId: string) {
  const ultima = autorizacionesVigentes()
    .filter((a) => a.entidadId === session.user.entityId && a.etfId === etfId)
    .sort((a, b) => ((a.resueltaAt ?? a.solicitadaAt) < (b.resueltaAt ?? b.solicitadaAt) ? 1 : -1))[0]
  switch (ultima?.estado) {
    case 'REVOCADA':
      return prohibido(`Ya no estás autorizado como AP en ${etfId}: se revocó tu autorización.`)
    case 'PENDIENTE_CAJA':
      return prohibido(`Tu autorización como AP en ${etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder cargar órdenes.`)
    case 'RECHAZADA':
      return prohibido(`Caja rechazó tu autorización como AP en ${etfId}: no podés cargar órdenes de ese ETF.`)
    default:
      return prohibido(`No estás autorizado como AP en ${etfId}.`)
  }
}
