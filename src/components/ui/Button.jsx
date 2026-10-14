import Spinner from './Spinner'
/**
 * Button — AUREAL 3.0
 * Spec: componentes/button-especificacion.md (Figma node 738:234726)
 *
 * Matriz documentada (spec §4):
 *   primary | secondary | tertiary  → small, medium, large
 *   error | success | informative | warning (feedback) → solo small, sin íconos
 *
 * Desviación deliberada del spec §9.3: el archivo fuente marca los estados
 * `default` y `disabled` como no interactivos (`div` en Figma). Eso es un
 * artefacto del kit — un botón en estado default tiene que ser interactivo —
 * así que acá siempre se renderiza `<button>` y `disabled` usa el atributo
 * nativo, que ya bloquea el click y sale del orden de tabulación.
 */

const FEEDBACK_TYPES = ['error', 'success', 'informative', 'warning']

export default function Button({
  type = 'primary',
  size = 'medium',
  leadingIcon = null,
  trailingIcon = null,
  as: Tag = 'button',
  /* Estado de carga: spinner en lugar del contenido, botón deshabilitado
     y `aria-busy`. El tamaño NO cambia — el label sigue en el DOM,
     invisible, reservando su ancho. */
  loading = false,
  className = '',
  children,
  ...rest
}) {
  const isFeedback = FEEDBACK_TYPES.includes(type)

  if (import.meta.env.DEV) {
    if (isFeedback && size !== 'small') {
      console.warn(
        `[AUREAL/Button] type="${type}" solo está documentado en size="small" (spec §3.4). ` +
          `Definir el tamaño "${size}" en Figma antes de usarlo.`
      )
    }
    if (isFeedback && (leadingIcon || trailingIcon)) {
      console.warn(`[AUREAL/Button] las variantes de feedback no soportan íconos (spec §3.4).`)
    }
    if (trailingIcon && type !== 'tertiary') {
      console.warn(`[AUREAL/Button] trailingIcon solo está documentado en type="tertiary" (spec §1).`)
    }
  }

  const classes = ['btn', `btn--${type}`, `btn--${size}`, loading && 'btn--loading', className]
    .filter(Boolean)
    .join(' ')

  return (
    <Tag
      className={classes}
      {...(Tag === 'button' ? { type: rest.type ?? 'button' } : null)}
      {...(loading ? { disabled: true, 'aria-busy': true } : null)}
      {...rest}
    >
      {loading && (
        <span className="btn__spinner">
          <Spinner size="S" label="Cargando" />
        </span>
      )}
      {leadingIcon && <span className="btn__icon">{leadingIcon}</span>}
      {/* El label se queda en el DOM aunque no se vea: es lo que mantiene
          el ancho del botón mientras carga. */}
      <span className="btn__label">{children}</span>
      {trailingIcon && <span className="btn__icon">{trailingIcon}</span>}
    </Tag>
  )
}
