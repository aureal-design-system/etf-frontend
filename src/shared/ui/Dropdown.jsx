import { useCallback, useRef, useState } from 'react'
import Checkbox from './Checkbox'
import { ChevronDownIcon, ChevronUpIcon } from './icons'
import useDismiss from './useDismiss'

/**
 * Dropdown — AUREAL 3.0
 * Spec: componentes/dropdown-especificacion.md (Figma 12804:2879)
 *
 * Campo de selección con panel de opciones tipo checkbox. Reutiliza
 * Checkbox y el sistema Listbox (§5.1).
 *
 * ⚠️ Es muy parecido a ComboBox: la diferencia es que ComboBox muestra la
 * selección como un Chip y este no, y que Dropdown sí tiene estados de
 * validación. §5.2 pide definir con diseño si ambos deben coexistir o si
 * conviene unificarlos en un solo componente configurable.
 *
 * §5.3: en `success` y `error` el kit pone el ícono derecho en estado
 * disabled, lo que no tiene sentido en un campo validado que sigue
 * siendo interactivo. El propio spec lo marca como descuido de
 * composición y pide usar `default`; así está implementado.
 *
 * §5.4: los estados success/error se ven más anchos en Figma solo porque
 * su texto de ejemplo es más largo. El ancho es consistente acá.
 */
export default function Dropdown({
  label,
  placeholder = 'Seleccione una opción',
  options = [],
  state = 'default',
  leadingIcon = null,
  onChange,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [picked, setPicked] = useState([])
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  const disabled = state === 'disabled'

  const toggle = (option) => {
    const next = picked.includes(option)
      ? picked.filter((o) => o !== option)
      : [...picked, option]
    setPicked(next)
    onChange?.(next)
  }

  return (
    <div
      className={['dropdown', `dropdown--${state}`, className].filter(Boolean).join(' ')}
      ref={ref}
    >
      {label && <span className="dropdown__label">{label}</span>}

      <button
        type="button"
        className="dropdown__field"
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
      >
        {leadingIcon && <span className="dropdown__icon">{leadingIcon}</span>}
        <span
          className={['dropdown__value', !picked.length && 'dropdown__value--placeholder']
            .filter(Boolean)
            .join(' ')}
        >
          {picked.length ? picked.join(', ') : placeholder}
        </span>
        <span className="dropdown__icon" aria-hidden="true">
          {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
        </span>
      </button>

      {open && !disabled && (
        <div className="dropdown__panel">
          <div className="dropdown__options scrollbar" role="listbox">
            {options.map((option) => (
              <div className="dropdown__option" key={option}>
                <Checkbox
                  label={option}
                  checked={picked.includes(option)}
                  onChange={() => toggle(option)}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
