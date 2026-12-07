/**
 * Sesión del usuario (F00): token, perfil, pares ETF–rol y rol activo.
 *
 * Vive en memoria y en `sessionStorage` (se limpia al cerrar la pestaña).
 * «Recordar mi elección» guarda SÓLO el código de rol, nunca credenciales.
 * Le registra al cliente HTTP las cabeceras de cada pedido: el token y el
 * rol activo (`X-Etf-Rol`), con el que el backend filtra por alcance.
 */
import { registrarCabeceras } from '../../core/http/apiClient'
import type { ContextoAcceso } from '../../domain/access/permissions'
import { rolesDe } from '../../domain/access/permissions'
import type { Rol } from '../../domain/access/roles'
import type { AutorizacionCerrada, PerfilAutenticado, TokenSesion } from './repositories/AuthRepository'

export interface Sesion extends ContextoAcceso {
  token: string | null
  expiresAt: number | null
  /** Ver `PerfilAutenticado.autorizacionesCerradas`. */
  autorizacionesCerradas?: AutorizacionCerrada[]
}

const CLAVE = 'etf.sesion'
const claveRol = (username: string) => `etf.rolPreferido.${username}`

function leer(): Sesion | null {
  try {
    const guardada = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null')
    // Una sesión sin token (guardada por una versión anterior de la app)
    // no autentica nada: cada pedido daría 401. Se descarta.
    return guardada?.token ? guardada : null
  } catch {
    return null
  }
}

let sesion: Sesion | null = leer()
const oyentes = new Set<() => void>()

function guardar(nueva: Sesion | null) {
  sesion = nueva
  try {
    if (nueva) sessionStorage.setItem(CLAVE, JSON.stringify(nueva))
    else sessionStorage.removeItem(CLAVE)
  } catch {
    /* modo privado: la sesión no sobrevive al recargar */
  }
  oyentes.forEach((fn) => fn())
}

registrarCabeceras(() => {
  if (!sesion?.token) return {}
  return { Authorization: `Bearer ${sesion.token}`, ...(sesion.activeRole ? { 'X-Etf-Rol': sesion.activeRole } : null) }
})

/** El rol con el que entra: el único, el recordado (si sigue vigente) o ninguno (elegir). */
function rolInicial(perfil: PerfilAutenticado, pedido?: Rol | null): Rol | null {
  const roles = rolesDe({ ...perfil, activeRole: null })
  if (pedido && roles.includes(pedido)) return pedido
  if (roles.length === 1) return roles[0]
  try {
    const preferido = localStorage.getItem(claveRol(perfil.user.username)) as Rol | null
    // F00: si el rol recordado ya no existe, se ignora y se muestra la selección.
    if (preferido && roles.includes(preferido)) return preferido
  } catch {
    /* sin storage */
  }
  return null
}

export const sesionStore = {
  get: (): Sesion | null => sesion,

  subscribe(fn: () => void) {
    oyentes.add(fn)
    return () => {
      oyentes.delete(fn)
    }
  },

  /** Abre la sesión con el token emitido y el perfil de `/auth/me`. */
  abrir(token: TokenSesion, perfil: PerfilAutenticado, rolPedido?: Rol | null) {
    guardar({ ...perfil, token: token.token, expiresAt: token.expiresAt, activeRole: rolInicial(perfil, rolPedido) })
  },

  cerrar() {
    guardar(null)
  },

  /** S8: cambia el contexto de rol activo. */
  setActiveRole(rol: Rol, { recordar }: { recordar?: boolean } = {}) {
    if (!sesion || !rolesDe(sesion).includes(rol)) return
    if (recordar !== undefined) {
      try {
        if (recordar) localStorage.setItem(claveRol(sesion.user.username), rol)
        else localStorage.removeItem(claveRol(sesion.user.username))
      } catch {
        /* sin storage */
      }
    }
    guardar({ ...sesion, activeRole: rol })
  },

  /** Los pares ETF–rol cambiaron en el servidor (Caja aprobó o revocó una autorización). */
  actualizarPerfil(perfil: PerfilAutenticado) {
    const igual = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)
    if (!sesion || (igual(perfil.assignments, sesion.assignments) && igual(perfil.autorizacionesCerradas, sesion.autorizacionesCerradas))) return
    const roles = rolesDe({ ...perfil, activeRole: null })
    const activeRole = sesion.activeRole && roles.includes(sesion.activeRole) ? sesion.activeRole : roles.length === 1 ? roles[0] : null
    guardar({ ...sesion, ...perfil, activeRole })
  },

  /** Sesión vencida (TODO-OKTA: vencimiento real del token). */
  vencida: (): boolean => Boolean(sesion?.expiresAt && Date.now() > sesion.expiresAt),

  /** MOCK: vence la sesión ya, para ver el modal «Tu sesión venció.». */
  forzarVencimiento() {
    if (sesion) guardar({ ...sesion, expiresAt: Date.now() - 1 })
  },
}
