import { forwardRef } from 'react'

/**
 * TablePagination — el pie de la tabla. Figma 3633:23012.
 *
 * Envuelve un `Pagination` del kit: el envase es de la tabla, la
 * navegación no. Al pie de la grilla, y se oculta cuando la tabla
 * muestra un Empty o un Error State (guía §5.11).
 *
 * ⚠️ DESVIACIÓN DELIBERADA del spec §9.2: Figma le da al pie un fondo
 * propio (blue-900) distinto al del contenedor. Apoyado sobre una
 * pantalla blue-900, el pie se leía COMO SI ESTUVIERA FUERA del panel.
 * Acá va dentro, con el mismo fondo.
 */
const TablePagination = forwardRef(function TablePagination({ children, className = '', ...rest }, ref) {
  return (
    <div ref={ref} className={['table__pagination', className].filter(Boolean).join(' ')} {...rest}>
      {children}
    </div>
  )
})

export default TablePagination
