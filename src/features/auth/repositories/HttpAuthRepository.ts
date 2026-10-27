import type { HttpClient } from '../../../core/http/apiClient'
import type { AuthRepository, ConsultaAcceso, DiagnosticoAcceso, PerfilAutenticado, TokenSesion } from './AuthRepository'

export class HttpAuthRepository implements AuthRepository {
  constructor(private readonly http: HttpClient) {}

  login(username: string, password: string) {
    return this.http.post<TokenSesion>('/auth/login', { username, password })
  }

  me(token?: string) {
    return this.http.get<PerfilAutenticado>('/auth/me', undefined, token ? { Authorization: `Bearer ${token}` } : undefined)
  }

  async logout() {
    await this.http.post<void>('/auth/logout')
  }

  // TODO-BACKEND: endpoint nuevo. Responde con los pares ETF–rol del token,
  // sin mirar el rol activo (`X-Etf-Rol`): evalúa todos los del usuario.
  acceso({ accion, etfId, ordenId }: ConsultaAcceso) {
    return this.http.get<DiagnosticoAcceso>('/auth/acceso', { accion, etf: etfId, orden: ordenId })
  }
}
