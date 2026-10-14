/**
 * Tag — AUREAL 3.0
 * Spec: componentes/tag-especificacion.md (Figma 737:233886)
 *
 * Píldora informativa, sin acciones asociadas. 13 colores × 2 types.
 * El texto es siempre oscuro (blue-900) sin importar el fondo: el spec
 * §7.1 pide explícitamente no "arreglar" el contraste por variante.
 */
export const TAG_COLORS = [
  'teal',
  'blue',
  'light-blue',
  'green',
  'yellow',
  'lime',
  'orange',
  'orange-dark',
  'brown',
  'red',
  'pink',
  'purple',
  'gray',
]

export default function Tag({
  type = 'basic',
  color = 'teal',
  icon = null,
  showIcon = true,
  className = '',
  children,
  ...rest
}) {
  const onlyIcon = type === 'onlyIcon'

  const classes = [
    'tag',
    onlyIcon ? 'tag--only-icon' : 'tag--basic',
    `tag--${color}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span className={classes} {...rest}>
      {/* §7.2: en onlyIcon el ícono siempre se muestra y el texto se ignora. */}
      {(onlyIcon || (showIcon && icon)) && icon && <span className="tag__icon">{icon}</span>}
      {!onlyIcon && <span className="tag__label">{children}</span>}
    </span>
  )
}
