import type { Asignacion, Usuario } from '../../../domain/access/permissions'

export interface TokenSesion {
  token: string
  expiresAt: number
}

/** El usuario autenticado y sus pares ETF–rol vigentes (`/auth/me`). */
export interface PerfilAutenticado {
  user: Usuario
  assignments: Asignacion[]
}

export interface AuthRepository {
  /** Login temporal con usuario y contraseña (con Okta lo resuelve Okta). */
  login(username: string, password: string): Promise<TokenSesion>
  /** `token`: para leer el perfil antes de guardar la sesión. */
  me(token?: string): Promise<PerfilAutenticado>
  logout(): Promise<void>
}
