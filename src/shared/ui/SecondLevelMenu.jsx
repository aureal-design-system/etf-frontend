/**
 * _2nd Level Menu — AUREAL 3.0
 * Spec: componentes/2nd-level-menu-especificacion.md · docs/_2nd Level Menu.md
 * Figma: `_2nd Level Menu` (nodo 12080:2858) — nombre exacto confirmado en vivo.
 *
 * Submenú de segundo nivel: filas de ícono más texto, de 238×36px, con
 * gap de 8px entre filas. Se despliega desde un ítem del menú principal
 * del Header.
 *
 * Verificado en vivo (_2nd Items Mobile, nodo 12080:2614): el padding es
 * asimétrico (24px a la izquierda, 8px arriba/abajo/derecha, no 8px
 * parejo) y el radio de 12px va solo en las esquinas izquierdas — las
 * derechas quedan cuadradas. Ambos, corregidos. También se agregó
 * overflow-hidden + text-ellipsis al texto (SectionTitle en Figma es
 * flex-1 con esas dos propiedades), ausente hasta esta pasada.
 *
 * ⚠️ §5.1: los tokens usan el prefijo `sidebar/`, no `header/`, lo que
 * sugiere que el componente pertenece al sistema de menú lateral. Hay que
 * confirmar con diseño en qué contextos se reutiliza.
 *
 * ⚠️ §5.2: solo está documentado el estado `default` — ningún symbol de
 * Figma expone hover/active/disabled para este componente (solo varía
 * `Number of items`, 1 a 8). El hover mínimo del CSS es una decisión de
 * implementación, no un dato verificado.
 */
export default function SecondLevelMenu({ items = [], onSelect, className = '', ...rest }) {
  return (
    <nav
      className={['second-level-menu', className].filter(Boolean).join(' ')}
      aria-label="Submenú"
      {...rest}
    >
      {items.map((item) => (
        <button
          type="button"
          key={item.label}
          className="second-level-menu__item"
          onClick={() => onSelect?.(item)}
        >
          {item.icon && (
            <span className="second-level-menu__icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="second-level-menu__item-label">{item.label}</span>
        </button>
      ))}
    </nav>
  )
}
