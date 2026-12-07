/**
 * Piezas compartidas de la valuación y la composición de un PCF: las usan
 * «PCF del día» (PcfDelDiaAp, PcfDelDiaConsulta), los historiales y el
 * detalle de una versión (DetallePcfModal), para que todos muestren los
 * mismos datos con el mismo formato (y el mismo nombre del PCF).
 */
import { useMemo, useState } from 'react'
import type { ItemKeyValue } from '../../../shared/components/KeyValue'
import { ETAPAS_PCF } from '../../../domain/pcf/estados'
import type { EspecieValuada, Pcf, Valuacion } from '../../../domain/pcf/types'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { normalizarColumna, procesarFilas, Tag } from '../../../shared/ui'
// Sólo lectura de la validación de filtros del kit: un filtro con error no
// se aplica en la tabla, y el total filtrado tiene que recortar lo mismo.
import { erroresDeFiltros } from '../../../shared/ui/table/datos'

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
      align: 'center',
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

/*
 * ─── V2 del AP (Figma «Versión 2 · PCF del día (AP)», 2854:2152) ──────
 * Cambios del Analista Funcional. Los usan «PCF del día» del AP y el
 * detalle de un PCF que abre su historial (DetallePcfModal variante 'ap',
 * Figma 2856:4274). Emisor y Caja siguen con las piezas de arriba.
 */

/**
 * «Valuación por UMC» V2: sin NAV / unidad ni Cash in lieu; con total de
 * cuotapartes en circulación, fecha de liquidación, aforo, etapa y versión.
 * Sin PCF vigente (`val` y `pcf` en null), todos los valores en «—».
 */
export function itemsValuacionAp(val: Valuacion | null, pcf: Pcf | null): ItemKeyValue[] {
  return [
    { label: 'UMC', valor: val ? `${fmtEntero(val.unidadesPorUmc)} unidades ETF` : '—', numerico: true },
    { label: 'Valor de la canasta / UMC', valor: pesos(val?.valorCanasta), numerico: true },
    { label: 'Cash component / UMC', valor: pesos(val?.cashComponentPorUmc), numerico: true },
    { label: 'NAV / UMC', valor: pesos(val?.navUmc), numerico: true },
    { label: 'Total cuotapartes en circulación', valor: fmtEntero(pcf?.totalCuotapartes), numerico: true },
    { label: 'Fecha de liquidación', valor: pcf?.fechaLiquidacion ? fmtFecha(pcf.fechaLiquidacion) : '—', numerico: true },
    { label: 'Aforo', valor: margen(pcf?.aforo), numerico: true },
    { label: 'Etapa', valor: pcf?.etapa ? ETAPAS_PCF[pcf.etapa].label : '—' },
    { label: 'Versión', valor: pcf ? String(pcf.version) : '—', numerico: true },
  ]
}

/**
 * Columnas de «Composición de la canasta» V2, en el orden del diseño. Sale
 * «% Portfolio»; «Nominal / UMC» pasa a «Cantidad acciones» y «Cierre T0» a
 * «Precio acción» (mismos datos); entra ISIN. «Integrable en ARS» va con
 * Tag green «Sí» / gray «No».
 */
export function columnasComposicionAp() {
  return [
    { id: 'ticker', header: 'Ticker', nowrap: true },
    { id: 'isin', header: 'ISIN', nowrap: true, accessor: (r: Fila) => r.isin ?? '—' },
    { id: 'codigoCV', header: 'Cód. CVSA', nowrap: true },
    { id: 'descripcion', header: 'Especie' },
    { id: 'precioCierre', header: 'Precio acción', type: 'number', cell: (r: Fila) => pesos(r.precioCierre) },
    {
      id: 'integrableCash',
      header: 'Integrable en ARS',
      align: 'center',
      accessor: (r: Fila) => (r.integrableCash ? 'Sí' : 'No'),
      cell: (r: Fila) =>
        r.integrableCash ? (
          <Tag color="green" showIcon={false}>
            Sí
          </Tag>
        ) : (
          <Tag color="gray" showIcon={false}>
            No
          </Tag>
        ),
    },
    { id: 'nominalPorUmc', header: 'Cantidad acciones', type: 'number', cell: (r: Fila) => fmtEntero(r.nominalPorUmc) },
    { id: 'valor', header: 'Valor / UMC', type: 'number', cell: (r: Fila) => pesos(r.valor) },
    {
      id: 'margen',
      header: 'Margen',
      type: 'number',
      sortValue: (r: Fila) => (r.integrableCash ? r.margen : -1),
      cell: (r: Fila) => (r.integrableCash ? margen(r.margen) : '—'),
    },
    // DD/MM/AAAA: así lo compara el filtro de fechas de la Table (y ordena igual).
    { id: 'fechaVigencia', header: 'Vigencia', type: 'date', accessor: (r: Fila) => fmtFecha(r.fechaVigencia) },
  ]
}

/**
 * Fila de totales V2: la de `totalComposicion` sin el 100 % (no hay columna
 * de %). Con filtros o búsqueda, la suma de lo que queda a la vista.
 */
export function totalComposicionAp(val: Valuacion, filas?: EspecieValuada[] | null) {
  const { descripcion, valor } = totalComposicion(val, filas)
  return { descripcion, valor }
}

/**
 * Nombre de un PCF, igual en las tablas del historial y en su detalle:
 * «PCF-2026-10-13-ARGTR». Si ese día hubo más de una versión, la que se
 * muestra lo dice («… · v2»): sin eso la tabla y el modal nombraban
 * distinto al mismo PCF.
 */
export const nombrePcf = (p: Pick<Pcf, 'fecha' | 'etfId' | 'version'>) => `PCF-${p.fecha}-${p.etfId}${p.version > 1 ? ` · v${p.version}` : ''}`

/**
 * Fila de totales de la composición. Sin recorte: el valor de la canasta y
 * 100 %. Con filtros o búsqueda (`filas`, lo que queda a la vista), la suma
 * de esas filas, rotulada «Total filtrado (N de M especies)»: el total de la
 * canasta debajo de una lista recortada parecía la suma de esas filas. La
 * Table exporta esta misma fila, así que el CSV dice lo mismo.
 */
export function totalComposicion(val: Valuacion, filas?: EspecieValuada[] | null) {
  if (!filas || filas.length === val.filas.length) return { descripcion: 'Total', valor: pesos(val.valorCanasta), pct: '100,00 %' }
  const suma = (campo: 'valor' | 'pct') => filas.reduce((s, f) => s + (f[campo] ?? 0), 0)
  return {
    descripcion: `Total filtrado (${filas.length} de ${val.filas.length} especies)`,
    valor: pesos(Math.round(suma('valor') * 100) / 100),
    pct: porcentaje(suma('pct')),
  }
}

type EstadoRecorte = { filters?: Record<string, unknown>; search?: string; hiddenColumns?: string[] }

/**
 * Las filas que la Table deja a la vista con sus filtros y su búsqueda (sin
 * ordenar ni paginar: para el total no importa). La Table no las expone,
 * así que se sigue su estado con `onStateChange` y se recorta con las
 * mismas funciones del kit (`procesarFilas`). Devuelve `null` mientras no
 * hay recorte.
 */
export function useFilasFiltradas<T>(filas: T[], columnas: any[], filtros: any[] | null) {
  const [estado, setEstado] = useState<EstadoRecorte | null>(null)
  const filtradas = useMemo(() => {
    if (!estado || !filtros) return null
    const normalizadas: any[] = columnas.map((c) => normalizarColumna(c))
    const ocultas = estado.hiddenColumns ?? []
    const defs = filtros.filter((d) => !ocultas.includes(d.columnId))
    return procesarFilas({
      filas,
      columnas: normalizadas,
      columnasVisibles: normalizadas.filter((c) => !ocultas.includes(c.id)),
      defs,
      estado: { filters: estado.filters ?? {}, search: estado.search ?? '', sort: null },
      errores: erroresDeFiltros(defs, estado.filters ?? {}),
    }) as T[]
  }, [estado, filas, columnas, filtros])
  const onStateChange = (s: EstadoRecorte) => setEstado({ filters: s.filters, search: s.search, hiddenColumns: s.hiddenColumns })
  return { filtradas, onStateChange }
}
