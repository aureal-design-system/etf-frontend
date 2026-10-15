/**
 * MOCK: PCF del día, versiones, historial y carga del Emisor (F02, S5).
 * Se elimina al integrar.
 */
import { http, HttpResponse } from 'msw'
import { env } from '../../core/env'
import { can } from '../../domain/access/permissions'
import { validarComposicion, valuarPcf } from '../../domain/pcf/pcfRules'
import { fmtFecha } from '../../shared/format/format'
import { nombreEntidad } from '../data/entities'
import { etf } from '../data/instruments'
import { ahoraIso, db, fechaOperativa, hoy, pcfDelDia, pcfPorId, pcfsVisibles, resumenEtf, ultimoValidoAntesDe } from '../db'
import { noEncontrado, prohibido } from '../http/errors'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'
import { scopeEtfs } from '../../domain/access/permissions'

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
  if (!can(session, 'pcf.cargar', etfId, { cargaPcfHabilitada: env.FEATURE_PCF_UPLOAD })) throw prohibido('Sólo el Emisor del ETF puede cargar su PCF.')
  const errores = validarComposicion(filas)
  const fecha = hoy()
  const actuales = db.pcfs().filter((p) => p.etfId === etfId && p.fecha === fecha)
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
  db.mutar((s) => {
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

export const pcfHandlers = [
  http.get(api('/pcf/versions/:pcfId/csv'), ruta(({ session, params }) => {
    const { etf: e, pcf, valuacion } = getPcfVersion(session, params.pcfId)
    return new HttpResponse(`\uFEFF${csvDePcf(e.id, pcf, valuacion)}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8' } })
  }, { ms: 250 })),
  http.get(api('/pcf/versions/:pcfId'), ruta(({ session, params }) => getPcfVersion(session, params.pcfId))),
  http.get(api('/pcf/:ticker/history'), ruta(({ session, params, query }) => getPcfHistorial(session, params.ticker, query.get('desde'), query.get('hasta')))),
  http.get(api('/pcf/:ticker'), ruta(({ session, params }) => getPcfDelDia(session, params.ticker))),
  http.post(api('/pcf/:ticker'), ruta(({ session, params, body }) => cargarPcf(session, params.ticker, body.filas), { ms: 900 })),
]
