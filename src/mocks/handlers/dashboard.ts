/**
 * MOCK: Panel (F01): «Para hoy», PCF de hoy y contadores de órdenes, por rol.
 * Se elimina al integrar.
 *
 * «Para hoy» y la pestaña «Requiere acción» de Notificaciones usan el mismo
 * criterio (ver `engine/notificaciones.ts`): lo que hay que hacer y los
 * eventos críticos. Por eso el PCF rechazado de hoy también es una tarea
 * del AP (no puede cargar órdenes de ese ETF) y de Caja.
 */
import { http } from 'msw'
import { can, scopeEtfs } from '../../domain/access/permissions'
import { REGLAS } from '../../domain/jornada/reglas'
import { ventanaDe } from '../../domain/jornada/ventana'
import { aDate, minutosDe } from '../../shared/format/format'
import { nombreEntidad } from '../data/entities'
import { ahora, autorizacionesVigentes, contarPendientesCaja, hoy, ordenesEnAlcance, pcfDelDia } from '../db'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'
import { getContadoresOrdenes } from './orders'
import { getPcfResumenHoy } from './pcf'

/** «Para hoy»: máximo 5 tareas con acción directa (F01, reglas por rol). */
export function getTareasPendientes(session) {
  quizasFallar('carga')
  const momento = ahora()
  const v = ventanaDe(momento)
  const rol = session.activeRole
  const tareas = []

  if (v.fase === 'NO_HABIL') {
    tareas.push({ id: 'no-habil', tono: 'info', texto: 'Hoy no se reciben órdenes: día no hábil.', accion: 'Ver cronograma', destino: '/cronograma' })
  }

  if (rol === 'AP' || rol === 'CAJA') {
    if (v.fase !== 'NO_HABIL') {
      scopeEtfs(session, 'pcf.ver').forEach((id) => {
        if (pcfDelDia(id, hoy()).estado !== 'RECHAZADO') return
        tareas.push({
          id: `pcf-${id}`,
          tono: 'danger',
          texto: rol === 'AP' ? `${id} no tiene PCF válido hoy: no se pueden cargar órdenes de ese ETF.` : `PCF de ${id} rechazado hoy: la operatoria está suspendida.`,
          accion: 'Ver PCF',
          destino: `/pcf/${id}`,
        })
      })
    }
  }

  if (rol === 'AP') {
    const propias = ordenesEnAlcance(session)
    if (v.abierta) {
      scopeEtfs(session, 'ordenes.cargar').forEach((id) => {
        const dia = pcfDelDia(id, hoy())
        const tiene = propias.some((o) => o.etfId === id && o.fechaT0 === hoy() && !o.canceladaAt)
        if (dia.estado === 'VALIDO' && !tiene) {
          tareas.push({ id: `cargar-${id}`, tono: 'warning', texto: `Cargá tu orden de ${id} antes de las ${REGLAS.VENTANA_CIERRE}.`, accion: 'Nueva orden', destino: `/ordenes/nueva/creacion?etf=${id}` })
        }
      })
    }
    propias.forEach((o) => {
      const d = o.derivada
      const falta = aDate(d.vinculanteAt).getTime() - momento.getTime()
      if (d.estado === 'REGISTRADA' && falta > 0 && falta <= REGLAS.AVISO_CIERRE_MIN * 60000) {
        tareas.push({ id: `vence-${o.id}`, tono: 'warning', texto: `Tu orden de ${o.tipo === 'CREACION' ? 'creación' : 'destrucción'} de ${o.etfId} vence su edición en ${Math.ceil(falta / 60000)} min.`, accion: 'Ver orden', destino: `/ordenes/${o.id}` })
      }
      if (d.estado === 'PENDIENTE_FONDEO') {
        tareas.push({ id: `fondeo-${o.id}`, tono: 'warning', texto: `Fondeá la cuenta ETF para la orden #${o.id}.`, accion: 'Ver detalle', destino: `/ordenes/${o.id}` })
      }
      if (d.estado === 'DIFERIDA') {
        tareas.push({ id: `diferida-${o.id}`, tono: 'warning', texto: `Orden #${o.id} diferida, día ${d.diferimiento.dia} de ${d.diferimiento.de}.`, accion: 'Ver detalle', destino: `/ordenes/${o.id}` })
      }
      if (d.estado === 'REPROGRAMADA' && d.reprogramacion.parteFallida === 'AP') {
        tareas.push({ id: `repro-${o.id}`, tono: 'warning', texto: `Destrucción #${o.id} reprogramada: fondeá antes del nuevo ciclo.`, accion: 'Ver detalle', destino: `/ordenes/${o.id}` })
      }
    })
  }

  if (rol === 'EMISOR') {
    scopeEtfs(session, 'pcf.ver').forEach((id) => {
      if (!v.fecha || v.fase === 'NO_HABIL') return
      const dia = pcfDelDia(id, hoy())
      const pasoLimite = momento.getHours() * 60 + momento.getMinutes() >= minutosDe(REGLAS.PCF_LIMITE_PUBLICACION)
      if (dia.estado === 'RECHAZADO') {
        tareas.push({ id: `pcf-${id}`, tono: 'danger', texto: `PCF de ${id} rechazado hoy: la operatoria está suspendida.`, accion: 'Ver PCF', destino: `/pcf/${id}` })
      } else if (dia.estado === 'SIN_PCF' && pasoLimite) {
        tareas.push({ id: `pcf-${id}`, tono: 'danger', texto: `${id} no tiene PCF publicado hoy: la operatoria está suspendida.`, accion: 'Ver PCF', destino: `/pcf/${id}` })
      } else if (dia.estado === 'VALIDO' && dia.pcf.distribucion === 'ERROR') {
        tareas.push({ id: `dist-${id}`, tono: 'warning', texto: `El PCF de ${id} no se distribuyó a BYMA. Se puede operar igual.`, accion: 'Ver PCF', destino: `/pcf/${id}` })
      }
    })
    autorizacionesVigentes()
      .filter((a) => a.estado === 'RECHAZADA' && !a.vistaPorEmisor && can(session, 'aps.gestionar', a.etfId))
      .forEach((a) => {
        tareas.push({ id: `rech-${a.id}`, tono: 'warning', texto: `Caja rechazó la autorización de ${nombreEntidad(a.entidadId)} en ${a.etfId}.`, accion: 'Gestión de APs', destino: `/gestion-aps?etf=${a.etfId}`, autorizacionId: a.id })
      })
    ordenesEnAlcance(session)
      .filter((o) => o.derivada.requiereAccionDe.includes('EMISOR'))
      .forEach((o) => {
        tareas.push({ id: `orden-${o.id}`, tono: 'warning', texto: `Orden #${o.id}: ${o.derivada.estado === 'REPROGRAMADA' ? 'reprogramada por falta de la canasta del Emisor' : 'falta la canasta del Emisor'}.`, accion: 'Ver detalle', destino: `/ordenes/${o.id}` })
      })
  }

  if (rol === 'CAJA') {
    const pendientes = contarPendientesCaja()
    if (pendientes) {
      tareas.push({ id: 'aut', tono: 'info', texto: `${pendientes} ${pendientes === 1 ? 'autorización de AP espera' : 'autorizaciones de AP esperan'} tu aprobación.`, accion: 'Autorizaciones', destino: '/autorizaciones' })
    }
    ordenesEnAlcance(session)
      .filter((o) => ['FALLA_TOTAL', 'CAIDA'].includes(o.derivada.estado))
      .forEach((o) => {
        tareas.push({ id: `falla-${o.id}`, tono: 'danger', texto: o.derivada.estado === 'FALLA_TOTAL' ? `Falla total en orden #${o.id} de ${o.etfId}.` : `Orden #${o.id} de ${o.etfId} caída.`, accion: 'Ver detalle', destino: `/ordenes/${o.id}` })
      })
  }

  return tareas.slice(0, 5)
}

/**
 * `?etf=` (Emisor con más de un ETF): los contadores de ese ETF solo, el mismo
 * que muestra Órdenes. El alcance del Emisor sale de sus pares ETF–rol, así
 * que alcanza con quedarse con el par de ese ETF (si es suyo).
 */
function soloDelEtf(session, etfId: string | null) {
  if (!etfId || session.activeRole !== 'EMISOR') return session
  return { ...session, assignments: session.assignments.filter((a) => a.role !== 'EMISOR' || a.etfId === etfId) }
}

export const dashboardHandlers = [
  http.get(api('/dashboard/tareas'), ruta(({ session }) => getTareasPendientes(session), { ms: 250 })),
  http.get(api('/dashboard/pcf'), ruta(({ session }) => getPcfResumenHoy(session), { ms: 300 })),
  http.get(api('/dashboard/contadores'), ruta(({ session, query }) => getContadoresOrdenes(soloDelEtf(session, query.get('etf'))), { ms: 300 })),
]
