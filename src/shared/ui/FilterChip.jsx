import { useCallback, useRef, useState } from 'react'
import Listbox from './Listbox'
import { ChevronDownIcon, ChevronUpIcon } from './icons'
import useDismiss from './useDismiss'

/**
 * FilterChip — AUREAL 3.0
 * Spec: componentes/chip-especificacion.md §4 (Figma 11350:6931)
 *
 * Chip con panel de opciones tipo checkbox, para filtros de selección
 * múltiple. Reutiliza los tokens del Chip base y el sistema Listbox ya
 * documentado (§4.2 y §6.2), sin duplicar ninguno de los dos.
 *
 * Cuándo usar esto y cuándo ComboBox (nota §8.2 de combobox): FilterChip
 * es el filtro compacto sin label visible; ComboBox es el campo de
 * formulario formal, con título y borde.
 */
export default function FilterChip({ label, options = [], onSelect, className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  return (
    <div className="listbox-anchor" ref={ref}>
      <button
        type="button"
        className={['chip', 'chip--text', className].filter(Boolean).join(' ')}
        aria-pressed={open}
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="chip__label">{label}</span>
        <span className="chip__icon" aria-hidden="true">
          {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </span>
      </button>
      {open && (
        <Listbox
          options={options.map((o) => ({
            ...(typeof o === 'string' ? { label: o } : o),
            type: 'checkbox',
          }))}
          width="compact"
          offset="icon"
          onSelect={onSelect}
        />
      )}
    </div>
  )
}
