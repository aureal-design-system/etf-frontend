/**
 * Tabla «Órdenes» del AP (Figma, maquetado de Órdenes): columnas y filtros.
 *
 * Separado de la pantalla para que la definición de la grilla se lea (y
 * se cambie) en un solo lugar. Mismo lenguaje que la tabla del PCF: Table
 * del kit, Tag de estado sin ícono, cifras alineadas a la derecha.
 *
 *   Nº de orden · Tipo · ETF · UMC · Unidades ETF · PCF de referencia ·
 *   Registrada · Edición · Estado · Acciones (ver detalle)
 *
 * Filtros (Inputs visibles, como el diseño): ETF · Estado · Fecha · Tipo.
 */
import type { ReactNode } from 'react'
import type { DefEstado } from '../../../domain/catalogo'
import { ESTADOS_ORDEN, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { edicionDeOrden } from '../../../domain/orders/orderRules'
import type { Orden } from '../../../domain/orders/types'
import { TONOS } from '../../../shared/components/tonos'
import { aIso, fmtEntero, fmtFecha, fmtHora } from '../../../shared/format/format'
import { Tag } from '../../../shared/ui'

/** «PCF-2026-10-14-ARGBL»: el PCF de T0 con el que se registró la orden. */
export const referenciaPcf = (o: Orden) => `PCF-${o.fechaT0}-${o.etfId}`

/** Para ordenar «CR-0106» / «RD-0105» por su número, no alfabéticamente. */
const numeroDeOrden = (id: string) => Number(id.replace(/\D/g, '')) || 0

function TagEstado({ orden }: { orden: Orden }): ReactNode {
  const def: DefEstado | undefined = ESTADOS_ORDEN[orden.derivada.estado]
  if (!def) return orden.derivada.estado
  return (
    <Tag color={TONOS[def.tono].color} showIcon={false} title={def.label}>
      {def.corto ?? def.label}
    </Tag>
  )
}

export function columnasOrdenesAp(ahora: Date) {
  return [
    { id: 'id', header: 'Nº de orden', nowrap: true, sortValue: (o: Orden) => numeroDeOrden(o.id) },
    { id: 'tipo', header: 'Tipo', accessor: (o: Orden) => TIPOS_ORDEN[o.tipo].label },
    { id: 'etfId', header: 'ETF', nowrap: true },
    { id: 'umc', header: 'UMC', type: 'number' },
    { id: 'unidades', header: 'Unidades ETF', type: 'number', accessor: (o: Orden) => o.derivada.unidades, cell: (o: Orden) => fmtEntero(o.derivada.unidades) },
    { id: 'pcf', header: 'PCF de referencia', nowrap: true, accessor: referenciaPcf },
    {
      id: 'registradaAt',
      header: 'Registrada',
      nowrap: true,
      sortValue: (o: Orden) => o.registradaAt,
      accessor: (o: Orden) => `${fmtFecha(o.registradaAt)} · ${fmtHora(o.registradaAt)}`,
    },
    { id: 'edicion', header: 'Edición', accessor: (o: Orden) => edicionDeOrden(o, o.derivada.estado, ahora).texto },
    {
      id: 'estado',
      header: 'Estado',
      accessor: (o: Orden) => ESTADOS_ORDEN[o.derivada.estado]?.label ?? o.derivada.estado,
      cell: (o: Orden) => <TagEstado orden={o} />,
    },
  ]
}

export function filtrosOrdenesAp(ordenes: Orden[]) {
  const estados = [...new Set(ordenes.map((o) => o.derivada.estado))]
  return [
    { id: 'etf', columnId: 'etfId', label: 'ETF', type: 'select', placeholder: 'Todas', options: [...new Set(ordenes.map((o) => o.etfId))].sort() },
    {
      id: 'estado',
      columnId: 'estado',
      label: 'Estado',
      type: 'select',
      placeholder: 'Todos',
      options: estados.map((e) => ({ value: e, label: ESTADOS_ORDEN[e]?.label ?? e })),
      match: (o: Orden, valor: string) => o.derivada.estado === valor,
    },
    {
      id: 'fecha',
      columnId: 'registradaAt',
      label: 'Fecha',
      type: 'date',
      placeholder: '00/00/0000',
      // Fecha de registro (= T0); a medio escribir no filtra.
      match: (o: Orden, valor: string) => {
        const iso = aIso(valor)
        return !iso || o.registradaAt.slice(0, 10) === iso
      },
    },
    {
      id: 'tipo',
      columnId: 'tipo',
      label: 'Tipo',
      type: 'select',
      placeholder: 'Todas',
      options: Object.entries(TIPOS_ORDEN).map(([value, t]) => ({ value, label: t.label })),
      match: (o: Orden, valor: string) => o.tipo === valor,
    },
  ]
}
