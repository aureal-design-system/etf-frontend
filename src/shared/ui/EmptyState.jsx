import Button from './Button'
import Ilustracion from './Ilustracion'
import emptyMessage from '../../assets/empty state/empty_no_message.svg?raw'
import emptyResults from '../../assets/empty state/empty_no_results.svg?raw'
import emptyEvent from '../../assets/empty state/Empty_no_event.svg?raw'
import emptyData from '../../assets/empty state/empty_no_data.svg?raw'
import emptyAlerts from '../../assets/empty state/empty_no_alerts.svg?raw'
import emptySuccess from '../../assets/empty state/empty_success.svg?raw'

/**
 * EmptyState — AUREAL 3.0
 * Spec: componentes/empty-state-especificacion.md (Figma 17869:2337)
 * Ver también: docs/Empty State.md
 *
 * Pantalla de estado para cuando no hay nada que mostrar. Antes vivía
 * junto con ErrorState en un único `StateScreen` con una prop `variant`
 * (el spec §5.2 lo pedía así, porque Figma comparte tokens entre ambos)
 * — separado en su propio componente/archivo a pedido explícito, en vez
 * de la indirección de variante.
 *
 * §2: `orientation` NO cambia la dirección del layout interno (siempre
 * es una columna) — describe la proporción del bloque en la página.
 *
 * docs/Empty State.md: mismas correcciones de tamaño y tipografía que
 * ErrorState, verificadas en vivo — comparten dimensiones por tamaño
 * porque Figma literalmente comparte el token `empty-state/background`
 * entre los dos estados.
 */
export const EMPTY_ILLUSTRATIONS = {
  'no messages': emptyMessage,
  'no results': emptyResults,
  'no event': emptyEvent,
  'no data': emptyData,
  'no notification': emptyAlerts,
  success: emptySuccess,
}

export default function EmptyState({
  size = 'L',
  orientation = 'horizontal',
  illustration,
  illustrationType = 'no data',
  title,
  description,
  primaryAction,
  secondaryAction,
  onPrimary,
  onSecondary,
  /** Ícono líder del botón primario (p. ej. «Actualizar» con refresh). */
  primaryIcon = null,
  className = '',
  ...rest
}) {
  // §2: M vertical es la única combinación de tamaño y orientación que
  // tiene dimensiones propias; el resto son horizontales.
  const key = size === 'M' && orientation === 'vertical' ? 'm-vertical' : size.toLowerCase()

  // §4 y §7.4: en XS va un solo botón primary, no se fuerzan dos.
  const soloPrimario = size === 'XS'
  // docs/Error State.md §2: verificado en vivo — S usa botones small
  // (32px) igual que XS, no medium como el resto (L, M, M-vertical).
  const tamañoBoton = size === 'XS' || size === 'S' ? 'small' : 'medium'

  return (
    <div
      className={['state-screen', `state-screen--${key}`, className].filter(Boolean).join(' ')}
      role="status"
      {...rest}
    >
      <div className="state-screen__illustration">
        {/* La ilustración va inline para que siga al tema: los cuatro
            colores del SVG son el grupo `image` de la tabla de variables
            — ver Ilustracion.jsx. `illustration` sigue aceptando un SVG
            propio como string. */}
        <Ilustracion svg={illustration ?? EMPTY_ILLUSTRATIONS[illustrationType]} />
      </div>

      <div className="state-screen__content">
        <div className="state-screen__header">
          {title && <h3 className="state-screen__title">{title}</h3>}
          {description && <p className="state-screen__description">{description}</p>}
        </div>

        {(primaryAction || secondaryAction) && (
          <div className="state-screen__buttons">
            {!soloPrimario && secondaryAction && (
              <Button type="secondary" size={tamañoBoton} onClick={onSecondary}>
                {secondaryAction}
              </Button>
            )}
            {primaryAction && (
              <Button type="primary" size={tamañoBoton} leadingIcon={primaryIcon} onClick={onPrimary}>
                {primaryAction}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
