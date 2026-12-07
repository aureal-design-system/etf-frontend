import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { settlementKeys } from '../queryKeys'

/** La jornada T1 actual, definida por el servidor. */
export function useFechaLiquidacionPorDefecto() {
  const { settlement } = useDependencies()
  return useQuery({ queryKey: settlementKeys.custom('fecha-default'), queryFn: () => settlement.fechaPorDefecto(), staleTime: 60_000 })
}

/** F07: el monitor se refresca cada 15 s. */
export function useMonitorLiquidacion(fechaT1: string | null) {
  const { settlement } = useDependencies()
  return useQuery({
    queryKey: settlementKeys.list({ fechaT1 }),
    queryFn: () => settlement.monitor(fechaT1 as string),
    enabled: Boolean(fechaT1),
    refetchInterval: 15_000,
  })
}
