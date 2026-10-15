/** Cronograma T0 → T1 y cuentas intervinientes (F08). */
export interface Cronograma {
  ventanas: any[]
  cuentas: any[]
}

export interface ScheduleRepository {
  obtener(): Promise<Cronograma>
}
