import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { scheduleKeys } from '../queryKeys'

export function useCronograma() {
  const { schedule } = useDependencies()
  return useQuery({ queryKey: scheduleKeys.all, queryFn: () => schedule.obtener(), staleTime: Infinity })
}
