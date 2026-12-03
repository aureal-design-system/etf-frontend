/**
 * ETF Mercado Primario — PCF del día (AP) · arquetipo detalle + listado
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», «Versión 2 · PCF del día (AP)»
 *   (sección 2854:2152): «V2 · PCF» (2854:2155), «V2 · PCF Empty State»
 *   (2854:2361) y «PCF del día (AP) · Avisos» (2854:2619, siete franjas).
 *   La V2 trae los cambios del Analista Funcional en la valuación y en la
 *   composición. F02-pcf-del-dia.md (comportamiento).
 *
 * REQUERIMIENTO
 *   El AP consulta la canasta vigente del ETF con el que opera para armar
 *   la orden: valuación por UMC, régimen de cash in lieu y composición, sin
 *   acciones de edición.
 *
 * FICHA
 *   Actor: AP · Objetivo: consultar para operar · Entidad: PCF ·
 *   Acciones: «+ Crear orden» (primaria) · «ETF activo» (cambiar de ETF).
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › PCF»
 *   «PCF del día» + ticker · nombre | Emisor | Fecha operativa T0 → PageHeader
 *   ETF activo → Input selector del kit (label + panel de opciones)
 *   + Crear orden → Button primary con ícono: abre el modal «Nueva orden»
 *     (no sale del PCF). Deshabilitado sin PCF vigente o fuera de la ventana.
 *   Valuación por UMC → Panel L + KeyValue de 9 datos en filas de 5
 *     (`itemsValuacionAp`): UMC, canasta, cash component y NAV por UMC,
 *     total de cuotapartes en circulación, fecha de liquidación, aforo,
 *     etapa y versión
 *   Composición de la canasta: por UMC → Table del kit con las columnas V2
 *     (`columnasComposicionAp`: Ticker, ISIN, Cód. CVSA, Especie, Precio
 *     acción, Integrable en ARS, Cantidad acciones, Valor / UMC, Margen,
 *     Vigencia) (búsqueda, un filtro
 *     por columna —como Chips y en el Drawer de filtros, todos a la vez,
 *     con el contador de aplicados; rangos desde / hasta en los números y
 *     la vigencia—, orden, paginación, columnas) con fila de Total (`totalRow`, no se
 *     ordena ni pagina; con filtros o búsqueda suma lo que queda a la vista
 *     y se rotula «Total filtrado (N de M especies)»), «Exportar CSV» (lo
 *     que se ve: filtros, búsqueda, orden, columnas y el Total) y el
 *     régimen de cash in lieu en un Toggletip («i» junto al título)
 *
 * SIN PCF VIGENTE (antes de la publicación, rechazado, día no hábil)
 *   Como el diseño: la valuación con «—» en los 9 datos, y la Table
 *   con el EmptyState de la franja (`avisosDelPcf().vacio`): «Todavía no
 *   hay composición para mostrar» + «Actualizar» antes de la publicación;
 *   «La operatoria está suspendida» y «Hoy no es un día hábil» + «Ver
 *   historial». Siempre con «Ver mis órdenes». No se muestra el PCF de
 *   otro día (HU-1.3).
 *
 * TRAZABILIDAD
 *   HU-1.4 resumen (NAV, cash component, régimen) → Panel «Valuación por UMC» + Toggletip
 *   Analista Funcional (V2) → sin NAV / unidad ni Cash in lieu; ISIN y datos de cabecera del PCF
 *   HU-1.4 composición completa → columnas de la Table
 *   «Las filas no sustituibles se distinguen con texto, no sólo con color» → Tag «Sí» / «No»
 *   F02 «Cargar orden con este PCF» → «Crear orden» con el ETF activo (modal «Nueva orden»)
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
 *   - La bajada de la tabla dice «integrables en pesos», como el diseño V2
 *     (decisión del 03/12/2026; antes «en ARS»). El Toggletip de cash in
 *     lieu sigue diciendo «integrables en ARS», como la columna.
 *   - En el diseño, sin PCF vigente el selector «ETF activo» aparece
 *     deshabilitado. Queda habilitado: si no, el AP no puede pasar a otro
 *     ETF que sí tenga PCF (a confirmar con diseño).
 *   - El botón dice «Crear orden», como el diseño V2; Inicio y Órdenes
 *     siguen con «Nueva orden» (su diseño no cambió).
 *
 * PENDIENTES ⚠️
 *   - Descarga del PCF: no está en el diseño del AP; sigue disponible para
 *     Emisor y Caja.
 */
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { EspecieValuada, PcfDelDia } from '../../../domain/pcf/types'
import Icon from '../../../shared/components/Icon'
import InfoToggletip from '../../../shared/components/InfoToggletip'
import KeyValue from '../../../shared/components/KeyValue'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtFecha } from '../../../shared/format/format'
import { Alert, Button, Input, Panel, Table } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { columnasComposicionAp, itemsValuacionAp, margen, totalComposicionAp, useFilasFiltradas } from './composicionPcf'
import NuevaOrdenModal from '../../orders/components/NuevaOrdenModal'
import { avisosDelPcf } from '../avisosPcf'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} - ${e.nombre}`

type Fila = EspecieValuada
const SIN_FILAS: Fila[] = []

/** Un rango numérico desde / hasta sobre una columna (se agrupa en un solo criterio). */
const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

/**
 * Un filtro por columna de «Composición de la canasta» (Chips + Drawer), en
 * el orden de las columnas: opciones para Ticker, Integrable y Margen;
 * texto para ISIN, Cód. CVSA y Especie; rangos desde / hasta para los
 * números y para la vigencia.
 */
function filtrosDeComposicion(filas: Fila[]) {
  return [
    { id: 'ticker', columnId: 'ticker', label: 'Ticker', type: 'multiselect', options: filas.map((e) => e.ticker) },
    { id: 'isin', columnId: 'isin', label: 'ISIN', type: 'text', placeholder: 'AR0000000000' },
    { id: 'codigoCV', columnId: 'codigoCV', label: 'Cód. CVSA', type: 'text', placeholder: '00000' },
    { id: 'especie', columnId: 'descripcion', label: 'Especie', type: 'text', placeholder: 'Nombre de la especie' },
    ...rango('precioCierre', 'Precio acción'),
    {
      id: 'integrable',
      columnId: 'integrableCash',
      label: 'Integrable en ARS',
      type: 'select',
      options: ['Sí', 'No'],
      match: (r: Fila, valor: string) => (valor === 'Sí' ? r.integrableCash : valor === 'No' ? !r.integrableCash : true),
    },
    ...rango('nominalPorUmc', 'Cantidad acciones'),
    ...rango('valor', 'Valor / UMC'),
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
  /** «Actualizar» del estado vacío (PCF sin publicar): vuelve a pedir el PCF del día. */
  onActualizar: () => void
}

// Fuera del componente: `useFilasFiltradas` memoiza con ellas.
const COLUMNAS = columnasComposicionAp()

export default function PcfDelDiaAp({ d, etfId, etfs, avisos, onActualizar }: Props) {
  const avisosVisibles = useAvisosVisibles()
  const navigate = useNavigate()
  // Cada 15 s: la cuenta regresiva del cierre y los cambios de franja se ven solos.
  const ahora = useAhora(15000)
  const [, elegirEtfActivo] = useEtfActivo()
  const [nuevaOrdenAbierta, setNuevaOrden] = useState(false)
  const v = ventanaDe(ahora)
  const vigente = Boolean(d.pcf && d.valuacion && d.estado === 'VALIDO')
  const val = vigente ? d.valuacion : null
  const pcf = vigente ? d.pcf : null
  const { aviso, vacio, puedeCargar } = avisosDelPcf({ ahora, ventana: v, vigente, etfId })
  const filas = val?.filas ?? SIN_FILAS
  const filtros = useMemo(() => (val ? filtrosDeComposicion(val.filas) : null), [val])
  const { filtradas, onStateChange } = useFilasFiltradas(filas, COLUMNAS, filtros)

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
        Crear orden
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
        Los integrables en ARS se pagan a cierre de T0 más margen. Si falta un no integrable, la creación se difiere.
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

      {avisosVisibles && avisos}

      {avisosVisibles && aviso && (
        <div className="layout-span-12">
          <Alert feedback={aviso.feedback} size="large" title={aviso.titulo} description={aviso.texto} closeIcon={false} />
        </div>
      )}

      {nuevaOrdenAbierta && vigente && (
        <NuevaOrdenModal etfId={etfId} onCerrar={() => setNuevaOrden(false)} />
      )}

      <Panel
        size="L"
        title="Valuación por UMC"
        subtitle={vigente ? 'Valores de referencia del PCF vigente para armar la orden' : 'Se completa cuando haya un PCF vigente para la fecha operativa'}
      >
        <KeyValue columnas={6} className="etf-pcf-ap__valuacion" items={itemsValuacionAp(val, pcf)} />
      </Panel>

      <Table
        title={titulo}
        subtitle={
          val
            ? `${val.especies} especies | ${val.sustituibles} integrables en pesos | vigencia: ${fmtFecha(d.pcf.fecha)}`
            : 'Sin PCF vigente para la fecha operativa'
        }
        searchable={Boolean(val)}
        filterDrawer={Boolean(val)}
        filters={filtros}
        onStateChange={onStateChange}
        exportable={val ? { archivo: `pcf-${etfId}-${d.pcf.fecha}${d.pcf.version > 1 ? `-v${d.pcf.version}` : ''}` } : false}
        columns={COLUMNAS}
        data={filas}
        getRowId={(r: Fila) => r.ticker}
        getRowLabel={(r: Fila) => `${r.ticker} · ${r.descripcion}`}
        pageSize={10}
        pageSizeOptions={[10, 20]}
        pagination={(val?.filas.length ?? 0) > 10}
        totalRow={val ? totalComposicionAp(val, filtradas) : null}
        emptyState={{
          illustrationType: 'no data',
          title: vacio.titulo,
          description: vacio.texto,
          secondaryLabel: 'Ver mis órdenes',
          onSecondary: () => navigate('/ordenes'),
          ...(vacio.accion === 'historial'
            ? { actionLabel: 'Ver historial', onAction: () => navigate(`/pcf/${etfId}/historial`) }
            : { actionLabel: 'Actualizar', actionIcon: <Icon name="refresh" />, onAction: onActualizar }),
          filteredTitle: 'Ninguna especie coincide con los filtros.',
          filteredDescription: 'Probá con otra especie o limpiá los filtros.',
        }}
      />

    </>
  )
}
