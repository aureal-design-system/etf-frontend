/**
 * Reloj operativo — doc 02 §3.4.
 *
 * `clock.now()` es la ÚNICA fuente de hora para reglas de negocio:
 * ningún componente usa `new Date()` directo para decidir si la ventana
 * está abierta o si una orden es vinculante.
 *
 * La hora operativa es la del SERVIDOR: `sincronizar()` pide `GET /time`
 * y guarda la diferencia con el reloj del navegador. Con mocks, MSW
 * responde la hora simulada (mié 14/10/2026 11:05 al arrancar), así que
 * el front no sabe que está simulada: los controles de simulación mueven
 * la hora del «servidor» y el front vuelve a sincronizar.
 *
 * TODO-BACKEND: exponer la hora operativa (`GET /time`). Mientras no
 * exista, se usa la del navegador.
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { apiClient } from './http/apiClient'

let diferenciaMs = 0
let version = 0
const oyentes = new Set<() => void>()

export const clock = {
  now(): Date {
    return new Date(Date.now() + diferenciaMs)
  },

  /** Alinea el reloj con el del servidor. Sin endpoint, queda el del navegador. */
  async sincronizar(): Promise<void> {
    try {
      const { ahora } = await apiClient.get<{ ahora: number }>('/time')
      diferenciaMs = ahora - Date.now()
    } catch {
      diferenciaMs = 0
    }
    version += 1
    oyentes.forEach((fn) => fn())
  },

  subscribe(fn: () => void): () => void {
    oyentes.add(fn)
    return () => {
      oyentes.delete(fn)
    }
  },

  /** Cambia con cada sincronización (no en cada tic). */
  version: (): number => version,
}

/**
 * La hora operativa, re-renderizando cada `cadaMs`. Una sincronización
 * (p. ej. un salto de la hora simulada) re-renderiza en el acto.
 */
export function useAhora(cadaMs = 1000): Date {
  useSyncExternalStore(clock.subscribe, clock.version)
  const [, setTic] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTic((t) => t + 1), cadaMs)
    return () => clearInterval(id)
  }, [cadaMs])
  return clock.now()
}
