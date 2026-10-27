/* ===================================================================
   HOY — el «hoy» de todos los calendarios del kit

   El Calendar y el Calendar Panel marcan el día de hoy (estado `today`,
   `aria-current="date"`) y, sin mes elegido, abren en el mes de hoy. Por
   defecto ese «hoy» es la fecha real del navegador.

   Una app que trabaja con una fecha operativa distinta de la real —una
   simulación, una demo congelada en un día, el día hábil del mercado—
   necesita que TODOS los calendarios marquen esa fecha, no la del
   reloj de la máquina: si no, el usuario ve «hoy» en un día y los datos
   de otro. Pasar `today` a mano en cada Calendar no escala (los abren
   también el Date Picker Input y los filtros de la Table, por adentro),
   así que el kit lee el «hoy» de un solo lugar:

       import { configurarHoy } from '@/shared/ui'
       configurarHoy(() => new Date(2026, 9, 14))   // al arrancar la app

   Recibe una FUNCIÓN y no una fecha a propósito: se llama cada vez que
   un calendario se dibuja, así que una fecha que cambia (un reloj
   simulado) se refleja sin volver a configurar. También acepta una
   `Date` fija. `configurarHoy()` sin argumento vuelve a la fecha real.

   El `today` explícito de un Calendar sigue ganando sobre esto.
   =================================================================== */

const real = () => new Date()

let proveedor = real

/**
 * Fija el «hoy» de los calendarios del kit.
 * @param {(() => Date) | Date | null | undefined} fuente  función que
 *   devuelve la fecha de hoy, una fecha fija, o nada para volver a la real.
 */
export function configurarHoy(fuente) {
  if (typeof fuente === 'function') proveedor = fuente
  else if (fuente instanceof Date) proveedor = () => new Date(fuente.getTime())
  else proveedor = real
}

/** La fecha de hoy según el kit: la configurada o, si falla, la real. */
export function obtenerHoy() {
  try {
    const d = proveedor()
    if (d instanceof Date && !Number.isNaN(d.getTime())) return d
  } catch {
    /* un proveedor roto no tiene que romper el calendario */
  }
  return new Date()
}
