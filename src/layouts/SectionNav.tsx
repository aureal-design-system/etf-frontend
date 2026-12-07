/**
 * SectionNav — el menú de secciones (Sidebar 2.0 del kit), por rol (doc 01 §4).
 *
 * Rail de 76 que se expande a 260 superpuesto (componentes/
 * sidebar-especificacion.md del kit). Los ítems que el rol activo no tiene
 * NO se renderizan. Un ítem con subsecciones («PCF»: PCF del día ·
 * Historial) es una sección: expandido se despliega, en el rail abre su
 * flyout; con una sola subsección permitida, navega directo.
 * «Autorizaciones» suma el contador de pendientes de Caja. La página
 * actual (`currentId`) sale de la ruta. Versión del package.json al pie.
 *
 * Las páginas son links reales (`href`): el clic navega con el router y
 * Ctrl / ⌘ + clic abre otra pestaña. El menú expandido y el flyout se
 * cierran solos al navegar.
 *
 * Mobile: el mismo rail en todos los anchos; su «Expandir menú» hace de
 * drawer (con el Sidebar 1.0, de 152, había un drawer propio).
 */
import type { MouseEvent, ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { env } from '../core/env'
import { usePendientesCaja } from '../features/aps/hooks/useAps'
import { useAuth } from '../features/auth/AuthProvider'
import Icon from '../shared/components/Icon'
import { Sidebar } from '../shared/ui'
import { MENU, paginaDeRuta, seccionDeRuta } from './navigation'

interface ItemNav {
  id: string
  label: string
  href: string
  icon?: ReactNode
  children?: ItemNav[]
}

export default function SectionNav() {
  const { rol, can } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const pendientes = usePendientesCaja({ enabled: rol === 'CAJA' }).data ?? 0

  const items: ItemNav[] = MENU.filter((m) => can(m.accion)).map((m) => {
    const hijos = (m.hijos ?? []).filter((h) => can(h.accion))
    return {
      id: m.id,
      label: m.id === 'autorizaciones' && rol === 'CAJA' && pendientes ? `${m.label} (${pendientes})` : m.label,
      href: m.ruta,
      icon: <Icon name={m.icono} />,
      children: hijos.length > 1 ? hijos.map((h) => ({ id: h.id, label: h.label, href: h.ruta })) : undefined,
    }
  })

  // Si la sección quedó sin subsecciones (una sola permitida), la página es la sección.
  const pagina = paginaDeRuta(ubicacion.pathname)
  const visibles = new Set(items.flatMap((i) => [i.id, ...(i.children ?? []).map((h) => h.id)]))
  const actual = pagina && visibles.has(pagina) ? pagina : seccionDeRuta(ubicacion.pathname)

  const navegar = (item: ItemNav, e: MouseEvent) => {
    // Abrir en otra pestaña o ventana: lo resuelve el navegador.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    navigate(item.href)
  }

  // Un solo grupo, con el divisor entre «Contraer menú» e «Inicio».
  return (
    <div className="etf__rail">
      <Sidebar items={items} showToggleDivider currentId={actual} version={`Versión ${env.VERSION}`} onNavigate={navegar} />
    </div>
  )
}
