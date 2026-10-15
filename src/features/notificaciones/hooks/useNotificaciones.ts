import { useMutation, useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { notificationsKeys } from '../queryKeys'

/** F09: se refrescan cada 60 s (TODO-BACKEND: polling o push). */
export function useNotificaciones() {
  const { notifications } = useDependencies()
  return useQuery({ queryKey: notificationsKeys.all, queryFn: () => notifications.listar(), refetchInterval: 60_000 })
}

export function useMarcarLeida() {
  const { notifications } = useDependencies()
  return useMutation({ mutationFn: (id: string) => notifications.marcarLeida(id) })
}

export function useMarcarTodasLeidas() {
  const { notifications } = useDependencies()
  return useMutation({ mutationFn: (ids: string[]) => notifications.marcarTodasLeidas(ids) })
}
