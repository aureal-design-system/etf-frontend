import { useCallback, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Checkbox from './Checkbox'
import Chip from './Chip'
import { ChevronDownIcon, ChevronUpIcon, CloseIcon } from './icons'
import useDismiss from './useDismiss'
import useEnVista from './useEnVista'

/**
 * ComboBox — AUREAL 3.0
 * Spec: componentes/combo-box-especificacion.md (Figma 12794:173)
 *
 * Campo de formulario con lista desplegable de opciones tipo checkbox.
 * Reutiliza Checkbox para las opciones y Chip para el valor elegido
 * (§8.1), sin reimplementar ninguno.
 *
 * Derivado del componente Input (nodo 9812:3134), que el spec §8.3 marca
 * como no documentado en detalle.
 *
 * §8.4: el uso de checkboxes en las opciones implica selección múltiple.
 * Se implementó así; el modo de selección única no está diferenciado en
 * el archivo fuente y queda pendiente de confirmar con producto.
 *
 * §8.5: no se replicó la expansión de ancho entre estados (231px cerrado
 * → 337px abierto). Complicaría el layout circundante y el propio spec
 * ofrece unificar a un ancho fijo dentro del rango 144–832px.
 *
 * `clearable` (§5.3 bis) — el grupo `RightIcons` de Figma. El symbol
 * canónico `State=selected` (12794:712) lo trae con un solo hijo, el
 * chevron; la instancia 19702:28570 lo trae con tres: ícono de close,
 * divisor vertical de 24px y chevron. Es el mismo nodo `RightIcons`
 * (14303:3472) y el chevron conserva su id (14303:3475) en las dos, así
 * que no es una variante distinta del componente sino ese slot poblado.
 * Por eso acá es una prop y no dos componentes — ver docs/Combo Box.md §3.
 *
 * La X sólo aparece con selección: sin nada elegido no hay nada que
 * limpiar, y ningún symbol de Figma la muestra sobre el placeholder.
 *
 * `value` (opcional) — la selección controlada desde afuera, como lista
 * de opciones elegidas. Sin `value` el componente guarda su propia
 * selección, como siempre. Con `value`, quien lo usa es dueño del estado
 * y lo actualiza en `onChange`: lo necesita el Drawer de filtros de la
 * Table, que arranca con los filtros aplicados y los vacía con «Limpiar».
 */
export default function ComboBox({
  label,
  placeholder = 'Texto',
  options = [],
  value,
  leadingIcon = null,
  disabled = false,
  clearable = true,
  clearLabel = 'Quitar los filtros seleccionados',
  onChange,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [pickedInterno, setPicked] = useState([])
  const controlado = value !== undefined
  const picked = controlado ? value : pickedInterno
  const ref = useRef(null)
  const panelRef = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))
  // Dentro de un contenedor con scroll (el Drawer de filtros) el panel del
  // último campo se abría debajo del borde visible: se trae a la vista,
  // como el desplegable del Input.
  useEnVista(panelRef, open)

  const toggle = (option) => {
    const next = picked.includes(option)
      ? picked.filter((o) => o !== option)
      : [...picked, option]
    if (!controlado) setPicked(next)
    onChange?.(next)
  }

  const clear = () => {
    if (!controlado) setPicked([])
    onChange?.([])
  }

  const hasSelection = picked.length > 0
  const showClear = clearable && hasSelection && !disabled

  return (
    <div
      className={['combobox', disabled && 'combobox--disabled', className]
        .filter(Boolean)
        .join(' ')}
      ref={ref}
    >
      {label && <span className="combobox__label">{label}</span>}

      {/* El campo es un div con role="button" y no un <button>: con la X
          adentro habría un button anidado en otro, que es HTML inválido.
          El teclado se resuelve abajo, en onKeyDown. */}
      <div
        className={[
          'combobox__field',
          hasSelection && 'combobox__field--selected',
        ]
          .filter(Boolean)
          .join(' ')}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-disabled={disabled || undefined}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (disabled) return
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setOpen((o) => !o)
          } else if (e.key === 'Escape' && open) {
            setOpen(false)
          }
        }}
      >
        {/* §5.3: con selección, un Chip reemplaza el contenido del campo
            y el ícono izquierdo desaparece. */}
        {hasSelection ? (
          <Chip type="select" label="Filtrado" count={picked.length} as="span" />
        ) : (
          <>
            {leadingIcon && <span className="combobox__icon">{leadingIcon}</span>}
            <span className="combobox__value combobox__value--placeholder">{placeholder}</span>
          </>
        )}

        {/* El grupo `RightIcons` de Figma. Con la X presente son tres
            hijos con gap de 8px: close, divisor de 24px y chevron. */}
        <span className="combobox__right-icons">
          {showClear && (
            <>
              <ActionIcon
                type="accent"
                size={20}
                icon={<CloseIcon />}
                label={clearLabel}
                className="combobox__clear"
                onClick={(e) => {
                  e.stopPropagation()
                  clear()
                }}
              />
              <span className="combobox__divider" aria-hidden="true" />
            </>
          )}
          {/* El chevron es el otro `Action Icon 20px` de Figma y va en teal
              como la X. Acá es un span y no un ActionIcon: el campo entero
              ya es el disparador, así que un <button> anidado sería un
              control extra que no hace nada. Sólo se toman sus colores. */}
          <span
            className={['combobox__chevron', open && 'combobox__chevron--open']
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
          >
            {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </span>
        </span>
      </div>

      {open && !disabled && (
        <div className="combobox__panel" ref={panelRef}>
          <div className="combobox__options scrollbar" role="listbox">
            {options.map((option) => {
              const active = picked.includes(option)
              return (
                <div
                  className={['combobox__option', active && 'combobox__option--active']
                    .filter(Boolean)
                    .join(' ')}
                  key={option}
                >
                  <Checkbox
                    label={option}
                    checked={active}
                    onChange={() => toggle(option)}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
