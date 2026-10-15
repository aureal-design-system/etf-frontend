/**
 * QueryClient — caché de datos del servidor (TanStack Query).
 *
 * Criterios (doc 02 §7):
 *  - Sin reintentos automáticos: un error se muestra con su «Reintentar»
 *    (y con la simulación de fallas se ve en el acto).
 *  - Toda mutación exitosa invalida la caché: lo que cambió en el
 *    servidor (una orden registrada, una autorización aprobada) se ve en
 *    todas las pantallas sin coordinar claves a mano.
 *  - Los datos «en vivo» (estado de órdenes, PCF del día) los refresca
 *    cada hook con `refetchInterval`.
 */
import { MutationCache, QueryClient } from '@tanstack/react-query'
import type { EtfError } from '../http/errors'

export function createQueryClient(): QueryClient {
  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        refetchOnWindowFocus: false,
        staleTime: 5_000,
      },
      mutations: {
        retry: false,
      },
    },
    mutationCache: new MutationCache({
      onSuccess: () => queryClient.invalidateQueries(),
    }),
  })
  return queryClient
}

// Todo error de un pedido llega normalizado a `EtfError` (core/http).
declare module '@tanstack/react-query' {
  interface Register {
    defaultError: EtfError
  }
}
