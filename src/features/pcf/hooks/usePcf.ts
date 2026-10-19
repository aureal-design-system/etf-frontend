import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import type { Pcf } from '../../../domain/pcf/types'
import { pcfKeys } from '../queryKeys'

/** PCF del día: se refresca cada 30 s (un PCF nuevo o una corrección cambian la operatoria). */
export function usePcfDelDia(etfId: string | null | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  const { pcf } = useDependencies()
  return useQuery({
    queryKey: pcfKeys.custom('dia', etfId),
    queryFn: () => pcf.delDia(etfId as string),
    enabled: enabled && Boolean(etfId),
    refetchInterval: 30_000,
  })
}

export function usePcfVersion(pcfId: string | null | undefined, { enabled = true }: { enabled?: boolean } = {}) {
  const { pcf } = useDependencies()
  return useQuery({ queryKey: pcfKeys.detail(pcfId), queryFn: () => pcf.version(pcfId as string), enabled: enabled && Boolean(pcfId) })
}

/** Historial de un ETF; `desde` / `hasta` (ISO) acotan el rango (el AP pide los últimos 7 días hábiles). */
export function usePcfHistorial(etfId: string | undefined, { desde, hasta }: { desde?: string; hasta?: string } = {}) {
  const { pcf } = useDependencies()
  return useQuery({
    queryKey: pcfKeys.custom('historial', etfId, desde ?? null, hasta ?? null),
    queryFn: () => pcf.historial(etfId as string, desde, hasta),
    enabled: Boolean(etfId),
  })
}

/** Descarga del PCF (F02): pide el CSV al servidor y lo baja con su nombre. */
export function useDescargarPcf() {
  const { pcf: repo } = useDependencies()
  return async (pcf: Pick<Pcf, 'id' | 'etfId' | 'fecha' | 'version'>) => {
    const csv = await repo.csv(pcf.id)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `PCF_${pcf.etfId}_${pcf.fecha}_v${pcf.version}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
