/**
 * TextSwitch — AUREAL 3.0
 * Spec: componentes/text-switch-especificacion.md · docs/Text Switch.md
 * Figma: `Text Switch`, nodo 13820:18568 (6 symbols de 96×38)
 *
 * Selector de dos opciones con etiqueta: una píldora envuelve la opción
 * activa y la otra queda como texto plano.
 *
 * El component set cruza `State` (default/hover/disabled) × `Active
 * option` (first/last) = 6 symbols. En código eso son dos props:
 * `value` (cuál de las dos opciones está activa) y `disabled`; el hover
 * es el `:hover` de CSS.
 *
 * A diferencia de `Switch`, acá NO hay estado `active` de interacción —
 * la opción seleccionada se controla solo con `Active option`.
 *
 * `disabledOptions` (opcional) deshabilita opciones sueltas sin apagar el
 * control entero: la opción queda en el gris de `textSwitch/typography/
 * disabled` y no se puede elegir. Lo pide «Nueva orden» del proyecto ETF
 * (un tipo de orden ya cargado ese día no se puede volver a elegir). Sin
 * la prop, el componente se comporta igual que siempre.
 *
 * Se renderiza como `role="radiogroup"` con dos `role="radio"`: son dos
 * opciones mutuamente excluyentes con etiqueta visible, que es
 * exactamente el patrón de un grupo de radio. Decisión de
 * implementación — Figma no modela accesibilidad.
 */
export default function TextSwitch({
  options = [],
  value,
  onChange,
  disabled = false,
  disabledOptions = [],
  label,
  className = '',
  ...rest
}) {
  const [primera, segunda] = options
  // Sin `value` controlado, la activa es la primera — igual que el
  // symbol `Active option=first`, que es el default del component set.
  const activa = value ?? primera

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={['text-switch', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {[primera, segunda].filter(Boolean).map((opcion) => {
        const esActiva = opcion === activa
        return (
          <button
            key={opcion}
            type="button"
            role="radio"
            aria-checked={esActiva}
            disabled={disabled || disabledOptions.includes(opcion)}
            className={[
              'text-switch__option',
              esActiva && 'text-switch__option--active',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onChange?.(opcion)}
          >
            {opcion}
          </button>
        )
      })}
    </div>
  )
}
