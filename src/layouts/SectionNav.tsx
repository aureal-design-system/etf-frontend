/**
 * SectionNav — el menú de secciones (Sidebar del kit), por rol (doc 01 §4).
 *
 * Los ítems que el rol activo no tiene NO se renderizan. Un ítem con
 * subsecciones («PCF»: PCF del día · Historial) abre el panel de segundo
 * nivel del Sidebar; con una sola subsección permitida, navega directo.
 * «Autorizaciones»
 * suma el contador de pendientes de Caja. La sección activa sale de la
 * ruta. Versión del package.json al pie.
 */
import { useLocation, useNavigate } from 'react-router'
import { env } from '../core/env'
import { usePendientesCaja } from '../features/aps/hooks/useAps'
import { useAuth } from '../features/auth/AuthProvider'
import Icon from '../shared/components/Icon'
import { Sidebar } from '../shared/ui'
import { MENU, seccionDeRuta } from './navigation'

export default function SectionNav() {
  const { rol, can } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const pendientes = usePendientesCaja({ enabled: rol === 'CAJA' }).data ?? 0

  const items = MENU.filter((m) => can(m.accion)).map((m) => {
    const hijos = (m.hijos ?? []).filter((h) => can(h.accion))
    return {
      ...m,
      label: m.id === 'autorizaciones' && rol === 'CAJA' && pendientes ? `${m.label} (${pendientes})` : m.label,
      icon: <Icon name={m.icono} />,
      children: hijos.length > 1 ? hijos.map((h) => ({ label: h.label, ruta: h.ruta })) : undefined,
    }
  })
  const seccion = seccionDeRuta(ubicacion.pathname)

  return (
    <div className="etf__rail">
      <Sidebar
        items={items}
        active={items.find((i) => i.id === seccion)?.label}
        version={`Versión ${env.VERSION}`}
        onSelect={(item: { ruta: string }) => navigate(item.ruta)}
      />
    </div>
  )
}
