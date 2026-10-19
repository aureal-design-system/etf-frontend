import TooltipTrigger from './TooltipTrigger'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DoubleChevronLeftIcon,
  DoubleChevronRightIcon,
  MoreHorizIcon,
} from './icons'

/**
 * Pagination — AUREAL 3.0
 * Spec: componentes/table-system-especificacion.md §9 · docs/Table.md §6
 * Figma: `Pagination` 3267:35275, envuelto por `TablePagination` 3633:23012
 *
 * Es una molécula propia, no una parte privada de la tabla: en Figma
 * `TablePagination` la *contiene*, y su descripción dice que se usa "en
 * tablas con grandes volúmenes de elementos" — o sea que la tabla es el
 * consumidor principal, no el dueño. Por eso vive suelta y se exporta:
 * una grilla de cards o un listado paginado la usan igual.
 *
 * Las props salen tal cual del symbol, leídas de la composición de
 * referencia 20177:50740, donde la instancia viene configurada como
 * `type="extended" fastForward range="5" groupPages={false}`:
 *
 *   type ......... `extended` numera las páginas; `simple` sólo deja
 *                  anterior/siguiente con el contador "Página X de Y".
 *   fastForward .. agrega los saltos a primera y última (« »).
 *   range ........ cuántos números entran en la ventana antes de cortar.
 *   groupPages ... muestra el renglón "X - Y de Z" (el `GroupPages` del
 *                  spec §9.1). Necesita `rangeStart`/`rangeEnd`/`total`.
 *
 * Anatomía de Figma (`TablePagination` 3633:23012, leída en vivo
 * 2026-10-19): tres grupos separados 16px —`LeadingIcons` (« ‹),
 * `Pages` y `TrailingIcons` (› »)— y, adentro de `Pages`, los números de
 * 24×24 PEGADOS, sin gap, con el corte como ícono de 20px (no un «…» de
 * texto). La página actual lleva `pagination/background` (blue-600) y
 * `pagination/typography/active` (blue-300), en regular; el hover es el
 * Glow level 2 con `pagination/typography/hover`, sin fondo. Los números
 * no tienen borde.
 */

/**
 * Números de página visibles: siempre la primera y la última, una
 * ventana de `range` alrededor de la actual, y el corte donde se saltea.
 * Devuelve números y el string '…' para los cortes.
 *
 * `range` es el total de números que se quieren ver, así que las
 * vecinas a cada lado son la mitad del resto una vez descontadas la
 * actual, la primera y la última.
 */
export function paginasVisibles(actual, total, range = 5) {
  const ventana = Math.max(1, range)
  if (total <= ventana + 2) return Array.from({ length: total }, (_, i) => i + 1)

  const vecinas = Math.max(1, Math.floor((ventana - 1) / 2))
  const paginas = new Set([1, total, actual])
  for (let i = 1; i <= vecinas; i += 1) {
    if (actual - i > 1) paginas.add(actual - i)
    if (actual + i < total) paginas.add(actual + i)
  }

  const ordenadas = [...paginas].sort((a, b) => a - b)
  const conCortes = []
  ordenadas.forEach((p, i) => {
    if (i > 0 && p - ordenadas[i - 1] > 1) conCortes.push('…')
    conCortes.push(p)
  })
  return conCortes
}

export default function Pagination({
  page = 1,
  totalPages = 1,
  onChange,
  type = 'extended',
  fastForward = true,
  range = 5,
  groupPages = false,
  rangeStart,
  rangeEnd,
  total,
  label = 'Paginación',
  className = '',
  ...rest
}) {
  const paginas = Math.max(1, totalPages)
  const actual = Math.min(Math.max(page, 1), paginas)
  const ir = (p) => onChange?.(Math.min(Math.max(p, 1), paginas))

  const control = (texto, icono, destino, deshabilitado) => (
    <TooltipTrigger label={texto}>
      <button
        type="button"
        className="pagination__control"
        aria-label={texto}
        disabled={deshabilitado}
        onClick={() => ir(destino)}
      >
        {icono}
      </button>
    </TooltipTrigger>
  )

  return (
    <nav
      className={['pagination', `pagination--${type}`, className].filter(Boolean).join(' ')}
      aria-label={label}
      {...rest}
    >
      <div className="pagination__controls">
        {fastForward && control('Primera página', <DoubleChevronLeftIcon />, 1, actual === 1)}
        {control('Página anterior', <ChevronLeftIcon />, actual - 1, actual === 1)}

        {type === 'extended' ? (
          <span className="pagination__pages">
          {paginasVisibles(actual, paginas, range).map((p, i) =>
            p === '…' ? (
              <span key={`corte-${i}`} className="pagination__gap" aria-hidden="true">
                <MoreHorizIcon />
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={['pagination__page', p === actual && 'pagination__page--active']
                  .filter(Boolean)
                  .join(' ')}
                aria-label={`Página ${p}`}
                /* `aria-current="page"` es lo que distingue la página
                   activa para un lector de pantalla: el fondo es
                   decorativo y no se anuncia. */
                aria-current={p === actual ? 'page' : undefined}
                onClick={() => ir(p)}
              >
                {p}
              </button>
            ),
          )}
          </span>
        ) : (
          <span className="pagination__counter">
            Página {actual} de {paginas}
          </span>
        )}

        {control('Página siguiente', <ChevronRightIcon />, actual + 1, actual === paginas)}
        {fastForward &&
          control('Última página', <DoubleChevronRightIcon />, paginas, actual === paginas)}
      </div>

      {/* GroupPages (spec §9.1): el rango visible sobre el total.
          `aria-live` para que el cambio de página se anuncie sin tener
          que mover el foco a ningún lado. */}
      {groupPages && (
        <p className="pagination__range" aria-live="polite">
          {total === 0 ? '0 resultados' : `${rangeStart} - ${rangeEnd} de ${total}`}
        </p>
      )}
    </nav>
  )
}
