/**
 * AuthProvider — sesión + rol activo (F00, doc 01 §5).
 *
 * Expone la sesión y los helpers de permisos atados a ella. Además:
 *  - re-lee el perfil (`/auth/me`): si Caja aprobó o revocó una
 *    autorización, los pares ETF–rol se actualizan sin volver a entrar;
 *  - vacía la caché de datos al cambiar de usuario o de rol: lo que se
 *    ve siempre es del contexto actual;
 *  - detecta la sesión vencida (modal «Tu sesión venció.», conserva la ruta);
 *  - registra si hay un formulario con cambios sin guardar, para pedir
 *    confirmación antes de cambiar de rol o cerrar sesión.
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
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
  cambiarRol: (rol: Rol, opciones?: { recordar?: boolean }) => void
  forzarVencimiento: () => void
  /** `null` = sin cambios; un texto = el aviso para confirmar antes de perderlos. */
  marcarCambiosSinGuardar: (mensaje: string | null) => void
  cambiosSinGuardar: () => string | null
}

const Contexto = createContext<ValorAuth | null>(null)

/** S5: la carga manual del PCF va detrás de un flag de producto. */
const OPCIONES = { cargaPcfHabilitada: env.FEATURE_PCF_UPLOAD }

export function AuthProvider({ children }: { children: ReactNode }) {
  const { auth } = useDependencies()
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

  const cambiarRol = useCallback(
    (rol: Rol, opciones?: { recordar?: boolean }) => {
      sesionStore.setActiveRole(rol, opciones)
      // Lo cacheado es del rol anterior: no se muestra ni un render.
      queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== 'auth' })
    },
    [queryClient],
  )

  const valor = useMemo<ValorAuth>(
    () => ({
      sesion,
      rol: sesion?.activeRole ?? null,
      roles: rolesDe(sesion),
      vencida,
      can: (accion, etfId) => can(sesion, accion, etfId, OPCIONES),
      scope: (accion) => scopeEtfs(sesion, accion, OPCIONES),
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
