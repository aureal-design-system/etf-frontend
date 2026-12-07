import CircularButton from './CircularButton'

/**
 * FloatingButton — AUREAL 3.0
 * Spec: componentes/floating-button-especificacion.md (Figma 11348:827)
 *
 * Es el Circular Button tertiary/default con una sombra de elevación
 * oscura en vez del glow claro. Se compone sobre CircularButton en vez de
 * duplicar padding, radio y lógica de ícono (nota §6.1 del spec).
 *
 * Solo M y L: no existe tamaño small documentado. El archivo fuente
 * tampoco define hover/active/disabled — se heredan los de Circular
 * Button tertiary, que es lo que recomienda §1.
 *
 * El posicionamiento (fixed / absolute) es responsabilidad del layout,
 * no del componente (§6.2).
 */
export default function FloatingButton({ size = 'M', icon, label, className = '', ...rest }) {
  if (import.meta.env.DEV && !['M', 'L'].includes(size)) {
    console.warn(
      `[AUREAL/FloatingButton] size="${size}" no existe. Solo M y L están ` +
        `documentados (spec §3); small es exclusivo de Circular Button.`
    )
  }

  return (
    <CircularButton
      type="tertiary"
      size={size === 'L' ? 'large' : 'medium'}
      icon={icon}
      label={label}
      className={['floating-btn', className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
}
