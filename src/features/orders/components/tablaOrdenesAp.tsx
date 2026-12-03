/**
 * Tabla «Órdenes» del AP (Figma, maquetado de Órdenes): columnas y filtros.
 *
 * Separado de la pantalla para que la definición de la grilla se lea (y
 * se cambie) en un solo lugar. Mismo lenguaje que la tabla del PCF: Table
 * del kit, Tag de estado sin ícono, cifras alineadas a la derecha.
 *
 *   Nº de orden · Tipo · ETF · UMC · Unidades ETF · PCF de referencia ·
 *   Registrada · Edición · Estado · Acciones (menú «⋮»: Ver detalle ·
 *   Modificar · Dar de baja, en OrdenesAp)
 *
 * La cancelación del AP se llama «dada de baja» (Figma 07h): Tag gris
 * «Dada de baja» y «—» en «Edición». Desde el 23/10/2026 es el nombre del
 * catálogo del dominio, así que lo dicen todas las pantallas.
 *
 * Filtros: uno por columna, como Chips, en el Drawer de filtros y con el
 * buscador (mismo diseño que la composición del PCF). Desde el Inicio
 * («Órdenes de hoy») se suma «Órdenes del día» (filtrosDelInicio).
 *
 * Exportar CSV: la columna «Estado» exporta el texto del Tag (`exportValue`),
 * porque TagEstado lo calcula adentro y la Table no lo puede leer.
 */
import type { ReactNode } from 'react'
import type { DefEstado } from '../../../domain/catalogo'
import { filtroDelDia, primeroLosDelInicio, type FiltrosDelInicio } from '../filtrosDelInicio'
import { ESTADOS_ORDEN, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { edicionDeOrden } from '../../../domain/orders/orderRules'
import type { EstadoOrden, Orden } from '../../../domain/orders/types'
import { TONOS } from '../../../shared/components/tonos'
import { aIso, fmtEntero, fmtFecha, fmtHora, isoFecha } from '../../../shared/format/format'
import { Tag } from '../../../shared/ui'

/** «PCF-2026-10-14-ARGBL»: el PCF de T0 con el que se registró la orden. */
export const referenciaPcf = (o: Orden) => `PCF-${o.fechaT0}-${o.etfId}`

/** Para ordenar «CR-0106» / «RD-0105» por su número, no alfabéticamente. */
const numeroDeOrden = (id: string) => Number(id.replace(/\D/g, '')) || 0

/** Estado tal como se nombra en «Órdenes» (el catálogo ya dice «Dada de baja»). */
export const defEstadoEnOrdenes = (estado: EstadoOrden): DefEstado | undefined => ESTADOS_ORDEN[estado]

/** El texto que muestra el Tag de estado: el corto si lo hay. Lo usa el CSV. */
export const textoEstado = (o: Orden) => {
  const def = defEstadoEnOrdenes(o.derivada.estado)
  return def ? (def.corto ?? def.label) : o.derivada.estado
}

/**
 * Opciones del filtro «Estado»: los de las órdenes y los que pidió el link
 * del Inicio aunque hoy no haya ninguna (el chip dice «Caída», no «CAIDA»).
 */
export const opcionesDeEstado = (ordenes: Orden[], extra: string[] = []) =>
  [...new Set([...ordenes.map((o) => o.derivada.estado), ...extra])].map((e) => ({ value: e, label: defEstadoEnOrdenes(e as EstadoOrden)?.label ?? e }))

/** Columna «Edición»: hasta cuándo se puede editar; «—» si está dada de baja. */
export const edicionEnOrdenes = (o: Orden, ahora: Date) =>
  o.derivada.estado === 'CANCELADA' ? '—' : edicionDeOrden(o, o.derivada.estado, ahora).texto

export function TagEstado({ orden }: { orden: Orden }): ReactNode {
  const def = defEstadoEnOrdenes(orden.derivada.estado)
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
    { id: 'edicion', header: 'Edición', accessor: (o: Orden) => edicionEnOrdenes(o, ahora) },
    {
      id: 'estado',
      header: 'Estado',
      align: 'center',
      accessor: (o: Orden) => defEstadoEnOrdenes(o.derivada.estado)?.label ?? o.derivada.estado,
      cell: (o: Orden) => <TagEstado orden={o} />,
      exportValue: textoEstado,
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
export function filtrosOrdenesAp(ordenes: Orden[], ahora: Date, delInicio: FiltrosDelInicio | null = null) {
  const unicos = <T,>(xs: T[]) => [...new Set(xs)]
  const edicion = (o: Orden) => edicionEnOrdenes(o, ahora)
  // Con los del Inicio, «Órdenes del día» y «Estado» primero: sus chips se ven sin abrir «+X».
  return primeroLosDelInicio([
    ...(delInicio?.fecha ? [filtroDelDia(delInicio.fecha, isoFecha(ahora))] : []),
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
      options: opcionesDeEstado(ordenes, delInicio?.estados),
      match: (o: Orden, valores: string[]) => valores.includes(o.derivada.estado),
    },
  ], delInicio)
}

/**
 * Filtros de «Mis órdenes recientes» del Inicio (H1): uno por columna, como
 * en «Órdenes». El frame no los dibuja; se agregan igual (pedido del
 * usuario). Esta tabla va sin «Exportar» (también pedido). «Fecha de registro» es
 * un rango acotado a la ventana de la tabla (los últimos 7 días hábiles);
 * `edicion` es el texto de la columna «Edición» del Inicio.
 */
export function filtrosOrdenesRecientes(ordenes: Orden[], edicion: (o: Orden) => string, { min, max }: { min: string; max: string }) {
  const unicos = <T,>(xs: T[]) => [...new Set(xs)]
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
    ...rango('umc', 'UMC'),
    ...rango('unidades', 'Unidades ETF'),
    { id: 'pcf', columnId: 'pcf', label: 'PCF de referencia', type: 'text', placeholder: 'PCF-2026-10-14-ARGBL' },
    { id: 'registro', columnId: 'fecha', label: 'Fecha de registro', type: 'dateRange', min, max },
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
      options: opcionesDeEstado(ordenes),
      match: (o: Orden, valores: string[]) => valores.includes(o.derivada.estado),
    },
  ]
}

/* ===================================================================
   HISTORIAL — «Órdenes › Historial» (Figma 2234:17218): ruedas anteriores
   =================================================================== */

const horaDeRegistro = (o: Orden) => o.registradaAt.slice(11, 16)

/**
 * Columnas del historial (Figma 2234:17218): las de «Órdenes» con
 * «Liquidación» en lugar de «Edición» (en una rueda anterior ya no se
 * edita) y «Registrada» partida en «Fecha de registro» y «Hora de registro».
 */
export function columnasHistorialOrdenes(liquidacion: (o: Orden) => string) {
  return [
    { id: 'id', header: 'Nº de orden', nowrap: true, sortValue: (o: Orden) => numeroDeOrden(o.id) },
    { id: 'tipo', header: 'Tipo', accessor: (o: Orden) => TIPOS_ORDEN[o.tipo].label },
    { id: 'etfId', header: 'ETF', nowrap: true },
    { id: 'umc', header: 'UMC', type: 'number' },
    { id: 'unidades', header: 'Unidades ETF', type: 'number', accessor: (o: Orden) => o.derivada.unidades, cell: (o: Orden) => fmtEntero(o.derivada.unidades) },
    { id: 'pcf', header: 'PCF de referencia', nowrap: true, accessor: referenciaPcf },
    {
      id: 'registradaAt',
      header: 'Fecha de registro',
      nowrap: true,
      sortValue: (o: Orden) => o.registradaAt,
      // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
      accessor: (o: Orden) => fmtFecha(o.registradaAt),
    },
    { id: 'hora', header: 'Hora de registro', nowrap: true, sortValue: horaDeRegistro, accessor: (o: Orden) => fmtHora(o.registradaAt) },
    { id: 'liquidacion', header: 'Liquidación', nowrap: true, accessor: liquidacion },
    {
      id: 'estado',
      header: 'Estado',
      align: 'center',
      accessor: (o: Orden) => defEstadoEnOrdenes(o.derivada.estado)?.label ?? o.derivada.estado,
      cell: (o: Orden) => <TagEstado orden={o} />,
      exportValue: textoEstado,
    },
  ]
}

/**
 * Filtros del historial: uno por columna como en «Órdenes», con «Fecha de
 * registro» como un solo calendario de rango («Seleccionar rango de
 * fechas»), acotado a la ventana (3 meses), y la hora como otro filtro
 * («Hora de registro», la rueda del Time Picker).
 */
export function filtrosHistorialOrdenes(ordenes: Orden[], liquidacion: (o: Orden) => string, { min, max }: { min: string; max: string }) {
  const unicos = <T,>(xs: T[]) => [...new Set(xs)]
  return [
    { id: 'numero', columnId: 'id', label: 'Nº de orden', type: 'text', placeholder: 'CR-0101' },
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
    { id: 'pcf', columnId: 'pcf', label: 'PCF de referencia', type: 'text', placeholder: 'PCF-2026-10-08-ARGBL' },
    { id: 'registro', columnId: 'registradaAt', label: 'Fecha de registro', type: 'dateRange', min, max },
    // Una sola rueda HH · MM · SS (pedido del usuario: «solo uno, no desde / hasta»);
    // abre en el inicio de la ventana de carga.
    { id: 'hora', columnId: 'hora', label: 'Hora de registro', type: 'time', placeholder: '10:30:00' },
    { id: 'liquidacion', columnId: 'liquidacion', label: 'Liquidación', type: 'multiselect', options: unicos(ordenes.map(liquidacion)) },
    {
      id: 'estado',
      columnId: 'estado',
      label: 'Estado',
      type: 'multiselect',
      options: opcionesDeEstado(ordenes),
      match: (o: Orden, valores: string[]) => valores.includes(o.derivada.estado),
    },
  ]
}
