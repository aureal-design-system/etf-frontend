import ActionIcon from './ActionIcon'
import Link from './Link'
import { CalendarIcon, CheckCircleIcon, CloseIcon, ErrorIcon, InfoIcon, WarningIcon } from './icons'

/**
 * Toast — AUREAL 3.0
 * Spec: componentes/toast-especificacion.md · docs/Toast.md
 * Figma: component set `Toast`, nodo 1445:5703
 *
 * Mensaje breve y transitorio sobre una acción reciente o un estado del
 * sistema. Reutiliza Link (los dos CTA del footer) y Action Icon (el
 * botón de cerrar) — ninguno se reimplementa acá.
 *
 * Los 5 `state` son variantes SEMÁNTICAS de color, no estados de
 * interacción: lo único que cambia entre ellos es el color del ícono
 * líder (`toast/icon/*`). El fondo, la tipografía, el radio y el glow
 * son idénticos en los cinco — verificado en vivo con
 * `get_variable_defs` sobre 1445:5703 y por muestreo del render.
 *
 * Las 4 props booleanas (`leadingIcon`, `showTime`, `showCloseIcon`,
 * `showCta`) salen del propio component set de Figma, no son invención:
 * el symbol trae los cuatro slots y el layout es `auto`, así que el alto
 * se reduce solo al apagarlos.
 *
 * Decisiones de implementación, marcadas como tales en docs/Toast.md §5:
 *   - `role`/`aria-live`: Figma no define accesibilidad. Se usa
 *     `role="alert"` + `aria-live="assertive"` en `negative`, y
 *     `role="status"` + `aria-live="polite"` en el resto — mismo
 *     criterio que ya aplica Alert para su tipo `error`.
 *   - `onClose`: necesario para que el botón de cerrar haga algo; no es
 *     una prop visible en Figma.
 *   - NO se implementa auto-dismiss ni animación de entrada/salida:
 *     Figma no define duración ni easing, y el spec (§18) pide
 *     explícitamente no inventarlos. Apilar varios Toast tampoco está
 *     definido (§24) — es responsabilidad de quien los orqueste.
 */

/** §8: el `state` solo determina el ícono líder y su color.
 *
 * `message` usa un glifo de CALENDARIO en Figma, no un sobre ni una
 * campana — confirmado ampliando el ícono del symbol `State=message`
 * (5751:10668) sobre el render. Es contraintuitivo para un estado que se
 * llama "message", pero es lo que dibuja el archivo fuente; se replica
 * tal cual y queda anotado en docs/Toast.md §3. */
const STATE_ICONS = {
  negative: ErrorIcon,
  positive: CheckCircleIcon,
  warning: WarningIcon,
  informative: InfoIcon,
  message: CalendarIcon,
}

export default function Toast({
  state = 'message',
  title,
  text,
  time,
  leadingIcon = true,
  showTime = true,
  showCloseIcon = true,
  showCta = false,
  ctaLabel = 'Botón',
  ctaAccentLabel = 'Botón',
  onCta,
  onCtaAccent,
  onClose,
  className = '',
  ...rest
}) {
  const Icon = STATE_ICONS[state] ?? STATE_ICONS.message
  const urgente = state === 'negative'

  return (
    <div
      className={['toast', `toast--${state}`, className].filter(Boolean).join(' ')}
      role={urgente ? 'alert' : 'status'}
      aria-live={urgente ? 'assertive' : 'polite'}
      {...rest}
    >
      <div className="toast__content">
        <div className="toast__leading">
          {leadingIcon && (
            <span className="toast__icon" aria-hidden="true">
              <Icon width={24} height={24} />
            </span>
          )}

          <div className="toast__info">
            {/* `<span>` y no `<p>`: la hoja global del proyecto declara
                `p { color: var(--text-secondary); margin-block-end: 24px }`,
                y un color puesto en el elemento le gana al heredado del
                contenedor — el texto salía gris y con un hueco de 24px
                entre título y cuerpo. Es el mismo motivo por el que Alert
                y Message también usan `span` para su texto. */}
            <div className="toast__header">
              {title && <span className="toast__title">{title}</span>}
              {/* §3.4: "Hace" es texto fijo del diseño y `time` el valor
                  dinámico, separados por un gap de 4px. */}
              {showTime && time && (
                <span className="toast__time">
                  <span>Hace</span>
                  <span>{time}</span>
                </span>
              )}
            </div>
            {text && <span className="toast__body">{text}</span>}
          </div>
        </div>

        {showCloseIcon && (
          <div className="toast__trailing">
            <ActionIcon
              size={20}
              icon={<CloseIcon />}
              label="Cerrar notificación"
              onClick={onClose}
            />
          </div>
        )}
      </div>

      {/* §3.6: el footer solo existe con `showCta`; cuando no está, el
          Toast no reserva sus 40px. */}
      {showCta && (
        <div className="toast__footer">
          <div className="toast__cta">
            <Link type="base" size="small" as="button" onClick={onCta}>
              {ctaLabel}
            </Link>
            <Link type="accent" size="small" as="button" onClick={onCtaAccent}>
              {ctaAccentLabel}
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
