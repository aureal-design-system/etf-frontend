/** Bloques del Panel (F01): cada uno carga y falla por separado. */
import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { panelKeys } from '../queryKeys'

const VIVO = 30_000

export function useTareas() {
  const { dashboard } = useDependencies()
  return useQuery({ queryKey: panelKeys.custom('tareas'), queryFn: () => dashboard.tareas(), refetchInterval: VIVO })
}

export function usePcfDeHoy() {
  const { dashboard } = useDependencies()
  return useQuery({ queryKey: panelKeys.custom('pcf'), queryFn: () => dashboard.pcfDeHoy(), refetchInterval: VIVO })
}

/** `etfId`: acota a un ETF; `enabled` en falso mientras no se sabe cuál. */
export function useContadores(etfId: string | null = null, { enabled = true }: { enabled?: boolean } = {}) {
  const { dashboard } = useDependencies()
  return useQuery({ queryKey: panelKeys.custom('contadores', etfId), queryFn: () => dashboard.contadores(etfId), refetchInterval: VIVO, enabled })
}
