/**
 * Piezas compartidas de las pantallas de órdenes (F04–F07): badges de
 * tipo y estado con su dato variable, y el texto del cash component.
 */
import { Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import StatusBadge from '../../../shared/components/StatusBadge'
import { ESTADOS_ORDEN, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { fmtFechaCorta, fmtMonto } from '../../../shared/format/format'

/** F05: el color del tipo sólo en el encabezado y en el badge, siempre con texto. */
export function TipoBadge({ tipo }) {
  const t = TIPOS_ORDEN[tipo]
  return (
    <Tag color={t.color} icon={<Icon name={t.icono} />}>
      {t.label}
    </Tag>
  )
}

/** Dato variable del estado: «día 2 de 5», «para 16/10». */
export function detalleEstado(d) {
  if (d.estado === 'DIFERIDA' && d.diferimiento) return `día ${d.diferimiento.dia} de ${d.diferimiento.de}`
  if (d.estado === 'REPROGRAMADA' && d.reprogramacion) return `para ${fmtFechaCorta(d.reprogramacion.para)}`
  return null
}

export function EstadoOrden({ derivada, corto = true }) {
  return <StatusBadge catalogo={ESTADOS_ORDEN} estado={derivada.estado} detalle={detalleEstado(derivada)} corto={corto} />
}

export const textoCash = (cash, estimado = false) =>
  cash.monto === 0 ? 'Sin cash component' : `${fmtMonto(cash.monto)} ${cash.texto}${estimado ? ' (estimado)' : ''}`

/** El rol activo es el que tiene que actuar sobre la orden. */
export const requiereMiAccion = (orden, rol, entidadId) =>
  orden.derivada.requiereAccionDe.includes(rol) && (rol !== 'AP' || orden.apId === entidadId)
