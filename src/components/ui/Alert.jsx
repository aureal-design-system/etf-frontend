import { useEffect, useState } from 'react'
import ActionIcon from './ActionIcon'
import useSalida from './useSalida'
import Button from './Button'
import { CloseIcon, FEEDBACK_ICONS } from './icons'

/**
 * Alert — AUREAL 3.0
 * Spec: componentes/alert-especificacion.md (Figma node 2303:2227)
 *
 * Matriz documentada (spec §1):
 *   success, error       → small y large
 *   informative, warning → SOLO large (no existe small en el archivo fuente)
 *
 * Prop unificada `description` en vez de `message`/`text` según spec §9.4:
 * en Figma cambian de nombre por tamaño pero comparten el mismo estilo.
 */
const NO_SMALL = ['informative', 'warning']
/** Sólo estas dos pueden descartarse solas: Error y Warning quedan hasta
 *  que se resuelva la condición. */
const AUTODESCARTABLES = ['success', 'informative']
/** La salida dura lo que su capa más larga (contenedor y espacio). */
const SALIDA_MS = 200

export default function Alert({
  feedback = 'informative',
  size = 'large',
  title,
  description,
  closeIcon = true,
  onClose,
  action = null,
  actionLabel,
  onAction,
  /** Ms hasta descartarse sola (Success e Informative). false: no. */
  autoDismiss = false,
  className = '',
  ...rest
}) {
  /* ── Entrada y salida (checklist de conformidad v1.0) ──
     Se anima SÓLO al montar y al desmontar, en tres capas: el espacio
     (empuja lo de abajo), el contenedor con su barra de color y el
     contenido como un bloque. La salida es más corta que la entrada, y
     el contenido se va antes de que el espacio se cierre: el texto nunca
     se ve aplastándose. El `onClose` real llega al terminar la salida. */
  const { saliendo, cerrar } = useSalida(onClose, SALIDA_MS)
  // El recorte del espacio sólo mientras anima: quieto, no corta nada.
  const [animando, setAnimando] = useState(true)

  const autodescartable = AUTODESCARTABLES.includes(feedback)
  useEffect(() => {
    if (!autoDismiss || !autodescartable) return undefined
    const t = setTimeout(() => cerrar(), autoDismiss)
    return () => clearTimeout(t)
  }, [autoDismiss, autodescartable, cerrar])

  if (import.meta.env.DEV && autoDismiss && !autodescartable) {
    console.warn(`[AUREAL/Alert] feedback="${feedback}" no se descarta solo: queda visible hasta que se resuelva la condición.`)
  }
  let resolvedSize = size

  if (NO_SMALL.includes(feedback) && size === 'small') {
    if (import.meta.env.DEV) {
      console.warn(
        `[AUREAL/Alert] feedback="${feedback}" no tiene variante small en el archivo fuente ` +
          `(spec §1). Se renderiza large; definir el diseño small en Figma antes de usarlo.`
      )
    }
    resolvedSize = 'large'
  }

  // Spec §3.1: el botón de acción no existe en small.
  const showAction = resolvedSize === 'large' && Boolean(action || actionLabel)
  const Icon = FEEDBACK_ICONS[feedback]

  const classes = [
    'alert',
    `alert--${feedback}`,
    `alert--${resolvedSize}`,
    !closeIcon && 'alert--no-close',
    showAction && 'alert--has-action',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={[
        'alert-espacio',
        (animando || saliendo) && 'alert-espacio--animando',
        saliendo && 'alert-espacio--saliendo',
      ]
        .filter(Boolean)
        .join(' ')}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && !saliendo) setAnimando(false)
      }}
    >
    <div className="alert-espacio__interior">
    {/* Error y Warning interrumpen (`alert`); Success e Informative
        informan sin interrumpir (`status`). Warning iba como `status`. */}
    <div className={classes} role={feedback === 'error' || feedback === 'warning' ? 'alert' : 'status'} {...rest}>
      <div className="alert__container">
        <div className="alert__content">
          <span className="alert__icon">
            <Icon />
          </span>
          <div className="alert__text">
            {title && <span className="alert__title">{title}</span>}
            {description && <span className="alert__message">{description}</span>}
          </div>
        </div>
        {closeIcon && (
          <ActionIcon
            className="alert__close"
            size={16}
            icon={<CloseIcon />}
            label="Cerrar alerta"
            onClick={cerrar}
          />
        )}
      </div>
      {/* Spec §9.5: sin acción, la fila no debe reservar espacio. */}
      {showAction && (
        <div className="alert__action">
          {action ?? (
            <Button type={feedback} size="small" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
    </div>
    </div>
  )
}
