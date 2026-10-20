import { useCallback, useRef, useState } from 'react'
import Badge from './Badge'
import Listbox from './Listbox'
import useDismiss from './useDismiss'

/**
 * CircularButton — AUREAL 3.0
 * Spec: componentes/circular-button-especificacion.md (Figma 5372:6994)
 *
 * Botón exclusivamente de ícono: sin texto, sin label, un solo hijo.
 * 24 variantes (2 types × 3 sizes × 4 states), todas documentadas.
 *
 * Spec §7.3: el dropdown solo está documentado en estado `active`. Acá se
 * expone como `options`, que abre el panel al hacer click — el estado
 * "active con panel abierto" del kit. No se habilita en disabled.
 *
 * Spec §4: la variante tertiary/small del kit desplaza el panel 2px a la
 * izquierda (right: -2px). El propio spec sugiere unificar a right: 0,
 * así que no se replica.
 *
 * `badge`: un contador sobre la esquina superior derecha (Badge
 * number/s; 0 o vacío no se muestra, más de 99 pasa a «99+»). Lo usa la
 * fila de filtros de la Table para decir cuántos hay aplicados. Es
 * decorativo: el número también tiene que estar en `label`, que es lo
 * que lee el lector de pantalla. No cambia el `type` del botón.
 */
export default function CircularButton({
  type = 'primary',
  size = 'medium',
  icon,
  label,
  options = null,
  onSelect,
  badge = null,
  className = '',
  ...rest
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useDismiss(ref, open, useCallback(() => setOpen(false), []))

  const button = (
    <button
      type="button"
      className={['circular-btn', `circular-btn--${type}`, `circular-btn--${size}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-label={label}
      {...rest}
      {...(options ? { 'aria-expanded': open, 'aria-haspopup': 'listbox' } : null)}
      onClick={options ? () => setOpen((o) => !o) : rest.onClick}
    >
      <span className="circular-btn__icon">{icon}</span>
      {badge !== null && badge !== undefined && (
        <Badge type="number" size="s" className="circular-btn__badge" aria-hidden="true">
          {badge}
        </Badge>
      )}
    </button>
  )

  if (!options) return button

  return (
    <div className="listbox-anchor" ref={ref}>
      {button}
      {open && !rest.disabled && (
        <Listbox
          options={options}
          width="compact"
          offset={`circular-${size}`}
          onSelect={(o) => {
            onSelect?.(o)
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
