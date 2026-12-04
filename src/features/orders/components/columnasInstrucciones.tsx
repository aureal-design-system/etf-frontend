/**
 * Columnas de las instrucciones de liquidación del Monitor de T1
 * (LiquidacionPage): Paso, Instrucción, Cargada por (con «Te toca»),
 * Origen, Destino, Especies, Cash, Matching y Estado (HU-6.1).
 *
 * Antes vivían en OrdenDetallePage; el detalle de la orden del AP pasó al
 * Figma D2 (2388:5796), con su propia tabla de instrucciones.
 */
import { ESTADOS_INSTRUCCION, MATCHING } from '../../../domain/orders/estados'
import Icon from '../../../shared/components/Icon'
import StatusBadge from '../../../shared/components/StatusBadge'
import { fmtEntero } from '../../../shared/format/format'
import { Tag } from '../../../shared/ui'
import { monto } from './ordenes.shared'

const ROL_INTERVINIENTE = { AP: 'AP', EMISOR: 'Emisor', CAJA: 'Caja' }

export function columnasInstrucciones(rol, conOrden = false) {
  return [
    ...(conOrden ? [{ id: 'ordenId', header: 'Orden' }] : []),
    { id: 'paso', header: 'Paso', nowrap: true },
    { id: 'nombre', header: 'Instrucción' },
    {
      id: 'cargadaPor',
      header: 'Cargada por',
      cell: (r) => (
        <span className="etf-celda-estado">
          {r.cargadaPor}
          {ROL_INTERVINIENTE[rol] === r.cargadaPor && (
            <Tag color="teal" icon={<Icon name="person_pin" />}>
              Te toca
            </Tag>
          )}
        </span>
      ),
    },
    { id: 'origen', header: 'Origen' },
    { id: 'destino', header: 'Destino' },
    { id: 'especies', header: 'Especies', type: 'number', cell: (r) => (r.especies ? r.especies : r.unidades ? `${fmtEntero(r.unidades)} u.` : '—') },
    { id: 'cash', header: 'Cash', type: 'number', cell: (r) => (r.cash ? monto(r.cash) : '—') },
    {
      id: 'matching',
      header: 'Matching',
      align: 'center',
      type: 'status',
      cell: (r) =>
        r.matching ? (
          <span className="etf-celda-estado etf-celda-estado--columna">
            <StatusBadge catalogo={MATCHING} estado={r.matching} />
            {r.discrepancia && <span className="etf-nota">{r.discrepancia}</span>}
          </span>
        ) : (
          '—'
        ),
    },
    { id: 'estado', header: 'Estado', align: 'center', type: 'status', cell: (r) => <StatusBadge catalogo={ESTADOS_INSTRUCCION} estado={r.estado} /> },
  ]
}
