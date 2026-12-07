/**
 * MOCK: controles de simulación. Cada acción cambia el «servidor» (hora,
 * datos, fallas) y después re-sincroniza el reloj; la invalidación de la
 * caché la hace el QueryClient al terminar la mutación.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { clock } from '../../../core/clock'
import { createQueryKeys } from '../../../shared/queryKeys'
import type { SimulationRepository } from '../repositories/SimulationRepository'

export const simulacionKeys = createQueryKeys('simulacion')

export function useEstadoSimulacion({ enabled = true }: { enabled?: boolean } = {}) {
  const { simulation } = useDependencies()
  return useQuery({ queryKey: simulacionKeys.all, queryFn: () => simulation.estado(), enabled, staleTime: Infinity })
}

type Accion = (repo: SimulationRepository) => Promise<void>

export function useAccionDeSimulacion() {
  const { simulation } = useDependencies()
  return useMutation({
    mutationFn: async (accion: Accion) => {
      await accion(simulation)
      await clock.sincronizar()
    },
  })
}
