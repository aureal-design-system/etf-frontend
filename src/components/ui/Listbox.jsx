import Badge from './Badge'
import TextoRecortado from './TextoRecortado'
import Checkbox from './Checkbox'
import Flag from './Flag'
import Radiobutton from './Radiobutton'
import ActionIcon from './ActionIcon'
import { CloseIcon, FlagIcon, PersonIcon, SearchIcon } from './icons'

/**
 * Listbox — AUREAL 3.0
 * Spec: componentes/dropdown-listbox-especificacion.md
 * Nodes: _DropdownIconOptions 6200:60306 · _IcoOptions 6236:4575
 *
 * El menú desplegable reutilizable de Button tertiary, Circular Button,
 * Dropdown Icon y Cards. El spec se declara fuente única de verdad y
 * reemplaza las menciones de "panel con 1 opción" de los otros specs.
 *
 * Cada opción puede ser un string o un objeto:
 *   { label, type: 'default' | 'checkbox' | 'radiobutton' | 'icon' |
 *     'flag' | 'notification', icon, currency, disabled, selected,
 *     checked, name, time, unread }
 *
 * `currency` es para `flag`: 'pesos' | 'usd' | 'cable' | 'euro' | 'yuan'
 * — la bandera del componente Flag, la misma en claro y en oscuro.
 * `icon` sigue pudiendo pasar una bandera propia.
 *
 * `flag` y `notification` vienen del complemento del spec
 * (dropdown-listbox-complemento-especificacion.md), que agrega esos dos
 * tipos a los cuatro del documento principal: son 6 en total.
 *
 * `width`: 'compact' (canónico de este spec: 90–250px, glow 1) o 'wide'
 * (las medidas que da boton-especificacion.md §5 para su propio panel:
 * 226px, glow 2, filas de 48px). Ver el conflicto anotado en listbox.css.
 *
 * `scroll` activa la variante +5: ancho fijo de 156px con scrollbar. Se
 * enciende sola cuando hay más de 5 opciones —que es cuando la lista deja
 * de entrar— y se puede forzar en cualquier sentido pasando la prop.
 *
 * `embedded` apaga la presentación de panel flotante (glow, radio,
 * padding y ancho propios) para cuando el Listbox vive DENTRO de otro
 * contenedor que ya aporta su propia caja — el caso de
 * `NotificationModal`, donde Figma dibuja el List box como una lista
 * pelada de 346×240 y el glow lo lleva el modal, no la lista.
 *
 * No se implementó el "Slot" decorativo de §3.3: el spec lo identifica
 * como anotación interna de Figma (borde punteado morado, tipografía de
 * 8px) y pide confirmar con diseño antes de construirlo.
 */
export default function Listbox({
  options = [],
  onSelect,
  width = 'compact',
  offset,
  scroll,
  embedded = false,
  header,
  searchbar = false,
  searchValue,
  onSearch,
  className = '',
}) {
  /* Más de 5 opciones no entran en los 248px del panel: a partir de ahí
     la lista scrollea. `scroll` lo fuerza en cualquier sentido. */
  const conScroll = scroll ?? options.length > 5

  const classes = [
    'listbox',
    `listbox--${width}`,
    conScroll && 'listbox--scroll',
    embedded && 'listbox--embedded',
    offset ? `listbox--from-${offset}` : 'listbox--static',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes} role="listbox">
      {header && (
        <div className="listbox__header">
          <span className="listbox__header-title">{header}</span>
          {searchbar && (
            <div className="listbox__search">
              <input
                className="listbox__search-input"
                placeholder="Buscar"
                value={searchValue}
                onChange={(e) => onSearch?.(e.target.value)}
                aria-label="Buscar en las opciones"
              />
              <span className="listbox__search-icon" aria-hidden="true">
                <SearchIcon />
              </span>
            </div>
          )}
        </div>
      )}

      <div className={conScroll ? 'listbox__options scrollbar' : 'listbox__options'}>
        {options.map((raw, i) => {
          const o = typeof raw === 'string' ? { label: raw } : raw
          const type = o.type ?? 'default'

          // Las filas con control nativo no son botones: el input maneja
          // el estado y el teclado.
          if (type === 'checkbox' || type === 'radiobutton') {
            const Control = type === 'checkbox' ? Checkbox : Radiobutton
            return (
              <div className="listbox__option listbox__option--control" key={o.label ?? i}>
                <Control
                  label={o.label}
                  name={o.name}
                  defaultChecked={o.checked}
                  disabled={o.disabled}
                  onChange={() => onSelect?.(o.label)}
                />
              </div>
            )
          }

          return (
            <button
              type="button"
              role="option"
              key={o.label ?? i}
              className={[
                'listbox__option',
                type === 'notification' && 'listbox__option--notification',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-selected={Boolean(o.selected)}
              disabled={o.disabled}
              onClick={() => onSelect?.(o.label)}
            >
              {type === 'icon' && (
                <span className="listbox__option-icon" aria-hidden="true">
                  {o.icon ?? <PersonIcon />}
                </span>
              )}
              {/* Complemento §2: la bandera de moneda es el componente
                  Flag del kit, 21px, ANTES del texto. Decorativa: el
                  nombre de la moneda ya está en la fila. */}
              {type === 'flag' && (
                <span className="listbox__option-flag" aria-hidden="true">
                  {o.icon ?? (o.currency ? <Flag currency={o.currency} /> : <FlagIcon />)}
                </span>
              )}
              {/* Corregido — anatomía real de `_Options` tipo notification
                  (get_metadata sobre I15914:1876;5666:19231): el badge de
                  no leído va PRIMERO, en un `Teal Dot Container` de 8px
                  ubicado en x=-14, o sea fuera de la caja del listbox y a
                  la izquierda del ícono; después el ícono de 20px y
                  recién ahí el texto. Antes se renderizaba al final de la
                  fila, después del texto. */}
              {type === 'notification' && (
                <span className="listbox__notification-dot" aria-hidden={!o.unread}>
                  {o.unread && <Badge type="system" size="xs" state="teal" />}
                </span>
              )}
              {type === 'notification' && (
                <span className="listbox__notification-icon" aria-hidden="true">
                  {o.icon ?? <PersonIcon />}
                </span>
              )}
              {type === 'notification' ? (
                <span className="listbox__notification">
                  <span className="listbox__notification-text"><TextoRecortado>{o.label}</TextoRecortado></span>
                  {o.time && <span className="listbox__notification-time">{o.time}</span>}
                </span>
              ) : (
                <span className="listbox__option-label">{o.label}</span>
              )}
              {type === 'default' && o.icon && (
                <span className="listbox__option-icon" aria-hidden="true">
                  {o.icon}
                </span>
              )}
              {/* Corregido — el `TrailingIcon` de la fila existe en Figma
                  pero viene `hidden: true` en la instancia real, así que
                  el ✕ por fila no va por defecto. Se mantiene disponible
                  solo si quien consume el componente pasa `onDismiss`,
                  como acción opcional fuera de spec. */}
              {type === 'notification' && o.onDismiss && (
                <span className="listbox__notification-trailing">
                  <ActionIcon
                    type="base"
                    size={16}
                    icon={<CloseIcon />}
                    label={`Descartar ${o.label}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      o.onDismiss()
                    }}
                  />
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
