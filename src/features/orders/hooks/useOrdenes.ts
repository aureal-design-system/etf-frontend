import { useMutation, useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import type { CambiosOrden, NuevaOrden, TipoOrden } from '../../../domain/orders/types'
import { ordersKeys } from '../queryKeys'
import type { FiltrosOrdenes } from '../repositories/OrdersRepository'

/** F06: el listado se refresca cada 30 s (TODO-BACKEND: polling o push). */
export function useOrdenes(filtros: FiltrosOrdenes = {}) {
  const { orders } = useDependencies()
  return useQuery({ queryKey: ordersKeys.list({ ...filtros }), queryFn: () => orders.listar(filtros), refetchInterval: 30_000 })
}

export function useOrden(id: string | undefined, { enabled = true, vivo = true }: { enabled?: boolean; vivo?: boolean } = {}) {
  const { orders } = useDependencies()
  return useQuery({
    queryKey: ordersKeys.detail(id),
    queryFn: () => orders.obtener(id as string),
    enabled: enabled && Boolean(id),
    refetchInterval: vivo ? 30_000 : false,
  })
}

/** S3: la orden del día del AP para ETF + tipo. */
export function useOrdenDelDia(etfId: string | null, tipo: TipoOrden | null, { enabled = true }: { enabled?: boolean } = {}) {
  const { orders } = useDependencies()
  return useQuery({
    queryKey: ordersKeys.custom('del-dia', etfId, tipo),
    queryFn: () => orders.delDia(etfId as string, tipo as TipoOrden),
    enabled: enabled && Boolean(etfId && tipo),
  })
}

export function useRegistrarOrden() {
  const { orders } = useDependencies()
  return useMutation({ mutationFn: (datos: NuevaOrden) => orders.registrar(datos) })
}

export function useModificarOrden() {
  const { orders } = useDependencies()
  return useMutation({ mutationFn: ({ id, ...cambios }: { id: string } & CambiosOrden) => orders.modificar(id, cambios) })
}

export function useCancelarOrden() {
  const { orders } = useDependencies()
  return useMutation({ mutationFn: (id: string) => orders.cancelar(id) })
}
