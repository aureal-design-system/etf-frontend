/**
 * MOCK: autorizaciones de AP: gestión del Emisor y aprobación de Caja (F03).
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { EtfError } from '../../core/http/errors'
import { can } from '../../domain/access/permissions'
import { bloqueoComoAp, MOTIVO_EMISOR_DEL_ETF } from '../../domain/aps/reglas'
import { REGLAS } from '../../domain/jornada/reglas'
import { ENTIDADES, nombreEntidad } from '../data/entities'
import { etf } from '../data/instruments'
import { ahoraIso, autorizacionesVigentes, contarOrdenesDeHoyDelAp, contarPendientesCaja, db } from '../db'
import { conflicto, noEncontrado, prohibido, reglaDeNegocio } from '../http/errors'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'

const conNombres = (a) => {
  const e = etf(a.etfId)
  const otros = autorizacionesVigentes().filter((x) => x.entidadId === a.entidadId && x.etfId !== a.etfId && x.estado === 'ACTIVA')
  return { ...a, entidad: nombreEntidad(a.entidadId), emisorId: e.emisorId, emisor: nombreEntidad(e.emisorId), tambienOperaEn: otros.map((x) => x.etfId) }
}

export function getApsDeEtf(session, etfId) {
  quizasFallar('carga')
  // Lectura: también Emisor y Caja (columna y filtro «AP» de Órdenes); la gestión es de OKTA (R1).
  if (!can(session, 'aps.gestionar', etfId) && !can(session, 'ordenes.columnaAp', etfId)) throw prohibido('No tenés acceso a los AP de este ETF con tu rol actual.')
  return autorizacionesVigentes()
    .filter((a) => a.etfId === etfId)
    .map((a) => ({ ...conNombres(a), ordenesHoy: contarOrdenesDeHoyDelAp(etfId, a.entidadId) }))
    .sort((a, b) => (a.solicitadaAt < b.solicitadaAt ? 1 : -1))
}

/** Candidatos con su situación respecto del ETF (HU-0.2). */
export function buscarEntidadesCandidatas(session, etfId, texto = '') {
  if (!can(session, 'aps.gestionar', etfId)) throw prohibido()
  const e = etf(etfId)
  const auts = autorizacionesVigentes()
  const q = texto.trim().toLowerCase()
  return ENTIDADES.filter((x) => x.tipo !== 'CAJA')
    .filter((x) => !q || x.nombre.toLowerCase().includes(q) || x.codigo.toLowerCase().includes(q))
    .map((x) => {
      const enEste = auts.find((a) => a.entidadId === x.id && a.etfId === etfId && ['ACTIVA', 'PENDIENTE_CAJA'].includes(a.estado))
      const otros = auts.filter((a) => a.entidadId === x.id && a.etfId !== etfId && a.estado === 'ACTIVA').length
      let bloqueo = null
      if (bloqueoComoAp(x.id, e)) bloqueo = bloqueoComoAp(x.id, e)
      else if (enEste?.estado === 'ACTIVA') bloqueo = 'Ya autorizado en este ETF'
      else if (enEste?.estado === 'PENDIENTE_CAJA') bloqueo = 'Pendiente de Caja en este ETF'
      return { ...x, bloqueo, otrosEtfs: otros }
    })
}

export function solicitarAutorizacionAp(session, etfId, entidadId) {
  quizasFallar('accion')
  const candidato = buscarEntidadesCandidatas(session, etfId).find((c) => c.id === entidadId)
  if (!candidato) throw noEncontrado('No encontramos esa entidad.')
  // HU-0.2: validación de unicidad al confirmar.
  if (candidato.bloqueo) {
    throw new EtfError({
      message: candidato.bloqueo === MOTIVO_EMISOR_DEL_ETF ? `${candidato.nombre} es el Emisor de ${etfId}: no puede ser AP del mismo ETF.` : `${candidato.nombre} ya tiene una autorización en ${etfId}.`,
      code: 'ETF_CONFLICT',
      httpStatus: 409,
    })
  }
  const nueva = {
    id: `AUT-${String(db.siguienteId('AUT')).padStart(3, '0')}`,
    etfId,
    entidadId,
    estado: 'PENDIENTE_CAJA',
    solicitadaAt: ahoraIso(),
    solicitadaPor: session.user.displayName,
    resueltaAt: null,
    resueltaPor: null,
    motivo: null,
  }
  db.mutar((s) => s.autorizaciones.push(nueva))
  return conNombres(nueva)
}

function cambiarAutorizacion(id, cambios) {
  db.mutar((s) => {
    const a = s.autorizaciones.find((x) => x.id === id)
    Object.assign(a, cambios)
  })
}

export function cancelarSolicitudAp(session, id) {
  quizasFallar('accion')
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a || !can(session, 'aps.gestionar', a.etfId)) throw prohibido()
  if (a.estado !== 'PENDIENTE_CAJA') throw conflicto('Esta solicitud ya fue resuelta por Caja.')
  cambiarAutorizacion(id, { estado: 'CANCELADA', resueltaAt: ahoraIso(), resueltaPor: `${session.user.displayName} (Emisor)` })
}

/** TODO-NEGOCIO (S7): qué pasa con las órdenes registradas y no vinculantes del AP revocado. */
export function revocarAp(session, id) {
  quizasFallar('accion')
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a || !can(session, 'aps.gestionar', a.etfId)) throw prohibido()
  cambiarAutorizacion(id, { estado: 'REVOCADA', resueltaAt: ahoraIso(), resueltaPor: `${session.user.displayName} (Emisor)`, motivo: 'Revocada por el Emisor.' })
}

export function marcarRechazoVisto(id) {
  cambiarAutorizacion(id, { vistaPorEmisor: true })
}

export function getAutorizaciones(session, { vista = 'PENDIENTES' } = {}) {
  quizasFallar('carga')
  if (!can(session, 'aps.aprobar')) throw prohibido('Las autorizaciones de AP las aprueba Caja.')
  return autorizacionesVigentes()
    .filter((a) => (vista === 'PENDIENTES' ? a.estado === 'PENDIENTE_CAJA' : a.estado !== 'PENDIENTE_CAJA'))
    .map(conNombres)
    // Pendientes: las más antiguas primero (las que más esperan). Resueltas:
    // las más recientes primero, así la que Caja acaba de resolver queda arriba.
    .sort((a, b) =>
      vista === 'PENDIENTES' ? (a.solicitadaAt < b.solicitadaAt ? -1 : 1) : (a.resueltaAt ?? a.solicitadaAt) < (b.resueltaAt ?? b.solicitadaAt) ? 1 : -1,
    )
}

export function resolverAutorizacion(session, id, decision, motivo) {
  quizasFallar('accion')
  if (!can(session, 'aps.aprobar')) throw prohibido()
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a) throw noEncontrado('No encontramos la solicitud.')
  if (a.estado === 'CANCELADA') {
    throw conflicto('Esta solicitud fue cancelada por el Emisor.')
  }
  if (a.estado !== 'PENDIENTE_CAJA') throw conflicto('Esta solicitud ya fue resuelta.')
  // Doble rol: el Emisor del ETF no puede ser AP del mismo ETF (también lo valida Caja al aprobar).
  if (decision === 'APROBAR' && bloqueoComoAp(a.entidadId, etf(a.etfId))) {
    throw conflicto(`${nombreEntidad(a.entidadId)} es el Emisor de ${a.etfId}: no puede ser AP del mismo ETF.`)
  }
  if (decision === 'RECHAZAR' && (!motivo || motivo.trim().length < REGLAS.MOTIVO_RECHAZO_MIN)) {
    throw reglaDeNegocio('ETF_VALIDATION', 'Escribí el motivo del rechazo; el Emisor lo va a ver.')
  }
  cambiarAutorizacion(id, {
    estado: decision === 'APROBAR' ? 'ACTIVA' : 'RECHAZADA',
    resueltaAt: ahoraIso(),
    resueltaPor: `${session.user.displayName} (Caja)`,
    motivo: decision === 'RECHAZAR' ? motivo.trim() : null,
    vistaPorEmisor: false,
  })
  return conNombres(autorizacionesVigentes().find((x) => x.id === id))
}

export const apsHandlers = [
  http.get(api('/instruments/:ticker/aps'), ruta(({ session, params }) => getApsDeEtf(session, params.ticker))),
  http.get(api('/instruments/:ticker/ap-candidates'), ruta(({ session, params, query }) => buscarEntidadesCandidatas(session, params.ticker, query.get('q') ?? ''), { ms: 200 })),
  http.post(api('/instruments/:ticker/aps'), ruta(({ session, params, body }) => solicitarAutorizacionAp(session, params.ticker, body.entidadId), { ms: 700 })),
  http.get(api('/authorizations/pending-count'), ruta(() => ({ pendientes: contarPendientesCaja() }), { ms: 100 })),
  http.get(api('/authorizations'), ruta(({ session, query }) => getAutorizaciones(session, { vista: query.get('vista') ?? 'PENDIENTES' }))),
  http.post(api('/authorizations/:id/cancel'), ruta(({ session, params }) => cancelarSolicitudAp(session, params.id), { ms: 500 })),
  http.post(api('/authorizations/:id/revoke'), ruta(({ session, params }) => revocarAp(session, params.id), { ms: 500 })),
  http.post(api('/authorizations/:id/seen'), ruta(({ params }) => marcarRechazoVisto(params.id), { ms: 0 })),
  http.post(api('/authorizations/:id/resolve'), ruta(({ session, params, body }) => resolverAutorizacion(session, params.id, body.decision, body.motivo), { ms: 700 })),
]
