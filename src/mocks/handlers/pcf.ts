/**
 * MOCK: PCF del día, versiones e historial (F02). El PCF entra SÓLO por la
 * API de ingesta del Emisor: la plataforma no lo carga ni lo modifica.
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { env } from '../../core/env'
import { can } from '../../domain/access/permissions'
import { valuarPcf } from '../../domain/pcf/pcfRules'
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

/**
 * El PCF que «PCF del día» presenta como vigente para el rol (su id), para
 * que el historial y el detalle digan «Vigente» del mismo PCF:
 *   · hoy hábil con versión válida → la última válida de hoy;
 *   · Emisor y Caja, con el de hoy inválido → el último válido (HU-1.2: un
 *     PCF inválido no reemplaza al último válido); en día no hábil, también
 *     el último válido (es el que muestran como referencia);
 *   · sin recibir en día hábil, o el AP sin PCF válido hoy (el rechazo no le
 *     llega) → ninguno: su «PCF del día» dice «Sin PCF vigente».
 */
function pcfVigenteId(session, etfId) {
  const op = fechaOperativa()
  const dia = op.habil ? pcfDelDia(etfId, op.fecha) : { estado: 'SIN_PCF', pcf: null }
  if (dia.estado === 'VALIDO') return dia.pcf.id
  if (session.activeRole === 'AP') return null
  if (dia.estado === 'RECHAZADO' || !op.habil) return ultimoValidoAntesDe(etfId, op.fecha)?.id ?? null
  return null
}

export function getPcfVersion(session, pcfId) {
  quizasFallar('carga')
  const pcf = pcfPorId(pcfId)
  if (!pcf) throw noEncontrado('No encontramos esa versión del PCF.')
  if (!can(session, 'pcf.historial', pcf.etfId) && !can(session, 'pcf.ver', pcf.etfId)) throw prohibido()
  const e = etf(pcf.etfId)
  return {
    etf: { ...e, emisor: nombreEntidad(e.emisorId) },
    pcf,
    valuacion: valuarPcf(pcf, e.unidadesPorUmc),
    esHoy: pcf.fecha === hoy(),
    esVigente: pcf.id === pcfVigenteId(session, pcf.etfId),
  }
}

export function getPcfHistorial(session, etfId, desde, hasta) {
  quizasFallar('carga')
  if (!can(session, 'pcf.historial', etfId)) throw prohibido('No tenés acceso al historial de PCF de este ETF con tu rol actual.')
  const vigenteId = pcfVigenteId(session, etfId)
  const lista = pcfsVisibles()
    .filter((p) => p.etfId === etfId && (!desde || p.fecha >= desde) && (!hasta || p.fecha <= hasta))
    .sort((a, b) => (a.fecha === b.fecha ? b.version - a.version : a.fecha < b.fecha ? 1 : -1))
    .map((p) => ({ ...p, esVigente: p.id === vigenteId }))
  // El AP ve sólo los PCF publicados (válidos), el último de cada día: los
  // rechazos y la distribución son información de Emisor y Caja.
  if (session.activeRole !== 'AP') return lista
  const vistos = new Set()
  return lista.filter((p) => p.estado === 'VALIDO' && !vistos.has(p.fecha) && vistos.add(p.fecha))
}

export function getPcfResumenHoy(session) {
  quizasFallar('carga')
  return scopeEtfs(session, 'pcf.ver').map((id) => resumenEtf(session, etf(id)))
}

// La descarga del PCF (CSV) ya no es un endpoint: el archivo se arma en el
// navegador con lo que muestra la pantalla (PcfPage, `csvDeLaVersion`).
export const pcfHandlers = [  http.get(api('/pcf/versions/:pcfId'), ruta(({ session, params }) => getPcfVersion(session, params.pcfId))),
  http.get(api('/pcf/:ticker/history'), ruta(({ session, params, query }) => getPcfHistorial(session, params.ticker, query.get('desde'), query.get('hasta')))),
  http.get(api('/pcf/:ticker'), ruta(({ session, params }) => getPcfDelDia(session, params.ticker))),
]
