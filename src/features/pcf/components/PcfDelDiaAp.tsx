/**
 * ETF Mercado Primario — PCF del día (AP) · arquetipo detalle + listado
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», PCF del AP (nodo 2102:15287) en sus
 *   dos estados: con PCF vigente y sin PCF vigente (capturas), y
 *   F02-pcf-del-dia.md (comportamiento).
 *
 * REQUERIMIENTO
 *   El AP consulta la canasta vigente del ETF con el que opera para armar
 *   la orden: valuación por UMC, régimen de cash in lieu y composición, sin
 *   acciones de edición.
 *
 * FICHA
 *   Actor: AP · Objetivo: consultar para operar · Entidad: PCF ·
 *   Acciones: «+ Nueva orden» (primaria) · «ETF activo» (cambiar de ETF).
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › PCF»
 *   «PCF del día» + ticker · nombre | Emisor | Fecha operativa T0 → PageHeader
 *   ETF activo → Input selector del kit (label + panel de opciones)
 *   + Nueva orden → Button primary con ícono: abre el modal «Nueva orden»
 *     (no sale del PCF). Deshabilitado sin PCF vigente o fuera de la ventana.
 *   Valuación por UMC → Panel L + KeyValue en 6 columnas; cash in lieu → Tag
 *     «Habilitado» (green) o «Pendiente» (yellow) sin PCF vigente
 *   Composición de la canasta: por UMC → Table del kit (búsqueda, un filtro
 *     por columna —como Chips y en el Drawer de filtros, todos a la vez,
 *     con el contador de aplicados; rangos desde / hasta en los números y
 *     la vigencia—, orden, paginación, columnas) con fila de Total (`totalRow`, no se
 *     ordena ni pagina) y el régimen de cash in lieu en un Toggletip («i»
 *     junto al título)
 *
 * SIN PCF VIGENTE (antes de la publicación, rechazado, día no hábil)
 *   Como el diseño: la valuación con «—» y el Tag «Pendiente», y la Table
 *   con su EmptyState «Todavía no hay composición para mostrar» y las
 *   acciones «Ver mis órdenes» y «Actualizar». No se muestra el PCF de
 *   otro día (HU-1.3).
 *
 * TRAZABILIDAD
 *   HU-1.4 resumen (NAV, cash component, régimen) → Panel «Valuación por UMC» + Toggletip
 *   HU-1.4 composición completa → columnas de la Table
 *   «Las filas no sustituibles se distinguen con texto, no sólo con color» → Tag «Sí» / «No»
 *   F02 «Cargar orden con este PCF» → «Nueva orden» con el ETF activo (modal)
 *   HU-1.3 «sin PCF hoy, decirlo sin mostrar el del día anterior» → EmptyState
 *
 * AVISOS SEGÚN LA HORA
 *   `avisosDelPcf` (features/pcf/avisosPcf.ts) decide el Alert de la página,
 *   los textos de la tabla vacía y si «Nueva orden» está habilitado, para
 *   cada franja: día no hábil, PCF sin publicar (antes / después de las
 *   10:00), pre-apertura, ventana abierta, por cerrar y vinculante.
 *
 * SUPUESTOS
 *   - Los montos van con «$» como en el diseño (el resto de la app usa «ARS»).
 *
 * PENDIENTES ⚠️
 *   - Descarga del PCF: no está en el diseño del AP; sigue disponible para
 *     Emisor y Caja.
 */
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { EspecieValuada, PcfDelDia } from '../../../domain/pcf/types'
import Icon from '../../../shared/components/Icon'
import InfoToggletip from '../../../shared/components/InfoToggletip'
import KeyValue from '../../../shared/components/KeyValue'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { Alert, Button, Input, Panel, Table, Tag } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import NuevaOrdenModal from '../../orders/components/NuevaOrdenModal'
import { avisosDelPcf } from '../avisosPcf'

const pesos = (n: number | null | undefined) => (n == null ? '—' : `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`)
const porcentaje = (n: number | null | undefined) => (n == null ? '—' : `${fmtNumero(n)} %`)
const margen = (n: number | null | undefined) => (n == null ? '—' : `${String(n).replace('.', ',')} %`)
const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} - ${e.nombre}`

type Fila = EspecieValuada

/** Un rango numérico desde / hasta sobre una columna (se agrupa en un solo criterio). */
const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

/**
 * Un filtro por columna de «Composición de la canasta» (Chips + Drawer):
 * opciones para Ticker, Integrable y Margen; texto para Especie y Cód.
 * CVSA; rangos desde / hasta para los números y para la vigencia.
 */
function filtrosDeComposicion(filas: Fila[]) {
  return [
    { id: 'ticker', columnId: 'ticker', label: 'Ticker', type: 'multiselect', options: filas.map((e) => e.ticker) },
    { id: 'especie', columnId: 'descripcion', label: 'Especie', type: 'text', placeholder: 'Nombre de la especie' },
    { id: 'codigoCV', columnId: 'codigoCV', label: 'Cód. CVSA', type: 'text', placeholder: '00000' },
    ...rango('nominalPorUmc', 'Nominal / UMC'),
    ...rango('precioCierre', 'Cierre T0'),
    ...rango('valor', 'Valor / UMC'),
    ...rango('pct', '% Portfolio'),
    {
      id: 'integrable',
      columnId: 'integrableCash',
      label: 'Integrable en ARS',
      type: 'select',
      options: ['Sí', 'No'],
      match: (r: Fila, valor: string) => (valor === 'Sí' ? r.integrableCash : valor === 'No' ? !r.integrableCash : true),
    },
    {
      id: 'margen',
      columnId: 'margen',
      label: 'Margen',
      type: 'multiselect',
      options: [...new Set(filas.filter((e) => e.integrableCash).map((e) => margen(e.margen)))],
      match: (r: Fila, valores: string[]) => r.integrableCash && valores.includes(margen(r.margen)),
    },
    { id: 'vigenciaDesde', columnId: 'fechaVigencia', label: 'Vigencia desde', groupLabel: 'Vigencia', type: 'date', operator: 'from' },
    { id: 'vigenciaHasta', columnId: 'fechaVigencia', label: 'Vigencia hasta', type: 'date', operator: 'to' },
  ]
}

interface Props {
  d: PcfDelDia
  etfId: string
  etfs: EtfConPcfHoy[]
  /** Avisos de estado (nueva versión del PCF) debajo del encabezado. */
  avisos?: ReactNode
  /** «Actualizar» del estado vacío: vuelve a pedir el PCF del día. */
  onActualizar: () => void
}

export default function PcfDelDiaAp({ d, etfId, etfs, avisos, onActualizar }: Props) {
  const navigate = useNavigate()
  // Cada 15 s: la cuenta regresiva del cierre y los cambios de franja se ven solos.
  const ahora = useAhora(15000)
  const [, elegirEtfActivo] = useEtfActivo()
  const [nuevaOrdenAbierta, setNuevaOrden] = useState(false)
  const v = ventanaDe(ahora)
  const vigente = Boolean(d.pcf && d.valuacion && d.estado === 'VALIDO')
  const val = vigente ? d.valuacion : null
  const { aviso, vacio, puedeCargar } = avisosDelPcf({ ahora, ventana: v, vigente, etfId })

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}`)
  }

  const acciones = (
    <div className="etf-pcf-ap__acciones">
      <Input
        className="etf-pcf-ap__etf"
        label="ETF activo"
        value={opcionEtf(d.etf)}
        options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
        onSelect={cambiarEtf}
        showClear={false}
        inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
      />
      <Button type="primary" leadingIcon={<Icon name="add" />} disabled={!puedeCargar} onClick={() => setNuevaOrden(true)}>
        Nueva orden
      </Button>
    </div>
  )

  const subtitulo = (
    <span className="etf-pcf-ap__meta">
      {/* Cada dato es indivisible: si la línea no entra, corta entre datos. */}
      <span>
        <strong>{d.etf.id}:</strong> {d.etf.nombre}
      </span>{' '}
      |{' '}
      <span>
        <strong>Emisor:</strong> {d.etf.emisor}
      </span>{' '}
      |{' '}
      <span>
        <strong>Fecha operativa T0:</strong> {fmtFecha(d.fecha)}
      </span>
    </span>
  )

  const titulo = (
    <>
      Composición de la canasta: por UMC
      <InfoToggletip titulo="Régimen de cash in lieu" label="Régimen de cash in lieu">
        Los integrables en $ se pagan a cierre de T0 más margen. Si falta un no integrable, la creación se difiere.
      </InfoToggletip>
    </>
  )

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]}
        titulo="PCF del día"
        tituloDocumento={`PCF ${d.etf.id}`}
        subtitulo={subtitulo}
        acciones={acciones}
      />

      {avisos}

      {aviso && (
        <div className="layout-span-12">
          <Alert feedback={aviso.feedback} size="large" title={aviso.titulo} description={aviso.texto} closeIcon={false} />
        </div>
      )}

      {nuevaOrdenAbierta && vigente && (
        <NuevaOrdenModal etf={d.etf} fecha={d.fecha} pcf={d.pcf} valuacion={d.valuacion} onCerrar={() => setNuevaOrden(false)} />
      )}

      <Panel
        size="L"
        title="Valuación por UMC"
        subtitle={vigente ? 'Valores de referencia del PCF vigente para armar la orden' : 'Se completa cuando haya un PCF vigente para la fecha operativa'}
      >
        <KeyValue
          columnas={6}
          items={[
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
          ]}
        />
      </Panel>

      <Table
        title={titulo}
        subtitle={
          val
            ? `${val.especies} especies | ${val.sustituibles} integrables en pesos | vigencia: ${fmtFecha(d.pcf.fecha)}`
            : `Sin PCF vigente | fecha operativa: ${fmtFecha(d.fecha)}`
        }
        searchable={Boolean(val)}
        filterDrawer={Boolean(val)}
        filters={val ? filtrosDeComposicion(val.filas) : null}
        columns={[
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
          { id: 'fechaVigencia', header: 'Vigencia', type: 'date', accessor: (r: Fila) => fmtFecha(r.fechaVigencia) },
        ]}
        data={val?.filas ?? []}
        getRowId={(r: Fila) => r.ticker}
        getRowLabel={(r: Fila) => `${r.ticker} · ${r.descripcion}`}
        pageSize={10}
        pageSizeOptions={[10, 20]}
        pagination={(val?.filas.length ?? 0) > 10}
        totalRow={val ? { descripcion: 'Total', valor: pesos(val.valorCanasta), pct: '100,00 %' } : null}
        emptyState={{
          illustrationType: 'no data',
          title: vacio.titulo,
          description: vacio.texto,
          secondaryLabel: 'Ver mis órdenes',
          onSecondary: () => navigate('/ordenes'),
          actionLabel: 'Actualizar',
          actionIcon: <Icon name="refresh" />,
          onAction: onActualizar,
          filteredTitle: 'Ninguna especie coincide con los filtros.',
          filteredDescription: 'Probá con otra especie o limpiá los filtros.',
        }}
      />
    </>
  )
}
