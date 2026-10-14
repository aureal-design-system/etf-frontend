/**
 * Radiobutton — AUREAL 3.0
 * Spec: componentes/dropdown-listbox-especificacion.md §7 (versión
 * parcial) — auditado en vivo contra Figma, node 909:1132.
 *
 * Selección exclusiva: los del mismo grupo comparten `name`. Se apoya en
 * el <input type="radio"> nativo, que ya implementa la navegación con
 * flechas dentro del grupo.
 *
 * `color="error"` confirmado en vivo (border e icon rojo-500), aunque
 * Figma solo documenta un estado (`active`/checked) para esa variante —
 * el resto de sus estados se implementan por consistencia con Checkbox,
 * sin evidencia directa. Ver docs/Radiobutton.md.
 */
export default function Radiobutton({ label, color = 'default', className = '', ...rest }) {
  return (
    <label
      className={['radiobutton', color === 'error' && 'radiobutton--error', className]
        .filter(Boolean)
        .join(' ')}
    >
      <input type="radio" className="radiobutton__input" {...rest} />
      <span className="radiobutton__circle" aria-hidden="true" />
      {label && <span className="radiobutton__label">{label}</span>}
    </label>
  )
}
