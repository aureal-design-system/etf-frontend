import { useState } from 'react'
import { ChevronRightIcon } from './icons'

/**
 * Breadcrumb — AUREAL 3.0
 * Spec: componentes/breadcrumb-especificacion.md (Figma node 15071:1719)
 *
 * Regla de composición (spec §6): los niveles 1..N-1 son interactivos y usan
 * el color de link (teal-500); el nivel N es la página actual, no interactivo,
 * con `aria-current="page"` y color neutral-50. Para N links hay N-1
 * separadores, nunca antes del primero ni después del último.
 *
 * ⚠️ El color del nivel actual (neutral-50) asume fondo oscuro: sobre
 * superficies claras no tiene contraste. Ver nota en la página de docs.
 */
/** A partir de cuántos niveles se trunca con «…». */
const MAXIMO_NIVELES = 5

/**
 * Comportamiento del checklist de conformidad v1.0:
 *
 *   · Se muestra a partir del SEGUNDO nivel: con uno solo (Home) no hay
 *     ruta que mostrar y el componente no se renderiza.
 *   · `item.icon` va antes del texto; `item.disabled` deja el nivel sin
 *     interacción (atenuado, fuera del orden de tabulación).
 *   · Con más de 5 niveles se trunca: se conservan el primero y los dos
 *     últimos, y los del medio se reemplazan por «…», un botón que los
 *     despliega. Qué niveles se colapsan no lo dice el documento —
 *     inconsistencia 12—; se usa el patrón habitual.
 *   · El último es la página actual: no interactivo, `aria-current`.
 */
export default function Breadcrumb({ items = [], className = '', ...rest }) {
  const [expandido, setExpandido] = useState(false)
  if (items.length < 2) return null

  const truncar = !expandido && items.length > MAXIMO_NIVELES
  const ocultos = truncar ? items.slice(1, -2) : []
  const visibles = truncar
    ? [items[0], { elipsis: true }, ...items.slice(-2)]
    : items

  return (
    <nav
      className={['breadcrumb', className].filter(Boolean).join(' ')}
      aria-label="Ruta de navegación"
      {...rest}
    >
      <ol className="breadcrumb__list">
        {visibles.map((item, index) => {
          const isLast = index === visibles.length - 1
          return (
            <li className="breadcrumb__item" key={item.elipsis ? '__elipsis' : item.label}>
              {item.elipsis ? (
                <button
                  type="button"
                  className="breadcrumb__link breadcrumb__elipsis"
                  aria-label={`Mostrar ${ocultos.length} niveles ocultos: ${ocultos.map((o) => o.label).join(', ')}`}
                  onClick={() => setExpandido(true)}
                >
                  …
                </button>
              ) : isLast ? (
                <span className="breadcrumb__current" aria-current="page">
                  {item.icon && <span className="breadcrumb__icon" aria-hidden="true">{item.icon}</span>}
                  {item.label}
                </span>
              ) : item.disabled ? (
                <span className="breadcrumb__link breadcrumb__link--disabled" aria-disabled="true">
                  {item.icon && <span className="breadcrumb__icon" aria-hidden="true">{item.icon}</span>}
                  {item.label}
                </span>
              ) : (
                <a className="breadcrumb__link" href={item.href ?? '#'} onClick={item.onClick}>
                  {item.icon && <span className="breadcrumb__icon" aria-hidden="true">{item.icon}</span>}
                  {item.label}
                </a>
              )}
              {!isLast && (
                <span className="breadcrumb__separator" aria-hidden="true">
                  <ChevronRightIcon />
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
