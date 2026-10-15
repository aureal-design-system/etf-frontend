/**
 * Feriados nacionales del calendario operativo (S9).
 *
 * Hoy son los de la ventana de los datos de prueba. TODO-BACKEND: el
 * calendario de días hábiles lo tiene que servir el backend, para que el
 * front y la validación del servidor usen la misma fuente (F08).
 */
export interface Feriado {
  fecha: string
  nombre: string
}

export const FERIADOS: Feriado[] = [
  { fecha: '2026-10-12', nombre: 'Día del Respeto a la Diversidad Cultural' },
  { fecha: '2026-11-23', nombre: 'Día de la Soberanía Nacional (trasladable)' },
  { fecha: '2026-12-08', nombre: 'Inmaculada Concepción de María' },
  { fecha: '2026-12-25', nombre: 'Navidad' },
]
