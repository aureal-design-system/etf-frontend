/**
 * Piezas compartidas de las pantallas de órdenes (F04–F07): badges de
 * tipo y estado con su dato variable, y el texto del cash component.
 */
import { Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import StatusBadge from '../../../shared/components/StatusBadge'
import { ESTADOS_ORDEN, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { fmtFechaCorta, fmtNumero } from '../../../shared/format/format'

/** Lo que muestra un campo calculado mientras el dato de origen es inválido. */
export const SIN_DATO = '—'

/**
 * Montos de órdenes como el diseño de la modal: «$ 1.234,56», con «-» si es
 * negativo. Una sola moneda en todas las pantallas de órdenes (modal,
 * página del alta y detalle); antes la página y el detalle decían «ARS».
 */
export const pesos = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? SIN_DATO : `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`)

/** Monto sin signo («$ 1.234,56»): el sentido lo dice el texto de al lado. */
export const monto = (n: number | null | undefined) => (n == null ? SIN_DATO : pesos(Math.abs(n)))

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
  cash.monto === 0 ? 'Sin cash component' : `${monto(cash.monto)} ${cash.texto}${estimado ? ' (estimado)' : ''}`

/** El rol activo es el que tiene que actuar sobre la orden. */
export const requiereMiAccion = (orden, rol, entidadId) =>
  orden.derivada.requiereAccionDe.includes(rol) && (rol !== 'AP' || orden.apId === entidadId)
