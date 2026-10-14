import { useRef } from 'react'
import ActionIcon from './ActionIcon'
import useOverlayEffects from './useOverlayEffects'
import { CloseIcon } from './icons'

/**
 * Drawer — AUREAL 3.0
 * Spec: componentes/drawer-especificacion.md (Figma 14178:3793)
 *
 * Panel lateral para ver el detalle de un ítem sin salir del contexto de
 * la página. Reutiliza Action Icon 20px y Scrollbar (§7.1).
 *
 * §7.3: el archivo fuente es una captura estática — no documenta la
 * animación de entrada ni el backdrop. Se implementan siguiendo el
 * patrón estándar del componente (slide-in desde la derecha), que es lo
 * que el propio spec pide, respetando prefers-reduced-motion.
 *
 * `fixed` es lo que activa el posicionamiento y el backdrop; sin eso el
 * Drawer se renderiza en el flujo, para poder documentarlo.
 *
 * §7.2: header, contenido y footer comparten el mismo fondo, sin
 * separadores. Si el diseño real los necesita, el spec sugiere meter un
 * Divider — no se agregó por cuenta propia.
 */
export default function Drawer({
  title,
  fixed = false,
  onClose,
  actions = null,
  children,
  className = '',
  ...rest
}) {
  const panelRef = useRef(null)

  // Solo cuando `fixed` (panel flotante con backdrop): Escape cierra,
  // foco atrapado dentro del aside, scroll del body bloqueado y foco
  // devuelto al disparador al cerrarse. En el uso embebido (sin fixed)
  // el hook queda inerte.
  useOverlayEffects(panelRef, onClose, fixed)

  const panel = (
    <aside
      className={['drawer', fixed && 'drawer--fixed', className].filter(Boolean).join(' ')}
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      ref={panelRef}
      {...rest}
    >
      <header className="drawer__header">
        <h3 className="drawer__title">{title}</h3>
        <ActionIcon size={20} icon={<CloseIcon />} label="Cerrar" onClick={onClose} />
      </header>

      <div className="drawer__content scrollbar">{children}</div>

      {actions && <footer className="drawer__footer">{actions}</footer>}
    </aside>
  )

  if (!fixed) return panel

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} />
      {panel}
    </>
  )
}
