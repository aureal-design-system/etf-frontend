/**
 * Guard de permiso por ruta (doc 02 §4).
 * Si el rol activo no tiene la acción (o no la tiene sobre el ETF de la
 * URL), manda a `/acceso-denegado`, que explica qué rol se necesita. El
 * texto no revela si el recurso existe.
 */
import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import type { ReactNode } from 'react'
import type { Accion } from '../../domain/access/permissions'
import { useAuth } from '../../features/auth/AuthProvider'

interface Props {
  accion: Accion
  /** Evalúa el permiso sobre el ETF de la URL (`:etfId`). */
  conEtf?: boolean
  children?: ReactNode
}

export default function RequirePermission({ accion, conEtf = false, children }: Props) {
  const { can } = useAuth()
  const { etfId } = useParams()
  const ubicacion = useLocation()

  if (!can(accion, conEtf ? etfId : undefined)) {
    return (
      <Navigate
        to="/acceso-denegado"
        replace
        state={{ accion, etfId: conEtf ? etfId : null, desde: `${ubicacion.pathname}${ubicacion.search}` }}
      />
    )
  }
  return children ?? <Outlet />
}
