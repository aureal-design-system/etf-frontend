/**
 * Menú por rol — doc 01 §4. Nombres e íconos del diseño en alta (Inicio,
 * PCF, Órdenes, Monitor de T1). Los ítems que el rol no tiene NO se renderizan.
 * `icono` es un nombre de Material Symbols; `accion` es el permiso que lo habilita.
 */
import type { Accion } from '../domain/access/permissions'

export interface SubItemMenu {
  id: string
  label: string
  ruta: string
  accion: Accion
}

export interface ItemMenu {
  id: string
  label: string
  ruta: string
  icono: string
  accion: Accion
  /** Subsecciones: el ítem es una sección del Sidebar (se despliega, o abre su flyout en el rail). */
  hijos?: SubItemMenu[]
}

export const MENU: ItemMenu[] = [
  { id: 'panel', label: 'Inicio', ruta: '/panel', icono: 'home', accion: 'panel.ver' },
  {
    id: 'pcf',
    label: 'PCF',
    ruta: '/pcf',
    icono: 'fact_check',
    accion: 'pcf.ver',
    // Subsección «Historial» (19/10/2026): los PCF de los últimos 7 días hábiles.
    hijos: [
      { id: 'pcf-dia', label: 'PCF del día', ruta: '/pcf', accion: 'pcf.ver' },
      { id: 'pcf-historial', label: 'Historial', ruta: '/pcf/historial', accion: 'pcf.historial' },
    ],
  },
  {
    id: 'ordenes',
    label: 'Órdenes',
    ruta: '/ordenes',
    icono: 'edit_note',
    accion: 'ordenes.ver',
    // Subsección «Historial» (19/10/2026): ruedas anteriores, últimos 3 meses.
    hijos: [
      { id: 'ordenes-hoy', label: 'Órdenes', ruta: '/ordenes', accion: 'ordenes.ver' },
      { id: 'ordenes-historial', label: 'Historial', ruta: '/ordenes/historial', accion: 'ordenes.ver' },
    ],
  },
  { id: 'liquidacion', label: 'Monitor de T1', ruta: '/liquidacion', icono: 'currency_exchange', accion: 'liquidacion.ver' },
  { id: 'aps', label: 'Gestión de APs', ruta: '/gestion-aps', icono: 'group', accion: 'aps.gestionar' },
  { id: 'autorizaciones', label: 'Autorizaciones', ruta: '/autorizaciones', icono: 'how_to_reg', accion: 'aps.aprobar' },
  { id: 'cronograma', label: 'Cronograma', ruta: '/cronograma', icono: 'calendar_month', accion: 'cronograma.ver' },
]

/** Sección del menú que corresponde a una ruta. */
export function seccionDeRuta(pathname: string): string | null {
  const encontrado = [...MENU].sort((a, b) => b.ruta.length - a.ruta.length).find((m) => pathname.startsWith(m.ruta))
  if (pathname.startsWith('/notificaciones')) return null
  return encontrado?.id ?? null
}

/**
 * Página del menú que corresponde a una ruta (`Sidebar.currentId`): la
 * subsección si la sección tiene, y si no la sección. Los historiales van
 * a «Historial» también con el ETF en la ruta (`/pcf/ARGBL/historial`);
 * cualquier otra ruta de la sección (`/pcf/ARGBL`, `/ordenes/CR-0102`), a
 * la primera subsección.
 */
export function paginaDeRuta(pathname: string): string | null {
  const seccion = MENU.find((m) => m.id === seccionDeRuta(pathname))
  if (!seccion?.hijos) return seccion?.id ?? null
  const historial = seccion.hijos.find((h) => h.ruta.endsWith('/historial'))
  if (historial && pathname.endsWith('/historial')) return historial.id
  return seccion.hijos[0].id
}
