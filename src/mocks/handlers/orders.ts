/**
 * MOCK: órdenes de creación y destrucción: listado, detalle, alta, modificación y cancelación (F04–F06).
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { EtfError } from '../../core/http/errors'
import { can, puedeVerOrden } from '../../domain/access/permissions'
import { REGLAS } from '../../domain/jornada/reglas'
import { ventanaDe } from '../../domain/jornada/ventana'
import { TIPOS_ORDEN } from '../../domain/orders/estados'
import { isBinding, validarCashInLieu, validateUmc } from '../../domain/orders/orderRules'
import { ahora, ahoraIso, conDerivada, db, hoy, ordenesEnAlcance, pcfDelDia } from '../db'
import { noEncontrado, prohibido, reglaDeNegocio } from '../http/errors'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'

/** Abiertas de días anteriores: se muestran en «hoy» con su fecha de origen (F06 §2). */
const sigueAbierta = (o) => ['DIFERIDA', 'REPROGRAMADA', 'PENDIENTE_FONDEO', 'VINCULANTE', 'PENDIENTE_ENTREGA', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'LIQUIDADA'].includes(o.derivada.estado)

export function getOrdenes(session, filtros: { fecha?: string | null; tipo?: string | null; desde?: string | null; hasta?: string | null } = {}) {
  quizasFallar('carga')
  let lista = ordenesEnAlcance(session)
  // Historial: rango de T0 (los últimos 3 meses de ruedas anteriores).
  if (filtros.desde) lista = lista.filter((o) => o.fechaT0 >= filtros.desde)
  if (filtros.hasta) lista = lista.filter((o) => o.fechaT0 <= filtros.hasta)
  if (filtros.fecha) {
    lista = lista.filter((o) => o.fechaT0 === filtros.fecha || (filtros.fecha === hoy() && o.fechaT0 < filtros.fecha && sigueAbierta(o)))
  }
  if (filtros.tipo) lista = lista.filter((o) => o.tipo === filtros.tipo)
  return lista.sort((a, b) => (a.registradaAt < b.registradaAt ? 1 : -1))
}

export function getOrden(session, id) {
  quizasFallar('carga')
  const orden = db.get().ordenes.find((o) => o.id === id && o.registradaAt <= ahoraIso())
  if (!orden) throw noEncontrado(`No encontramos la orden #${id}.`)
  // F06: fuera de alcance → Acceso denegado, sin revelar si existe.
  if (!puedeVerOrden(session, orden)) throw prohibido('No tenés acceso a esta orden con tu rol actual.')
  return conDerivada(orden)
}

/** S3: la orden del día del AP para ETF + tipo. */
export function getOrdenDelDia(session, etfId, tipo) {
  return (
    ordenesEnAlcance(session).find(
      (o) => o.apId === session.user.entityId && o.etfId === etfId && o.tipo === tipo && o.fechaT0 === hoy() && !o.canceladaAt,
    ) ?? null
  )
}

export function getContadoresOrdenes(session) {
  quizasFallar('carga')
  const deHoy = getOrdenes(session, { fecha: hoy() })
  const contar = (estados) => deHoy.filter((o) => estados.includes(o.derivada.estado)).length
  return {
    total: deHoy.length,
    registradas: contar(['REGISTRADA']),
    vinculantes: contar(['VINCULANTE']),
    enLiquidacion: contar(['PENDIENTE_ENTREGA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'PENDIENTE_FONDEO']),
    liquidadas: contar(['LIQUIDADA', 'CERRADA']),
    diferidas: contar(['DIFERIDA', 'REPROGRAMADA']),
    fallidas: contar(['CAIDA', 'FALLA_TOTAL']),
  }
}

function validarAlta(session, { tipo, etfId, umc, pcfId }) {
  const v = ventanaDe(ahora())
  if (!can(session, 'ordenes.cargar', etfId)) {
    throw new EtfError({ message: `Ya no estás autorizado como AP en ${etfId}.`, code: 'ETF_FORBIDDEN', httpStatus: 403 })
  }
  if (!v.abierta) {
    throw reglaDeNegocio('ETF_OUT_OF_WINDOW', `Fuera de horario: las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`)
  }
  const errorUmc = validateUmc(umc)
  if (errorUmc) throw reglaDeNegocio('ETF_INVALID_UMC', errorUmc)
  const dia = pcfDelDia(etfId, hoy())
  if (dia.estado !== 'VALIDO') {
    throw reglaDeNegocio('ETF_PCF_INVALID', `${etfId} no tiene PCF válido hoy. La operatoria está suspendida.`)
  }
  if (pcfId && dia.pcf.id !== pcfId) {
    throw new EtfError({
      message: `El PCF de ${etfId} se actualizó mientras cargabas la orden. Revisá la nueva composición antes de registrar.`,
      code: 'ETF_PCF_CHANGED',
      httpStatus: 409,
      detalle: { pcfId: dia.pcf.id, version: dia.pcf.version },
    })
  }
  return dia.pcf
}

export function registrarOrden(session, datos) {
  quizasFallar('accion')
  const pcf = validarAlta(session, datos)
  if (REGLAS.UNA_ORDEN_POR_DIA && getOrdenDelDia(session, datos.etfId, datos.tipo)) {
    const tipoTxt = datos.tipo === 'CREACION' ? 'creación' : 'destrucción'
    throw reglaDeNegocio('ETF_DUPLICATE', `Ya tenés una orden de ${tipoTxt} de ${datos.etfId} para hoy. Modificala en lugar de cargar otra.`, 409)
  }
  // HU-5.1: el AP declara nominales por especie sustituible (sólo creación); el sistema valúa.
  const cashInLieu = datos.tipo === 'CREACION' ? (datos.cashInLieu ?? {}) : {}
  const errores = Object.values(validarCashInLieu(pcf.composicion, Number(datos.umc), cashInLieu))
  if (errores.length) throw reglaDeNegocio('ETF_CASH_IN_LIEU', errores.join(' '))
  // Nº de orden: CR-0107 / RD-0108 — una sola secuencia para los dos tipos.
  const prefijo = TIPOS_ORDEN[datos.tipo].prefijo
  const numero = db.siguienteId('ORDEN')
  const orden = {
    id: `${prefijo}-${String(numero).padStart(4, '0')}`,
    tipo: datos.tipo,
    etfId: datos.etfId,
    apId: session.user.entityId,
    umc: Number(datos.umc),
    fechaT0: hoy(),
    registradaAt: ahoraIso(),
    registradaPor: session.user.displayName,
    pcfId: pcf.id,
    cashInLieu, // TODO-BACKEND: contrato del cash in lieu elegido por el AP.
    escenario: 'NORMAL',
  }
  db.mutar((s) => s.ordenes.push(orden))
  return conDerivada(orden)
}

export function modificarOrden(session, id, { umc, cashInLieu }: { umc: number; cashInLieu?: Record<string, number> }) {
  quizasFallar('accion')
  const orden = getOrden(session, id)
  if (orden.apId !== session.user.entityId) throw prohibido('Sólo el AP que cargó la orden puede modificarla.')
  if (orden.derivada.estado !== 'REGISTRADA' || isBinding(orden, ahora())) {
    throw reglaDeNegocio('ETF_ORDER_BINDING', 'La orden ya es vinculante y no se puede modificar.', 409)
  }
  const pcf = validarAlta(session, { tipo: orden.tipo, etfId: orden.etfId, umc, pcfId: null })
  // Sin `cashInLieu` se conserva el declarado; `{}` lo quita. En destrucción no aplica.
  const nuevoCil = orden.tipo === 'CREACION' ? (cashInLieu ?? orden.cashInLieu ?? {}) : {}
  const errores = Object.values(validarCashInLieu(pcf.composicion, Number(umc), nuevoCil))
  if (errores.length) throw reglaDeNegocio('ETF_CASH_IN_LIEU', errores.join(' '))
  db.mutar((s) => {
    const o = s.ordenes.find((x) => x.id === id)
    o.umcOriginal = o.umcOriginal ?? o.umc
    o.modificaciones = [...(o.modificaciones ?? []), { at: ahoraIso(), por: session.user.displayName, antes: o.umc, despues: Number(umc) }]
    o.umc = Number(umc)
    o.cashInLieu = nuevoCil
  })
  return getOrden(session, id)
}

export function cancelarOrden(session, id) {
  quizasFallar('accion')
  const orden = getOrden(session, id)
  if (orden.apId !== session.user.entityId) throw prohibido('Sólo el AP que cargó la orden puede cancelarla.')
  if (orden.derivada.estado !== 'REGISTRADA' || isBinding(orden, ahora())) {
    throw reglaDeNegocio('ETF_ORDER_BINDING', 'La orden ya es vinculante y no se puede cancelar.', 409)
  }
  db.mutar((s) => {
    const o = s.ordenes.find((x) => x.id === id)
    o.canceladaAt = ahoraIso()
    o.canceladaPor = session.user.displayName
  })
  return getOrden(session, id)
}

export const ordersHandlers = [
  http.get(api('/orders/del-dia'), ruta(({ session, query }) => getOrdenDelDia(session, query.get('etf'), query.get('tipo')), { ms: 150 })),
  http.get(api('/orders'), ruta(({ session, query }) => getOrdenes(session, { fecha: query.get('fecha'), tipo: query.get('tipo'), desde: query.get('desde'), hasta: query.get('hasta') }))),
  http.get(api('/orders/:id'), ruta(({ session, params }) => getOrden(session, params.id))),
  http.post(api('/orders'), ruta(({ session, body }) => registrarOrden(session, body), { ms: 800 })),
  http.patch(api('/orders/:id'), ruta(({ session, params, body }) => modificarOrden(session, params.id, body), { ms: 700 })),
  http.post(api('/orders/:id/cancel'), ruta(({ session, params }) => cancelarOrden(session, params.id), { ms: 700 })),
]
