import { useId } from 'react'
import { SearchIcon } from './icons'

/**
 * Searchbar — AUREAL 3.0
 * Spec: componentes/filters-especificacion.md §3.2 (Figma 12808:5928)
 *
 * Variante del Input base enfocada en búsqueda de texto. La usan FAQs
 * Panel y la barra de filtros.
 *
 * ⚠️ §3.2 marca que no está documentada en profundidad en ningún
 * análisis: no hay detalle de estados, autocompletado ni comportamiento
 * de búsqueda. Lo implementado es la estructura visible — campo de 40px
 * con radio 12px, borde de input e ícono de lupa — más un foco que el
 * kit no define pero sin el cual el campo es inusable por teclado.
 *
 * `showLabel` muestra el `label` arriba del campo, con la tipografía y el
 * gap de 8px del label de `Input`. Sin eso, cada pantalla que ponía una
 * Searchbar en una fila de filtros armaba su propio `<label>` a mano —
 * con 4px de gap en vez de 8, así que su label quedaba 4px desalineado
 * del de los `Input` vecinos. Es la misma pieza del Input base, así que
 * reusa su clase `.input__label` en vez de duplicar el estilo.
 *
 * Sin `showLabel`, `label` sigue siendo el `aria-label` del campo: una
 * búsqueda sin rótulo visible igual necesita nombre accesible.
 */
export default function Searchbar({
  placeholder = 'Buscar',
  value,
  onChange,
  disabled = false,
  label = 'Buscar',
  showLabel = false,
  className = '',
  ...rest
}) {
  const id = useId()

  const campo = (
    <div
      className={['searchbar', disabled && 'searchbar--disabled', !showLabel && className]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        id={id}
        type="search"
        className="searchbar__input"
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        aria-label={showLabel ? undefined : label}
        onChange={(e) => onChange?.(e.target.value)}
        {...rest}
      />
      <span className="searchbar__icon" aria-hidden="true">
        <SearchIcon />
      </span>
    </div>
  )

  if (!showLabel) return campo

  return (
    <div className={['searchbar-field', className].filter(Boolean).join(' ')}>
      <label className="input__label" htmlFor={id}>
        {label}
      </label>
      {campo}
    </div>
  )
}
