/**
 * Proveedor Okta — ESQUELETO DESACTIVADO (F00, doc 02 §1).
 *
 * `@okta/okta-auth-js` está instalado pero no integrado. Se carga con un
 * import dinámico: mientras `VITE_AUTH_MODE=mock`, la librería no entra
 * en el bundle principal.
 *
 * TODO-OKTA:
 *   - configurar issuer, clientId y redirectUri (VITE_OKTA_*);
 *   - definir si la validación del token es en front o en BFF
 *     (comentario abierto en Arquitectura §6);
 *   - mapear claims a roles por ETF: la sesión tiene que tener la misma
 *     forma que produce `mockAuthProvider.construirSesion` (F00);
 *   - scopes y vencimiento real del token.
 */
import { env } from '../config/env'
import { EtfError } from '../services/errors'

let cliente = null

async function obtenerCliente() {
  if (cliente) return cliente
  const { OktaAuth } = await import('@okta/okta-auth-js')
  cliente = new OktaAuth({
    issuer: env.OKTA_ISSUER,
    clientId: env.OKTA_CLIENT_ID,
    redirectUri: env.OKTA_REDIRECT_URI,
    scopes: ['openid', 'profile', 'email'], // TODO-OKTA: scopes definitivos
    pkce: true,
  })
  return cliente
}

export const oktaAuthProvider = {
  async login() {
    if (!env.OKTA_ISSUER || !env.OKTA_CLIENT_ID) {
      throw new EtfError({ message: 'Okta no está configurado todavía.', code: 'ETF_UNAVAILABLE' })
    }
    const okta = await obtenerCliente()
    await okta.signInWithRedirect()
    return null
  },

  /** TODO-OKTA: construir la sesión desde los claims del token. */
  async sesionDesdeToken() {
    const okta = await obtenerCliente()
    const usuario = await okta.getUser()
    return {
      user: {
        id: usuario.sub,
        username: usuario.preferred_username,
        displayName: usuario.name,
        email: usuario.email,
        entityId: null, // TODO-OKTA: claim de la entidad
        entityName: null,
      },
      assignments: [], // TODO-BACKEND / TODO-OKTA: pares ETF–rol. No se asume estructura.
      activeRole: null,
      expiresAt: null,
    }
  },

  refrescar(sesion) {
    return sesion
  },

  async logout() {
    const okta = await obtenerCliente()
    await okta.signOut()
  },

  async getToken() {
    const okta = await obtenerCliente()
    return okta.getAccessToken()
  },
}
