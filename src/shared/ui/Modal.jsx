import { useRef } from 'react'
import ActionIcon from './ActionIcon'
import Backdrop from './Backdrop'
import Button from './Button'
import Link from './Link'
import useOverlayEffects from './useOverlayEffects'
import useSalida from './useSalida'
import { CloseIcon, ErrorIcon } from './icons'
import illustrationSuccess from '../../assets/empty state/empty_success.svg'
import illustrationError from '../../assets/error state/error_state_error.svg'
import illustrationWarning from '../../assets/error state/error_state_warning.svg'

/**
 * Modal — AUREAL 3.0 (docs/Modal.md — verificado en vivo)
 * Spec: componentes/modal-especificacion.md (Figma 2893:5354)
 *
 * Cuatro tamaños. Los tipos de feedback (success, error, warning) solo
 * existen en S: M, L y XL solo tienen `default` (§1). Si hace falta un
 * modal grande de confirmación, §9.2 dice construirlo desde `default`
 * metiendo la ilustración y el layout centrado en el slot.
 *
 * Reutiliza Button, Link, Scrollbar y Backdrop (§9.1 y §9.5).
 *
 * docs/Modal.md §2: `get_design_context` en vivo sobre los symbols reales
 * (2891:10389 S/default, 2891:10388 M/default) prueba que el ícono junto
 * al título SÍ existe en S y M (prop `showIcon`, default `true` en el
 * propio Figma) — la sospecha original de "remanente de S/error" era
 * incorrecta. L y XL no tienen esa prop: confirmado que ahí no aparece.
 * El layer se llama "ErrorIcon" y el SVG real (extraído) es el glifo de
 * exclamación en círculo de Material — a diferencia de Access Panel, acá
 * el nombre de capa SÍ coincide con el glifo. Se usa el `ErrorIcon` del
 * set del proyecto (círculo con X) como la aproximación más cercana
 * disponible — no es pixel-idéntico (el proyecto no tiene un glifo de
 * "!" en círculo), documentado como hallazgo abierto en el README.
 *
 * §7: el footer de XL usa Links en vez de Buttons, en un patrón de
 * paginador "Anterior"/"Siguiente" con chevrons — confirmado en vivo.
 */
const FEEDBACK = ['success', 'error', 'warning']
const ICONO_POR_DEFECTO = ['S', 'M']

/* §4: `_Modal Illustrations` es un set propio, más compacto que el de
   Error State/Empty State, sin dimensiones relevadas en el spec. Hasta
   que se exporte ese set puntual, se reutilizan las ilustraciones ya
   cargadas de Error State (error, warning) y Empty State (success) —
   misma familia visual del kit, en vez de un placeholder de texto. */
const ILUSTRACION_POR_DEFECTO = {
  success: illustrationSuccess,
  error: illustrationError,
  warning: illustrationWarning,
}

export default function Modal({
  size = 'S',
  type = 'default',
  title,
  subtitle,
  illustration,
  showIcon,
  topIcons = null,
  primaryAction,
  secondaryAction,
  onPrimary,
  onSecondary,
  /** Deshabilitan las acciones del pie — p. ej. «Anterior» en el primer
   *  ítem del detalle de Access Panel. */
  primaryDisabled = false,
  secondaryDisabled = false,
  /** Acción primaria en curso (S, M y L): spinner en el botón, `aria-busy`
   *  y el modal sigue abierto — para «Registrar» mientras responde el
   *  servidor. En XL la acción es un Link, que no tiene carga. */
  primaryLoading = false,
  /** Tipo del Button primario (S, M y L): `error` para una confirmación
   *  destructiva («Cancelar orden»). Default `primary`. */
  primaryType = 'primary',
  onClose,
  backdrop = true,
  floating = true,
  children,
  className = '',
  ...rest
}) {
  const esFeedback = FEEDBACK.includes(type)
  const panelRef = useRef(null)

  /* Cierre con animación de salida (checklist de conformidad, Modal XL):
     opacidad 1→0, translateY 0→8px y escala 1→0,99 en `motion.fast`
     (200ms) con `ease.accelerate`. Escape, el Backdrop y la ✕ pasan por
     acá; el `onClose` real —el que desmonta— llega al terminar. */
  const { saliendo, cerrar } = useSalida(onClose, floating ? 200 : 0)

  // §7.3-equivalente para Modal: mientras está flotando (con backdrop y
  // fuera del flujo) cierra con Escape, atrapa el foco, bloquea el scroll
  // del body y devuelve el foco al disparador al cerrarse. Con
  // floating={false} (uso embebido en la doc) el hook queda inerte.
  useOverlayEffects(panelRef, cerrar, floating)

  if (import.meta.env.DEV && esFeedback && size !== 'S') {
    console.warn(
      `[AUREAL/Modal] type="${type}" solo existe en size="S" (spec §1). ` +
        `Para tamaños mayores hay que construirlo desde default.`
    )
  }

  // §7: en XL las acciones del footer son Links, no Buttons.
  const AccionPrimaria = size === 'XL' ? Link : Button
  const propsPrimaria =
    size === 'XL'
      ? { type: 'accent', size: 'medium', as: 'button' }
      : { type: primaryType, size: 'small', loading: primaryLoading }
  const propsSecundaria =
    size === 'XL' ? { type: 'base', size: 'medium', as: 'button' } : { type: 'secondary', size: 'small' }

  const panel = (
    <div
      className={[
        'modal',
        `modal--${size.toLowerCase()}`,
        esFeedback && 'modal--feedback',
        !floating && 'modal--static',
        saliendo && 'modal--saliendo',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="dialog"
      aria-modal={floating}
      aria-label={title}
      tabIndex={-1}
      ref={panelRef}
      {...rest}
    >
      {esFeedback ? (
        <>
          <span className="modal__close">
            <ActionIcon size={20} icon={<CloseIcon />} label="Cerrar" onClick={cerrar} />
          </span>
          <span className="modal__illustration">
            {illustration ?? (
              <img src={ILUSTRACION_POR_DEFECTO[type]} alt="" />
            )}
          </span>
          <h3 className="modal__title">{title}</h3>
          <div className="modal__body">{children}</div>
        </>
      ) : (
        <>
          <header className="modal__header">
            <div className="modal__titles">
              <div className="modal__title-row">
                {/* docs/Modal.md §2: showIcon default true en S y M reales
                    de Figma; ausente en L/XL. Se puede forzar por prop. */}
                {(showIcon ?? ICONO_POR_DEFECTO.includes(size)) && (
                  <span className="modal__title-icon" aria-hidden="true">
                    <ErrorIcon />
                  </span>
                )}
                <h3 className="modal__title">{title}</h3>
              </div>
              {subtitle && <span className="modal__subtitle">{subtitle}</span>}
            </div>
            <div className="modal__top-icons">
              {/* §6 y §9.3: el TopIconSet de L y XL no tiene propósito
                  especificado. Se acepta por prop en vez de inventarlo. */}
              {topIcons}
              <ActionIcon size={20} icon={<CloseIcon />} label="Cerrar" onClick={cerrar} />
            </div>
          </header>
          <div className="modal__body scrollbar">{children}</div>
        </>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="modal__footer">
          {secondaryAction && (
            <AccionPrimaria {...propsSecundaria} disabled={secondaryDisabled} onClick={onSecondary}>
              {secondaryAction}
            </AccionPrimaria>
          )}
          {primaryAction && (
            <AccionPrimaria {...propsPrimaria} disabled={primaryDisabled} onClick={onPrimary}>
              {primaryAction}
            </AccionPrimaria>
          )}
        </div>
      )}
    </div>
  )

  if (!floating) return panel

  return (
    <>
      {backdrop && (
        <Backdrop opacity={50} onClose={cerrar} className={saliendo ? 'backdrop--saliendo' : ''} />
      )}
      {panel}
    </>
  )
}
