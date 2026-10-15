import { useCallback, useRef, useState } from 'react'
import Button from './Button'
import Listbox from './Listbox'
import useDismiss from './useDismiss'
import { ChevronDownIcon } from './icons'

/**
 * ButtonDropdown — AUREAL 3.0
 * Spec: componentes/button-especificacion.md §5 — solo disponible en tertiary.
 * Usa el Listbox compartido en variante wide (226px, glow 2, opciones 48px).
 */
export default function ButtonDropdown({ label, size = 'medium', options = [], onSelect }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  return (
    <div className="listbox-anchor" ref={ref}>
      <Button
        type="tertiary"
        size={size}
        trailingIcon={<ChevronDownIcon />}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
      >
        {label}
      </Button>
      {open && (
        <Listbox
          options={options}
          width="wide"
          offset={`btn-${size}`}
          onSelect={(o) => {
            onSelect?.(o)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
