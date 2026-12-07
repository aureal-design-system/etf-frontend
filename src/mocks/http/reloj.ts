/**
 * MOCK: hora simulada del «servidor». Arranca en la jornada de los datos
 * de prueba (mié 14/10/2026 11:05) y avanza en tiempo real desde ahí; se
 * guarda en sessionStorage para sobrevivir a un recargo.
 */
import { aDate, isoFechaHora } from '../../shared/format/format'

const CLAVE = 'etf.reloj'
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

interface EstadoReloj {
  base: string
  ancla: number
}

function leer(): EstadoReloj {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null')
    // Pasadas 4 horas reales, la hora simulada ya se fue de la jornada
    // (ventana cerrada, otro día): la demo vuelve a arrancar a las 11:05.
    if (guardado?.base && guardado?.ancla && Date.now() - guardado.ancla < 4 * 3600000) return guardado
  } catch {
    /* sin storage: arranca de cero */
  }
  return { base: INICIO_SIMULACION, ancla: Date.now() }
}

let reloj = leer()

function guardar() {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(reloj))
  } catch {
    /* modo privado: la simulación no sobrevive al recargar */
  }
}

/** La hora del «servidor». */
export const relojSimulado = {
  now: (): Date => new Date(aDate(reloj.base).getTime() + (Date.now() - reloj.ancla)),
  set(iso: string) {
    reloj = { base: iso, ancla: Date.now() }
    guardar()
  },
  avanzar(minutos: number) {
    relojSimulado.set(isoFechaHora(new Date(relojSimulado.now().getTime() + minutos * 60000)))
  },
  reiniciar() {
    relojSimulado.set(INICIO_SIMULACION)
  },
}

