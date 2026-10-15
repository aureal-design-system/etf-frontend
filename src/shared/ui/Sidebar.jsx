import { useCallback, useRef, useState } from 'react'
import Divider from './Divider'
import { BankIcon, ChevronDownIcon } from './icons'
import useDismiss from './useDismiss'

/**
 * Sidebar — AUREAL 3.0
 * Spec: docs/Sidebar.md (Figma, component set `Sidebar`, nodo 13207:1881,
 * página "📦 Sidebar")
 *
 * Riel de navegación vertical de 152px de ancho fijo: cada ítem apila un
 * ícono de 32px y un label debajo (no lado a lado). No existe una
 * variante "expandida" con ícono+texto en fila — 152px es el único ancho
 * que define Figma.
 *
 * "Number of items" (1 a 9 en el component set) no es una variante de
 * tamaño real: es la cantidad de ítems del ejemplo, igual que ya se
 * resolvió en Header/NavigationBar. Acá es simplemente `items.length`.
 *
 * Componentes internos de este archivo (ninguno está publicado en Figma
 * como componente propio, salvo Menu Item — ver docs/Sidebar.md §9 para
 * el detalle de por qué no tienen export ni README propios):
 *   - Menu Item          → fila de 132×94, ícono 32px + label centrado.
 *   - 2nd Level Item      → sección colapsable del panel de segundo nivel:
 *                           Container (208×48, label + chevron) +
 *                           _SectionOptions (N × _SectionSubItem de 208×48,
 *                           indentados 40px). Verificado sobre 19808:1324.
 *
 * Estados de Menu Item verificados en vivo (get_variable_defs): default,
 * hover, active (mousedown momentáneo) y disabled siguen la convención
 * global default/hover/active/disabled (Quick Start §8); "current" es un
 * quinto estado propio de este componente para la página en la que el
 * usuario ya está parado — mapea a `aria-current="page"`, no a
 * `:active`. `current` sí tiene pill propio: fondo blue-600 (#274071,
 * medido y=16..109 sobre el render) + ícono/texto blue-300 — es el color
 * del texto lo que lo separa de `hover`, que mantiene neutral-50. Radio
 * del pill 12px (medido por píxel, no atado a variable de Figma).
 *
 * El panel de segundo nivel NO se superpone al riel: en Figma vive en
 * x=162 sobre un riel de 152px, o sea 10px de aire (spacing/10px) entre
 * los dos, con el fondo de la página visible en el medio. Cada sección
 * del panel es un acordeón independiente — pueden estar varias abiertas
 * a la vez; la primera arranca abierta.
 *
 * `onSelect` recibe el ítem clickeado (o `{...subItem, parent}` si viene
 * de un ítem con `children`), mismo patrón que ya usan NavigationBar y
 * SecondLevelMenu — no hay prop `href`: la navegación real la resuelve
 * quien consuma el componente.
 */
export default function Sidebar({
  items = [],
  active,
  showScrollbar = true,
  showFooter = true,
  version,
  showVersion = true,
  systemTag = null,
  onSelect,
  className = '',
  ...rest
}) {
  const [openIndex, setOpenIndex] = useState(null)
  // Secciones abiertas DENTRO del panel de segundo nivel. Son acordeones
  // independientes (en Figma la primera está abierta y la segunda cerrada,
  // las dos a la vez visibles), así que es un Set de índices y no un único
  // índice como el del riel.
  const [openSections, setOpenSections] = useState(() => new Set([0]))
  const ref = useRef(null)
  const cerrarPanel = useCallback(() => setOpenIndex(null), [])
  useDismiss(ref, openIndex !== null, cerrarPanel)

  const panel = openIndex !== null ? items[openIndex] : null

  const abrirPanel = (i) => {
    const mismo = openIndex === i
    setOpenIndex(mismo ? null : i)
    // Al cambiar de sección del riel el panel se re-arma desde cero: la
    // primera sección abierta, igual que el estado inicial de Figma.
    if (!mismo) setOpenSections(new Set([0]))
  }

  const alternarSeccion = (i) =>
    setOpenSections((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })

  const seleccionar = (item, parent) => {
    onSelect?.(parent ? { ...item, parent } : item)
    setOpenIndex(null)
  }

  return (
    <aside className={['sidebar', className].filter(Boolean).join(' ')} ref={ref} {...rest}>
      <nav
        className={['sidebar__list', showScrollbar ? 'scrollbar' : 'sidebar__list--no-scrollbar']
          .filter(Boolean)
          .join(' ')}
        aria-label="Navegación principal"
      >
        {items.map((item, i) => {
          const tieneHijos = Boolean(item.children?.length)
          return (
            <button
              type="button"
              key={item.label}
              className="sidebar__item"
              aria-current={active === item.label ? 'page' : undefined}
              aria-haspopup={tieneHijos ? 'menu' : undefined}
              aria-expanded={tieneHijos ? openIndex === i : undefined}
              disabled={item.disabled}
              onClick={() => (tieneHijos ? abrirPanel(i) : seleccionar(item))}
            >
              <span className="sidebar__item-icon" aria-hidden="true">
                {item.icon ?? <BankIcon />}
              </span>
              <span className="sidebar__item-label">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {showFooter && (
        <div className="sidebar__footer">
          <Divider type="secondary" />
          {(systemTag || (showVersion && version)) && (
            <div className="sidebar__system">
              {systemTag}
              {showVersion && version && <span className="sidebar__version">{version}</span>}
            </div>
          )}
        </div>
      )}

      {panel && (
        <div className="sidebar__panel" aria-label={panel.label}>
          <div
            className={[
              'sidebar__panel-list',
              showScrollbar ? 'scrollbar' : 'sidebar__panel-list--no-scrollbar',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {panel.children.map((section, i) => {
              // Una sección con `children` propios es un acordeón (Container +
              // _SectionOptions); una sin ellos es una fila navegable suelta.
              const opciones = section.children ?? []
              const abierta = opciones.length > 0 && openSections.has(i)
              return (
                <div className="sidebar__section" key={section.label}>
                  <button
                    type="button"
                    className="sidebar__section-header"
                    aria-expanded={opciones.length > 0 ? abierta : undefined}
                    disabled={section.disabled}
                    onClick={() =>
                      opciones.length > 0 ? alternarSeccion(i) : seleccionar(section, panel)
                    }
                  >
                    <span className="sidebar__section-label">{section.label}</span>
                    {opciones.length > 0 && (
                      <span className="sidebar__section-icon" aria-hidden="true">
                        <ChevronDownIcon width={16} height={16} />
                      </span>
                    )}
                  </button>

                  {abierta && (
                    <div className="sidebar__section-options" role="group" aria-label={section.label}>
                      {opciones.map((sub) => (
                        <button
                          type="button"
                          key={sub.label}
                          className="sidebar__section-option"
                          aria-current={active === sub.label ? 'page' : undefined}
                          disabled={sub.disabled}
                          onClick={() => seleccionar(sub, section)}
                        >
                          <span className="sidebar__section-option-label">{sub.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

    </aside>
  )
}
