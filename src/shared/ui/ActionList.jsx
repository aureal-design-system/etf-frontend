import Button from './Button'
import Skeleton from './Skeleton'
import Tag from './Tag'

/**
 * Action List — AUREAL 3.0 (propuesta)
 * Spec: componentes/action-list-especificacion.md
 * Figma: `ActionListItem`, nodo 22261:106654 (UI KIT - Desktop M,
 * `ERctFM7NerRqafhMAGTNiu`) — 4 symbols: `Urgency` Normal | Today |
 * Overdue en `State=Default`, más `Urgency=Normal, State=Loading`.
 *
 * Lista de tareas pendientes. Cada ítem: estado (Tag), ID, vencimiento,
 * título, descripción y UNA acción abajo a la derecha. Según la
 * descripción del componente en Figma, se usa sólo dentro del slot de
 * un Panel: no trae fondo propio.
 *
 * Urgency:
 *   normal   vencimiento en regular con ícono `schedule`
 *   today    vence hoy: el texto pasa a semibold
 *   overdue  vencida: ícono `error` + texto semibold
 *
 * La urgencia se lee en el TEXTO del vencimiento («Vence hoy», «Vencida»),
 * no en el ícono ni en el peso, que son refuerzo visual (`aria-hidden`).
 *
 * Geometría verificada con `get_metadata` sobre 22261:106572:
 *
 *   Ítem  800 × auto · padding 16 vertical · gap 8 · borde inferior 1
 *   ├── Meta        Tag + ID + Vencimiento · gap 12 (ícono 16 + gap 4)
 *   ├── Título      lato/16px/semibold
 *   ├── Descripción lato/14px/regular
 *   └── Acciones    Button tertiary small, alineado a la derecha
 *
 *   Loading: tres Skeleton de 260×14, 420×16 y 640×14, gap 8.
 */

export const ACTION_LIST_URGENCIES = ['normal', 'today', 'overdue']

/* Glifos exactos del kit (`16px/schedule` y `16px/error`, exportados con
   get_design_context). El relleno va en `currentColor` en lugar del
   #FDFDFD del export, para que sigan el color del texto en los dos temas. */
const ScheduleGlyph = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M10.1935 10.8592L10.8592 10.1935L8.47368 7.808V4.84211H7.52632V8.19184L10.1935 10.8592ZM8.00111 14C7.17121 14 6.39116 13.8425 5.66095 13.5276C4.93074 13.2126 4.29558 12.7852 3.75547 12.2453C3.21537 11.7054 2.78774 11.0705 2.47258 10.3406C2.15753 9.61074 2 8.8309 2 8.00111C2 7.17121 2.15747 6.39116 2.47242 5.66095C2.78737 4.93074 3.21479 4.29558 3.75468 3.75547C4.29458 3.21537 4.92947 2.78774 5.65937 2.47258C6.38926 2.15753 7.16911 2 7.99889 2C8.82879 2 9.60884 2.15747 10.3391 2.47242C11.0693 2.78737 11.7044 3.21479 12.2445 3.75468C12.7846 4.29458 13.2123 4.92947 13.5274 5.65937C13.8425 6.38926 14 7.16911 14 7.99889C14 8.82879 13.8425 9.60884 13.5276 10.3391C13.2126 11.0693 12.7852 11.7044 12.2453 12.2445C11.7054 12.7846 11.0705 13.2123 10.3406 13.5274C9.61074 13.8425 8.8309 14 8.00111 14ZM8 13.0526C9.4 13.0526 10.5921 12.5605 11.5763 11.5763C12.5605 10.5921 13.0526 9.4 13.0526 8C13.0526 6.6 12.5605 5.40789 11.5763 4.42368C10.5921 3.43947 9.4 2.94737 8 2.94737C6.6 2.94737 5.40789 3.43947 4.42368 4.42368C3.43947 5.40789 2.94737 6.6 2.94737 8C2.94737 9.4 3.43947 10.5921 4.42368 11.5763C5.40789 12.5605 6.6 13.0526 8 13.0526Z" />
  </svg>
)

const ErrorGlyph = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M8 10.9878C8.14453 10.9878 8.26568 10.9389 8.36347 10.8412C8.46126 10.7434 8.51016 10.6222 8.51016 10.4777C8.51016 10.3332 8.46126 10.212 8.36347 10.1142C8.26568 10.0165 8.14453 9.96768 8 9.96768C7.85547 9.96768 7.73432 10.0165 7.63653 10.1142C7.53874 10.212 7.48984 10.3332 7.48984 10.4777C7.48984 10.6222 7.53874 10.7434 7.63653 10.8412C7.73432 10.9389 7.85547 10.9878 8 10.9878ZM7.52632 8.68021H8.47368V4.89074H7.52632V8.68021ZM8.00111 14C7.17121 14 6.39116 13.8425 5.66095 13.5276C4.93074 13.2126 4.29558 12.7852 3.75547 12.2453C3.21537 11.7054 2.78774 11.0705 2.47258 10.3406C2.15753 9.61074 2 8.83089 2 8.00111C2 7.17121 2.15747 6.39116 2.47242 5.66095C2.78737 4.93074 3.21479 4.29558 3.75468 3.75547C4.29458 3.21537 4.92947 2.78774 5.65937 2.47258C6.38926 2.15753 7.16911 2 7.99889 2C8.82879 2 9.60884 2.15747 10.3391 2.47242C11.0693 2.78737 11.7044 3.21479 12.2445 3.75468C12.7846 4.29458 13.2123 4.92947 13.5274 5.65937C13.8425 6.38926 14 7.16911 14 7.99889C14 8.82879 13.8425 9.60884 13.5276 10.3391C13.2126 11.0693 12.7852 11.7044 12.2453 12.2445C11.7054 12.7846 11.0705 13.2123 10.3406 13.5274C9.61074 13.8425 8.83089 14 8.00111 14ZM8 13.0526C9.41053 13.0526 10.6053 12.5632 11.5842 11.5842C12.5632 10.6053 13.0526 9.41053 13.0526 8C13.0526 6.58947 12.5632 5.39474 11.5842 4.41579C10.6053 3.43684 9.41053 2.94737 8 2.94737C6.58947 2.94737 5.39474 3.43684 4.41579 4.41579C3.43684 5.39474 2.94737 6.58947 2.94737 8C2.94737 9.41053 3.43684 10.6053 4.41579 11.5842C5.39474 12.5632 6.58947 13.0526 8 13.0526Z" />
  </svg>
)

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
  /** Otras props para el Button de la acción (`as`, `href`, `disabled`…). */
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

  return (
    <li className={classes} {...rest}>
      <div className="action-list__meta">
        {status && (
          <Tag color={statusColor} showIcon={false}>
            {status}
          </Tag>
        )}
        {id && <span className="action-list__id">{id}</span>}
        {dueDate && (
          <span className={`action-list__due action-list__due--${urgency}`}>
            <span className="action-list__due-icon">
              {urgency === 'overdue' ? <ErrorGlyph /> : <ScheduleGlyph />}
            </span>
            {dueDate}
          </span>
        )}
      </div>

      <p className="action-list__title">{title}</p>
      {description && <p className="action-list__description">{description}</p>}

      {actionLabel && (
        <div className="action-list__actions">
          <Button type="tertiary" size="small" onClick={onAction} {...actionProps}>
            {actionLabel}
          </Button>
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
