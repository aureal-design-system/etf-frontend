import { useCallback, useRef, useState } from 'react'
import Listbox from './Listbox'
import useDismiss from './useDismiss'
import { MoreVertIcon } from './icons'

/**
 * DropdownIcon — AUREAL 3.0
 * Spec: componentes/dropdown-icon-especificacion.md (Figma 15069:1367)
 *
 * Kebab menu: el ícono more_vert suelto, sin círculo ni relleno detrás.
 * El panel es el mismo Listbox de Button tertiary y Circular Button, en
 * variante compact — la nota §7.1 pide reutilizarlo, no duplicarlo.
 *
 * El color del ícono no está tokenizado en el archivo fuente (§7.3): se
 * usa neutral-50 por consistencia con los otros íconos de acción,
 * pendiente de confirmar con diseño.
 */
export default function DropdownIcon({ options = [], onSelect, label = 'Más opciones', className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  return (
    <div className={['dropdown-icon', className].filter(Boolean).join(' ')} ref={ref}>
      <button
        type="button"
        className="dropdown-icon__trigger"
        aria-label={label}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
      >
        <MoreVertIcon />
      </button>
      {open && (
        <Listbox
          options={options}
          width="compact"
          offset="icon"
          onSelect={(o) => {
            onSelect?.(o)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
