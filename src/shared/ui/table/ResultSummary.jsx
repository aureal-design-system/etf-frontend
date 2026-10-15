import Button from '../Button'
import Link from '../Link'

const numero = (n) => Number(n).toLocaleString('es-AR')
const resultados = (n) => `${numero(n)} ${n === 1 ? 'resultado' : 'resultados'}`

/**
 * ResultSummary — cuántos resultados hay después de filtrar.
 *
 * Va debajo de los filtros y arriba de la grilla, y su lugar está
 * RESERVADO aunque no haya ningún filtro aplicado: si apareciera recién
 * al filtrar, toda la tabla saltaría un renglón hacia abajo justo cuando
 * el usuario está mirando el resultado (guía §5.6).
 *
 *   sin filtros ............ «18 resultados»
 *   con filtros ............ «Mostrando 9 de 18 resultados · Limpiar filtros»
 *   total desconocido ...... «9 resultados» — cuando el backend pagina y
 *                            no informa el total sin filtrar
 *
 * El texto es una región `aria-live="polite"`: quien usa lector de
 * pantalla se entera de cuántos resultados dejó el filtro sin tener que
 * ir a buscarlo. Sólo el texto, no los botones — si no, cada cambio
 * leería también «Limpiar filtros».
 *
 * Con filas seleccionadas suma la cuenta, «Deseleccionar» y las
 * acciones masivas, que sólo existen mientras hay algo elegido.
 */
export default function ResultSummary({
  shown,
  total,
  hasActiveFilters = false,
  onClearFilters,
  selectedCount = 0,
  onClearSelection,
  bulkActions = [],
  className = '',
}) {
  const conTotal = typeof total === 'number' && total !== shown
  const texto =
    hasActiveFilters && conTotal
      ? `Mostrando ${numero(shown)} de ${resultados(total)}`
      : resultados(shown)

  return (
    <div className={['table__summary', className].filter(Boolean).join(' ')}>
      <div className="table__summary-resultados">
        <p className="table__summary-texto" aria-live="polite" aria-atomic="true">
          {texto}
        </p>
        {hasActiveFilters && onClearFilters && (
          <Link as="button" size="small" className="table__summary-limpiar" onClick={onClearFilters}>
            Limpiar filtros
          </Link>
        )}
      </div>

      {selectedCount > 0 && (
        <div className="table__seleccion" role="group" aria-label="Acciones sobre las filas seleccionadas">
          <p className="table__seleccion-texto" aria-live="polite" aria-atomic="true">
            {selectedCount === 1 ? '1 fila seleccionada' : `${numero(selectedCount)} filas seleccionadas`}
          </p>
          {onClearSelection && (
            <Link as="button" size="small" onClick={onClearSelection}>
              Deseleccionar
            </Link>
          )}
          {bulkActions.map((accion) => (
            <Button
              key={accion.label}
              type={accion.type || 'secondary'}
              size="small"
              leadingIcon={accion.icon}
              disabled={accion.disabled}
              onClick={accion.onClick}
            >
              {accion.label}
            </Button>
          ))}
        </div>
      )}
    </div>
  )
}
