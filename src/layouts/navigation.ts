/**
 * Menú por rol — doc 01 §4. Los ítems que el rol no tiene NO se renderizan.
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
  { id: 'panel', label: 'Panel', ruta: '/panel', icono: 'space_dashboard', accion: 'panel.ver' },
  { id: 'pcf', label: 'PCF del día', ruta: '/pcf', icono: 'inventory_2', accion: 'pcf.ver' },
  { id: 'ordenes', label: 'Órdenes', ruta: '/ordenes', icono: 'receipt_long', accion: 'ordenes.ver' },
  { id: 'liquidacion', label: 'Liquidación', ruta: '/liquidacion', icono: 'currency_exchange', accion: 'liquidacion.ver' },
  { id: 'aps', label: 'Gestión de APs', ruta: '/gestion-aps', icono: 'group', accion: 'aps.gestionar' },
  { id: 'autorizaciones', label: 'Autorizaciones', ruta: '/autorizaciones', icono: 'how_to_reg', accion: 'aps.aprobar' },
  { id: 'cronograma', label: 'Cronograma', ruta: '/cronograma', icono: 'event_note', accion: 'cronograma.ver' },
]

/** Sección del menú que corresponde a una ruta (para `Sidebar.active`). */
export function seccionDeRuta(pathname: string): string | null {
  const encontrado = [...MENU].sort((a, b) => b.ruta.length - a.ruta.length).find((m) => pathname.startsWith(m.ruta))
  if (pathname.startsWith('/notificaciones')) return null
  return encontrado?.id ?? null
}
