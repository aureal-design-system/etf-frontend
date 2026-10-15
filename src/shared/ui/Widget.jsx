import Skeleton from './Skeleton'
import ActionIcon from './ActionIcon'
import CircularButton from './CircularButton'
import { CloseIcon, DragIndicatorIcon } from './icons'

/**
 * Widget — AUREAL 3.0
 * Spec: componentes/widget-especificacion.md · docs/Widget.md
 * Figma: `Widget`, nodo 2817:14795 (6 symbols: Size × Orientation)
 *
 * Contenedor de dashboard: un header con título y controles, más un
 * slot de contenido libre.
 *
 * Las dos dimensiones son independientes entre sí: `size` define el
 * ANCHO (S 544 / M 1120 / L 1696) y `orientation` el ALTO (horizontal
 * 444 / vertical 920). Verificado en vivo — ver docs/Widget.md §1.
 *
 * Los cuatro controles del header son opcionales y en Figma son props
 * booleanas: el ícono de arrastre, dos Circular Button y el de cerrar.
 * Ninguno tiene ícono asignado en el archivo fuente para los dos
 * botones del medio, así que se aceptan por prop en vez de inventarlos
 * — mismo criterio que ya usa `DualPanel` con sus `rowActions`.
 *
 * El glow de este componente va con `box-shadow` y el blur COMPLETO
 * (8/16/26), no a la mitad: el widget tiene fondo sólido propio. La
 * propia doc lo contrasta con Tabs/Tooltip, que sí van a la mitad.
 */
export default function Widget({
  title,
  size = 'S',
  orientation = 'horizontal',
  showDragIcon = false,
  onDrag,
  actions = [],
  showCloseIcon = false,
  onClose,
  children,
  /* Estado de carga: conserva el header y reemplaza el contenido por
     bloques, así el widget no cambia de tamaño en la grilla. */
  loading = false,
  className = '',
  ...rest
}) {
  const hayControles = actions.length > 0 || showCloseIcon

  return (
    <section
      className={[
        'widget',
        `widget--${size}`,
        `widget--${orientation}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <header className="widget__header">
        <div className="widget__title">
          {showDragIcon && (
            <ActionIcon
              size={24}
              icon={<DragIndicatorIcon />}
              label="Reordenar widget"
              onClick={onDrag}
            />
          )}
          {/* Cargando, el título también va en esqueleto: es un dato del
              endpoint como cualquier otro, y dejarlo visible mientras el
              contenido carga hacía ver medio widget real y medio gris. */}
          {title &&
            (loading ? (
              <h3 className="widget__title-text">
                <Skeleton width="9rem" />
              </h3>
            ) : (
              <h3 className="widget__title-text">{title}</h3>
            ))}
        </div>

        {hayControles && (
          <div className="widget__controls">
            {actions.length > 0 && (
              <div className="widget__buttons">
                {actions.slice(0, 2).map((a) => (
                  <CircularButton
                    key={a.label}
                    type="tertiary"
                    size="medium"
                    icon={a.icon}
                    label={a.label}
                    onClick={a.onClick}
                  />
                ))}
              </div>
            )}
            {showCloseIcon && (
              <ActionIcon
                size={24}
                icon={<CloseIcon />}
                label="Cerrar widget"
                onClick={onClose}
              />
            )}
          </div>
        )}
      </header>

      {/* Slot libre — en Figma viene vacío por defecto. */}
      <div className="widget__container" aria-busy={loading || undefined}>
        {loading ? (
          /* El esqueleto ocupa el slot completo: el widget mantiene su
             tamaño en la grilla mientras llega el contenido. */
          <>
            <Skeleton variant="block" height="2.5rem" />
            <Skeleton lines={3} />
            <Skeleton variant="block" width="7rem" height="2rem" />
          </>
        ) : (
          children
        )}
      </div>
    </section>
  )
}
