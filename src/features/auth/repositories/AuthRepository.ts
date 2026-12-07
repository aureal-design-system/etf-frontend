import type { Accion, Asignacion, Usuario } from '../../../domain/access/permissions'
import type { Rol } from '../../../domain/access/roles'

export interface TokenSesion {
  token: string
  expiresAt: number
}

/** Una autorización que terminó sin acceso (Caja la rechazó o se revocó). */
export interface AutorizacionCerrada {
  etfId: string
  role: Rol
  estado: 'RECHAZADA' | 'REVOCADA'
  /** ISO local `YYYY-MM-DDTHH:mm`. */
  resueltaAt: string
  motivo: string | null
}

/** El usuario autenticado y sus pares ETF–rol vigentes (`/auth/me`). */
export interface PerfilAutenticado {
  user: Usuario
  assignments: Asignacion[]
  /**
   * TODO-BACKEND: campo nuevo. Las autorizaciones que terminaron sin acceso
   * en ETF donde hoy no tiene otra: con eso, un usuario que se quedó sin
   * ningún rol ve por qué y qué hacer, en vez de una selección vacía.
   */
  autorizacionesCerradas?: AutorizacionCerrada[]
}

/** Qué se pidió y no se pudo ver («Acceso denegado»). */
export interface ConsultaAcceso {
  accion: Accion
  /** El ETF de la URL (`/pcf/:etfId`). */
  etfId?: string | null
  /** La orden de la URL (`/ordenes/:id`). */
  ordenId?: string | null
}

/**
 * Por qué no se pudo ver, según el backend (F00 «Ruta sin permiso»): si el
 * recurso existe y con cuál de los roles del usuario SÍ se puede ver. Con
 * eso la pantalla ofrece «Cambiar a X» sólo si X puede ver ESE recurso.
 */
export interface DiagnosticoAcceso {
  /** `false`: el ETF o la orden no existe (→ «no encontrado», no «acceso denegado»). */
  existe: boolean
  /** Roles del usuario con los que el recurso se puede ver (puede incluir el activo). */
  rolesConAcceso: Rol[]
}

export interface AuthRepository {
  /** Login temporal con usuario y contraseña (con Okta lo resuelve Okta). */
  login(username: string, password: string): Promise<TokenSesion>
  /** `token`: para leer el perfil antes de guardar la sesión. */
  me(token?: string): Promise<PerfilAutenticado>
  logout(): Promise<void>
  /** `GET /auth/acceso` — ver `DiagnosticoAcceso`. */
  acceso(consulta: ConsultaAcceso): Promise<DiagnosticoAcceso>
}
