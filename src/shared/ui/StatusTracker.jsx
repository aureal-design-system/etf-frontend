import Tag from './Tag'

/**
 * Status Tracker — AUREAL 3.0 (propuesta · Experimental v0.1)
 * Spec: componentes/status-tracker-especificacion.md
 * Figma: `Status tracker`, nodo 22150:730 · primitiva `Status tracker /
 * Etapa`, nodo 22150:729 (UI KIT - Desktop M, `ERctFM7NerRqafhMAGTNiu`).
 *
 * Lista de SOLO LECTURA con las etapas de un proceso que avanza el
 * sistema. No es un stepper: nadie hace click en una etapa, y por eso
 * —dice la descripción de la primitiva— no usa el color de acento.
 *
 * Cada etapa comunica su estado dos veces: con el indicador (punto) y
 * con el texto del Tag. El indicador es decorativo (`aria-hidden`); lo
 * que se lee es el Tag. La etapa `en-curso` además lleva
 * `aria-current="step"`.
 *
 * Geometría de la primitiva (22150:729):
 *
 *   Etapa  flex · gap 16
 *   ├── Indicador  columna · gap 6 · se estira al alto de la etapa
 *   │   ├── Punto     24×24
 *   │   └── Conector  2px de ancho · crece · mínimo 24 (no va en la última)
 *   └── Contenido  columna · gap 6 · padding-bottom 20
 *       ├── Etapa  montserrat/16px/semibold
 *       └── Meta   Tag + detalle (lato/14px/regular, secondary) · wrap 4 / 8
 */

/** Los cuatro `estado` de la primitiva → texto y color del Tag. */
export const STATUS_TRACKER_STATES = {
  completado: { label: 'Completado', tag: 'green' },
  'en-curso': { label: 'En curso', tag: 'blue' },
  pendiente: { label: 'Pendiente', tag: 'gray' },
  error: { label: 'Con error', tag: 'red' },
}

export function StatusTrackerStep({
  status = 'pendiente',
  title,
  detail,
  /** Reemplaza el texto del Tag; el color lo sigue poniendo `status`. */
  statusLabel,
  /** El conector hacia la etapa siguiente. StatusTracker lo apaga en la última. */
  connector = true,
  className = '',
  ...rest
}) {
  const estado = STATUS_TRACKER_STATES[status] ?? STATUS_TRACKER_STATES.pendiente

  if (import.meta.env.DEV && !STATUS_TRACKER_STATES[status]) {
    console.warn(
      `[AUREAL/StatusTracker] status="${status}" no existe en el kit. ` +
        `Valores: ${Object.keys(STATUS_TRACKER_STATES).join(', ')}.`
    )
  }

  return (
    <li
      className={['status-tracker__step', `status-tracker__step--${status}`, className]
        .filter(Boolean)
        .join(' ')}
      {...(status === 'en-curso' ? { 'aria-current': 'step' } : null)}
      {...rest}
    >
      <span className="status-tracker__indicator" aria-hidden="true">
        <span className="status-tracker__dot" />
        {connector && <span className="status-tracker__connector" />}
      </span>
      <div className="status-tracker__content">
        <p className="status-tracker__title">{title}</p>
        <div className="status-tracker__meta">
          <Tag color={estado.tag} showIcon={false}>
            {statusLabel ?? estado.label}
          </Tag>
          {detail && <span className="status-tracker__detail">{detail}</span>}
        </div>
      </div>
    </li>
  )
}

export default function StatusTracker({
  /** `{ status, title, detail?, statusLabel? }[]`, en el orden del proceso. */
  steps = [],
  /**
   * `vertical` (detalles y paneles) u `horizontal` (resúmenes a todo el
   * ancho: las etapas se reparten el ancho en partes iguales, mínimo 160
   * px cada una). Figma: `Status tracker` 2572:436, Orientación.
   */
  orientation = 'vertical',
  className = '',
  children,
  ...rest
}) {
  return (
    <ol
      className={['status-tracker', orientation === 'horizontal' && 'status-tracker--horizontal', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {children ??
        steps.map(({ key, ...step }, i) => (
          <StatusTrackerStep key={key ?? i} connector={i < steps.length - 1} {...step} />
        ))}
    </ol>
  )
}
