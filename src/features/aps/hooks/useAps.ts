import { useMutation, useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { apsKeys } from '../queryKeys'
import type { Decision, VistaAutorizaciones } from '../repositories/ApsRepository'

export function useApsDeEtf(etfId: string | null) {
  const { aps } = useDependencies()
  return useQuery({ queryKey: apsKeys.custom('etf', etfId), queryFn: () => aps.deEtf(etfId as string), enabled: Boolean(etfId), refetchInterval: 30_000 })
}

export function useCandidatos(etfId: string | null, texto: string) {
  const { aps } = useDependencies()
  return useQuery({ queryKey: apsKeys.custom('candidatos', etfId, texto), queryFn: () => aps.candidatos(etfId as string, texto), enabled: Boolean(etfId) })
}

export function useAutorizaciones(vista: VistaAutorizaciones) {
  const { aps } = useDependencies()
  return useQuery({ queryKey: apsKeys.list({ vista }), queryFn: () => aps.autorizaciones(vista), refetchInterval: 30_000 })
}

/** Contador de pendientes de Caja para el menú (doc 01 §4). */
export function usePendientesCaja({ enabled = true }: { enabled?: boolean } = {}) {
  const { aps } = useDependencies()
  return useQuery({ queryKey: apsKeys.custom('pendientes'), queryFn: () => aps.pendientesCaja(), enabled, refetchInterval: 60_000 })
}

export function useSolicitarAp() {
  const { aps } = useDependencies()
  return useMutation({ mutationFn: ({ etfId, entidadId }: { etfId: string; entidadId: string }) => aps.solicitar(etfId, entidadId) })
}

export function useCancelarSolicitudAp() {
  const { aps } = useDependencies()
  return useMutation({ mutationFn: (id: string) => aps.cancelarSolicitud(id) })
}

export function useRevocarAp() {
  const { aps } = useDependencies()
  return useMutation({ mutationFn: (id: string) => aps.revocar(id) })
}

export function useMarcarRechazoVisto() {
  const { aps } = useDependencies()
  return useMutation({ mutationFn: (id: string) => aps.marcarRechazoVisto(id) })
}

export function useResolverAutorizacion() {
  const { aps } = useDependencies()
  return useMutation({ mutationFn: ({ id, decision, motivo }: { id: string; decision: Decision; motivo?: string }) => aps.resolver(id, decision, motivo) })
}
