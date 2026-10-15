/**
 * etfApi — la ÚNICA puerta de datos para las páginas (doc 02 §3.2).
 *
 * Las páginas no saben de dónde vienen los datos: cada método devuelve una
 * promesa con la forma que la pantalla necesita. Hoy resuelve contra
 * `src/mocks/`; al integrar se cambia el cuerpo del método y la firma se
 * mantiene. Si el contrato real difiere, se adapta en un mapper acá, no
 * en la página.
 *
 * Reglas:
 *   - Un método por necesidad de pantalla, nombrado por lo que hace.
 *   - El filtro por alcance se aplica dentro del mock, como el backend.
 *   - Ningún endpoint está inventado: cada punto de integración dice qué
 *     datos necesita la pantalla, no una URL.
 */
import { env } from '../config/env'
import * as mock from '../mocks'
import { authService } from '../auth/authService'
import { EtfError } from './errors'

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms)) // MOCK: simula latencia para ver estados de carga

/** Corre una función del mock con la sesión actual y latencia simulada. */
async function conMock(fn, ms) {
  await delay(ms)
  const sesion = authService.getSession()
  if (!sesion) throw new EtfError({ message: 'Tu sesión venció.', code: 'ETF_UNAUTHORIZED', httpStatus: 401 })
  return fn(sesion)
}

const pendiente = (nombre) => {
  throw new EtfError({ message: `Integración pendiente: ${nombre}`, code: 'ETF_UNAVAILABLE', httpStatus: 503 })
}

export const etfApi = {
  /* ─── Jornada y cronograma ───────────────────────────────────── */

  async getJornada() {
    // TODO-BACKEND: fecha operativa, día hábil y fase actual desde el servidor.
    if (env.USE_MOCKS) return mock.getJornada()
    return pendiente('getJornada')
  },

  async getCronograma() {
    // TODO-BACKEND: horarios configurables (F08), misma fuente que el estado de la ventana.
    if (env.USE_MOCKS) return conMock(() => mock.getCronograma(), 150)
    return pendiente('getCronograma')
  },

  /* ─── ETFs y PCF (F02) ───────────────────────────────────────── */

  async getEtfsEnAlcance(accion) {
    // TODO-BACKEND: lista de ETFs del usuario para esa acción, con el estado del PCF de hoy.
    if (env.USE_MOCKS) return conMock((s) => mock.getEtfsEnAlcance(s, accion), 200)
    return pendiente('getEtfsEnAlcance')
  },

  async getPcfDelDia(etfId) {
    // TODO-BACKEND: obtener el PCF vigente del ETF para la fecha operativa.
    // Necesario para la pantalla: cabecera (versión, hora de recepción, estado de
    // validación y distribución), valuación (NAV por UMC y por unidad, valor de
    // canasta, cash component) y composición por especie. Contrato a definir.
    if (env.USE_MOCKS) return conMock((s) => mock.getPcfDelDia(s, etfId))
    return pendiente('getPcfDelDia')
  },

  async getPcfVersion(pcfId) {
    // TODO-BACKEND: una versión puntual del PCF (historial), en modo lectura.
    if (env.USE_MOCKS) return conMock((s) => mock.getPcfVersion(s, pcfId))
    return pendiente('getPcfVersion')
  },

  async getPcfHistorial(etfId, desde, hasta) {
    // TODO-BACKEND: versiones con estado, motivo y distribución. Retención a definir (TODO-NEGOCIO).
    if (env.USE_MOCKS) return conMock((s) => mock.getPcfHistorial(s, etfId, desde, hasta))
    return pendiente('getPcfHistorial')
  },

  async getPcfResumenHoy() {
    // TODO-BACKEND: estado del PCF de hoy por ETF del alcance + valuación.
    if (env.USE_MOCKS) return conMock((s) => mock.getPcfResumenHoy(s), 300)
    return pendiente('getPcfResumenHoy')
  },

  async cargarPcf(etfId, filas) {
    // TODO-BACKEND: canal, formato e idempotencia (id único del PCF, pregunta abierta). S5.
    if (env.USE_MOCKS) return conMock((s) => mock.cargarPcf(s, etfId, filas), 900)
    return pendiente('cargarPcf')
  },

  /** Descarga del PCF (F02). Hoy genera el CSV en el navegador. */
  async descargarPcf(etfId, pcf, valuacion) {
    // TODO-BACKEND / TODO-NEGOCIO: formato (CSV / PDF) y origen del archivo.
    await delay(250)
    const csv = mock.csvDePcf(etfId, pcf, valuacion)
    const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `PCF_${etfId}_${pcf.fecha}_v${pcf.version}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  },

  /* ─── Órdenes (F04–F06) ──────────────────────────────────────── */

  async getOrdenes(filtros) {
    // TODO-BACKEND: el backend debe devolver solo las órdenes del alcance
    // (AP: propias; Emisor: de sus ETFs; Caja: todas).
    if (env.USE_MOCKS) return conMock((s) => mock.getOrdenes(s, filtros))
    return pendiente('getOrdenes')
  },

  async getOrden(id) {
    // TODO-BACKEND: orden + historial de estados (ORD_ESTADO_HIST) + instrucciones; 403 fuera de alcance.
    if (env.USE_MOCKS) return conMock((s) => mock.getOrden(s, id))
    return pendiente('getOrden')
  },

  async getOrdenDelDia(etfId, tipo) {
    // TODO-BACKEND: orden existente del AP para ETF + tipo + fecha (S3).
    if (env.USE_MOCKS) return conMock((s) => mock.getOrdenDelDia(s, etfId, tipo), 150)
    return pendiente('getOrdenDelDia')
  },

  async getContadoresOrdenes() {
    // TODO-BACKEND: conteo por estado dentro del alcance.
    if (env.USE_MOCKS) return conMock((s) => mock.getContadoresOrdenes(s), 300)
    return pendiente('getContadoresOrdenes')
  },

  async registrarOrden(datos) {
    // TODO-BACKEND: alta + validación HU-2.2 en backend, con clave de idempotencia.
    if (env.USE_MOCKS) return conMock((s) => mock.registrarOrden(s, datos), 800)
    return pendiente('registrarOrden')
  },

  async modificarOrden(id, cambios) {
    // TODO-BACKEND: sujeto a S2.
    if (env.USE_MOCKS) return conMock((s) => mock.modificarOrden(s, id, cambios), 700)
    return pendiente('modificarOrden')
  },

  async cancelarOrden(id) {
    // TODO-BACKEND: sujeto a S2.
    if (env.USE_MOCKS) return conMock((s) => mock.cancelarOrden(s, id), 700)
    return pendiente('cancelarOrden')
  },

  /* ─── Liquidación (F07) ──────────────────────────────────────── */

  async getMonitorLiquidacion(fechaT1) {
    // TODO-BACKEND: estado de las instrucciones del ciclo con matching y discrepancias.
    if (env.USE_MOCKS) return conMock((s) => mock.getMonitorLiquidacion(s, fechaT1))
    return pendiente('getMonitorLiquidacion')
  },

  fechaLiquidacionDefault() {
    // TODO-BACKEND: la jornada T1 actual la define el servidor.
    return mock.fechaLiquidacionDefault()
  },

  /* ─── APs y autorizaciones (F03) ─────────────────────────────── */

  async getApsDeEtf(etfId) {
    // TODO-BACKEND: autorizaciones por ETF con estado y auditoría.
    if (env.USE_MOCKS) return conMock((s) => mock.getApsDeEtf(s, etfId))
    return pendiente('getApsDeEtf')
  },

  async buscarEntidadesCandidatas(etfId, texto) {
    // TODO-BACKEND: búsqueda de entidades habilitables con su situación respecto del ETF.
    if (env.USE_MOCKS) return conMock((s) => mock.buscarEntidadesCandidatas(s, etfId, texto), 200)
    return pendiente('buscarEntidadesCandidatas')
  },

  async solicitarAutorizacionAp(etfId, entidadId) {
    // TODO-BACKEND: alta + validación de unicidad (HU-0.2) en backend.
    if (env.USE_MOCKS) return conMock((s) => mock.solicitarAutorizacionAp(s, etfId, entidadId), 700)
    return pendiente('solicitarAutorizacionAp')
  },

  async cancelarSolicitudAp(id) {
    if (env.USE_MOCKS) return conMock((s) => mock.cancelarSolicitudAp(s, id), 500)
    return pendiente('cancelarSolicitudAp')
  },

  async revocarAp(id) {
    if (env.USE_MOCKS) return conMock((s) => mock.revocarAp(s, id), 500)
    return pendiente('revocarAp')
  },

  contarOrdenesDeHoyDelAp(etfId, entidadId) {
    return mock.contarOrdenesDeHoyDelAp(etfId, entidadId)
  },

  marcarRechazoVisto(id) {
    if (env.USE_MOCKS) mock.marcarRechazoVisto(id)
  },

  async getAutorizaciones(filtros) {
    if (env.USE_MOCKS) return conMock((s) => mock.getAutorizaciones(s, filtros))
    return pendiente('getAutorizaciones')
  },

  async resolverAutorizacion(id, decision, motivo) {
    // TODO-BACKEND: persistencia + notificación al Emisor.
    if (env.USE_MOCKS) return conMock((s) => mock.resolverAutorizacion(s, id, decision, motivo), 700)
    return pendiente('resolverAutorizacion')
  },

  /** Contador de pendientes de Caja para el menú (doc 01 §4). */
  contarPendientesCaja() {
    // TODO-BACKEND: dato del contador (puede venir con las notificaciones).
    return env.USE_MOCKS ? mock.contarPendientesCaja() : 0
  },

  /* ─── Simulación (sólo con mocks) ─────────────────────────────── */

  // MOCK: escenarios del ciclo de liquidación (F07) y archivo CSV de
  // ejemplo para la carga del PCF. Se eliminan al integrar.
  simulacion: {
    escenarios: mock.ESCENARIOS,
    cambiarEscenario: (id, escenario) => mock.cambiarEscenario(id, escenario),
    csvDePcf: (etfId, pcf, valuacion) => mock.csvDePcf(etfId, pcf, valuacion),
  },

  /* ─── Panel y notificaciones (F01, F09) ──────────────────────── */

  async getTareasPendientes() {
    // TODO-BACKEND: a definir si las calcula el backend o el front con datos de órdenes y autorizaciones.
    if (env.USE_MOCKS) return conMock((s) => mock.getTareasPendientes(s), 250)
    return pendiente('getTareasPendientes')
  },

  async getNotificaciones() {
    // TODO-BACKEND: origen, persistencia y estado leído (polling o push a definir).
    if (env.USE_MOCKS) return conMock((s) => mock.getNotificaciones(s), 150)
    return pendiente('getNotificaciones')
  },

  async marcarLeida(id) {
    if (env.USE_MOCKS) return conMock((s) => mock.marcarLeida(s, id), 0)
    return pendiente('marcarLeida')
  },

  async marcarTodasLeidas(ids) {
    if (env.USE_MOCKS) return conMock((s) => mock.marcarTodasLeidas(s, ids), 0)
    return pendiente('marcarTodasLeidas')
  },
}
