import { useCallback, useRef, useState } from 'react'
import ProfileMenu from './ProfileMenu'
import { ChevronDownIcon, ChevronUpIcon } from './icons'
import useDismiss from './useDismiss'

/**
 * ProfileChip — AUREAL 3.0
 * Spec: componentes/chip-especificacion.md §3 (Figma 960:1610)
 *
 * Chip de 40px con el nombre del usuario. Al abrirlo despliega el
 * ProfileMenu (DropdownProfileContent), que tiene su propia
 * especificación y reemplaza la descripción parcial de §3.2 de este spec.
 *
 * Es el chip del Header: desde su menú se cambia el tema de toda la
 * plataforma (el switch «Modo oscuro», sobre el tema global). Antes no le
 * pasaba `showThemeToggle` al menú, así que en el Header la fila del tema
 * no aparecía nunca.
 */
export default function ProfileChip({
  name,
  email,
  /** Opcionales: sin ellos el menú maneja el tema global solo. */
  darkMode,
  onToggleTheme,
  onLogout,
  showThemeToggle = true,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  return (
    <div className="listbox-anchor" ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        className={['profile-chip', className].filter(Boolean).join(' ')}
        aria-expanded={open}
        aria-haspopup="menu"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        {name}
        <span className="profile-chip__icon" aria-hidden="true">
          {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </span>
      </button>

      {open && (
        <ProfileMenu
          name={name}
          email={email}
          darkMode={darkMode}
          onToggleTheme={onToggleTheme}
          onLogout={onLogout}
          showThemeToggle={showThemeToggle}
        />
      )}
    </div>
  )
}
