/**
 * authService — fachada de autenticación (F00).
 * Elige el proveedor por `VITE_AUTH_MODE`: mock hoy, Okta mañana. Las
 * pantallas nunca hablan con el proveedor directo.
 *
 * La sesión vive en memoria y en `sessionStorage` (se limpia al cerrar la
 * pestaña). «Recordar mi elección» guarda SÓLO el código de rol, nunca
 * credenciales.
 */
import { env } from '../config/env'
import { registrarProveedorDeToken } from '../services/apiClient'
import { construirSesion, mockAuthProvider } from './mockAuthProvider'
import { usuarioPorUsername } from '../mocks'
import { oktaAuthProvider } from './oktaAuthProvider'
import { rolesDe } from './permissions'

const proveedor = env.AUTH_MODE === 'okta' ? oktaAuthProvider : mockAuthProvider
const CLAVE = 'etf.sesion'
const claveRol = (username) => `etf.rolPreferido.${username}`

function leer() {
  try {
    return JSON.parse(sessionStorage.getItem(CLAVE))
  } catch {
    return null
  }
}

let sesion = leer()
const oyentes = new Set()

function guardar(nueva) {
  sesion = nueva
  try {
    if (nueva) sessionStorage.setItem(CLAVE, JSON.stringify(nueva))
    else sessionStorage.removeItem(CLAVE)
  } catch {
    /* modo privado: la sesión no sobrevive al recargar */
  }
  oyentes.forEach((fn) => fn())
}

registrarProveedorDeToken(() => proveedor.getToken())

function rolInicial(nueva) {
  const roles = rolesDe(nueva)
  if (roles.length === 1) return roles[0]
  try {
    const preferido = localStorage.getItem(claveRol(nueva.user.username))
    // F00: si el rol recordado ya no existe, se ignora y se muestra la selección.
    if (preferido && roles.includes(preferido)) return preferido
  } catch {
    /* sin storage */
  }
  return null
}

export const authService = {
  modo: env.AUTH_MODE,

  getSession: () => sesion,

  subscribe(fn) {
    oyentes.add(fn)
    return () => oyentes.delete(fn)
  },

  async login(username, password) {
    const nueva = await proveedor.login(username, password)
    if (!nueva) return null // Okta redirige
    guardar({ ...nueva, activeRole: rolInicial(nueva) })
    return sesion
  },

  async logout() {
    await proveedor.logout()
    guardar(null)
  },

  /** S8: cambia el contexto de rol activo. */
  setActiveRole(rol, { recordar } = {}) {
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

  /** Recalcula los pares ETF–rol: la próxima carga de datos ya ve el cambio. */
  refrescar() {
    if (!sesion) return
    const nueva = proveedor.refrescar(sesion)
    if (JSON.stringify(nueva.assignments) === JSON.stringify(sesion.assignments)) return
    const roles = rolesDe(nueva)
    guardar({ ...nueva, activeRole: roles.includes(nueva.activeRole) ? nueva.activeRole : roles.length === 1 ? roles[0] : null })
  },

  /**
   * MOCK: entra directo con un usuario de prueba, sin pasar por el login.
   * Lo usa la documentación del design system para abrir cada pantalla
   * con el usuario que la puede ver (`?usuario=emisor.galicia`). Sólo con
   * `VITE_AUTH_MODE=mock`; se elimina al integrar Okta.
   */
  ingresarComoPrueba(username, rol) {
    if (env.AUTH_MODE !== 'mock') return false
    // `?usuario=ninguno`: abre sin sesión (la pantalla de login).
    if (username === 'ninguno') {
      guardar(null)
      return true
    }
    const usuario = usuarioPorUsername(username)
    if (!usuario) return false
    const nueva = construirSesion(usuario)
    const roles = rolesDe(nueva)
    guardar({ ...nueva, activeRole: roles.includes(rol) ? rol : roles.length === 1 ? roles[0] : null })
    return true
  },

  /** Sesión vencida (mock: 8 h; TODO-OKTA: vencimiento real del token). */
  vencida: () => Boolean(sesion?.expiresAt && Date.now() > sesion.expiresAt),

  /** MOCK: vence la sesión ya, para ver el modal «Tu sesión venció.». */
  forzarVencimiento() {
    if (sesion) guardar({ ...sesion, expiresAt: Date.now() - 1 })
  },
}
