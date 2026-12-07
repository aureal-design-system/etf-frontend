/**
 * Guard de permiso por ruta (doc 02 §4).
 * Si el rol activo no tiene la acción (o no la tiene sobre el ETF de la
 * URL), manda a `/acceso-denegado`, que explica por qué y, si otro rol del
 * usuario puede ver ese recurso, ofrece cambiar a ese rol.
 *
 * Un ETF que no existe (`/pcf/XXXX`) no es un acceso denegado: se muestra
 * «no encontrado» en la misma URL. Lo decide el backend (`/auth/acceso`).
 */
import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import type { ReactNode } from 'react'
import type { Accion } from '../../domain/access/permissions'
import { useAuth } from '../../features/auth/AuthProvider'
import { useDiagnosticoAcceso } from '../../features/auth/hooks/useDiagnosticoAcceso'
import NotFoundPage from './NotFoundPage'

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
  const desde = `${ubicacion.pathname}${ubicacion.search}`

  if (can(accion, conEtf ? etfId : undefined)) return children ?? <Outlet />
  if (conEtf && etfId) return <SinPermisoSobreEtf accion={accion} etfId={etfId} desde={desde} />
  return <Navigate to="/acceso-denegado" replace state={{ accion, etfId: null, desde }} />
}

/** Antes de negar, pregunta si el ETF existe: si no, es un 404. */
function SinPermisoSobreEtf({ accion, etfId, desde }: { accion: Accion; etfId: string; desde: string }) {
  const diagnostico = useDiagnosticoAcceso({ accion, etfId })
  // Un instante (≈ 120 ms): no se dibuja nada para no mostrar un estado que cambia.
  if (diagnostico.isPending) return null
  if (diagnostico.data?.existe === false) {
    return (
      <NotFoundPage
        titulo={`No encontramos el ETF ${etfId}`}
        descripcion="No hay ningún ETF con ese ticker. Revisá la dirección o entrá al ETF desde el menú."
      />
    )
  }
  return <Navigate to="/acceso-denegado" replace state={{ accion, etfId, desde }} />
}
