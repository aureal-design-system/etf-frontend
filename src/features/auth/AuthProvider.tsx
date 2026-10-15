/**
 * AuthContext — sesión + rol activo (F00, doc 01 §5).
 *
 * Expone la sesión y los helpers de permisos atados a ella. Además:
 *  - recalcula los pares ETF–rol cuando cambian los datos (Caja aprobó
 *    una autorización → el AP ve el ETF en su próxima carga);
 *  - detecta la sesión vencida (modal «Tu sesión venció.», conserva la ruta);
 *  - registra si hay un formulario con cambios sin guardar, para pedir
 *    confirmación antes de cambiar de rol o cerrar sesión.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { store } from '../mocks/store'
import { env } from '../config/env'
import { authService } from './authService'
import { asignacionesActivas, asignacionesPendientes, can, rolesDe, scopeEtfs } from './permissions'

const Contexto = createContext(null)

export function AuthProvider({ children }) {
  const sesion = useSyncExternalStore(authService.subscribe, authService.getSession)
  const [vencida, setVencida] = useState(false)
  const sucio = useRef(null)

  // Los datos cambiaron (mock): la sesión recalcula su alcance.
  useEffect(() => {
    if (!env.USE_MOCKS) return undefined
    return store.subscribe(() => authService.refrescar())
  }, [])

  // Vencimiento: se revisa cada 30 s y al volver a la pestaña.
  useEffect(() => {
    const revisar = () => setVencida(authService.vencida())
    revisar()
    const id = setInterval(revisar, 30000)
    document.addEventListener('visibilitychange', revisar)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', revisar)
    }
  }, [sesion])

  const marcarCambiosSinGuardar = useCallback((mensaje) => {
    sucio.current = mensaje
  }, [])

  const valor = useMemo(
    () => ({
      sesion,
      rol: sesion?.activeRole ?? null,
      roles: rolesDe(sesion),
      vencida,
      can: (accion, etfId) => can(sesion, accion, etfId),
      scope: (accion) => scopeEtfs(sesion, accion),
      activas: () => asignacionesActivas(sesion),
      pendientes: () => asignacionesPendientes(sesion),
      login: authService.login,
      logout: authService.logout,
      cambiarRol: authService.setActiveRole,
      forzarVencimiento: () => {
        authService.forzarVencimiento()
        setVencida(true)
      },
      /** `null` = sin cambios; un texto = el aviso para confirmar antes de perderlos. */
      marcarCambiosSinGuardar,
      cambiosSinGuardar: () => sucio.current,
    }),
    [sesion, vencida, marcarCambiosSinGuardar],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAuth() {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('useAuth fuera de <AuthProvider>')
  return ctx
}
