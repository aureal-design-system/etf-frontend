/**
 * AuthProvider — sesión + rol activo (F00, doc 01 §5).
 *
 * Expone la sesión y los helpers de permisos atados a ella. Además:
 *  - re-lee el perfil (`/auth/me`): si Caja aprobó o revocó una
 *    autorización, los pares ETF–rol se actualizan sin volver a entrar;
 *  - vacía la caché de datos al cambiar de usuario o de rol: lo que se
 *    ve siempre es del contexto actual;
 *  - cambia de rol yendo a otra pantalla (`cambiarRol(rol, { irA })`):
 *    primero navega y recién con la pantalla nueva dibujada aplica el rol,
 *    para que la anterior no pase por «Acceso denegado»;
 *  - detecta la sesión vencida (modal «Tu sesión venció.», conserva la ruta);
 *  - registra si hay un formulario con cambios sin guardar, para pedir
 *    confirmación antes de cambiar de rol o cerrar sesión.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useDependencies } from '../../app/providers/DependenciesProvider'
import { env } from '../../core/env'
import type { Accion, Asignacion } from '../../domain/access/permissions'
import { asignacionesActivas, asignacionesPendientes, can, rolesDe, scopeEtfs } from '../../domain/access/permissions'
import type { Rol } from '../../domain/access/roles'
import { oktaClient } from './okta/oktaClient'
import { authKeys } from './queryKeys'
import { sesionStore, type Sesion } from './session'

interface ValorAuth {
  sesion: Sesion | null
  rol: Rol | null
  roles: Rol[]
  vencida: boolean
  can: (accion: Accion, etfId?: string | null) => boolean
  scope: (accion: Accion) => string[]
  activas: () => Asignacion[]
  pendientes: () => Asignacion[]
  /** `null` si redirigió a Okta. */
  login: (username: string, password: string) => Promise<Sesion | null>
  logout: () => Promise<void>
  /**
   * `irA`: la ruta a la que va después de cambiar. Navega ANTES de cambiar
   * el rol: si no, la pantalla actual se re-dibuja con el rol nuevo, su
   * guard (`RequirePermission`) no lo deja verla y manda a «Acceso
   * denegado» antes de que llegue la navegación.
   */
  cambiarRol: (rol: Rol, opciones?: { recordar?: boolean; irA?: string }) => void
  forzarVencimiento: () => void
  /** `null` = sin cambios; un texto = el aviso para confirmar antes de perderlos. */
  marcarCambiosSinGuardar: (mensaje: string | null) => void
  cambiosSinGuardar: () => string | null
}

const Contexto = createContext<ValorAuth | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth } = useDependencies()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const queryClient = useQueryClient()
  const sesion = useSyncExternalStore(sesionStore.subscribe, sesionStore.get)
  const [vencida, setVencida] = useState(false)
  const sucio = useRef<string | null>(null)

  // Perfil vivo: el alcance cambia cuando Caja resuelve autorizaciones.
  const perfil = useQuery({
    queryKey: authKeys.custom('me', sesion?.user.id),
    queryFn: () => auth.me(),
    enabled: Boolean(sesion?.token),
    refetchInterval: 60_000,
  })
  useEffect(() => {
    if (perfil.data) sesionStore.actualizarPerfil(perfil.data)
  }, [perfil.data])

  // Vencimiento: se revisa cada 30 s y al volver a la pestaña.
  useEffect(() => {
    const revisar = () => setVencida(sesionStore.vencida())
    revisar()
    const id = setInterval(revisar, 30000)
    document.addEventListener('visibilitychange', revisar)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', revisar)
    }
  }, [sesion])

  const marcarCambiosSinGuardar = useCallback((mensaje: string | null) => {
    sucio.current = mensaje
  }, [])

  const login = useCallback(
    async (username: string, password: string) => {
      if (env.AUTH_MODE === 'okta') {
        await oktaClient.login()
        return null
      }
      const token = await auth.login(username, password)
      const datos = await auth.me(token.token)
      queryClient.clear()
      sesionStore.abrir(token, datos)
      return sesionStore.get()
    },
    [auth, queryClient],
  )

  const logout = useCallback(async () => {
    await auth.logout().catch(() => undefined)
    if (env.AUTH_MODE === 'okta') await oktaClient.logout()
    sesionStore.cerrar()
    queryClient.clear()
  }, [auth, queryClient])

  const aplicarRol = useCallback(
    (rol: Rol, opciones: { recordar?: boolean }) => {
      sesionStore.setActiveRole(rol, opciones)
      // Lo cacheado es del rol anterior: no se muestra ni un render.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
    },
    [queryClient],
  )

  // Cambio de rol con destino: el rol se aplica recién cuando la pantalla
  // de destino YA se dibujó. La navegación del router se confirma en una
  // transición (después), y el cambio de rol re-dibuja en el acto: si se
  // aplicara antes, la pantalla vieja se vería un instante con el rol
  // nuevo y su guard mandaría a «Acceso denegado».
  const rolPendiente = useRef<{ rol: Rol; opciones: { recordar?: boolean }; irA: string } | null>(null)
  useEffect(() => {
    const p = rolPendiente.current
    if (p && ubicacion.pathname === p.irA) {
      rolPendiente.current = null
      aplicarRol(p.rol, p.opciones)
    }
  }, [ubicacion.pathname, aplicarRol])

  // En un ref: así `cambiarRol` (y el valor del contexto) no cambia en cada navegación.
  const rutaActual = useRef(ubicacion.pathname)
  rutaActual.current = ubicacion.pathname

  const cambiarRol = useCallback(
    (rol: Rol, { irA, ...opciones }: { recordar?: boolean; irA?: string } = {}) => {
      if (!irA || irA === rutaActual.current) return aplicarRol(rol, opciones)
      rolPendiente.current = { rol, opciones, irA }
      navigate(irA)
    },
    [aplicarRol, navigate],
  )

  const valor = useMemo<ValorAuth>(
    () => ({
      sesion,
      rol: sesion?.activeRole ?? null,
      roles: rolesDe(sesion),
      vencida,
      can: (accion, etfId) => can(sesion, accion, etfId),
      scope: (accion) => scopeEtfs(sesion, accion),
      activas: () => asignacionesActivas(sesion),
      pendientes: () => asignacionesPendientes(sesion),
      login,
      logout,
      cambiarRol,
      forzarVencimiento: () => {
        sesionStore.forzarVencimiento()
        setVencida(true)
      },
      marcarCambiosSinGuardar,
      cambiosSinGuardar: () => sucio.current,
    }),
    [sesion, vencida, login, logout, cambiarRol, marcarCambiosSinGuardar],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAuth(): ValorAuth {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('useAuth fuera de <AuthProvider>')
  return ctx
}
