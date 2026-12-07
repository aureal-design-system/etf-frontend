/**
 * ETF Mercado Primario — Historial de órdenes · arquetipo listado con filtros
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta»: «Historial de órdenes» (2234:17218) y
 *   su modal de detalle (2236:10761). Desde «Ver todas» del Inicio: D4
 *   «Historial de órdenes · últimos 7 días hábiles» (2465:7162).
 *
 * REQUERIMIENTO
 *   «Haceme una subsección de Historial dentro de Órdenes donde se vea la
 *   tabla de Figma con la modal de vista del action icon. Cambiá lo único:
 *   el Registrada por fecha de registro con un datepicker; no saques el dato
 *   de hora, eso como otro filtro. Y que muestre hasta los últimos 3 meses.»
 *
 * FICHA
 *   Actor: AP (sus órdenes; Emisor y Caja tienen su historial de consulta,
 *   OrdenesHistorialConsulta) · Objetivo: consultar órdenes de ruedas anteriores · Entidad:
 *   orden · Acción de fila: ícono de documento → OrdenModal en modo historial
 *   (sólo consulta, «Cerrar») · Filtros: uno por columna (Chips + buscador +
 *   Drawer), «Fecha de registro» con un solo calendario de rango (el Chip
 *   abre el Calendar del kit) y «Hora de registro» como columna y filtro.
 *
 * CONTENIDO
 *   Migas «Inicio › Órdenes › Historial» (sin título de página: el título es
 *     el de la tabla, como en el frame; un <h1> oculto para lectores)
 *   «Historial de órdenes» + «Órdenes de los últimos 3 meses registradas
 *     como AP» → Table del kit (columnasHistorialOrdenes), con «Exportar CSV»
 *     (las filas filtradas y ordenadas, las columnas visibles)
 *
 * DATOS
 *   useOrdenes({ desde, hasta }) → GET /api/orders?desde=&hasta= (T0 de las
 *   ruedas anteriores, últimos 3 meses). Mismo contrato que «Órdenes».
 *
 * SUPUESTOS
 *   - «Últimos 3 meses» = desde la misma fecha de hace 3 meses hasta el día
 *     hábil anterior a hoy (las órdenes de hoy están en «Órdenes»).
 *   - D4: «Ver todas» del Inicio llega con `?desde=&hasta=` (ISO, los
 *     últimos 7 días hábiles) y `&etf=` (el ETF activo), y la tabla abre con
 *     ese rango aplicado en «Fecha de registro» y ese ETF en «ETF»: las
 *     mismas órdenes que contó el Inicio. El frame lo dice en el subtítulo
 *     («· ARGBL»); acá es un filtro, así se puede quitar. Si el rango llega
 *     hasta hoy, la consulta incluye las órdenes de hoy, como en el frame.
 *   - «Hora de registro» es una sola rueda HH · MM · SS («solo uno, no
 *     desde / hasta»): muestra las órdenes registradas a esa hora (el dato
 *     viene en HH:MM, así que 14:30:00 trae las de las 14:30). Abre en
 *     10:30:00, el inicio de la ventana de carga.
 */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { clock } from '../../../core/clock'
import { anteriorHabil } from '../../../domain/jornada/calendario'
import type { Orden } from '../../../domain/orders/types'
import Icon from '../../../shared/components/Icon'
import { fmtFecha, isoFecha } from '../../../shared/format/format'
import useIrA from '../../../shared/hooks/useIrA'
import { Breadcrumb, Table } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import OrdenModal from '../components/OrdenModal'
import OrdenesHistorialConsulta from '../components/OrdenesHistorialConsulta'
import { columnasHistorialOrdenes, filtrosHistorialOrdenes } from '../components/tablaOrdenesAp'
import { useOrdenes } from '../hooks/useOrdenes'
import { liquidacionDeOrden } from '../mensajesOrden'

const TITULO = 'Historial de órdenes'

/** Emisor y Caja: el historial de consulta (30 días, columna AP / ETF · AP; capturas del 20/10 y 22/10/2026). AP: este. */
export default function OrdenesHistorialPage() {
  const { rol } = useAuth()
  return rol === 'AP' ? <HistorialOrdenes /> : <OrdenesHistorialConsulta rol={rol === 'EMISOR' ? 'EMISOR' : 'CAJA'} />
}

function HistorialOrdenes() {
  const { rol } = useAuth()
  const irA = useIrA()
  const [abierta, setAbierta] = useState<string | null>(null)

  // Ruedas anteriores de los últimos 3 meses.
  const hoy = clock.now()
  const hace3Meses = new Date(hoy)
  hace3Meses.setMonth(hace3Meses.getMonth() - 3)
  const desde = isoFecha(hace3Meses)
  // D4: «Ver todas» del Inicio trae su rango (puede llegar hasta hoy).
  const [params] = useSearchParams()
  const esIso = (f: string | null): f is string => !!f && /^\d{4}-\d{2}-\d{2}$/.test(f)
  const pedido = esIso(params.get('desde')) && esIso(params.get('hasta')) ? { desde: params.get('desde')!, hasta: params.get('hasta')! } : null
  const hasta = pedido && pedido.hasta > anteriorHabil(isoFecha(hoy)) ? (pedido.hasta > isoFecha(hoy) ? isoFecha(hoy) : pedido.hasta) : anteriorHabil(isoFecha(hoy))
  const etfPedido = params.get('etf')
  const rangoInicial = pedido
    ? {
        registro: { from: fmtFecha(pedido.desde < desde ? desde : pedido.desde), to: fmtFecha(pedido.hasta > hasta ? hasta : pedido.hasta) },
        ...(etfPedido ? { etf: [etfPedido] } : {}),
      }
    : null

  const ordenes = useOrdenes({ desde, hasta })
  const etfs = useInstrumentos('ordenes.ver')
  const lista = ordenes.data ?? []
  const orden = abierta ? lista.find((o) => o.id === abierta) : undefined

  // WCAG 2.4.2: el título de la pestaña sigue a la ruta (no hay PageHeader con título).
  useEffect(() => {
    document.title = `${TITULO} · ETF Mercado Primario`
  }, [])

  const migas = [
    { label: 'Inicio', href: '/panel', onClick: irA('/panel') },
    { label: 'Órdenes', href: '/ordenes', onClick: irA('/ordenes') },
    { label: 'Historial' },
  ]

  return (
    <>
      <header className="etf-page-header layout-span-12">
        <Breadcrumb items={migas} />
        <h1 className="visually-hidden">{TITULO}</h1>
      </header>

      <Table
        key={pedido ? `${pedido.desde}-${pedido.hasta}-${etfPedido ?? ''}` : 'historial'}
        title={TITULO}
        subtitle={rol === 'AP' ? 'Órdenes de los últimos 3 meses registradas como AP' : 'Órdenes de ruedas anteriores de tu alcance · últimos 3 meses'}
        searchable
        filterDrawer
        exportable={{ archivo: `historial-ordenes-mis-etf-${isoFecha(hoy)}` }}
        filters={filtrosHistorialOrdenes(lista, liquidacionDeOrden, { min: fmtFecha(desde), max: fmtFecha(hasta) })}
        columns={columnasHistorialOrdenes(liquidacionDeOrden)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => [{ label: `Ver el detalle de la orden ${o.id}`, icon: <Icon name="description" />, onClick: () => setAbierta(o.id) }]}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        defaultState={rangoInicial ? { filters: rangoInicial } : undefined}
        pageSize={10}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        error={ordenes.error ? { title: 'No pudimos cargar el historial de órdenes.', description: ordenes.error.message, onRetry: () => ordenes.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          title: 'No hay órdenes en los últimos 3 meses',
          description: 'Las órdenes de ruedas anteriores aparecen acá con cómo terminaron: liquidadas, caídas o dadas de baja. Las de hoy están en «Órdenes».',
          filteredTitle: 'Ninguna orden coincide con los filtros.',
          filteredDescription: 'Probá con otra fecha, estado o tipo, o limpiá los filtros.',
        }}
      />

      {orden && <OrdenModal key={orden.id} orden={orden} modo="ver" historial etfs={etfs.data} onCerrar={() => setAbierta(null)} />}
    </>
  )
}
