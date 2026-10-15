import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import type { Accion } from '../../../domain/access/permissions'
import { etfKeys } from '../queryKeys'

/** ETFs del alcance para una acción, con el estado del PCF de hoy (`GET /instruments`). */
export function useInstrumentos(accion: Accion, { vivo = true }: { vivo?: boolean } = {}) {
  const { instruments } = useDependencies()
  return useQuery({
    queryKey: etfKeys.list({ accion }),
    queryFn: () => instruments.enAlcance(accion),
    refetchInterval: vivo ? 30_000 : false,
  })
}
