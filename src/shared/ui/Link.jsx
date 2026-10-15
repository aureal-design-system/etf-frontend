/**
 * Link — AUREAL 3.0
 * Spec: componentes/link-especificacion.md (Figma 4942:16205)
 *
 * Texto + ícono puros, sin background ni borde. 64 variantes:
 * 2 types × 4 sizes × 4 states × underline on/off — sin restricciones
 * de combinación, a diferencia de Button o Alert.
 *
 * Desviaciones deliberadas:
 * - §9.3: el archivo fuente implementa el hover de `base` como `div` sin
 *   cursor pointer y el de `accent` como `button`. Acá los dos son
 *   interactivos, que es lo que el propio spec recomienda unificar.
 * - §9.2: en accent/medium/large el kit aplica `icon/active` al texto.
 *   Se usa `typography/active` (mismo color, nombre semánticamente
 *   correcto), como pide la nota.
 */
export default function Link({
  type = 'accent',
  size = 'medium',
  underline = false,
  disabled = false,
  leadingIcon = null,
  trailingIcon = null,
  showText = true,
  as: Tag = 'a',
  className = '',
  children,
  ...rest
}) {
  const classes = [
    'link',
    `link--${type}`,
    `link--${size}`,
    underline && 'link--underline',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag
      className={classes}
      aria-disabled={disabled || undefined}
      {...(Tag === 'a' && disabled ? { role: 'link', tabIndex: -1 } : null)}
      {...(Tag === 'button' ? { type: 'button', disabled } : null)}
      {...rest}
    >
      {leadingIcon && <span className="link__icon">{leadingIcon}</span>}
      {/* §7: showText permite dejar el Link como ícono puro. */}
      {showText && children}
      {trailingIcon && <span className="link__icon">{trailingIcon}</span>}
    </Tag>
  )
}
