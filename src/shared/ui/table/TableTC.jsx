import TextoRecortado from '../TextoRecortado'

/**
 * TableTC — la celda de datos. Figma: `TableTR` 5830:26145 (el nombre
 * de Figma dice «TR» pero es una celda, no una fila: spec §7.4).
 *
 * 52px de alto, padding 10, Lato 14 regular, borde inferior
 * `table/stroke/TR` — más suave que el del encabezado, a propósito.
 *
 * El tipo de la columna decide cómo se presenta el dato (guía §5.9):
 *
 *   text     a la izquierda; envuelve, salvo que la columna pida `truncate`
 *   number   a la derecha y con cifras tabulares, para que los miles
 *            queden a plomo al bajar por la columna
 *   date     a la izquierda y en una sola línea: «18/08/26» partido en
 *            dos renglones no se lee
 *   status   el componente que devuelva `cell` (un Badge, un Tag)
 *   actions  los íconos de la fila; ver RowActions
 *
 * `truncate` corta a una línea con «…» y muestra el valor entero en un
 * tooltip, que SÓLO aparece si el texto está efectivamente cortado. Es
 * para las columnas largas que diseño prefiere en un renglón (en la
 * tabla de Rescates, «Denominación» y «ACDI Emisor»): el resto envuelve.
 *
 * ANCHO. La grilla es `max-content`: ninguna columna se comprime. Para
 * que una columna de texto largo no se estire sin fin, el contenido va
 * en un envoltorio con tope (`maxWidth`, 20rem por defecto en `text`).
 * El tope va adentro y no en el `<td>` porque a un `<td>` el navegador
 * le ignora el `max-width`.
 */
const TOPE_TEXTO = '20rem' /* 320px */
export default function TableTC({ columna, fila, className = '', children, ...rest }) {
  const contenido = children ?? (columna.cell ? columna.cell(fila) : columna.accessor(fila))
  const esTexto = typeof contenido === 'string' || typeof contenido === 'number'
  const recortar = columna.truncate && esTexto
  const tope = columna.maxWidth ?? (recortar || (columna.type === 'text' && esTexto) ? TOPE_TEXTO : undefined)

  return (
    <td
      className={[
        'table__cell',
        `table__cell--${columna.align}`,
        columna.numeric && 'table__cell--num',
        (columna.type === 'date' || columna.type === 'number' || columna.nowrap) && 'table__cell--nowrap',
        recortar && 'table__cell--truncate',
        columna.cellClassName,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ width: columna.width, minWidth: columna.minWidth }}
      {...rest}
    >
      {tope ? (
        <div className="table__cell-contenido" style={{ maxWidth: tope }}>
          {recortar ? <TextoRecortado>{String(contenido)}</TextoRecortado> : contenido}
        </div>
      ) : (
        contenido
      )}
    </td>
  )
}
