/**
 * MOCK: proveedor de autenticación temporal (F00).
 * `login(user, pass)` contra `mocks/users.js`. Se deja sólo para
 * desarrollo local o se elimina al integrar Okta.
 */
import { REGLAS } from '../config/businessRules'
import { asignacionesDe, usuarioPorUsername } from '../mocks'
import { nombreEntidad } from '../mocks/entities'
import { PASSWORD_MOCK } from '../mocks/users'
import { EtfError } from '../services/errors'

/** La forma de la sesión que consumen las pantallas (F00). Okta debe producir la misma. */
export function construirSesion(usuario, activeRole = null) {
  return {
    user: {
      id: usuario.id,
      username: usuario.username,
      displayName: usuario.displayName,
      email: usuario.email,
      entityId: usuario.entityId,
      entityName: nombreEntidad(usuario.entityId),
    },
    assignments: asignacionesDe(usuario.entityId),
    activeRole,
    expiresAt: Date.now() + REGLAS.SESION_HORAS * 3600000,
  }
}

export const mockAuthProvider = {
  async login(username, password) {
    await new Promise((r) => setTimeout(r, 450)) // MOCK: latencia
    const usuario = usuarioPorUsername(String(username).trim().toLowerCase())
    // F00: no se dice cuál de los dos falló.
    if (!usuario || password !== PASSWORD_MOCK) {
      throw new EtfError({ message: 'Usuario o contraseña incorrectos.', code: 'ETF_UNAUTHORIZED', httpStatus: 401 })
    }
    return construirSesion(usuario)
  },

  /** Recalcula los pares ETF–rol (p. ej. Caja aprobó una autorización). */
  refrescar(sesion) {
    return { ...sesion, assignments: asignacionesDe(sesion.user.entityId) }
  },

  async logout() {},

  async getToken() {
    return null
  },
}
