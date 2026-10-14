import { ChevronDownIcon, ChevronUpIcon } from './icons'

/**
 * Chip — AUREAL 3.0
 * Spec: componentes/chip-especificacion.md §1 (Figma 876:1344)
 *
 * Opción, atributo o filtro en un espacio compacto. A diferencia de un
 * Button, está pensado como elemento discreto que se activa o se elimina.
 *
 * Tres types (§1.1): `text` (texto libre), `count` (solo un número) y
 * `select` (texto + contador entre paréntesis).
 *
 * ⚠️ El kit tiene dos versiones coexistiendo: este Chip sólido y
 * `_ChipPrueba` con borde (ver ChipOutlined). El spec §6.1 pide definir
 * con diseño cuál es la vigente antes de usar las dos en producción.
 */
export default function Chip({
  type = 'text',
  label,
  count,
  number,
  leadingIcon = null,
  trailingIcon = null,
  selected = false,
  as: Tag = 'button',
  className = '',
  ...rest
}) {
  // §1.1: en `select` el contador va entre paréntesis junto al texto.
  const content =
    type === 'count' ? number : type === 'select' ? `${label} (${count})` : label

  // `as="span"` para los usos donde el Chip va dentro de otro control
  // (ej. el valor seleccionado del ComboBox): un button anidado en otro
  // button es HTML inválido.
  const interactive = Tag === 'button'

  return (
    <Tag
      className={['chip', `chip--${type}`, className].filter(Boolean).join(' ')}
      {...(interactive ? { type: 'button', 'aria-pressed': selected } : null)}
      {...rest}
    >
      {leadingIcon && <span className="chip__icon">{leadingIcon}</span>}
      <span className="chip__label">{content}</span>
      {trailingIcon && <span className="chip__icon">{trailingIcon}</span>}
    </Tag>
  )
}

/**
 * ChipOutlined — la variante `_ChipPrueba` del kit (Figma 17275:8475).
 *
 * ⚠️ El nombre interno en Figma es "_ChipPrueba": el spec §2 lo marca
 * como iteración de diseño WIP que todavía no reemplazó al Chip base.
 * Tiene la misma lógica de type, pero con borde en vez de fondo sólido,
 * dos tamaños y un chevron fijo que sugiere un chip desplegable.
 *
 * Está implementado para que la decisión de diseño se pueda tomar
 * viendo las dos versiones, no para usar ambas a la vez.
 */
export function ChipOutlined({
  type = 'text',
  size = 'small',
  label,
  count,
  number,
  open = false,
  selected = false,
  className = '',
  ...rest
}) {
  const content =
    type === 'count' ? number : type === 'select' ? `${label} (${count})` : label

  return (
    <button
      type="button"
      className={['chip-outlined', `chip-outlined--${size}`, className].filter(Boolean).join(' ')}
      aria-pressed={selected}
      {...rest}
    >
      <span className="chip__label">{content}</span>
      {/* §2.1: el ícono final es siempre el chevron, no uno genérico. */}
      <span className="chip__icon" aria-hidden="true">
        {open ? <ChevronUpIcon /> : <ChevronDownIcon />}
      </span>
    </button>
  )
}
