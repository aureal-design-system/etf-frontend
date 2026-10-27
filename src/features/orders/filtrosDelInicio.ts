/**
 * Filtros que llegan por URL desde el Inicio: «Órdenes de hoy» abre
 * `/ordenes?fecha=AAAA-MM-DD&estado=A,B` (contrato de `features/panel`:
 * `fecha` ISO y `estado` CSV de códigos de `domain/orders/estados`).
 *
 * Las dos tablas de «Órdenes» (AP y Emisor / Caja) abren con esos filtros
 * APLICADOS, como cualquier otro: chips visibles, «N filtros aplicados» y
 * la ✕ para quitarlos. Por eso se traducen a valores iniciales de la
 * Table (`defaultState.filters`) y no a un pre-filtro de los datos.
 *
 * «fecha» no es la fecha de registro: el contador del Inicio cuenta las
 * órdenes DEL DÍA (las de esa T0 y, si es hoy, las de ruedas anteriores
 * que siguen en curso: `esOrdenDelDia`). Si se filtrara por «Registrada»,
 * una creación diferida de ayer contaría en el Inicio y no aparecería en
 * la tabla. Es un criterio propio, «Órdenes del día», que sólo se ofrece
 * cuando el link lo trae.
 */
import { estadosDesdeTexto } from '../../domain/orders/estados'
import { esOrdenDelDia } from '../../domain/orders/orderRules'
import type { Orden } from '../../domain/orders/types'
import { fmtFecha } from '../../shared/format/format'

export interface FiltrosDelInicio {
  /** T0 de la jornada (ISO), o null si el link no la trae o no es una fecha. */
  fecha: string | null
  /** Códigos de estado válidos (los desconocidos se descartan). */
  estados: string[]
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

/** Lee `?fecha=` y `?estado=`; null si no hay nada que aplicar. */
export function leerFiltrosDelInicio(params: URLSearchParams): FiltrosDelInicio | null {
  const fecha = params.get('fecha')
  const valida = fecha && ISO.test(fecha) ? fecha : null
  const estados = estadosDesdeTexto(params.get('estado'))
  return valida || estados.length ? { fecha: valida, estados } : null
}

/** Valores iniciales de la Table: `{ dia, estado }` con los ids de los filtros de órdenes. */
export function valoresDelInicio(f: FiltrosDelInicio | null): Record<string, unknown> {
  if (!f) return {}
  return {
    ...(f.fecha ? { dia: f.fecha } : null),
    ...(f.estados.length ? { estado: f.estados } : null),
  }
}

/**
 * Criterio «Órdenes del día» (sólo con un `?fecha=`): la jornada que eligió
 * el Inicio, con su misma regla. Va sobre «Registrada» porque es la columna
 * de la fecha; ocultarla también retira este criterio (guía de la Table §12).
 */
export function filtroDelDia(fecha: string, hoy: string) {
  return {
    id: 'dia',
    columnId: 'registradaAt',
    label: 'Órdenes del día',
    type: 'select',
    options: [{ value: fecha, label: fecha === hoy ? `Hoy, ${fmtFecha(fecha)}` : fmtFecha(fecha) }],
    match: (o: Orden, valor: string) => esOrdenDelDia(o, o.derivada.estado, valor, hoy),
  }
}

/** Quita `fecha` y `estado` de la URL (el resto, como `?orden=`, queda). */
export function sinFiltrosDelInicio(params: URLSearchParams): URLSearchParams | null {
  if (!params.has('fecha') && !params.has('estado')) return null
  const p = new URLSearchParams(params)
  p.delete('fecha')
  p.delete('estado')
  return p
}

/**
 * Con los filtros del Inicio, «Órdenes del día» y «Estado» van primero: la
 * fila de chips es de una línea y lo que no entra se agrupa en «+X»; el
 * estado elegido en el Inicio tiene que verse sin abrir nada.
 */
export function primeroLosDelInicio<T extends { id: string }>(defs: T[], delInicio: FiltrosDelInicio | null): T[] {
  if (!delInicio) return defs
  const ids = ['dia', ...(delInicio.estados.length ? ['estado'] : [])]
  const primeros = ids.map((id) => defs.find((d) => d.id === id)).filter((d): d is T => Boolean(d))
  return [...primeros, ...defs.filter((d) => !ids.includes(d.id))]
}

/**
 * Vacío filtrado cuando sólo quedan los filtros del Inicio: nombra el día y
 * los estados («El 14/10/2026 no hay órdenes en Caída o Falla total.»).
 * null si hay otros criterios (cada tabla tiene su texto general).
 */
export function vacioDelInicio(filtros: Record<string, any>, etiqueta: (estado: string) => string, busqueda = ''): string | null {
  if (busqueda.trim()) return null
  const activos = Object.entries(filtros).filter(([, v]) => v != null && v !== '' && !(Array.isArray(v) && !v.length))
  if (!activos.length || activos.some(([k]) => k !== 'dia' && k !== 'estado')) return null
  const estados: string[] = filtros.estado ?? []
  const nombres = estados.map(etiqueta)
  const lista = nombres.length < 2 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} o ${nombres.at(-1)}`
  const dia = filtros.dia ? `El ${fmtFecha(filtros.dia)} no hay órdenes` : 'No hay órdenes'
  return `${dia}${lista ? ` en ${lista}` : ''}. Probá con otro estado o quitá los filtros.`
}
