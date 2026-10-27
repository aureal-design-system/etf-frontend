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
  /** Subsecciones: el ítem abre el panel de segundo nivel del Sidebar del kit. */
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

/** Sección del menú que corresponde a una ruta (para `Sidebar.active`). */
export function seccionDeRuta(pathname: string): string | null {
  const encontrado = [...MENU].sort((a, b) => b.ruta.length - a.ruta.length).find((m) => pathname.startsWith(m.ruta))
  if (pathname.startsWith('/notificaciones')) return null
  return encontrado?.id ?? null
}

/**
 * Corte del menú en mobile (doc 02 §5: «Mobile (< 768 px): el menú pasa a
 * un drawer con botón `menu`»). Es el MISMO literal que el `@media` del
 * shell en `shared/styles/screens.css` y de las hojas del kit: por debajo
 * de S, fuera del alcance del kit (Quick start §11.1 y §11.10). Única
 * constante para `matchMedia` (Quick start §11.9).
 */
export const CORTE_MENU_MOBILE = '(width < 48rem)'
