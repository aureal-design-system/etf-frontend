/**
 * MOCK: monitor de liquidación del ciclo T1 (F07).
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { anteriorHabil, esHabil } from '../../domain/jornada/calendario'
import { REGLAS } from '../../domain/jornada/reglas'
import { calcularT1 } from '../../domain/orders/orderRules'
import { ESTADOS_ATENCION } from '../../domain/orders/estados'
import { isoFecha, minutosDe } from '../../shared/format/format'
import { ahora, ordenesEnAlcance } from '../db'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'

/** Fecha de liquidación por defecto: la jornada T1 actual. */
export function fechaLiquidacionDefault() {
  const momento = ahora()
  const f = isoFecha(momento)
  if (!esHabil(f)) return calcularT1(anteriorHabil(f))
  // En T0 antes del ciclo de hoy muestra el ciclo de hoy (órdenes de ayer);
  // pasado el post-ciclo, el de mañana.
  const m = momento.getHours() * 60 + momento.getMinutes()
  return m >= minutosDe(REGLAS.POST_CICLO_FIN) ? calcularT1(f) : f
}

export function getMonitorLiquidacion(session, fechaT1) {
  quizasFallar('carga')
  const lista = ordenesEnAlcance(session).filter(
    (o) => !o.canceladaAt && (o.derivada.t1 === fechaT1 || (o.derivada.t1 < fechaT1 && ['DIFERIDA', 'REPROGRAMADA', 'PENDIENTE_FONDEO'].includes(o.derivada.estado))),
  )
  const prioridad = (o) => (ESTADOS_ATENCION.includes(o.derivada.estado) ? 0 : 1)
  return lista.sort((a, b) => prioridad(a) - prioridad(b) || (a.id < b.id ? -1 : 1))
}

export const settlementHandlers = [
  http.get(api('/settlement/default-date'), ruta(() => ({ fecha: fechaLiquidacionDefault() }), { ms: 100 })),
  http.get(api('/settlement'), ruta(({ session, query }) => getMonitorLiquidacion(session, query.get('fecha')))),
]
