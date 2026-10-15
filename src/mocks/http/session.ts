/**
 * MOCK: autenticación del «servidor».
 *
 * El token es `mock~<usuario>~<vencimiento>` (sin firma: es una demo; `~`
 * porque los usuarios llevan punto, como `balanz.operador`).
 * Cada pedido trae `Authorization: Bearer <token>` y el rol activo en
 * `X-Etf-Rol` (S8): con eso el mock arma el mismo contexto de acceso que
 * va a armar el backend para filtrar por alcance.
 */
import type { ContextoAcceso } from '../../domain/access/permissions'
import { rolesDe } from '../../domain/access/permissions'
import type { Rol } from '../../domain/access/roles'
import { REGLAS } from '../../domain/jornada/reglas'
import { asignacionesDe, usuarioPorUsername, usuarioPublico } from '../db'
import { noAutenticado } from './errors'

export function emitirToken(username: string) {
  const expiresAt = Date.now() + REGLAS.SESION_HORAS * 3600000
  return { token: `mock~${username}~${expiresAt}`, expiresAt }
}

function usuarioDelToken(request: Request) {
  const auth = request.headers.get('Authorization') ?? ''
  const [, token] = auth.split(' ')
  const [prefijo, username, vence] = (token ?? '').split('~')
  if (prefijo !== 'mock' || !username) throw noAutenticado()
  if (Number(vence) && Date.now() > Number(vence)) throw noAutenticado()
  const usuario = usuarioPorUsername(username)
  if (!usuario) throw noAutenticado()
  return usuario
}

/** El usuario autenticado con sus pares ETF–rol vigentes (`/auth/me`). */
export function perfilDe(request: Request) {
  const usuario = usuarioDelToken(request)
  return { user: usuarioPublico(usuario), assignments: asignacionesDe(usuario.entityId) }
}

/** Contexto de acceso del pedido: usuario + pares ETF–rol + rol activo. */
export function sesionDe(request: Request): ContextoAcceso {
  const perfil = perfilDe(request)
  const pedido = request.headers.get('X-Etf-Rol') as Rol | null
  const roles = rolesDe({ ...perfil, activeRole: null })
  const activeRole = pedido && roles.includes(pedido) ? pedido : roles.length === 1 ? roles[0] : null
  return { ...perfil, activeRole }
}
