import Button from './Button'
import Ilustracion from './Ilustracion'
import error404 from '../../assets/error state/error_state_404.svg?raw'
import error500 from '../../assets/error state/error_state_500.svg?raw'
import errorGeneric from '../../assets/error state/error_state_error.svg?raw'
import errorWarning from '../../assets/error state/error_state_warning.svg?raw'
import errorWifi from '../../assets/error state/error_state_wifi.svg?raw'
import errorAccess from '../../assets/error state/error_state_acess.svg?raw'

/**
 * ErrorState — AUREAL 3.0
 * Spec: componentes/error-state-especificacion.md (Figma 2616:92679)
 * Ver también: docs/Error State.md
 *
 * Pantalla de estado para cuando algo falló. Antes vivía junto con
 * EmptyState en un único `StateScreen` con una prop `variant` (el spec
 * de Empty State §5.2 lo pedía así, porque Figma comparte tokens entre
 * ambos) — separado en su propio componente/archivo a pedido explícito,
 * en vez de la indirección de variante.
 *
 * §2: `orientation` NO cambia la dirección del layout interno (siempre
 * es una columna) — describe la proporción del bloque en la página.
 *
 * docs/Error State.md: verificado en vivo en los 5 symbols de tamaño (L,
 * M horizontal, S horizontal, XS, M vertical). Los botones NO son medium
 * en todos los tamaños salvo XS como se asumía: son medium (40px) en
 * L/M/M-vertical y small (32px) en S — S se había agrupado con L/M por
 * error.
 */
export const ERROR_ILLUSTRATIONS = {
  'error 404': error404,
  'error 500': error500,
  error: errorGeneric,
  warning: errorWarning,
  'no internet': errorWifi,
  'no access': errorAccess,
}

export default function ErrorState({
  size = 'L',
  orientation = 'horizontal',
  illustration,
  illustrationType = 'error',
  title,
  description,
  primaryAction,
  secondaryAction,
  onPrimary,
  onSecondary,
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
      role="alert"
      {...rest}
    >
      <div className="state-screen__illustration">
        {/* La ilustración va inline para que siga al tema: los cuatro
            colores del SVG son el grupo `image` de la tabla de variables
            — ver Ilustracion.jsx. `illustration` sigue aceptando un SVG
            propio como string. */}
        <Ilustracion svg={illustration ?? ERROR_ILLUSTRATIONS[illustrationType]} />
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
              <Button type="primary" size={tamañoBoton} onClick={onPrimary}>
                {primaryAction}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
