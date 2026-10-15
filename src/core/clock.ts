/**
 * Reloj operativo — doc 02 §3.4.
 *
 * `clock.now()` es la ÚNICA fuente de hora para reglas de negocio:
 * ningún componente usa `new Date()` directo para decidir si la ventana
 * está abierta o si una orden es vinculante.
 *
 * Con mocks la hora es simulada: arranca en la jornada de los datos de
 * prueba (mié 14/10/2026 11:05) y avanza en tiempo real desde ahí. Los
 * atajos del control de simulación la mueven a cada fase del día.
 *
 * TODO-BACKEND: en producción la hora operativa y el calendario de días
 * hábiles deben venir del servidor (no confiar en el reloj del navegador).
 */
import { useEffect, useState, useSyncExternalStore } from 'react'
import { env } from '../config/env'
import { aDate, isoFechaHora } from '../domain/format'

const CLAVE = 'etf.reloj'
// MOCK: la jornada de los datos de prueba.
export const INICIO_SIMULACION = '2026-10-14T11:05'

/** Atajos del control de simulación (doc 02 §3.4). */
export const ATAJOS_RELOJ = [
  { id: 'pre', label: '09:00 · Pre-apertura', valor: '2026-10-14T09:00' },
  { id: 'abierta', label: '11:00 · Ventana abierta', valor: '2026-10-14T11:00' },
  { id: 'cierre', label: '17:50 · Por cerrar', valor: '2026-10-14T17:50' },
  { id: 'vinculante', label: '18:30 · Vinculante', valor: '2026-10-14T18:30' },
  { id: 't1-ciclo', label: 'T1 19:00 · Ciclo de liquidación', valor: '2026-10-15T19:00' },
  { id: 't1-post', label: 'T1 21:00 · Post-ciclo', valor: '2026-10-15T21:00' },
  { id: 'no-habil', label: 'Sáb 17/10 · Día no hábil', valor: '2026-10-17T11:00' },
]

function leer() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE))
    if (guardado?.base && guardado?.ancla) return guardado
  } catch {
    /* sin storage: arranca de cero */
  }
  return { base: INICIO_SIMULACION, ancla: Date.now() }
}

let estado = leer()
const oyentes = new Set()

function guardar() {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(estado))
  } catch {
    /* modo privado: la simulación no sobrevive al recargar */
  }
  oyentes.forEach((fn) => fn())
}

export const clock = {
  simulado: env.USE_MOCKS,

  now() {
    if (!env.USE_MOCKS) return new Date()
    return new Date(aDate(estado.base).getTime() + (Date.now() - estado.ancla))
  },

  /** Lleva la hora simulada a `isoFechaHora` (sólo con mocks). */
  set(iso) {
    if (!env.USE_MOCKS) return
    estado = { base: iso, ancla: Date.now() }
    guardar()
  },

  reiniciar() {
    clock.set(INICIO_SIMULACION)
  },

  /** Avanza la hora simulada `minutos`. */
  avanzar(minutos) {
    clock.set(isoFechaHora(new Date(clock.now().getTime() + minutos * 60000)))
  },

  subscribe(fn) {
    oyentes.add(fn)
    return () => oyentes.delete(fn)
  },

  /** Cambia cada vez que se mueve la hora a mano (no en cada tic). */
  version: () => estado.base + estado.ancla,
}

/**
 * La hora operativa, re-renderizando cada `cadaMs`. Un salto manual del
 * reloj re-renderiza en el acto, sin esperar el próximo tic.
 */
export function useAhora(cadaMs = 1000) {
  useSyncExternalStore(clock.subscribe, clock.version)
  const [, setTic] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTic((t) => t + 1), cadaMs)
    return () => clearInterval(id)
  }, [cadaMs])
  return clock.now()
}
