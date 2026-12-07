/**
 * MOCK: autenticación temporal (F00) — login con usuario y contraseña,
 * usuario autenticado (`/auth/me`) y cierre de sesión. Con Okta, el login
 * lo resuelve Okta y el backend sólo expone `/auth/me`.
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { EtfError } from '../../core/http/errors'
import { can, puedeVerOrden, rolesDe, type Accion, type ContextoAcceso } from '../../domain/access/permissions'
import type { Rol } from '../../domain/access/roles'
import { etf } from '../data/instruments'
import { PASSWORD_MOCK } from '../data/users'
import { ahoraIso, db, usuarioPorUsername } from '../db'
import { api, ruta } from '../http/ruta'
import { emitirToken, perfilDe } from '../http/session'

/**
 * «Acceso denegado» (F00): ¿el recurso existe? ¿con cuál de los roles del
 * usuario se puede ver? Evalúa todos sus roles, no el activo: es lo que
 * permite ofrecer «Cambiar a X» sólo cuando X puede ver ESE ETF u orden.
 */
export function diagnosticarAcceso(session: ContextoAcceso, accion: Accion, etfId: string | null, ordenId: string | null) {
  const como = (rol: Rol): ContextoAcceso => ({ ...session, activeRole: rol })
  const roles = rolesDe(session)
  if (ordenId) {
    const orden = db.get().ordenes.find((o) => o.id === ordenId && o.registradaAt <= ahoraIso())
    if (!orden) return { existe: false, rolesConAcceso: [] }
    return { existe: true, rolesConAcceso: roles.filter((r) => can(como(r), accion) && puedeVerOrden(como(r), orden)) }
  }
  if (etfId && !etf(etfId)) return { existe: false, rolesConAcceso: [] }
  return { existe: true, rolesConAcceso: roles.filter((r) => can(como(r), accion, etfId)) }
}

export const authHandlers = [
  http.post(
    api('/auth/login'),
    ruta(
      ({ body }) => {
        const usuario = usuarioPorUsername(String(body.username ?? '').trim().toLowerCase())
        // F00: no se dice cuál de los dos falló.
        if (!usuario || body.password !== PASSWORD_MOCK) {
          throw new EtfError({ message: 'Usuario o contraseña incorrectos.', code: 'ETF_UNAUTHORIZED', httpStatus: 401 })
        }
        return emitirToken(usuario.username)
      },
      { ms: 450, publico: true },
    ),
  ),
  http.get(api('/auth/me'), ruta(({ request }) => perfilDe(request), { ms: 150, publico: true })),
  http.get(
    api('/auth/acceso'),
    ruta(({ session, query }) => diagnosticarAcceso(session, query.get('accion') as Accion, query.get('etf'), query.get('orden')), { ms: 120 }),
  ),
  http.post(api('/auth/logout'), ruta(() => undefined, { ms: 0, publico: true })),
]
