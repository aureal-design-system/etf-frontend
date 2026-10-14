import { useCallback } from 'react'

/** Lo que adentro de una fila ya es un control: tocarlo no es tocar la fila. */
const INTERACTIVOS = 'button, a, input, select, textarea, label, [role="button"], [role="switch"]'

/**
 * TableRow — una fila de datos. Figma: `Table Rows` 16805:5117 y
 * `_Table Collapsible Row` 16808:6673.
 *
 * Los estados son de la FILA, nunca del contenedor (guía §13):
 *
 *   hover ........... glow moderado, sólo en tablas interactivas
 *   selected ........ cambia el fondo y el texto (`table/background/active`
 *                     y `table/typography/active`); el checkbox, marcado
 *   hover+selected .. mantiene la selección y SUMA el glow
 *   highlight ....... resaltado temporal de un registro recién agregado
 *
 * Prioridad cuando se combinan: highlight > selected > hover > default.
 *
 * ── FILA COLAPSABLE ─────────────────────────────────────────────────
 *
 * Con `detalle`, la fila trae debajo una segunda fila de una sola celda
 * a todo el ancho (`colSpan`). Expandir no cambia el ancho de las
 * columnas: el contenido del detalle no participa del cálculo de
 * anchos (`contain: inline-size` en el CSS) — si lo hiciera, un párrafo
 * largo en el detalle ensancharía la primera columna de toda la tabla.
 *
 * La fila de detalle está SIEMPRE montada, para que pueda animar la
 * apertura y el cierre (`grid-template-rows` de 0fr a 1fr, el mismo
 * recurso del Accordion). Cerrada lleva `inert`: no se enfoca nada de
 * adentro y no existe para un lector de pantalla.
 *
 * ── FILA CLICKEABLE ─────────────────────────────────────────────────
 *
 * Con `onClick` la fila entera responde, con cursor de mano y desde el
 * teclado (Tab + Enter). Un click sobre un control de adentro —el
 * checkbox, una acción— no cuenta como click en la fila.
 */
export default function TableRow({
  selected = false,
  expanded = false,
  highlighted = false,
  interactive = false,
  onClick,
  detalle,
  detalleId,
  columnas = 1,
  className = '',
  children,
  ...rest
}) {
  const clickeable = typeof onClick === 'function'

  const recibirDetalle = useCallback(
    (el) => {
      if (el) el.inert = !expanded
    },
    [expanded],
  )

  const alTocar = (e) => {
    if (!clickeable) return
    if (e.target !== e.currentTarget && e.target.closest(INTERACTIVOS)) return
    onClick(e)
  }

  const alTeclear = (e) => {
    if (!clickeable || e.target !== e.currentTarget) return
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onClick(e)
    }
  }

  return (
    <>
      <tr
        className={[
          'table__row',
          interactive && 'table__row--interactiva',
          clickeable && 'table__row--clickeable',
          highlighted && 'table__row--resaltada',
          expanded && 'table__row--expandida',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        aria-selected={interactive ? selected : undefined}
        tabIndex={clickeable ? 0 : undefined}
        onClick={clickeable ? alTocar : undefined}
        onKeyDown={clickeable ? alTeclear : undefined}
        {...rest}
      >
        {children}
      </tr>

      {detalle !== undefined && (
        <tr
          id={detalleId}
          ref={recibirDetalle}
          className={['table__detail', expanded && 'table__detail--abierto'].filter(Boolean).join(' ')}
        >
          <td className="table__detail-cell" colSpan={columnas}>
            <div className="table__detail-wrap">
              <div className="table__detail-inner">{detalle}</div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
