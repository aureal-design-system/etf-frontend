import type { HttpClient } from '../../../core/http/apiClient'
import type { AuthRepository, PerfilAutenticado, TokenSesion } from './AuthRepository'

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
}
