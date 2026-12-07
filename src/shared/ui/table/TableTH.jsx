import { ArrowDownwardIcon, ArrowUpwardIcon } from '../icons'
import { normalizarColumna } from './datos'
import { normalizarOrden } from './useTableState'

/**
 * TableTH — la celda de encabezado. Figma 5830:26156 · orden 20000:59570.
 *
 * Tres tipos, como los nombra la guía de Tables (§22):
 *
 *   default  el nombre de la columna. Ordena con click y se reorganiza
 *            arrastrándola (o con Alt + flechas, desde el teclado).
 *   select   el «seleccionar todas» de la página, cuando la tabla
 *            permite elegir filas.
 *   add      la configuración de columnas (`type=add`): fija en el
 *            extremo derecho, nunca se mueve ni se oculta.
 *
 * Spec §6: 52px de alto, padding 10px, gap 8px entre texto e ícono,
 * borde inferior `table/stroke/TH`, Lato 16 bold.
 *
 * ── ORDENAMIENTO ────────────────────────────────────────────────────
 *
 * El nodo 20000:59570 trae `Order = none | asc | desc` × `State =
 * default | hover`, y de ahí salen los cuatro estados:
 *
 *     sin ordenar + reposo ......... SIN ícono (la celda va limpia)
 *     sin ordenar + hover/foco ..... `arrow_downward`, accent/hover
 *     ordenada ascendente .......... `arrow_upward`, accent/default, fija
 *     ordenada descendente ......... `arrow_downward`, accent/default, fija
 *
 * La flecha del hover sin orden es `arrow_downward` porque es el ícono
 * que trae ese estado en el nodo (16877:1017): no previsualiza el
 * próximo click, es el glifo de «esta columna ordena».
 *
 * `aria-sort` es lo que anuncia el estado; el ícono es decorativo. Sólo
 * va en las columnas que ordenan: en una que no ordena, `none` la
 * anunciaría como ordenable sin orden aplicado.
 *
 * El ciclo del click (asc → desc → sin orden) lo resuelve el estado de
 * la tabla, no esta celda: acá sólo se avisa qué columna se tocó.
 */
export default function TableTH({
  columna,
  type = 'default',
  orden,
  onOrdenar,
  /** Arrastre del encabezado (mouse o lápiz). Lo maneja la tabla. */
  onArrastreInicio,
  /** Alt + ← / → mueve la columna un lugar. */
  onMoverConTeclado,
  /** Id del texto oculto que explica cómo moverla con el teclado. */
  instruccionesId,
  arrastrada = false,
  sticky = false,
  className = '',
  children,
  ...rest
}) {
  if (type === 'select' || type === 'add') {
    return (
      <th
        scope="col"
        className={[
          'table__th',
          'table__th--control',
          type === 'add' && 'table__th--add',
          sticky && 'table__cell--sticky',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      >
        {children}
      </th>
    )
  }

  // Se usa suelta también, con columnas y orden en el formato del kit
  // (`{ key, header }` y `{ key, dir }`): se normalizan acá.
  const col = columna.accessor ? columna : normalizarColumna(columna)
  const ord = normalizarOrden(orden)
  const ordenable = col.sortable
  const activa = ordenable && ord?.columnId === col.id
  const dir = activa ? ord.direction : null
  const movible = Boolean(col.reorderable && onArrastreInicio)

  const contenido = (
    <>
      <span className="table__th-label">{col.header}</span>
      {ordenable && (
        <span className="table__sort-icon" aria-hidden="true">
          {dir === 'asc' ? <ArrowUpwardIcon /> : <ArrowDownwardIcon />}
        </span>
      )}
    </>
  )

  const alTeclear = (e) => {
    if (!movible || !e.altKey) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      onMoverConTeclado?.(col.id, e.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  return (
    <th
      scope="col"
      data-columna={col.id}
      className={[
        'table__th',
        `table__th--${col.align}`,
        ordenable && 'table__th--sortable',
        activa && 'table__th--sorted',
        movible && 'table__th--movible',
        arrastrada && 'table__th--arrastrada',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{
        width: col.width,
        minWidth: col.minWidth,
        maxWidth: col.maxWidth,
      }}
      aria-sort={
        ordenable ? (activa ? (dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined
      }
      onPointerDown={movible ? (e) => onArrastreInicio(e, col.id) : undefined}
      {...rest}
    >
      {ordenable ? (
        <button
          type="button"
          className="table__sort"
          onClick={() => onOrdenar?.(col.id)}
          onKeyDown={alTeclear}
          /* El nombre dice qué hace, no cómo está: «Ordenar por Fecha»
             es accionable, «Fecha, ascendente» ya lo dice `aria-sort`. */
          aria-label={`Ordenar por ${col.header}`}
          aria-describedby={movible ? instruccionesId : undefined}
          aria-keyshortcuts={movible ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
        >
          {contenido}
        </button>
      ) : (
        <span className="table__sort table__sort--static">{contenido}</span>
      )}
    </th>
  )
}
