import { useState } from 'react'
import ActionIcon from './ActionIcon'
import Skeleton from './Skeleton'
import Badge from './Badge'
import Button from './Button'
import Divider from './Divider'
import Link from './Link'
import { InfoIcon } from './icons'

/**
 * DualPanel — AUREAL 3.0
 * Spec: componentes/dual-panel-especificacion.md (Figma 14182:6210)
 *
 * Layout maestro-detalle: lista de ítems a la izquierda, detalle del
 * seleccionado a la derecha. Reutiliza Badge, Divider, Button, Link,
 * Scrollbar y Action Icon (§7.1).
 *
 * §7.2: la sincronización lista ↔ detalle es la lógica central del
 * componente y Figma solo captura el estado estático. Acá el estado de
 * selección es interno si no se controla desde afuera.
 *
 * §7.3: el punto de no leído desaparece al seleccionar la fila, lo que
 * implica "marcar como leído al abrir". Se replicó, pero el spec pide
 * confirmar con diseño si debería persistir hasta una acción explícita.
 *
 * §7.4: los 3 íconos de acción rápida no tienen ícono asignado en el
 * archivo fuente. Se aceptan por prop en vez de inventar cuáles son.
 *
 * Corrección pixel-perfect (nodo `_Row` 7766:32955, los 3 estados
 * aislados sin bloqueo de Code Connect — ver docs/Dual Panel.md §2-3):
 * resuelve las dos contradicciones que había dejado abiertas la
 * auditoría anterior. (1) La fila es Lato 16px Semibold, no 14px — el
 * Montserrat 20 que generaba la duda es el título del panel, no la fila.
 * (2) El hover de la fila usa el MISMO color de fondo que el panel a
 * propósito; lo que lo hace visible es un Glow/Level 2 (a la mitad de
 * blur) que antes no estaba implementado — no era una contradicción,
 * es cómo Figma realmente diferencia el hover acá. También se corrigió
 * la posición del badge de no leído (va cerca del borde izquierdo de la
 * fila, no junto a la fecha) y el padding-inline de la fila (20px, no
 * 8px).
 */
export default function DualPanel({
  /* Estado de carga: dibuja `loadingRows` filas con la misma geometría
     (ícono + nombre), así el panel no cambia de alto. */
  loading = false,
  loadingRows = 5,
  title,
  action,
  onAction,
  items = [],
  rowActions = [],
  onMore,
  renderDetail,
  renderEmptyDetail,
  selectFirst = true,
  className = '',
  ...rest
}) {
  /* `selectFirst` (default true) mantiene el comportamiento previo: la
     primera fila arranca seleccionada. NotificationPanel lo pone en
     false porque Figma tiene un symbol propio para "todavía no elegiste
     nada" (`Type=empty`, 11513:9821), que solo existe si el detalle
     puede arrancar sin selección. */
  const [selected, setSelected] = useState(selectFirst ? items[0]?.id ?? null : null)
  const [leidos, setLeidos] = useState(() => new Set())

  const actual = items.find((i) => i.id === selected)

  const abrir = (item) => {
    setSelected(item.id)
    setLeidos((prev) => new Set(prev).add(item.id))
  }

  return (
    <div className={['dual-panel', className].filter(Boolean).join(' ')} {...rest}>
      {(title || action) && (
        <header className="dual-panel__header">
          {title && <h3 className="dual-panel__title">{title}</h3>}
          {action && (
            <Button type="primary" size="medium" onClick={onAction}>
              {action}
            </Button>
          )}
        </header>
      )}

      <div className="dual-panel__main">
        <div className="dual-panel__list scrollbar" aria-busy={loading || undefined}>
          {loading &&
            Array.from({ length: loadingRows }, (_, i) => (
              <div key={`cargando-${i}`}>
                <div className="dual-panel__row">
                  <span className="dual-panel__row-name">
                    <span className="dual-panel__row-icon" aria-hidden="true">
                      <Skeleton variant="circle" width="1.25rem" />
                    </span>
                    <Skeleton width={`${50 + ((i * 13) % 35)}%`} />
                  </span>
                </div>
                {/* El mismo Divider entre filas que la versión real: sin él
                    el panel quedaba 1px más bajo por cada separador. */}
                {i < loadingRows - 1 && <Divider type="secondary" />}
              </div>
            ))}
          {!loading &&
            items.map((item, i) => {
            const activo = item.id === selected
            // §3.2: el badge solo aparece en default y hover.
            const sinLeer = item.unread && !activo && !leidos.has(item.id)
            return (
              <div key={item.id}>
                {/* La fila NO es un <button>: adentro van las acciones de la
                    fila (ActionIcon, que son botones) y un botón dentro de
                    otro es HTML inválido (React lo avisaba). La fila es un
                    contenedor; el botón que abre el ítem la cubre entera
                    (`.dual-panel__row-boton`, posición absoluta) y las
                    acciones quedan por encima. Se ve y se usa igual. */}
                <div className={['dual-panel__row', activo && 'dual-panel__row--activa'].filter(Boolean).join(' ')}>
                  <button
                    type="button"
                    className="dual-panel__row-boton"
                    aria-current={activo}
                    onClick={() => abrir(item)}
                  >
                    <span className="visually-hidden">
                      {item.title}, {item.date} - {item.time}
                      {sinLeer ? ', sin leer' : ''}
                    </span>
                  </button>
                  <span className="dual-panel__row-name" aria-hidden="true">
                    <span className="dual-panel__row-icon" aria-hidden="true">
                      {item.icon ?? <InfoIcon />}
                    </span>
                    <span className="dual-panel__row-label">{item.title}</span>
                  </span>
                  <span className="dual-panel__row-meta">
                    <span className="dual-panel__row-date" aria-hidden="true">
                      {item.date} - {item.time}
                    </span>
                    <span className="dual-panel__row-actions">
                      {rowActions.map((a) => (
                        <ActionIcon
                          key={a.label}
                          size={20}
                          icon={a.icon}
                          label={a.label}
                          onClick={(e) => {
                            e.stopPropagation()
                            a.onClick?.(item)
                          }}
                        />
                      ))}
                    </span>
                  </span>
                  {/* Corregido: el badge de no leído no va con la fecha/
                      acciones del lado derecho — confirmado en vivo que
                      está posicionado cerca del borde izquierdo de la
                      fila (nodo `_Row`, 7766:32955). */}
                  {sinLeer && (
                    <span className="dual-panel__row-badge" aria-hidden="true">
                      <Badge type="system" size="xs" state="teal" />
                    </span>
                  )}
                </div>
                {/* §4: Divider secondary entre filas. */}
                {i < items.length - 1 && <Divider type="secondary" />}
              </div>
            )
          })}
          {onMore && (
            <span className="dual-panel__more">
              <Link type="accent" size="small" as="button" onClick={onMore}>
                Ver más
              </Link>
            </span>
          )}
        </div>

        {/* §5: slot completamente libre. `renderEmptyDetail` cubre el
            caso de que no haya fila seleccionada — en Figma el symbol
            `Type=empty` de NotificationPanel reemplaza justamente este
            slot por un Empty State, dejando la lista intacta. Sin la
            prop, el slot simplemente queda vacío como antes. */}
        <div className="dual-panel__detail">
          {actual ? renderDetail?.(actual) : renderEmptyDetail?.()}
        </div>
      </div>
    </div>
  )
}
