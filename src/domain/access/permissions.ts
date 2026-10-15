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
 * Funciones puras: las usa el front (experiencia) y el mock del backend
 * (que imita la validación del servidor).
 *
 * ⚠️ Esto es experiencia de usuario, no seguridad (doc 01 §7). Toda
 * restricción la valida también el backend con el token.
 */
import type { Rol } from './roles'

export type EstadoAsignacion = 'ACTIVA' | 'PENDIENTE_CAJA'

/** Un par ETF–rol del usuario (F00). Caja trae uno por ETF. */
export interface Asignacion {
  etfId: string
  role: Rol
  status: EstadoAsignacion
}

export interface Usuario {
  id: string
  username: string
  displayName: string
  email: string
  entityId: string | null
  entityName: string | null
}

/** Lo mínimo para evaluar un permiso: quién, sus pares ETF–rol y el rol activo. */
export interface ContextoAcceso {
  user: Usuario
  assignments: Asignacion[]
  activeRole: Rol | null
}

export type Accion =
  | 'panel.ver'
  | 'pcf.ver'
  | 'pcf.descargar'
  | 'pcf.historial'
  | 'pcf.cargar'
  | 'ordenes.ver'
  | 'ordenes.columnaAp'
  | 'ordenes.cargar'
  | 'liquidacion.ver'
  | 'liquidacion.filtroAp'
  | 'aps.gestionar'
  | 'aps.aprobar'
  | 'cronograma.ver'
  | 'notificaciones.ver'

/** Flags de producto que apagan acciones (S5: carga manual del PCF). */
export interface OpcionesAcceso {
  cargaPcfHabilitada?: boolean
}

/** Doc 01 §3 — matriz por pantalla y acción. */
const ACCIONES_POR_ROL: Record<Rol, Accion[]> = {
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
const REQUIEREN_ALCANCE: Accion[] = ['ordenes.cargar', 'aps.gestionar', 'pcf.cargar']

/** Roles distintos que tiene el usuario (cualquier estado de asignación). */
export function rolesDe(session: ContextoAcceso | null): Rol[] {
  if (!session) return []
  return [...new Set(session.assignments.map((a) => a.role))]
}

/** Asignaciones activas del rol (por defecto, el rol activo). */
export function asignacionesActivas(session: ContextoAcceso | null, rol: Rol | null = session?.activeRole ?? null): Asignacion[] {
  if (!session) return []
  return session.assignments.filter((a) => a.role === rol && a.status === 'ACTIVA')
}

/** Asignaciones pendientes del rol activo (AP «Pendiente de Caja»). */
export function asignacionesPendientes(session: ContextoAcceso | null): Asignacion[] {
  if (!session) return []
  return session.assignments.filter((a) => a.role === session.activeRole && a.status === 'PENDIENTE_CAJA')
}

export function scopeEtfs(session: ContextoAcceso | null, action: Accion, { cargaPcfHabilitada = true }: OpcionesAcceso = {}): string[] {
  if (!session?.activeRole) return []
  if (!ACCIONES_POR_ROL[session.activeRole].includes(action)) return []
  if (action === 'pcf.cargar' && !cargaPcfHabilitada) return []
  return asignacionesActivas(session).map((a) => a.etfId)
}

export function can(session: ContextoAcceso | null, action: Accion, etfId?: string | null, opciones: OpcionesAcceso = {}): boolean {
  if (!session?.activeRole) return false
  if (!ACCIONES_POR_ROL[session.activeRole].includes(action)) return false
  if (action === 'pcf.cargar' && opciones.cargaPcfHabilitada === false) return false
  if (etfId) return scopeEtfs(session, action, opciones).includes(etfId)
  if (REQUIEREN_ALCANCE.includes(action)) return scopeEtfs(session, action, opciones).length > 0
  return true
}

/** Alcance de una orden (F06): AP las propias, Emisor las de sus ETFs, Caja todas. */
export function puedeVerOrden(session: ContextoAcceso | null, orden: { apId: string; etfId: string }): boolean {
  if (!session) return false
  const rol = session.activeRole
  if (rol === 'CAJA') return true
  if (rol === 'AP') return orden.apId === session.user.entityId
  if (rol === 'EMISOR') return scopeEtfs(session, 'ordenes.ver').includes(orden.etfId)
  return false
}

/** Qué roles tienen una acción — para «Acceso denegado» (F00). */
export function rolesConAccion(action: Accion): Rol[] {
  return (Object.keys(ACCIONES_POR_ROL) as Rol[]).filter((rol) => ACCIONES_POR_ROL[rol].includes(action))
}
