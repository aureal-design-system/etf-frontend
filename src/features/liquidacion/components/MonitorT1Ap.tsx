/**
 * ETF Mercado Primario — Monitor de T1 del AP · arquetipo tablero + listado
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», sección «Monitor de T1 · AP»
 *   (2571:1807): M1 «Monitor de T1» (2571:1873), M2 «Monitor · requieren
 *   acción» (2572:1237) y E4 «Monitor · filtros sin resultados»
 *   (2573:2667). «Ver detalle» → D1 / E1 / E2 / E3 (OrdenT1Page).
 *
 * REQUERIMIENTO
 *   «Necesito que me hagas el flujo este del AP de monitor T1; sé
 *   meticuloso con sólo los frames del section de Figma.»
 *
 * FICHA
 *   Actor: AP (sus órdenes del ETF activo) · Objetivo: seguir el ciclo de
 *   liquidación de T1 instrucción por instrucción y ver qué le toca ·
 *   Entidad: instrucción de liquidación · Acción de fila: ícono de
 *   documento → detalle de la orden · Sólo lectura.
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › Monitor de T1» · «Monitor de T1» + «Ciclo de
 *     liquidación del 14/10/2026 · se actualiza automáticamente» →
 *     PageHeader; «ETF activo» → Input selector del kit (como el Inicio)
 *   4 KPI (KpiT1, «KPI Module»): Órdenes del ciclo («3 creaciones · 1
 *     destrucción») · En curso («Esperando confirmación de Nasdaq») ·
 *     Requieren tu acción («1 diferida · 1 con diferencia · …») ·
 *     Liquidadas («Ciclo del …»)
 *   «Instrucciones del ciclo T1» + «Informadas por Nasdaq · ARGBL» → Table
 *     del kit: N° de orden · Tipo · Paso · Instrucción · Cargada por ·
 *     Origen · Destino · Especies · Cash · Matching · Estado (Tag) ·
 *     Acciones; chips N° de orden · Tipo · Instrucción · Matching · Estado,
 *     buscador, Drawer de filtros y «Exportar CSV»
 *   M2: el chip Estado con Pendiente, Diferida y Reprogramada (las que
 *     cuenta «Requieren tu acción») → «1 filtro aplicado · 3 de 7»
 *   E4: «No hay instrucciones con estos filtros» / «Probá con otros
 *     filtros o quitalos para ver todo el ciclo.» + «Quitar filtros»
 *
 * DATOS
 *   useMonitorLiquidacion(fecha) → GET /api/settlement?fecha= (refresco
 *   cada 15 s). Fecha: la jornada T1 actual (useFechaLiquidacionPorDefecto).
 *
 * SUPUESTOS
 *   - Sin selector de fecha (el frame no lo tiene): el ciclo es el de hoy.
 *   - «Instrucciones del ciclo»: las que Nasdaq ya informó (sin «No
 *     cargada») de las órdenes del ETF activo que liquidan en este ciclo,
 *     más lo que sigue abierto de las diferidas y reprogramadas de ciclos
 *     anteriores (lo ya liquidado de esas no es de este ciclo).
 *   - Los KPI cuentan instrucciones, salvo «Órdenes del ciclo»: así
 *     «Requieren tu acción» es lo que deja el filtro de M2 (3 de 7).
 *   - Los KPI no filtran: el «KPI Module» no es interactivo. Se filtra con
 *     el chip Estado, como en M2.
 *   - «Estado» ofrece los estados que una instrucción puede tomar; «Caída»
 *     (E4) es un estado de la orden, no de la instrucción, así que el
 *     vacío de E4 se ve con cualquier combinación sin filas.
 *   - Sin el banner de la fase del ciclo (el frame no lo tiene).
 */
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtFecha } from '../../../shared/format/format'
import { Input, Table } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { useFechaLiquidacionPorDefecto, useMonitorLiquidacion } from '../hooks/useLiquidacion'
import { columnasT1, esDelCiclo, filtrosMonitorT1, kpisT1, type FilaT1 } from '../t1Ap'
import KpiT1 from './KpiT1'

const TITULO = 'Monitor de T1'
const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export default function MonitorT1Ap() {
  const navigate = useNavigate()
  const { activas, pendientes } = useAuth()
  const fecha = useFechaLiquidacionPorDefecto().data ?? null
  const carga = useMonitorLiquidacion(fecha)
  const etfs = useInstrumentos('liquidacion.ver')
  const lista = etfs.data ?? []
  const [guardado, elegirEtfActivo] = useEtfActivo(lista.map((e) => e.id))
  const etf = lista.find((e) => e.id === guardado) ?? lista[0]

  const filas: FilaT1[] = useMemo(
    () =>
      (carga.data ?? [])
        .filter((o) => o.etfId === etf?.id)
        .flatMap((o) => o.derivada.instrucciones.filter((i) => fecha && esDelCiclo(i, fecha)).map((i) => ({ ...i, tipo: o.tipo, etfId: o.etfId }))),
    [carga.data, etf?.id, fecha],
  )
  const kpis = kpisT1(filas, fecha ?? '')
  const cargando = carga.isLoading || !fecha || etfs.isLoading

  // AP sin ningún ETF activo: no tiene órdenes que liquidar.
  const sinEtfActivos = activas().length === 0
  const etfsPendientes = pendientes().map((p) => p.etfId)

  const cambiarEtf = (opcion: string) => {
    const elegido = lista.find((e) => opcionEtf(e) === opcion)
    if (elegido) elegirEtfActivo(elegido.id)
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: TITULO }]}
        titulo={TITULO}
        subtitulo={fecha ? `Ciclo de liquidación del ${fmtFecha(fecha)} · se actualiza automáticamente` : 'Se actualiza automáticamente'}
        acciones={
          etf && (
            <div className="etf-pcf-ap__acciones">
              <Input
                className="etf-pcf-ap__etf"
                label="ETF activo"
                value={opcionEtf(etf)}
                options={lista.map((e) => ({ label: opcionEtf(e), selected: e.id === etf.id }))}
                onSelect={cambiarEtf}
                showClear={false}
                inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
              />
            </div>
          )
        }
      />

      <div className="layout-span-12 etf-kpis" role="group" aria-label="Resumen del ciclo">
        {kpis.map((k) => (
          <KpiT1 key={k.id} label={k.label} valor={k.valor} pie={k.pie} cargando={cargando} />
        ))}
      </div>

      <Table
        key={`${fecha}-${etf?.id ?? ''}`}
        title="Instrucciones del ciclo T1"
        subtitle={etf ? `Informadas por Nasdaq · ${etf.id}` : 'Informadas por Nasdaq'}
        searchable
        filterDrawer
        filters={filtrosMonitorT1(filas)}
        exportable={{ archivo: `monitor-t1-${etf?.id ?? 'etf'}-${fecha ?? ''}` }}
        columns={columnasT1({ monitor: true })}
        data={filas}
        getRowId={(r: FilaT1) => r.id}
        getRowLabel={(r: FilaT1) => `paso ${r.paso} de la orden ${r.ordenId}`}
        rowActions={(r: FilaT1) => [
          { label: `Ver el detalle de la orden ${r.ordenId}`, icon: <Icon name="description" />, onClick: () => navigate(`/liquidacion/${r.ordenId}`) },
        ]}
        pageSize={10}
        loading={cargando ? 'skeleton' : carga.isRefetching ? 'refresh' : false}
        error={carga.error ? { title: 'No pudimos cargar el monitor.', description: carga.error.message, onRetry: () => carga.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          ...(sinEtfActivos
            ? {
                title: 'Todavía no tenés órdenes para liquidar',
                description: etfsPendientes.length
                  ? `Tu autorización como AP en ${etfsPendientes.join(', ')} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder cargar órdenes y seguir su liquidación acá.`
                  : 'No tenés ETF autorizados como AP. Para operar uno, su Emisor tiene que solicitar tu autorización y Caja, aprobarla.',
              }
            : {
                title: 'Todavía no hay instrucciones en este ciclo',
                description: `Nasdaq las informa a medida que las carga. Las de ${etf?.id ?? 'tu ETF'} aparecen acá.`,
                actionLabel: 'Ver órdenes',
                onAction: () => navigate('/ordenes'),
              }),
          filteredTitle: 'No hay instrucciones con estos filtros',
          filteredDescription: 'Probá con otros filtros o quitalos para ver todo el ciclo.',
          filteredActionLabel: 'Quitar filtros',
        }}
      />
    </>
  )
}
