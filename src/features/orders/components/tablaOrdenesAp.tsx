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
 * Filtros: uno por columna, como Chips, en el Drawer de filtros y con el
 * buscador (mismo diseño que la composición del PCF).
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

/** Rango numérico desde / hasta sobre una columna (un solo criterio en Chips y Drawer). */
const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

/** Fecha de registro (= T0) contra un «DD/MM/AAAA» del filtro; a medio escribir no filtra. */
const fechaDeRegistro = (o: Orden) => o.registradaAt.slice(0, 10)

/**
 * Un filtro por columna (Chips + Drawer + buscador, como la tabla del PCF):
 * opciones para Tipo, ETF, Edición y Estado; texto para Nº de orden y PCF
 * de referencia; rangos desde / hasta para UMC, Unidades ETF y Registrada.
 */
export function filtrosOrdenesAp(ordenes: Orden[], ahora: Date) {
  const unicos = <T,>(xs: T[]) => [...new Set(xs)]
  const edicion = (o: Orden) => edicionDeOrden(o, o.derivada.estado, ahora).texto
  return [
    { id: 'numero', columnId: 'id', label: 'Nº de orden', type: 'text', placeholder: 'CR-0106' },
    {
      id: 'tipo',
      columnId: 'tipo',
      label: 'Tipo',
      type: 'multiselect',
      options: Object.entries(TIPOS_ORDEN).map(([value, t]) => ({ value, label: t.label })),
      match: (o: Orden, valores: string[]) => valores.includes(o.tipo),
    },
    { id: 'etf', columnId: 'etfId', label: 'ETF', type: 'multiselect', options: unicos(ordenes.map((o) => o.etfId)).sort() },
    ...rango('umc', 'UMC'),
    ...rango('unidades', 'Unidades ETF'),
    { id: 'pcf', columnId: 'pcf', label: 'PCF de referencia', type: 'text', placeholder: 'PCF-2026-10-14-ARGBL' },
    {
      id: 'registradaDesde',
      columnId: 'registradaAt',
      label: 'Registrada desde',
      groupLabel: 'Registrada',
      type: 'date',
      operator: 'from',
      match: (o: Orden, valor: string) => !aIso(valor) || fechaDeRegistro(o) >= aIso(valor),
    },
    {
      id: 'registradaHasta',
      columnId: 'registradaAt',
      label: 'Registrada hasta',
      type: 'date',
      operator: 'to',
      match: (o: Orden, valor: string) => !aIso(valor) || fechaDeRegistro(o) <= aIso(valor),
    },
    {
      id: 'edicion',
      columnId: 'edicion',
      label: 'Edición',
      type: 'select',
      options: unicos(ordenes.map(edicion)),
      match: (o: Orden, valor: string) => edicion(o) === valor,
    },
    {
      id: 'estado',
      columnId: 'estado',
      label: 'Estado',
      type: 'multiselect',
      options: unicos(ordenes.map((o) => o.derivada.estado)).map((e) => ({ value: e, label: ESTADOS_ORDEN[e]?.label ?? e })),
      match: (o: Orden, valores: string[]) => valores.includes(o.derivada.estado),
    },
  ]
}
