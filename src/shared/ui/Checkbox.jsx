import { useCallback } from 'react'
import { CheckIcon, DashIcon } from './icons'

/**
 * Checkbox — AUREAL 3.0
 * Spec: componentes/checkbox-especificacion.md (Figma 909:912)
 *
 * Esta es la especificación definitiva: reemplaza la versión parcial
 * (solo color teal) de dropdown-listbox-especificacion.md §6.
 *
 * Se apoya en el <input type="checkbox"> nativo (§8.3): teclado, foco y
 * semántica salen gratis y no hay que reimplementarlos.
 *
 * Los 5 estados del spec se resuelven con las props nativas en vez de
 * una prop `state`: `default` y `hover` son el reposo, `active` es
 * `checked`, `disabled` es `checked + disabled` y `uncheck` es
 * `disabled` sin marcar.
 *
 * §8.4: `color="error"` es para validación de formulario (ej. un
 * checkbox obligatorio sin marcar), no una alternativa estética a teal.
 *
 * `indeterminate` — agregado para el «seleccionar todas» de la tabla: con
 * parte de las filas marcadas, el checkbox del encabezado no está ni
 * marcado ni vacío. Es una propiedad del input nativo, no un atributo
 * HTML, así que se pone por ref; el navegador la anuncia como «mixto» sin
 * necesidad de `aria-checked`. La caja muestra un guion en vez del tilde.
 */
export default function Checkbox({
  label,
  color = 'teal',
  indeterminate = false,
  className = '',
  ...rest
}) {
  const ref = useCallback(
    (el) => {
      if (el) el.indeterminate = indeterminate
    },
    [indeterminate],
  )

  return (
    <label
      className={['checkbox', color === 'error' && 'checkbox--error', className]
        .filter(Boolean)
        .join(' ')}
    >
      <input type="checkbox" className="checkbox__input" ref={ref} {...rest} />
      <span className="checkbox__box" aria-hidden="true">
        {indeterminate ? <DashIcon /> : <CheckIcon />}
      </span>
      {label && <span className="checkbox__label">{label}</span>}
    </label>
  )
}
