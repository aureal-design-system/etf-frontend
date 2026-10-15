/**
 * MOCK: «backend» de la demo. Se elimina al integrar.
 *
 * Cada función es lo que `etfApi` va a pedirle al orquestador. El filtro
 * por alcance (usuario–ETF–rol) se aplica ACÁ, imitando lo que deberá
 * hacer el backend: la página nunca filtra por seguridad (doc 02 §3.2).
 *
 * Todo se evalúa contra la hora simulada (`clock.now()`): lo que todavía
 * no ocurrió (un PCF que llega a las 09:10, una orden registrada a las
 * 10:52) no existe para una hora anterior.
 */
import { REGLAS } from '../config/businessRules'
import { can, puedeVerOrden, scopeEtfs } from '../auth/permissions'
import { esHabil, anteriorHabil } from '../domain/calendario'
import { aDate, fmtFecha, isoFecha, isoFechaHora, minutosDe } from '../domain/format'
import { cicloDe, isBinding, validateUmc, ventanaDe, calcularT1 } from '../domain/orderRules'
import { estadoPcfDelDia, validarComposicion, valuarPcf } from '../domain/pcfRules'
import { ESTADOS_ATENCION } from '../domain/statusCatalog'
import { EtfError } from '../services/errors'
import { clock } from '../services/clock'
import { ENTIDADES, entidad, nombreEntidad } from './entities'
import { ETFS, etf } from './etfs'
import { derivarNotificaciones } from './notifications'
import { CRONOGRAMA, CUENTAS, FERIADOS } from './schedule'
import { derivarOrden, ESCENARIOS } from './simulation'
import { store } from './store'
import { USUARIOS } from './users'

export { ESCENARIOS, store }

/* ─── Utilidades ─────────────────────────────────────────────────── */

const ahoraIso = () => isoFechaHora(clock.now())
const hoy = () => isoFecha(clock.now())

const prohibido = (msg = 'No tenés permiso para ver esto con tu rol actual.') =>
  new EtfError({ message: msg, code: 'ETF_FORBIDDEN', httpStatus: 403 })
const noEncontrado = (msg) => new EtfError({ message: msg, code: 'ETF_NOT_FOUND', httpStatus: 404 })

/** MOCK: error de carga forzado desde el control de simulación. */
function quizasFallar(tipo) {
  if (store.get().fallas[tipo]) {
    throw new EtfError({ message: 'El servicio no está disponible en este momento.', code: 'ETF_UNAVAILABLE', httpStatus: 503 })
  }
}

/* ─── Asignaciones (sesión) ──────────────────────────────────────── */

/** Estado de una autorización a la hora simulada. */
function estadoAutorizacion(a, ahora = ahoraIso()) {
  if (a.solicitadaAt > ahora) return null
  if (a.resueltaAt && a.resueltaAt > ahora) return 'PENDIENTE_CAJA'
  return a.estado
}

function autorizacionesVigentes() {
  const ahora = ahoraIso()
  return store
    .get()
    .autorizaciones.map((a) => ({ ...a, estado: estadoAutorizacion(a, ahora) }))
    .filter((a) => a.estado)
}

/**
 * Pares ETF–rol de un usuario (la forma de `session.assignments`, F00).
 * TODO-BACKEND / TODO-OKTA: definir de dónde salen (claims o orquestador).
 */
export function asignacionesDe(entityId) {
  if (entityId === 'caja') return [{ etfId: '*', role: 'CAJA', status: 'ACTIVA' }]
  const emisor = ETFS.filter((e) => e.emisorId === entityId).map((e) => ({ etfId: e.id, role: 'EMISOR', status: 'ACTIVA' }))
  const ap = autorizacionesVigentes()
    .filter((a) => a.entidadId === entityId && ['ACTIVA', 'PENDIENTE_CAJA'].includes(a.estado))
    .map((a) => ({ etfId: a.etfId, role: 'AP', status: a.estado }))
  return [...emisor, ...ap]
}

export const usuarioPorUsername = (username) => USUARIOS.find((u) => u.username === username) ?? null

/* ─── PCF ─────────────────────────────────────────────────────────── */

function pcfsVisibles() {
  const ahora = ahoraIso()
  const overrides = store.get().pcfOverrides ?? {}
  return store
    .pcfs()
    .filter((p) => p.recibidoAt <= ahora)
    .map((p) => (overrides[p.id] ? { ...p, ...overrides[p.id] } : p))
}

function pcfDelDia(etfId, fecha) {
  const versiones = pcfsVisibles().filter((p) => p.etfId === etfId && p.fecha === fecha)
  return { etfId, fecha, ...estadoPcfDelDia(versiones) }
}

function ultimoValidoAntesDe(etfId, fecha) {
  return (
    pcfsVisibles()
      .filter((p) => p.etfId === etfId && p.fecha < fecha && p.estado === 'VALIDO')
      .sort((a, b) => (a.fecha === b.fecha ? b.version - a.version : a.fecha < b.fecha ? 1 : -1))[0] ?? null
  )
}

const pcfPorId = (id) => pcfsVisibles().find((p) => p.id === id) ?? store.pcfs().find((p) => p.id === id) ?? null

/** Fecha operativa: hoy si es hábil; si no, el último día hábil (rotulado «No vigente»). */
function fechaOperativa() {
  const f = hoy()
  return { fecha: f, habil: esHabil(f), referencia: esHabil(f) ? f : anteriorHabil(f) }
}

function resumenEtf(session, e) {
  const { fecha, habil } = fechaOperativa()
  const dia = habil ? pcfDelDia(e.id, fecha) : { estado: 'SIN_PCF', pcf: null }
  const estadoVisible = session.activeRole === 'AP' && dia.estado === 'RECHAZADO' ? 'SIN_PCF' : dia.estado
  return {
    ...e,
    emisor: nombreEntidad(e.emisorId),
    pcfHoy: {
      estado: estadoVisible,
      recibidoAt: dia.pcf?.recibidoAt ?? null,
      version: dia.pcf?.version ?? null,
      distribucion: dia.pcf?.distribucion ?? null,
      valuacion: dia.estado === 'VALIDO' ? valuarPcf(dia.pcf, e.unidadesPorUmc) : null,
    },
  }
}

export function getEtfsEnAlcance(session, accion) {
  quizasFallar('carga')
  return scopeEtfs(session, accion).map((id) => resumenEtf(session, etf(id)))
}

export function getPcfDelDia(session, etfId) {
  quizasFallar('carga')
  if (!etf(etfId)) throw noEncontrado(`No encontramos el ETF ${etfId}.`)
  if (!can(session, 'pcf.ver', etfId)) throw prohibido('No tenés acceso al PCF de este ETF con tu rol actual.')
  const e = etf(etfId)
  const op = fechaOperativa()
  const dia = op.habil ? pcfDelDia(etfId, op.fecha) : { estado: 'SIN_PCF', pcf: null, versiones: [] }
  const esAp = session.activeRole === 'AP'
  const pcf = dia.pcf
  return {
    etf: { ...e, emisor: nombreEntidad(e.emisorId) },
    fecha: op.fecha,
    habil: op.habil,
    estado: esAp && dia.estado === 'RECHAZADO' ? 'SIN_PCF' : dia.estado,
    pcf: esAp && dia.estado === 'RECHAZADO' ? null : pcf,
    valuacion: pcf && (dia.estado === 'VALIDO' || !esAp) ? valuarPcf(pcf, e.unidadesPorUmc) : null,
    versionesDelDia: esAp ? [] : dia.versiones,
    // HU-1.3: el último válido de otro día NUNCA es vigente: va rotulado.
    ultimoValido: dia.estado !== 'VALIDO' ? ultimoValidoAntesDe(etfId, op.fecha) : null,
  }
}

export function getPcfVersion(session, pcfId) {
  quizasFallar('carga')
  const pcf = pcfPorId(pcfId)
  if (!pcf) throw noEncontrado('No encontramos esa versión del PCF.')
  if (!can(session, 'pcf.historial', pcf.etfId) && !can(session, 'pcf.ver', pcf.etfId)) throw prohibido()
  const e = etf(pcf.etfId)
  return { etf: { ...e, emisor: nombreEntidad(e.emisorId) }, pcf, valuacion: valuarPcf(pcf, e.unidadesPorUmc), esHoy: pcf.fecha === hoy() }
}

export function getPcfHistorial(session, etfId, desde, hasta) {
  quizasFallar('carga')
  if (!can(session, 'pcf.historial', etfId)) throw prohibido('El historial de PCF es para Emisor y Caja.')
  return pcfsVisibles()
    .filter((p) => p.etfId === etfId && (!desde || p.fecha >= desde) && (!hasta || p.fecha <= hasta))
    .sort((a, b) => (a.fecha === b.fecha ? b.version - a.version : a.fecha < b.fecha ? 1 : -1))
    .map((p) => ({ ...p, esVigente: p.fecha === hoy() && p.estado === 'VALIDO' }))
}

export function getPcfResumenHoy(session) {
  quizasFallar('carga')
  return scopeEtfs(session, 'pcf.ver').map((id) => resumenEtf(session, etf(id)))
}

/** S5: carga del Emisor detrás de flag. Valida en el mock y responde válido / inválido. */
export function cargarPcf(session, etfId, filas) {
  quizasFallar('accion')
  if (!can(session, 'pcf.cargar', etfId)) throw prohibido('Sólo el Emisor del ETF puede cargar su PCF.')
  const errores = validarComposicion(filas)
  const fecha = hoy()
  const actuales = store.pcfs().filter((p) => p.etfId === etfId && p.fecha === fecha)
  const version = actuales.reduce((m, p) => Math.max(m, p.version), 0) + 1
  const pcf = {
    id: `PCF-${etfId}-${fecha.replaceAll('-', '')}-${version}`,
    etfId,
    fecha,
    version,
    recibidoAt: ahoraIso(),
    estado: errores.length ? 'RECHAZADO' : 'VALIDO',
    motivoRechazo: errores.length ? errores.map((e) => e.mensaje).join(' ') : null,
    especiesAfectadas: [...new Set(errores.map((e) => e.ticker))],
    distribucion: errores.length ? null : 'PENDIENTE',
    cashComponentPorUmc: actuales[0]?.cashComponentPorUmc ?? 0,
    composicion: filas.map((f) => ({ ...f, faltantes: [] })),
    origen: 'Carga manual del Emisor',
  }
  store.mutar((s) => {
    s.pcfsCargados.push(pcf)
    // TODO-NEGOCIO: regla de versionado. Supuesto: la versión válida nueva reemplaza a la anterior.
    if (!errores.length) {
      s.pcfOverrides = s.pcfOverrides ?? {}
      actuales.filter((p) => p.estado === 'VALIDO').forEach((p) => {
        s.pcfOverrides[p.id] = { estado: 'REEMPLAZADO', motivoRechazo: `Reemplazado por la versión ${version} (carga manual).` }
      })
    }
  })
  return pcf
}

/* ─── Órdenes ─────────────────────────────────────────────────────── */

function conDerivada(orden) {
  const e = etf(orden.etfId)
  const pcf = pcfPorId(orden.pcfId)
  const ap = entidad(orden.apId)
  return {
    ...orden,
    etf: e,
    apNombre: ap.nombre,
    derivada: derivarOrden(orden, { pcf, etf: e, cuentaAp: ap.cuenta, nombreAp: ap.nombre, ahora: clock.now() }),
  }
}

/** Órdenes que existen a la hora simulada y están en el alcance. */
function ordenesEnAlcance(session) {
  const ahora = ahoraIso()
  return store
    .get()
    .ordenes.filter((o) => o.registradaAt <= ahora && puedeVerOrden(session, o))
    .map(conDerivada)
}

/** Abiertas de días anteriores: se muestran en «hoy» con su fecha de origen (F06 §2). */
const sigueAbierta = (o) => ['DIFERIDA', 'REPROGRAMADA', 'PENDIENTE_FONDEO', 'VINCULANTE', 'PENDIENTE_ENTREGA', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'LIQUIDADA'].includes(o.derivada.estado)

export function getOrdenes(session, filtros = {}) {
  quizasFallar('carga')
  let lista = ordenesEnAlcance(session)
  if (filtros.fecha) {
    lista = lista.filter((o) => o.fechaT0 === filtros.fecha || (filtros.fecha === hoy() && o.fechaT0 < filtros.fecha && sigueAbierta(o)))
  }
  if (filtros.tipo) lista = lista.filter((o) => o.tipo === filtros.tipo)
  return lista.sort((a, b) => (a.registradaAt < b.registradaAt ? 1 : -1))
}

export function getOrden(session, id) {
  quizasFallar('carga')
  const orden = store.get().ordenes.find((o) => o.id === id && o.registradaAt <= ahoraIso())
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
  const ahora = clock.now()
  const v = ventanaDe(ahora)
  if (!can(session, 'ordenes.cargar', etfId)) {
    throw new EtfError({ message: `Ya no estás autorizado como AP en ${etfId}.`, code: 'ETF_FORBIDDEN', httpStatus: 403 })
  }
  if (!v.abierta) {
    throw new EtfError({ message: `Fuera de horario: las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`, code: 'ETF_OUT_OF_WINDOW' })
  }
  const errorUmc = validateUmc(umc)
  if (errorUmc) throw new EtfError({ message: errorUmc, code: 'ETF_INVALID_UMC' })
  const dia = pcfDelDia(etfId, hoy())
  if (dia.estado !== 'VALIDO') {
    throw new EtfError({ message: `${etfId} no tiene PCF válido hoy. La operatoria está suspendida.`, code: 'ETF_PCF_INVALID' })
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
    throw new EtfError({ message: `Ya tenés una orden de ${tipoTxt} de ${datos.etfId} para hoy. Modificala en lugar de cargar otra.`, code: 'ETF_DUPLICATE' })
  }
  const prefijo = datos.tipo === 'CREACION' ? 'C' : 'D'
  const numero = store.siguienteId(datos.tipo)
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
    escenario: 'NORMAL',
  }
  store.mutar((s) => s.ordenes.push(orden))
  return conDerivada(orden)
}

export function modificarOrden(session, id, { umc }) {
  quizasFallar('accion')
  const orden = getOrden(session, id)
  if (orden.apId !== session.user.entityId) throw prohibido('Sólo el AP que cargó la orden puede modificarla.')
  if (orden.derivada.estado !== 'REGISTRADA' || isBinding(orden, clock.now())) {
    throw new EtfError({ message: 'La orden ya es vinculante y no se puede modificar.', code: 'ETF_ORDER_BINDING' })
  }
  validarAlta(session, { tipo: orden.tipo, etfId: orden.etfId, umc, pcfId: null })
  store.mutar((s) => {
    const o = s.ordenes.find((x) => x.id === id)
    o.umcOriginal = o.umcOriginal ?? o.umc
    o.modificaciones = [...(o.modificaciones ?? []), { at: ahoraIso(), por: session.user.displayName, antes: o.umc, despues: Number(umc) }]
    o.umc = Number(umc)
  })
  return getOrden(session, id)
}

export function cancelarOrden(session, id) {
  quizasFallar('accion')
  const orden = getOrden(session, id)
  if (orden.apId !== session.user.entityId) throw prohibido('Sólo el AP que cargó la orden puede cancelarla.')
  if (orden.derivada.estado !== 'REGISTRADA' || isBinding(orden, clock.now())) {
    throw new EtfError({ message: 'La orden ya es vinculante y no se puede cancelar.', code: 'ETF_ORDER_BINDING' })
  }
  store.mutar((s) => {
    const o = s.ordenes.find((x) => x.id === id)
    o.canceladaAt = ahoraIso()
    o.canceladaPor = session.user.displayName
  })
  return getOrden(session, id)
}

/** MOCK: escenario de simulación de una orden (F07). */
export function cambiarEscenario(id, escenario) {
  store.mutar((s) => {
    const o = s.ordenes.find((x) => x.id === id)
    if (o) o.escenario = escenario
  })
}

/* ─── Monitor de liquidación (F07) ───────────────────────────────── */

/** Fecha de liquidación por defecto: la jornada T1 actual. */
export function fechaLiquidacionDefault() {
  const ahora = clock.now()
  const f = isoFecha(ahora)
  if (!esHabil(f)) return calcularT1(anteriorHabil(f))
  // En T0 antes del ciclo de hoy muestra el ciclo de hoy (órdenes de ayer);
  // pasado el post-ciclo, el de mañana.
  const m = ahora.getHours() * 60 + ahora.getMinutes()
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

/* ─── Autorizaciones (F03) ───────────────────────────────────────── */

const conNombres = (a) => {
  const e = etf(a.etfId)
  const otros = autorizacionesVigentes().filter((x) => x.entidadId === a.entidadId && x.etfId !== a.etfId && x.estado === 'ACTIVA')
  return { ...a, entidad: nombreEntidad(a.entidadId), emisorId: e.emisorId, emisor: nombreEntidad(e.emisorId), tambienOperaEn: otros.map((x) => x.etfId) }
}

export function getApsDeEtf(session, etfId) {
  quizasFallar('carga')
  if (!can(session, 'aps.gestionar', etfId)) throw prohibido('La gestión de APs es para el Emisor del ETF.')
  return autorizacionesVigentes()
    .filter((a) => a.etfId === etfId)
    .map(conNombres)
    .sort((a, b) => (a.solicitadaAt < b.solicitadaAt ? 1 : -1))
}

/** Candidatos con su situación respecto del ETF (HU-0.2). */
export function buscarEntidadesCandidatas(session, etfId, texto = '') {
  if (!can(session, 'aps.gestionar', etfId)) throw prohibido()
  const e = etf(etfId)
  const auts = autorizacionesVigentes()
  const q = texto.trim().toLowerCase()
  return ENTIDADES.filter((x) => x.tipo !== 'CAJA')
    .filter((x) => !q || x.nombre.toLowerCase().includes(q) || x.codigo.toLowerCase().includes(q))
    .map((x) => {
      const enEste = auts.find((a) => a.entidadId === x.id && a.etfId === etfId && ['ACTIVA', 'PENDIENTE_CAJA'].includes(a.estado))
      const otros = auts.filter((a) => a.entidadId === x.id && a.etfId !== etfId && a.estado === 'ACTIVA').length
      let bloqueo = null
      if (x.id === e.emisorId) bloqueo = 'Es el Emisor de este ETF'
      else if (enEste?.estado === 'ACTIVA') bloqueo = 'Ya autorizado en este ETF'
      else if (enEste?.estado === 'PENDIENTE_CAJA') bloqueo = 'Pendiente de Caja en este ETF'
      return { ...x, bloqueo, otrosEtfs: otros }
    })
}

export function solicitarAutorizacionAp(session, etfId, entidadId) {
  quizasFallar('accion')
  const candidato = buscarEntidadesCandidatas(session, etfId).find((c) => c.id === entidadId)
  if (!candidato) throw noEncontrado('No encontramos esa entidad.')
  // HU-0.2: validación de unicidad al confirmar.
  if (candidato.bloqueo) {
    throw new EtfError({
      message: candidato.bloqueo === 'Es el Emisor de este ETF' ? `${candidato.nombre} es el Emisor de ${etfId}: no puede ser AP del mismo ETF.` : `${candidato.nombre} ya tiene una autorización en ${etfId}.`,
      code: 'ETF_CONFLICT',
      httpStatus: 409,
    })
  }
  const nueva = {
    id: `AUT-${String(store.siguienteId('AUT')).padStart(3, '0')}`,
    etfId,
    entidadId,
    estado: 'PENDIENTE_CAJA',
    solicitadaAt: ahoraIso(),
    solicitadaPor: session.user.displayName,
    resueltaAt: null,
    resueltaPor: null,
    motivo: null,
  }
  store.mutar((s) => s.autorizaciones.push(nueva))
  return conNombres(nueva)
}

function cambiarAutorizacion(id, cambios) {
  store.mutar((s) => {
    const a = s.autorizaciones.find((x) => x.id === id)
    Object.assign(a, cambios)
  })
}

export function cancelarSolicitudAp(session, id) {
  quizasFallar('accion')
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a || !can(session, 'aps.gestionar', a.etfId)) throw prohibido()
  if (a.estado !== 'PENDIENTE_CAJA') throw new EtfError({ message: 'Esta solicitud ya fue resuelta por Caja.', code: 'ETF_CONFLICT', httpStatus: 409 })
  cambiarAutorizacion(id, { estado: 'CANCELADA', resueltaAt: ahoraIso(), resueltaPor: `${session.user.displayName} (Emisor)` })
}

/** TODO-NEGOCIO (S7): qué pasa con las órdenes registradas y no vinculantes del AP revocado. */
export function revocarAp(session, id) {
  quizasFallar('accion')
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a || !can(session, 'aps.gestionar', a.etfId)) throw prohibido()
  cambiarAutorizacion(id, { estado: 'REVOCADA', resueltaAt: ahoraIso(), resueltaPor: `${session.user.displayName} (Emisor)`, motivo: 'Revocada por el Emisor.' })
}

export function contarOrdenesDeHoyDelAp(etfId, entidadId) {
  return store.get().ordenes.filter((o) => o.etfId === etfId && o.apId === entidadId && o.fechaT0 === hoy() && !o.canceladaAt && o.registradaAt <= ahoraIso()).length
}

export function marcarRechazoVisto(id) {
  cambiarAutorizacion(id, { vistaPorEmisor: true })
}

export function getAutorizaciones(session, { vista = 'PENDIENTES' } = {}) {
  quizasFallar('carga')
  if (!can(session, 'aps.aprobar')) throw prohibido('Las autorizaciones de AP las aprueba Caja.')
  return autorizacionesVigentes()
    .filter((a) => (vista === 'PENDIENTES' ? a.estado === 'PENDIENTE_CAJA' : a.estado !== 'PENDIENTE_CAJA'))
    .map(conNombres)
    .sort((a, b) => (a.solicitadaAt < b.solicitadaAt ? -1 : 1))
}

export function resolverAutorizacion(session, id, decision, motivo) {
  quizasFallar('accion')
  if (!can(session, 'aps.aprobar')) throw prohibido()
  const a = autorizacionesVigentes().find((x) => x.id === id)
  if (!a) throw noEncontrado('No encontramos la solicitud.')
  if (a.estado === 'CANCELADA') {
    throw new EtfError({ message: 'Esta solicitud fue cancelada por el Emisor.', code: 'ETF_CONFLICT', httpStatus: 409 })
  }
  if (a.estado !== 'PENDIENTE_CAJA') throw new EtfError({ message: 'Esta solicitud ya fue resuelta.', code: 'ETF_CONFLICT', httpStatus: 409 })
  if (decision === 'RECHAZAR' && (!motivo || motivo.trim().length < REGLAS.MOTIVO_RECHAZO_MIN)) {
    throw new EtfError({ message: 'Escribí el motivo del rechazo; el Emisor lo va a ver.', code: 'ETF_VALIDATION' })
  }
  cambiarAutorizacion(id, {
    estado: decision === 'APROBAR' ? 'ACTIVA' : 'RECHAZADA',
    resueltaAt: ahoraIso(),
    resueltaPor: `${session.user.displayName} (Caja)`,
    motivo: decision === 'RECHAZAR' ? motivo.trim() : null,
    vistaPorEmisor: false,
  })
  return conNombres(autorizacionesVigentes().find((x) => x.id === id))
}

export const contarPendientesCaja = () => autorizacionesVigentes().filter((a) => a.estado === 'PENDIENTE_CAJA').length

/* ─── Notificaciones (F09) ───────────────────────────────────────── */

export function getNotificaciones(session) {
  quizasFallar('carga')
  const { fecha, habil } = fechaOperativa()
  const etfsAlcance = scopeEtfs(session, 'pcf.ver')
  const pcfsHoy = habil ? etfsAlcance.map((id) => pcfDelDia(id, fecha)) : []
  const ahora = clock.now()
  const lista = derivarNotificaciones({
    session,
    ahora,
    ordenes: ordenesEnAlcance(session),
    pcfsHoy,
    pasoLimitePcf: ahora.getHours() * 60 + ahora.getMinutes() >= minutosDe(REGLAS.PCF_LIMITE_PUBLICACION),
    autorizaciones: autorizacionesVigentes().filter((a) => session.activeRole !== 'EMISOR' || etfsAlcance.includes(a.etfId)),
    etfsAlcance,
  })
  const leidas = new Set(store.get().leidas[session.user.id] ?? [])
  return lista.map((n) => ({ ...n, leida: leidas.has(n.id) }))
}

export function marcarLeida(session, id) {
  store.mutar((s) => {
    const set = new Set(s.leidas[session.user.id] ?? [])
    set.add(id)
    s.leidas[session.user.id] = [...set]
  })
}

export function marcarTodasLeidas(session, ids) {
  store.mutar((s) => {
    s.leidas[session.user.id] = [...new Set([...(s.leidas[session.user.id] ?? []), ...ids])]
  })
}

/* ─── Panel (F01) ─────────────────────────────────────────────────── */

export function getJornada() {
  const ahora = clock.now()
  return { ahora, ventana: ventanaDe(ahora), ciclo: cicloDe(ahora), feriados: FERIADOS }
}

/** «Para hoy»: máximo 5 tareas con acción directa (F01, reglas por rol). */
export function getTareasPendientes(session) {
  quizasFallar('carga')
  const ahora = clock.now()
  const v = ventanaDe(ahora)
  const rol = session.activeRole
  const tareas = []

  if (v.fase === 'NO_HABIL') {
    tareas.push({ id: 'no-habil', tono: 'info', texto: 'Hoy no se reciben órdenes: día no hábil.', accion: 'Ver cronograma', destino: '/cronograma' })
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
      const falta = aDate(d.vinculanteAt) - ahora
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
      const pasoLimite = ahora.getHours() * 60 + ahora.getMinutes() >= minutosDe(REGLAS.PCF_LIMITE_PUBLICACION)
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

/* ─── Cronograma (F08) ───────────────────────────────────────────── */

export const getCronograma = () => ({ ventanas: CRONOGRAMA, cuentas: CUENTAS })

/* ─── Descarga (F02) ─────────────────────────────────────────────── */

/** Genera el CSV en el navegador. TODO-NEGOCIO: formatos de descarga (CSV / PDF). */
export function csvDePcf(etfId, pcf, valuacion) {
  const filas = [
    ['ETF', etfId],
    ['Fecha', fmtFecha(pcf.fecha)],
    ['Versión', pcf.version],
    ['Estado', pcf.estado],
    [],
    ['Ticker', 'Descripción', 'Código CV', 'Nominal por UMC', 'Precio cierre T0', 'Valor', '% portfolio', 'Integrable en cash', 'Margen %', 'Fecha de vigencia'],
    ...valuacion.filas.map((e) => [
      e.ticker,
      e.descripcion,
      e.codigoCV,
      e.nominalPorUmc ?? '',
      e.precioCierre.toFixed(2).replace('.', ','),
      e.valor == null ? '' : e.valor.toFixed(2).replace('.', ','),
      e.pct == null ? '' : e.pct.toFixed(2).replace('.', ','),
      e.integrableCash ? 'Sí' : 'No',
      e.margen ?? '',
      fmtFecha(e.fechaVigencia),
    ]),
  ]
  return filas.map((f) => f.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(';')).join('\n')
}
