/**
 * Okta — ESQUELETO DESACTIVADO (F00, doc 02 §1).
 *
 * `@okta/okta-auth-js` está instalado pero no integrado. Se carga con un
 * import dinámico: mientras `VITE_AUTH_MODE=mock`, la librería no entra
 * en el bundle principal.
 *
 * TODO-OKTA:
 *   - configurar issuer, clientId y redirectUri (VITE_OKTA_*);
 *   - definir si la validación del token es en front o en BFF
 *     (comentario abierto en Arquitectura §6);
 *   - al volver del redirect: guardar el access token y pedir `/auth/me`
 *     (los pares ETF–rol salen del backend, no de los claims);
 *   - scopes y vencimiento real del token.
 */
import { env } from '../../../core/env'
import { EtfError } from '../../../core/http/errors'

let cliente: any = null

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

export const oktaClient = {
  /** Redirige al login de Okta. */
  async login(): Promise<void> {
    if (!env.OKTA_ISSUER || !env.OKTA_CLIENT_ID) {
      throw new EtfError({ message: 'Okta no está configurado todavía.', code: 'ETF_UNAVAILABLE' })
    }
    const okta = await obtenerCliente()
    await okta.signInWithRedirect()
  },

  async logout(): Promise<void> {
    const okta = await obtenerCliente()
    await okta.signOut()
  },

  async getToken(): Promise<string | null> {
    const okta = await obtenerCliente()
    return okta.getAccessToken() ?? null
  },
}
