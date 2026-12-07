/**
 * Diagnóstico de un acceso denegado (F00): si el recurso existe y con qué
 * roles del usuario se puede ver. Lo usan el guard de ruta (ETF que no
 * existe → «no encontrado») y «Acceso denegado» (motivo y «Cambiar a X»).
 */
import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { useAuth } from '../AuthProvider'
import { authKeys } from '../queryKeys'
import type { ConsultaAcceso } from '../repositories/AuthRepository'

export function useDiagnosticoAcceso(consulta: ConsultaAcceso | null) {
  const { auth } = useDependencies()
  const { sesion } = useAuth()
  return useQuery({
    // Clave de `auth`: sobrevive al cambio de rol (el diagnóstico es de
    // todos los roles del usuario), y lleva los pares ETF–rol para que se
    // rehaga si Caja aprueba o revoca una autorización.
    queryKey: authKeys.custom('acceso', sesion?.user.id, sesion?.assignments, consulta),
    queryFn: () => auth.acceso(consulta as ConsultaAcceso),
    enabled: Boolean(consulta?.accion),
    retry: false,
  })
}
