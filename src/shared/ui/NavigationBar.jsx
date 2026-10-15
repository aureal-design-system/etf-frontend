import { useCallback, useRef, useState } from 'react'
import { ChevronDownIcon, ChevronUpIcon } from './icons'
import useDismiss from './useDismiss'

/**
 * NavigationBar — AUREAL 3.0
 * Spec: componentes/navigation-bar-especificacion.md (Figma 2808:15875)
 *
 * La barra secundaria que va debajo del _HeaderBar. Completa la
 * referencia que header-especificacion.md §3 había dejado pendiente.
 *
 * §3 y §7.2: el kit tiene dos props de conteo con nombres y rangos
 * distintos (`Total navbar options` 6-10 y `Total dropdown` 1-5) que
 * cuentan lo mismo. El spec pide unificar en una sola sin límite
 * arbitrario: acá es simplemente el largo del array.
 *
 * §4.2: default y hover son visualmente idénticos; el único cambio de
 * color ocurre en active. §7.3 sugiere evaluar con diseño si el hover
 * debería tener feedback propio — no se inventó uno.
 *
 * §7.4: no confundir con _2nd Level Menu, que es de sidebar o mobile.
 */
export default function NavigationBar({ items = [], onSelect, className = '', ...rest }) {
  const [openIndex, setOpenIndex] = useState(null)
  const ref = useRef(null)
  useDismiss(ref, openIndex !== null, useCallback(() => setOpenIndex(null), []))

  return (
    <nav
      className={['navbar', className].filter(Boolean).join(' ')}
      aria-label="Navegación secundaria"
      ref={ref}
      {...rest}
    >
      <div className="navbar__options">
        {items.map((item, i) => {
          const abierto = openIndex === i
          return (
            <span className="navbar__anchor" key={item.label}>
              <button
                type="button"
                className="navbar__link"
                disabled={item.disabled}
                aria-expanded={abierto}
                aria-haspopup={item.options ? 'menu' : undefined}
                onClick={() =>
                  item.options ? setOpenIndex(abierto ? null : i) : onSelect?.(item)
                }
              >
                {item.label}
                {item.options && (
                  <span className="navbar__icon" aria-hidden="true">
                    {abierto ? <ChevronUpIcon /> : <ChevronDownIcon />}
                  </span>
                )}
              </button>

              {/* §5: el panel usa _Options solo texto, con filas de 40px. */}
              {abierto && item.options && (
                <div className="navbar__panel" role="menu">
                  {item.options.map((option) => (
                    <button
                      type="button"
                      role="menuitem"
                      key={option}
                      className="navbar__option"
                      onClick={() => {
                        onSelect?.({ ...item, option })
                        setOpenIndex(null)
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </span>
          )
        })}
      </div>
    </nav>
  )
}
