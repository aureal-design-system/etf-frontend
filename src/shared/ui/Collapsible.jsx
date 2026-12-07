import { useState } from 'react'
import { CollapseAllIcon, ExpandAllIcon } from './icons'

/**
 * Collapsible — AUREAL 3.0
 * Spec: componentes/collapsible-especificacion.md
 * Nodes: 13879:1149 · _collapsibleItem 13935:12648 · lista 13879:1167
 *
 * Muestra u oculta contenido dentro de una misma superficie. Es
 * dependencia de Calendar Panel en su vista de lista (§7.4).
 *
 * El header es un `_collapsibleItem` type primary; los ítems internos
 * son type secondary y, a diferencia del header, centran su contenido
 * porque no compiten con un ícono de acción (§4).
 *
 * §7.3: el archivo estático solo captura los dos estados finales, sin
 * animación de apertura. Se deja sin transición de altura por la misma
 * razón que en Accordion: medir contenido variable es una decisión de
 * implementación que el spec no define.
 */
/** Los 13 colores de `collapsible/caret/*`, los mismos fondos que Tag. */
export const CARETS = [
  'light-blue', 'green', 'yellow', 'red', 'purple', 'orange', 'neutral',
  'teal', 'blue', 'lime', 'dark-orange', 'brown', 'pink',
]

export default function Collapsible({
  title,
  /* Color de la barra de 6px del borde izquierdo. Sin esto queda el
     neutro, que es lo que había antes de que el caret fuera tipado. */
  caret = 'neutral',
  lines = [],
  items = [],
  actionIcon = true,
  description = true,
  defaultExpanded = false,
  children,
  className = '',
  ...rest
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  return (
    <div
      className={['collapsible', caret && `collapsible--caret-${caret}`, className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <button
        type="button"
        className="collapsible__header"
        aria-expanded={expanded}
        onClick={() => setExpanded((e) => !e)}
      >
        <span className="collapsible__caret" aria-hidden="true" />
        <span className="collapsible__item">
          <span className="collapsible__title">{title}</span>
          {description && (children ?? <Lines lines={lines} />)}
        </span>
        {actionIcon && (
          <span className="collapsible__action" aria-hidden="true">
            {expanded ? <CollapseAllIcon /> : <ExpandAllIcon />}
          </span>
        )}
      </button>

      {expanded && items.length > 0 && (
        <div className="collapsible__panel">
          <div className="collapsible__list">
            {items.map((item) => (
              <div
                className="collapsible__item collapsible__item--secondary"
                key={item.title}
              >
                <span className="collapsible__title-row">
                  <span className="collapsible__title">{item.title}</span>
                  {/* §4: el número solo aparece si showNumber está activo.
                      Verificado en vivo: Title y Title Count van en fila
                      propia con gap spacing/8px, no concatenados en el
                      mismo texto. */}
                  {item.showNumber && item.number && (
                    <span className="collapsible__title-count">{item.number}</span>
                  )}
                </span>
                <Lines lines={item.lines ?? []} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Contenido secundario: filas de ícono 16px + texto.
 * §7.2: los íconos del kit no tienen nombre semántico claro; hay que
 * reemplazarlos por Material Symbols relevantes al contenido real.
 */
function Lines({ lines }) {
  if (!lines.length) return null
  return (
    <span className="collapsible__description">
      {lines.map((line, i) => (
        <span className="collapsible__line" key={i}>
          {line.icon && (
            <span className="collapsible__line-icon" aria-hidden="true">
              {line.icon}
            </span>
          )}
          {line.text}
        </span>
      ))}
    </span>
  )
}
