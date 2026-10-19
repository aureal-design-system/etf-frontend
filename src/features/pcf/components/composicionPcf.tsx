/**
 * Piezas compartidas de la valuación y la composición de un PCF: las usan
 * «PCF del día» (PcfDelDiaAp) y el detalle de una versión del historial
 * (DetallePcfModal), para que las dos muestren los mismos datos con el
 * mismo formato.
 */
import type { ItemKeyValue } from '../../../shared/components/KeyValue'
import type { EspecieValuada, Valuacion } from '../../../domain/pcf/types'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { Tag } from '../../../shared/ui'

export const pesos = (n: number | null | undefined) => (n == null ? '—' : `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`)
export const porcentaje = (n: number | null | undefined) => (n == null ? '—' : `${fmtNumero(n)} %`)
export const margen = (n: number | null | undefined) => (n == null ? '—' : `${String(n).replace('.', ',')} %`)

type Fila = EspecieValuada

/** «Valuación por UMC»: los 6 datos (UMC · canasta · cash component · NAV · NAV por unidad · cash in lieu). */
export function itemsValuacion(val: Valuacion | null): ItemKeyValue[] {
  return [
    { label: 'UMC', valor: val ? `${fmtEntero(val.unidadesPorUmc)} unidades ETF` : '—', numerico: true },
    { label: 'Valor de la canasta / UMC', valor: pesos(val?.valorCanasta), numerico: true },
    { label: 'Cash component / UMC', valor: pesos(val?.cashComponentPorUmc), numerico: true },
    { label: 'NAV / UMC', valor: pesos(val?.navUmc), numerico: true },
    { label: 'NAV / unidad', valor: pesos(val?.navUnidad), numerico: true },
    {
      label: 'Cash in lieu',
      valor: !val ? (
        <Tag color="yellow" showIcon={false}>
          Pendiente
        </Tag>
      ) : val.sustituibles ? (
        <Tag color="green" showIcon={false}>
          Habilitado
        </Tag>
      ) : (
        <Tag color="gray" showIcon={false}>
          No habilitado
        </Tag>
      ),
    },
  ]
}

/**
 * Columnas de «Composición de la canasta». `vigencia`: la columna de fecha
 * de vigencia de cada especie (la tiene «PCF del día»; el detalle del
 * historial no, como en su frame).
 */
export function columnasComposicion({ vigencia = true }: { vigencia?: boolean } = {}) {
  return [
    { id: 'ticker', header: 'Ticker', nowrap: true },
    { id: 'descripcion', header: 'Especie' },
    { id: 'codigoCV', header: 'Cód. CVSA', nowrap: true },
    { id: 'nominalPorUmc', header: 'Nominal / UMC', type: 'number', cell: (r: Fila) => fmtEntero(r.nominalPorUmc) },
    { id: 'precioCierre', header: 'Cierre T0', type: 'number', cell: (r: Fila) => pesos(r.precioCierre) },
    { id: 'valor', header: 'Valor / UMC', type: 'number', cell: (r: Fila) => pesos(r.valor) },
    { id: 'pct', header: '% Portfolio', type: 'number', cell: (r: Fila) => porcentaje(r.pct) },
    {
      id: 'integrableCash',
      header: 'Integrable en ARS',
      accessor: (r: Fila) => (r.integrableCash ? 'Sí' : 'No'),
      cell: (r: Fila) =>
        r.integrableCash ? (
          <Tag color="teal" showIcon={false}>
            Sí
          </Tag>
        ) : (
          <Tag color="gray" showIcon={false}>
            No
          </Tag>
        ),
    },
    {
      id: 'margen',
      header: 'Margen',
      type: 'number',
      sortValue: (r: Fila) => (r.integrableCash ? r.margen : -1),
      cell: (r: Fila) => (r.integrableCash ? margen(r.margen) : '—'),
    },
    // DD/MM/AAAA: así lo compara el filtro de fechas de la Table (y ordena igual).
    ...(vigencia ? [{ id: 'fechaVigencia', header: 'Vigencia', type: 'date', accessor: (r: Fila) => fmtFecha(r.fechaVigencia) }] : []),
  ]
}

/** Fila de totales de la composición: valor de la canasta y 100 %. */
export const totalComposicion = (val: Valuacion) => ({ descripcion: 'Total', valor: pesos(val.valorCanasta), pct: '100,00 %' })
