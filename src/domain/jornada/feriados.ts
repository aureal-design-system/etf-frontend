/**
 * Feriados nacionales del calendario operativo (S9).
 *
 * Son los de la ventana de los datos de prueba más los feriados nacionales
 * INAMOVIBLES (misma fecha todos los años) entre 2024 y 2032: sin ellos,
 * una fecha como el 01/01/2030 pasaba por día hábil (p. ej. en el Monitor
 * de T1). Los trasladables y los de fecha móvil (Carnaval, Semana Santa)
 * sólo están en la ventana de prueba. TODO-BACKEND: el calendario de días
 * hábiles lo tiene que servir el backend, para que el front y la
 * validación del servidor usen la misma fuente (F08).
 */
export interface Feriado {
  fecha: string
  nombre: string
}

const DE_LA_VENTANA: Feriado[] = [
  { fecha: '2026-10-12', nombre: 'Día del Respeto a la Diversidad Cultural' },
  { fecha: '2026-11-23', nombre: 'Día de la Soberanía Nacional (trasladable)' },
  { fecha: '2026-12-08', nombre: 'Inmaculada Concepción de María' },
  { fecha: '2026-12-25', nombre: 'Navidad' },
]

/** Feriados nacionales inamovibles: `MM-DD`. */
const INAMOVIBLES: { dia: string; nombre: string }[] = [
  { dia: '01-01', nombre: 'Año Nuevo' },
  { dia: '03-24', nombre: 'Día Nacional de la Memoria por la Verdad y la Justicia' },
  { dia: '04-02', nombre: 'Día del Veterano y de los Caídos en la Guerra de Malvinas' },
  { dia: '05-01', nombre: 'Día del Trabajador' },
  { dia: '05-25', nombre: 'Día de la Revolución de Mayo' },
  { dia: '06-20', nombre: 'Paso a la Inmortalidad del General Manuel Belgrano' },
  { dia: '07-09', nombre: 'Día de la Independencia' },
  { dia: '12-08', nombre: 'Inmaculada Concepción de María' },
  { dia: '12-25', nombre: 'Navidad' },
]

const ANIOS = Array.from({ length: 9 }, (_, i) => 2024 + i)

export const FERIADOS: Feriado[] = [
  ...DE_LA_VENTANA,
  ...ANIOS.flatMap((anio) => INAMOVIBLES.map(({ dia, nombre }) => ({ fecha: `${anio}-${dia}`, nombre }))).filter(
    (f) => !DE_LA_VENTANA.some((v) => v.fecha === f.fecha),
  ),
].sort((a, b) => (a.fecha < b.fecha ? -1 : 1))
