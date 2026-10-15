/**
 * ActionIcon — AUREAL 3.0
 * Spec: componentes/action-icon-especificacion.md
 * Nodes: 24px → 10487:8677 · 20px → 10491:222 · 16px → 10491:242
 *
 * Wrapper interactivo de un ícono suelto, usado como acción dentro de
 * otros componentes (headers, cards, filas de tabla).
 *
 * El kit tiene los 3 tamaños como componentes separados; la nota §7.1
 * pide unificarlos con una prop `size`, que es lo que se hace acá.
 *
 * Desviación (§5): el kit implementa `active` como `div` no interactivo
 * mientras `hover` sí es `button`. Es contradictorio — active ocurre
 * durante la interacción — así que acá siempre es `<button>`, como
 * recomienda el propio spec.
 *
 * ⚠️ Los íconos deben venir del set Material Symbols (§7.2). Los de este
 * proyecto son placeholders con la geometría correcta.
 */
export default function ActionIcon({
  type = 'base',
  size = 24,
  icon,
  label,
  className = '',
  ...rest
}) {
  return (
    <button
      type="button"
      className={['action-icon', `action-icon--${type}`, `action-icon--${size}`, className]
        .filter(Boolean)
        .join(' ')}
      aria-label={label}
      {...rest}
    >
      {icon}
    </button>
  )
}
