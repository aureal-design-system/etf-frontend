/**
 * Permisos — doc 01.
 *
 * El rol NO es del usuario: es de la relación usuario + ETF. Todo permiso
 * se evalúa con tres datos: quién es, sobre qué ETF quiere actuar y con
 * qué rol activo (S8). Nunca alcanza con «el usuario es AP».
 *
 *   can(session, action, etfId?)  → true | false
 *   scopeEtfs(session, action)    → ETF ids sobre los que puede hacer esa acción
 *
 * ⚠️ Esto es experiencia de usuario, no seguridad (doc 01 §7). Toda
 * restricción la valida también el backend con el token.
 * TODO-BACKEND: el backend debe devolver solo lo que este usuario puede ver.
 */
import { REGLAS } from '../config/businessRules'
import { ETFS } from '../mocks/etfs'

/** Doc 01 §3 — matriz por pantalla y acción. */
const ACCIONES_POR_ROL = {
  EMISOR: [
    'panel.ver',
    'pcf.ver',
    'pcf.descargar',
    'pcf.historial',
    'pcf.cargar',
    'ordenes.ver',
    'ordenes.columnaAp',
    'liquidacion.ver',
    'liquidacion.filtroAp',
    'aps.gestionar',
    'cronograma.ver',
    'notificaciones.ver',
  ],
  AP: ['panel.ver', 'pcf.ver', 'pcf.descargar', 'ordenes.ver', 'ordenes.cargar', 'liquidacion.ver', 'cronograma.ver', 'notificaciones.ver'],
  CAJA: [
    'panel.ver',
    'pcf.ver',
    'pcf.descargar',
    'pcf.historial',
    'ordenes.ver',
    'ordenes.columnaAp',
    'liquidacion.ver',
    'liquidacion.filtroAp',
    'aps.aprobar',
    'cronograma.ver',
    'notificaciones.ver',
  ],
}

/** Acciones que exigen al menos un ETF en el alcance aunque no se pase `etfId`. */
const REQUIEREN_ALCANCE = ['ordenes.cargar', 'aps.gestionar', 'pcf.cargar']

/** Roles distintos que tiene el usuario (cualquier estado de asignación). */
export function rolesDe(session) {
  if (!session) return []
  return [...new Set(session.assignments.map((a) => a.role))]
}

/** Asignaciones activas del rol (por defecto, el rol activo). */
export function asignacionesActivas(session, rol = session?.activeRole) {
  if (!session) return []
  return session.assignments.filter((a) => a.role === rol && a.status === 'ACTIVA')
}

/** Asignaciones pendientes del rol activo (AP «Pendiente de Caja»). */
export function asignacionesPendientes(session) {
  if (!session) return []
  return session.assignments.filter((a) => a.role === session.activeRole && a.status === 'PENDIENTE_CAJA')
}

export function scopeEtfs(session, action) {
  if (!session) return []
  const rol = session.activeRole
  if (!ACCIONES_POR_ROL[rol]?.includes(action)) return []
  if (action === 'pcf.cargar' && !REGLAS.FEATURE_PCF_UPLOAD) return []
  if (rol === 'CAJA') return ETFS.map((e) => e.id)
  return asignacionesActivas(session).map((a) => a.etfId)
}

export function can(session, action, etfId) {
  if (!session) return false
  const rol = session.activeRole
  if (!ACCIONES_POR_ROL[rol]?.includes(action)) return false
  if (action === 'pcf.cargar' && !REGLAS.FEATURE_PCF_UPLOAD) return false
  if (etfId) return scopeEtfs(session, action).includes(etfId)
  if (REQUIEREN_ALCANCE.includes(action)) return scopeEtfs(session, action).length > 0
  return true
}

/** Alcance de una orden (F06): AP las propias, Emisor las de sus ETFs, Caja todas. */
export function puedeVerOrden(session, orden) {
  if (!session) return false
  const rol = session.activeRole
  if (rol === 'CAJA') return true
  if (rol === 'AP') return orden.apId === session.user.entityId
  if (rol === 'EMISOR') return scopeEtfs(session, 'ordenes.ver').includes(orden.etfId)
  return false
}

/** Qué roles tienen una acción — para «Acceso denegado» (F00). */
export function rolesConAccion(action) {
  return Object.keys(ACCIONES_POR_ROL).filter((rol) => ACCIONES_POR_ROL[rol].includes(action))
}
