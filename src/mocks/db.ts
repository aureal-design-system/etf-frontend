/**
 * MOCK: la «base de datos» del backend de la demo. Se elimina al integrar.
 *
 *  - Estado mutable (órdenes, autorizaciones, notificaciones
 *    leídas, fallas forzadas). Vive en memoria y se guarda en
 *    sessionStorage para que las acciones sobrevivan a un recargo.
 *    «Reiniciar simulación» lo vuelve a los fixtures de `data/`.
 *  - Acceso: los pares ETF–rol de cada entidad (Emisor por sus ETFs, AP
 *    por sus autorizaciones, Caja todos) y el alcance de cada consulta,
 *    filtrado ACÁ como lo hará el backend: el front nunca filtra por
 *    seguridad (doc 02 §3.2).
 *  - Todo se evalúa contra la hora simulada: lo que todavía no ocurrió
 *    (un PCF que llega a las 09:10, una orden registrada a las 10:52) no
 *    existe para una hora anterior.
 */
import type { Asignacion, ContextoAcceso } from '../domain/access/permissions'
import { puedeVerOrden } from '../domain/access/permissions'
import { anteriorHabil, esHabil } from '../domain/jornada/calendario'
import { bloqueoComoAp } from '../domain/aps/reglas'
import { estadoPcfDelDia, valuarPcf } from '../domain/pcf/pcfRules'
import { aDate, isoFecha, isoFechaHora } from '../shared/format/format'
import { AUTORIZACIONES_INICIALES } from './data/authorizations'
import { entidad, nombreEntidad } from './data/entities'
import { etf, ETFS } from './data/instruments'
import { ORDENES_INICIALES } from './data/orders'
import { aplicarEscenarioPcf, PCFS_INICIALES, type EscenarioPcf } from './data/pcf'
import { USUARIOS } from './data/users'
import { derivarOrden } from './engine/liquidacion'
import { relojSimulado } from './http/reloj'

const CLAVE = 'etf.mock'
const VERSION = 8

const inicial = () => ({
  version: VERSION,
  ordenes: structuredClone(ORDENES_INICIALES) as any[],
  autorizaciones: structuredClone(AUTORIZACIONES_INICIALES) as any[],
  leidas: {} as Record<string, string[]>, // { [userId]: [notifId] }
  /** MOCK: forzar errores para ver los estados de error en la demo. */
  fallas: { carga: false, accion: false },
  /** MOCK: estado del PCF de hoy de ARGBL (`data/pcf.ts`, ESCENARIOS_PCF). */
  escenarioPcf: { id: 'RECIBIDO' as EscenarioPcf, elegidoAt: null as string | null },
  /**
   * MOCK: ¿se eligió un horario o un evento en «Hora simulada»? Hasta
   * entonces las pantallas no muestran sus alertas de estado (pedido del
   * usuario: todas sin alertas por defecto). «Reiniciar simulación» lo apaga.
   */
  avisos: false,
  contadores: { ORDEN: 106, AUT: 11, NOTIF: 1 } as Record<string, number>,
})

type Estado = ReturnType<typeof inicial>

function leer(): Estado {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE) ?? 'null')
    if (guardado?.version === VERSION) return guardado
  } catch {
    /* sin storage */
  }
  return inicial()
}

let estado = leer()

function guardar() {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(estado))
  } catch {
    /* modo privado */
  }
}

export const db = {
  get: (): Estado => estado,
  /** Aplica un cambio y lo persiste. */
  mutar(fn: (s: Estado) => void) {
    fn(estado)
    guardar()
  },
  reiniciar() {
    estado = inicial()
    guardar()
  },
  /** Todos los PCF: los que entraron por la API de ingesta del Emisor. */
  pcfs: (): any[] => aplicarEscenarioPcf(PCFS_INICIALES, estado.escenarioPcf.id, estado.escenarioPcf.elegidoAt),
  siguienteId(clave: string): number {
    estado.contadores[clave] += 1
    guardar()
    return estado.contadores[clave]
  },
}

/* ─── Hora ────────────────────────────────────────────────────────── */

export const ahora = (): Date => relojSimulado.now()
export const ahoraIso = (): string => isoFechaHora(relojSimulado.now())
export const hoy = (): string => isoFecha(relojSimulado.now())

/** Fecha operativa: hoy si es hábil; si no, el último día hábil (rotulado «No vigente»). */
export function fechaOperativa() {
  const f = hoy()
  return { fecha: f, habil: esHabil(f), referencia: esHabil(f) ? f : anteriorHabil(f) }
}

/* ─── Usuarios y acceso ──────────────────────────────────────────── */

export const usuarioPorUsername = (username: string) => USUARIOS.find((u) => u.username === username) ?? null

/** Estado de una autorización a la hora simulada. */
function estadoAutorizacion(a: any, momento = ahoraIso()) {
  if (a.solicitadaAt > momento) return null
  if (a.resueltaAt && a.resueltaAt > momento) return 'PENDIENTE_CAJA'
  return a.estado
}

export function autorizacionesVigentes(): any[] {
  const momento = ahoraIso()
  return estado.autorizaciones.map((a) => ({ ...a, estado: estadoAutorizacion(a, momento) })).filter((a) => a.estado)
}

/**
 * Pares ETF–rol de una entidad (la forma de `session.assignments`, F00).
 * Caja opera sobre todos los ETFs: un par por ETF.
 * TODO-BACKEND / TODO-OKTA: definir de dónde salen (claims u orquestador).
 */
export function asignacionesDe(entityId: string): Asignacion[] {
  if (entityId === 'caja') return ETFS.map((e) => ({ etfId: e.id, role: 'CAJA', status: 'ACTIVA' }))
  const emisor: Asignacion[] = ETFS.filter((e) => e.emisorId === entityId).map((e) => ({ etfId: e.id, role: 'EMISOR', status: 'ACTIVA' }))
  const ap: Asignacion[] = autorizacionesVigentes()
    // Doble rol: aunque hubiera una autorización, el Emisor no opera como AP de su ETF.
    .filter((a) => a.entidadId === entityId && ['ACTIVA', 'PENDIENTE_CAJA'].includes(a.estado) && !bloqueoComoAp(entityId, etf(a.etfId)))
    .map((a) => ({ etfId: a.etfId, role: 'AP', status: a.estado }))
  return [...emisor, ...ap]
}

export function usuarioPublico(u: (typeof USUARIOS)[number]) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    email: u.email,
    entityId: u.entityId,
    entityName: nombreEntidad(u.entityId),
  }
}

export const contarPendientesCaja = () => autorizacionesVigentes().filter((a) => a.estado === 'PENDIENTE_CAJA').length

/* ─── PCF ─────────────────────────────────────────────────────────── */

/**
 * MOCK: la etapa de la jornada del PCF sale de la hora simulada: el de hoy
 * está en «Inicio jornada» y los de días anteriores ya cerraron («Fin
 * jornada»), como en el historial del Figma V2 (2856:4059).
 */
const conEtapa = (p: any) => ({ ...p, etapa: p.fecha < hoy() ? 'FIN_JORNADA' : 'INICIO_JORNADA' })

export function pcfsVisibles(): any[] {
  const momento = ahoraIso()
  return db.pcfs().filter((p) => p.recibidoAt <= momento).map(conEtapa)
}

export function pcfDelDia(etfId: string, fecha: string) {
  const versiones = pcfsVisibles().filter((p) => p.etfId === etfId && p.fecha === fecha)
  return { etfId, fecha, ...estadoPcfDelDia(versiones) }
}

export function ultimoValidoAntesDe(etfId: string, fecha: string) {
  return (
    pcfsVisibles()
      .filter((p) => p.etfId === etfId && p.fecha < fecha && p.estado === 'VALIDO')
      .sort((a, b) => (a.fecha === b.fecha ? b.version - a.version : a.fecha < b.fecha ? 1 : -1))[0] ?? null
  )
}

export const pcfPorId = (id: string) => pcfsVisibles().find((p) => p.id === id) ?? db.pcfs().find((p) => p.id === id) ?? null

/** Un ETF con el estado de su PCF de hoy (lo que muestran Panel, PCF y el alta de órdenes). */
export function resumenEtf(session: ContextoAcceso, e: any) {
  const { fecha, habil } = fechaOperativa()
  const dia: any = habil ? pcfDelDia(e.id, fecha) : { estado: 'SIN_PCF', pcf: null }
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

/* ─── Órdenes ─────────────────────────────────────────────────────── */

/** La orden con lo que deriva el «backend» (estado, instrucciones, historial…). */
export function conDerivada(orden: any) {
  const e = etf(orden.etfId)
  const pcf = pcfPorId(orden.pcfId)
  const ap: any = entidad(orden.apId)
  return {
    ...orden,
    etf: e,
    apNombre: ap.nombre,
    // MOCK: las órdenes de muestra del maquetado se derivan a su hora congelada.
    derivada: derivarOrden(orden, { pcf, etf: e, cuentaAp: ap.cuenta, nombreAp: ap.nombre, ahora: orden.congeladaAl ? aDate(orden.congeladaAl) : ahora() }),
  }
}

/** Órdenes que existen a la hora simulada y están en el alcance. */
export function ordenesEnAlcance(session: ContextoAcceso): any[] {
  const momento = ahoraIso()
  return estado.ordenes.filter((o) => o.registradaAt <= momento && puedeVerOrden(session, o)).map(conDerivada)
}

export function contarOrdenesDeHoyDelAp(etfId: string, entidadId: string) {
  return estado.ordenes.filter((o) => o.etfId === etfId && o.apId === entidadId && o.fechaT0 === hoy() && !o.canceladaAt && o.registradaAt <= ahoraIso()).length
}
