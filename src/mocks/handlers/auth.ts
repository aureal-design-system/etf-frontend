/**
 * MOCK: autenticación temporal (F00) — login con usuario y contraseña,
 * usuario autenticado (`/auth/me`) y cierre de sesión. Con Okta, el login
 * lo resuelve Okta y el backend sólo expone `/auth/me`.
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { EtfError } from '../../core/http/errors'
import { PASSWORD_MOCK } from '../data/users'
import { usuarioPorUsername } from '../db'
import { api, ruta } from '../http/ruta'
import { emitirToken, perfilDe } from '../http/session'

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
  http.post(api('/auth/logout'), ruta(() => undefined, { ms: 0, publico: true })),
]
