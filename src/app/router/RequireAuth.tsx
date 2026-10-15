/**
 * Guard de sesión (doc 02 §4).
 * Sin sesión en una ruta protegida → `/login?redirect=<ruta>`; tras el
 * login vuelve a donde iba. Con sesión y varios roles sin elegir →
 * `/seleccionar-rol`.
 */
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../features/auth/AuthProvider'

export default function RequireAuth() {
  const { sesion } = useAuth()
  const ubicacion = useLocation()
  const destino = `${ubicacion.pathname}${ubicacion.search}`

  if (!sesion) return <Navigate to={`/login?redirect=${encodeURIComponent(destino)}`} replace />
  if (!sesion.activeRole) return <Navigate to={`/seleccionar-rol?redirect=${encodeURIComponent(destino)}`} replace />
  return <Outlet />
}
