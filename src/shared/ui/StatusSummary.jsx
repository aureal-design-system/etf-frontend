import Badge from './Badge'
import Divider from './Divider'
import Link from './Link'
import Tag from './Tag'

/**
 * Status Summary — AUREAL 3.0 (v2, propuesta)
 * Spec: componentes/status-summary-especificacion.md
 * Figma: `Status Summary · v2 (propuesta)`, nodo 22253:105621
 * (UI KIT - Desktop M, `ERctFM7NerRqafhMAGTNiu`) — 11 symbols
 * (`Size` M | S × `Estado` × 5, con Operativo M duplicado).
 *
 * Muestra el estado de un sistema o proceso y, opcionalmente, su valor
 * clave. El `status` (la variante) define el color del indicador y del
 * Tag; el texto del Tag se puede reemplazar por el estado de negocio
 * (`statusLabel`: «Vigente», «Abierta», «Inválido») manteniendo el
 * color semántico de la variante.
 *
 * Regla de la descripción del componente en Figma: el texto del Tag
 * tiene que ser coherente con el color — verde = ok, amarillo =
 * atención, azul = informativo / en curso, rojo = error, gris = sin
 * datos / no habilitado.
 *
 * El indicador es DECORATIVO (`aria-hidden`): el estado se comunica con
 * el texto del Tag, no con el color del punto.
 *
 * Geometría verificada con `get_metadata` sobre 22253:105455 (M) y
 * 22253:105600 (S):
 *
 *   M  320 × auto · padding 20 · gap 12 · radio 12
 *   ├── Encabezado   indicador 8×8 (pt 6) + gap 8 + títulos (gap 2)
 *   ├── Estado       Tag 24
 *   ├── Valor        montserrat/24px/semibold
 *   ├── Descripción  lato/14px/regular
 *   └── Pie          Divider + gap 8 + [actualización · Link accent M]
 *
 *   S  320 × auto · padding 12 / 20 · gap 8 · centrado vertical
 *   └── indicador 8×8 + título (crece y envuelve) + Tag
 */

/** Las cinco variantes de `Estado` del kit → color del punto y del Tag. */
export const STATUS_SUMMARY_STATES = {
  operativo: { label: 'Operativo', badge: 'success', tag: 'green' },
  degradado: { label: 'Degradado', badge: 'warning', tag: 'yellow' },
  mantenimiento: { label: 'En mantenimiento', badge: 'informative', tag: 'light-blue' },
  'fuera-de-servicio': { label: 'Fuera de servicio', badge: 'error', tag: 'red' },
  'sin-datos': { label: 'Sin datos', badge: 'disabled', tag: 'gray' },
}

export default function StatusSummary({
  status = 'operativo',
  size = 'M',
  /** Reemplaza el texto del Tag; el color lo sigue poniendo `status`. */
  statusLabel,
  title,
  subtitle,
  /** Sólo en M. */
  value,
  description,
  updatedAt,
  actionLabel,
  actionHref,
  onAction,
  /** Etiqueta del título: un `h2`–`h6` según el lugar que ocupe en la página. */
  titleAs: TitleTag = 'h3',
  className = '',
  ...rest
}) {
  const estado = STATUS_SUMMARY_STATES[status] ?? STATUS_SUMMARY_STATES.operativo

  if (import.meta.env.DEV) {
    if (!STATUS_SUMMARY_STATES[status]) {
      console.warn(
        `[AUREAL/StatusSummary] status="${status}" no existe en el kit. ` +
          `Valores: ${Object.keys(STATUS_SUMMARY_STATES).join(', ')}.`
      )
    }
    if (size === 'S' && (subtitle || value || description || updatedAt || actionLabel)) {
      console.warn(
        '[AUREAL/StatusSummary] size="S" sólo tiene indicador, título y Tag: ' +
          'subtítulo, valor, descripción y pie existen sólo en size="M".'
      )
    }
  }

  const indicador = (
    <Badge type="system" size="xs" state={estado.badge} className="status-summary__indicator" />
  )
  const tag = (
    <Tag color={estado.tag} showIcon={false} className="status-summary__tag">
      {statusLabel ?? estado.label}
    </Tag>
  )
  const classes = ['status-summary', `status-summary--${size}`, className].filter(Boolean).join(' ')

  if (size === 'S') {
    return (
      <article className={classes} {...rest}>
        {indicador}
        <TitleTag className="status-summary__title">{title}</TitleTag>
        {tag}
      </article>
    )
  }

  const conAccion = Boolean(actionLabel)
  const conPie = Boolean(updatedAt) || conAccion

  return (
    <article className={classes} {...rest}>
      <header className="status-summary__header">
        <span className="status-summary__indicator-slot">{indicador}</span>
        <div className="status-summary__titles">
          <TitleTag className="status-summary__title">{title}</TitleTag>
          {subtitle && <p className="status-summary__subtitle">{subtitle}</p>}
        </div>
      </header>

      {tag}

      {value && <p className="status-summary__value">{value}</p>}
      {description && <p className="status-summary__description">{description}</p>}

      {conPie && (
        <footer className="status-summary__footer">
          <Divider type="primary" role="presentation" />
          <div className="status-summary__footer-row">
            {updatedAt && <p className="status-summary__updated">{updatedAt}</p>}
            {conAccion && (
              <Link
                type="accent"
                size="medium"
                className="status-summary__action"
                {...(actionHref ? { href: actionHref } : { as: 'button' })}
                onClick={onAction}
              >
                {actionLabel}
              </Link>
            )}
          </div>
        </footer>
      )}
    </article>
  )
}
