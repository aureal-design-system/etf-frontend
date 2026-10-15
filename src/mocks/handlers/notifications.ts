/**
 * MOCK: notificaciones del usuario, derivadas del estado de la demo (F09).
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { scopeEtfs } from '../../domain/access/permissions'
import { REGLAS } from '../../domain/jornada/reglas'
import { minutosDe } from '../../shared/format/format'
import { ahora, autorizacionesVigentes, db, fechaOperativa, ordenesEnAlcance, pcfDelDia } from '../db'
import { derivarNotificaciones } from '../engine/notificaciones'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'

export function getNotificaciones(session) {
  quizasFallar('carga')
  const { fecha, habil } = fechaOperativa()
  const etfsAlcance = scopeEtfs(session, 'pcf.ver')
  const pcfsHoy = habil ? etfsAlcance.map((id) => pcfDelDia(id, fecha)) : []
  const momento = ahora()
  const lista = derivarNotificaciones({
    session,
    ahora: momento,
    ordenes: ordenesEnAlcance(session),
    pcfsHoy,
    pasoLimitePcf: momento.getHours() * 60 + momento.getMinutes() >= minutosDe(REGLAS.PCF_LIMITE_PUBLICACION),
    autorizaciones: autorizacionesVigentes().filter((a) => session.activeRole !== 'EMISOR' || etfsAlcance.includes(a.etfId)),
    etfsAlcance,
  })
  const leidas = new Set(db.get().leidas[session.user.id] ?? [])
  return lista.map((n) => ({ ...n, leida: leidas.has(n.id) }))
}

export function marcarLeida(session, id) {
  db.mutar((s) => {
    const set = new Set(s.leidas[session.user.id] ?? [])
    set.add(id)
    s.leidas[session.user.id] = [...set]
  })
}

export function marcarTodasLeidas(session, ids) {
  db.mutar((s) => {
    s.leidas[session.user.id] = [...new Set([...(s.leidas[session.user.id] ?? []), ...ids])]
  })
}

export const notificationsHandlers = [
  http.get(api('/notifications'), ruta(({ session }) => getNotificaciones(session), { ms: 150 })),
  http.post(api('/notifications/read'), ruta(({ session, body }) => marcarTodasLeidas(session, body.ids ?? []), { ms: 0 })),
  http.post(api('/notifications/:id/read'), ruta(({ session, params }) => marcarLeida(session, params.id), { ms: 0 })),
]
