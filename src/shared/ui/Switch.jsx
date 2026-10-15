/**
 * Switch — AUREAL 3.0
 * Spec: componentes/switch-especificacion.md · docs/Switch.md
 * Figma: `Switch`, nodo 926:927 (4 symbols de 44×24)
 *
 * Control de encendido/apagado. Sin sub-componentes: un track con un
 * handle que se desplaza.
 *
 * Las 4 variantes de Figma (`default`, `hover`, `active`, `disabled`)
 * NO son cuatro props: `hover` es el `:hover` de CSS y `active` es el
 * estado ENCENDIDO (handle a la derecha, track teal), no el `:active` de
 * mousedown — el symbol `State=active` mueve el handle con
 * `justify-content: flex-end`, no con un cambio de foco. Ver
 * docs/Switch.md §1. En código eso es `checked` + `disabled`, nada más.
 *
 * El SwitchTrack que Figma pone entre el botón y el handle se aplana
 * sobre el propio botón: mismas medidas, sin fondo ni borde propios. Un
 * nodo menos para el mismo píxel — ver docs/Switch.md §3.
 *
 * Se renderiza como `<button role="switch">` en vez de un
 * `<input type="checkbox">`: `role="switch"` es el rol ARIA correcto
 * para un toggle de dos estados y permite anunciar `aria-checked` sin
 * depender de un label asociado. Decisión de implementación — Figma no
 * modela accesibilidad (§5).
 *
 * ⚠️ El componente mide 44×24px, así que su área táctil queda por debajo
 * de los 44×44 que recomienda WCAG 2.5.5. Es lo que define el archivo
 * fuente y se replica; quien lo use en contextos táctiles debería
 * envolverlo en un área de toque mayor. Hallazgo ya señalado en §5.
 *
 * ⚠️ No confundir con el toggle interno de ProfileMenu: otras medidas
 * (track 28×16, handle 12px) y sin estados hover/disabled. Vivía bajo
 * las mismas clases `.switch` / `.switch__handle` y, como
 * `profile-menu.css` se importa después de `switch.css`, pisaba a este
 * componente y lo renderizaba a 28×16. Ahora está bajo
 * `profile-menu__switch`. Este componente no lo reemplaza — ver
 * docs/Switch.md §7.
 */
export default function Switch({
  checked = false,
  disabled = false,
  onChange,
  label,
  className = '',
  ...rest
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={['switch', className].filter(Boolean).join(' ')}
      onClick={() => onChange?.(!checked)}
      {...rest}
    >
      <span className="switch__handle" aria-hidden="true" />
    </button>
  )
}
