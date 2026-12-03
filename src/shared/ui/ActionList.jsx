import Link from './Link'
import Skeleton from './Skeleton'
import Tag from './Tag'

/**
 * Action List — AUREAL 3.0 (propuesta)
 * Spec: componentes/action-list-especificacion.md
 * Figma: «Action List Item» (2673:49120, «ETF — Wireframes en alta»,
 * usado en «AP · H1 · Inicio» 2388:5081). Reemplaza al `ActionListItem`
 * anterior (UI KIT 22261:106654: Tag + ID + vencimiento con ícono y
 * Button tertiary abajo).
 *
 * Lista de tareas pendientes. Se usa dentro del slot de un Panel: no
 * trae fondo propio. Cada ítem, en fila:
 *
 *   Ítem  padding 20 vertical · 16 horizontal · gap 20 · divisor inferior
 *   ├── Info (columna, gap 8)
 *   │   ├── Meta        Tag + metadata («CR-0106 · Vence hoy · 6:00 p.m.»)
 *   │   │               gap 12 · lato/14px/regular · typography/secondary
 *   │   ├── Título      lato/16px/semibold
 *   │   └── Subtítulo   lato/14px/semibold
 *   └── Acciones   Link accent M («Revisar», «Ver detalle»), arriba a la derecha
 *
 *   Loading: tres Skeleton de 260×14, 420×16 y 640×14, gap 8.
 *
 * Urgency (normal | today | overdue): se conserva en la API para ordenar
 * y para quien la lea (`data-urgency`), pero el diseño ya no la marca con
 * ícono ni peso: la urgencia se lee en el texto («Vence hoy», «Venció …»).
 */

export const ACTION_LIST_URGENCIES = ['normal', 'today', 'overdue']

export function ActionListItem({
  /** Texto del Tag de estado («Diferida», «Pendiente de firma»…). */
  status,
  /** Color del Tag — cualquiera de TAG_COLORS. */
  statusColor = 'orange',
  id,
  dueDate,
  urgency = 'normal',
  title,
  description,
  actionLabel,
  onAction,
  /** Otras props para el Link de la acción (`aria-label`, `disabled`…). */
  actionProps,
  loading = false,
  className = '',
  ...rest
}) {
  if (import.meta.env.DEV && !ACTION_LIST_URGENCIES.includes(urgency)) {
    console.warn(
      `[AUREAL/ActionList] urgency="${urgency}" no existe en el kit. ` +
        `Valores: ${ACTION_LIST_URGENCIES.join(', ')}.`
    )
  }

  const classes = ['action-list__item', loading && 'action-list__item--loading', className]
    .filter(Boolean)
    .join(' ')

  if (loading) {
    return (
      <li className={classes} aria-hidden="true" {...rest}>
        <Skeleton variant="block" className="action-list__skeleton action-list__skeleton--meta" />
        <Skeleton variant="block" className="action-list__skeleton action-list__skeleton--title" />
        <Skeleton variant="block" className="action-list__skeleton action-list__skeleton--description" />
      </li>
    )
  }

  const metadata = [id, dueDate].filter(Boolean).join(' · ')

  return (
    <li className={classes} data-urgency={urgency} {...rest}>
      <div className="action-list__info">
        <div className="action-list__meta">
          {status && (
            <Tag color={statusColor} showIcon={false}>
              {status}
            </Tag>
          )}
          {metadata && <span className="action-list__metadata">{metadata}</span>}
        </div>

        <p className="action-list__title">{title}</p>
        {description && <p className="action-list__description">{description}</p>}
      </div>

      {actionLabel && (
        <div className="action-list__actions">
          <Link as="button" type="accent" size="medium" onClick={onAction} {...actionProps}>
            {actionLabel}
          </Link>
        </div>
      )}
    </li>
  )
}

export default function ActionList({
  /** `{ key?, status, statusColor?, id, dueDate, urgency, title, description, actionLabel, onAction }[]` */
  items = [],
  loading = false,
  /** Cantidad de ítems del esqueleto mientras carga. */
  loadingItems = 3,
  className = '',
  children,
  ...rest
}) {
  return (
    <ul
      className={['action-list', className].filter(Boolean).join(' ')}
      {...(loading ? { 'aria-busy': true } : null)}
      {...rest}
    >
      {loading
        ? Array.from({ length: loadingItems }, (_, i) => <ActionListItem key={i} loading />)
        : (children ??
          items.map(({ key, ...item }, i) => <ActionListItem key={key ?? item.id ?? i} {...item} />))}
    </ul>
  )
}
