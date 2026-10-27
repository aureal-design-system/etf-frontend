/**
 * SectionNav — el menú de secciones (Sidebar del kit), por rol (doc 01 §4).
 *
 * Los ítems que el rol activo no tiene NO se renderizan. Un ítem con
 * subsecciones («PCF»: PCF del día · Historial) abre el panel de segundo
 * nivel del Sidebar; con una sola subsección permitida, navega directo.
 * «Autorizaciones»
 * suma el contador de pendientes de Caja. La sección activa sale de la
 * ruta. Versión del package.json al pie.
 *
 * Mobile (< 768, doc 02 §5): el mismo Sidebar pasa a ser un drawer de
 * navegación desde la izquierda (`abierto`, lo abre el botón de menú del
 * Header). Abierto se comporta como el Drawer del kit: `useOverlayEffects`
 * cierra con Escape, atrapa el foco, bloquea el scroll y devuelve el foco
 * al botón; arriba lleva su ✕ «Cerrar menú», con el alto del Header.
 * Elegir una sección lo cierra. En desktop `abierto` es siempre false y
 * la barra del ✕ no se muestra: el Sidebar queda igual que siempre.
 */
import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { env } from '../core/env'
import { usePendientesCaja } from '../features/aps/hooks/useAps'
import { useAuth } from '../features/auth/AuthProvider'
import Icon from '../shared/components/Icon'
import { CircularButton, Sidebar } from '../shared/ui'
import useOverlayEffects from '../shared/ui/useOverlayEffects'
import { MENU, seccionDeRuta } from './navigation'

interface Props {
  /** Drawer de navegación abierto (sólo mobile). */
  abierto?: boolean
  onCerrar?: () => void
}

export default function SectionNav({ abierto = false, onCerrar = () => {} }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useOverlayEffects(ref, onCerrar, abierto)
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
    <div
      id="etf-menu"
      ref={ref}
      className={['etf__rail', abierto && 'etf__rail--abierto'].filter(Boolean).join(' ')}
      {...(abierto ? { role: 'dialog', 'aria-modal': true, 'aria-label': 'Menú' } : null)}
    >
      <div className="etf__rail-cierre">
        <CircularButton type="tertiary" size="medium" icon={<Icon name="close" />} label="Cerrar menú" onClick={onCerrar} />
      </div>
      <Sidebar
        items={items}
        active={items.find((i) => i.id === seccion)?.label}
        version={`Versión ${env.VERSION}`}
        onSelect={(item: { ruta: string }) => {
          navigate(item.ruta)
          onCerrar()
        }}
      />
    </div>
  )
}
