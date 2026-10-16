/**
 * Menú por rol — doc 01 §4. Nombres e íconos del diseño en alta (Inicio,
 * PCF, Órdenes, Monitor de T1). Los ítems que el rol no tiene NO se renderizan.
 * `icono` es un nombre de Material Symbols; `accion` es el permiso que lo habilita.
 */
import type { Accion } from '../domain/access/permissions'

export interface ItemMenu {
  id: string
  label: string
  ruta: string
  icono: string
  accion: Accion
}

export const MENU: ItemMenu[] = [
  { id: 'panel', label: 'Inicio', ruta: '/panel', icono: 'home', accion: 'panel.ver' },
  { id: 'pcf', label: 'PCF', ruta: '/pcf', icono: 'fact_check', accion: 'pcf.ver' },
  { id: 'ordenes', label: 'Órdenes', ruta: '/ordenes', icono: 'edit_note', accion: 'ordenes.ver' },
  { id: 'liquidacion', label: 'Monitor de T1', ruta: '/liquidacion', icono: 'currency_exchange', accion: 'liquidacion.ver' },
  { id: 'aps', label: 'Gestión de APs', ruta: '/gestion-aps', icono: 'group', accion: 'aps.gestionar' },
  { id: 'autorizaciones', label: 'Autorizaciones', ruta: '/autorizaciones', icono: 'how_to_reg', accion: 'aps.aprobar' },
  { id: 'cronograma', label: 'Cronograma', ruta: '/cronograma', icono: 'calendar_month', accion: 'cronograma.ver' },
]

/** Sección del menú que corresponde a una ruta (para `Sidebar.active`). */
export function seccionDeRuta(pathname: string): string | null {
  const encontrado = [...MENU].sort((a, b) => b.ruta.length - a.ruta.length).find((m) => pathname.startsWith(m.ruta))
  if (pathname.startsWith('/notificaciones')) return null
  return encontrado?.id ?? null
}
