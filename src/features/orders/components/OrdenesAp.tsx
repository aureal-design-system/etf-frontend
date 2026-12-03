/**
 * ETF Mercado Primario — Órdenes (AP) · arquetipo listado con filtros
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», Órdenes del AP (captura) y
 *   F06-ordenes-listado-y-detalle.md (comportamiento).
 *
 * REQUERIMIENTO
 *   «Órdenes de creación y destrucción que registraste como AP»: seguirlas,
 *   saber hasta cuándo se pueden editar y en qué estado están, y cargar
 *   una nueva sin salir de la pantalla.
 *
 * FICHA
 *   Actor: AP (sólo sus órdenes: las filtra el backend) · Entidad: orden ·
 *   Acciones: «+ Nueva orden» (modal, primaria de la Table) · De fila: menú
 *   «⋮» (el de la Table del kit, en un Popover para que la celda no lo
 *   recorte) con «Ver detalle», «Modificar» y «Dar de baja», cada una abre
 *   OrdenModal en su modo. Las tres en todas las filas; «Modificar» y «Dar
 *   de baja» deshabilitadas si la orden ya no es editable. La fila no es
 *   clickeable: la página de detalle no está en el diseño de esta sección.
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › Órdenes»
 *   «Órdenes» + subtítulo → PageHeader
 *   17:45–18:00 → Alert warning con cuenta regresiva (avisosOrdenes.alerta)
 *   Tabla → Table del kit (tablaOrdenesAp): título «Órdenes» con el «i» de la
 *     ventana de carga (InfoToggletip, como la tabla del PCF; el texto cambia
 *     con la hora: avisosOrdenes.info), «+ Nueva orden»,
 *     un filtro por columna (Chips + buscador + Drawer de filtros, el mismo
 *     diseño que la tabla del PCF), orden por columna, paginación, acción
 *     de fila → menú «⋮» → OrdenModal (Figma 07b) con confirmación y Toast
 *
 * DATOS
 *   useOrdenes → OrdersRepository → GET /api/orders (contrato.ts). Hoy lo
 *   responde la API mock con las órdenes del maquetado; con el backend real
 *   no cambia nada de esta pantalla (docs/contratos-api/ordenes.md).
 *
 * TRAZABILIDAD
 *   F06 «el AP ve sólo sus órdenes» → alcance resuelto por el backend
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → columna «Edición» (edicionDeOrden)
 *   «Nueva orden» del maquetado → NuevaOrdenModal con selector de ETF
 *
 * ESTADOS
 *   Desde el Inicio («Órdenes de hoy») → abre con «Órdenes del día» y
 *     «Estado» aplicados (filtrosDelInicio); al cambiar los filtros, la URL
 *     deja de traerlos.
 *   AP sin ETF activos (autorización pendiente de Caja) → «Nueva orden»
 *     deshabilitada CON motivo (DisabledReason en el encabezado de la
 *     página: el botón de la Table no lleva motivo) y el vacío explica la
 *     autorización pendiente, sin botón (no hay ETF con el que cargar).
 *   Exportar CSV → las filas filtradas y ordenadas, con las columnas visibles.
 *
 * SUPUESTOS
 *   - «Registrada» filtra por fecha de registro (que es la T0 de la orden).
 *   - «PCF de referencia» se muestra como PCF-{T0}-{ETF}; el diseño usa
 *     «PCF-D-…» en las destrucciones, pero el PCF es uno solo por día.
 */
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAhora } from '../../../core/clock'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { edicionDeOrden } from '../../../domain/orders/orderRules'
import type { Orden } from '../../../domain/orders/types'
import DisabledReason from '../../../shared/components/DisabledReason'
import Icon from '../../../shared/components/Icon'
import InfoToggletip from '../../../shared/components/InfoToggletip'
import PageHeader from '../../../shared/components/PageHeader'
import { isoFecha } from '../../../shared/format/format'
import { Alert, Table } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { avisosDeOrdenes } from '../avisosOrdenes'
import { leerFiltrosDelInicio, sinFiltrosDelInicio, vacioDelInicio, valoresDelInicio } from '../filtrosDelInicio'
import { useOrdenes } from '../hooks/useOrdenes'
import NuevaOrdenModal from './NuevaOrdenModal'
import OrdenModal, { type ModoOrden } from './OrdenModal'
import { columnasOrdenesAp, defEstadoEnOrdenes, filtrosOrdenesAp } from './tablaOrdenesAp'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

export default function OrdenesAp() {
  const avisosVisibles = useAvisosVisibles()
  // Cada 15 s: la columna «Edición» y el aviso cambian solos al llegar las 18:00.
  const ahora = useAhora(15000)
  const ordenes = useOrdenes()
  const etfs = useInstrumentos('ordenes.cargar')
  const { pendientes } = useAuth()
  // Mientras cargan los ETF, la lista vacía: el activo guardado puede ser de otro rol.
  const [etfActivo, elegirEtfActivo] = useEtfActivo(etfs.data?.map((e) => e.id) ?? [])
  const [nuevaOrden, setNuevaOrden] = useState<string | null>(null)
  // Se guarda el id, no la orden: al refrescarse la tabla, la modal muestra el dato nuevo.
  const [ordenAbierta, setOrdenAbierta] = useState<{ id: string; modo: ModoOrden } | null>(null)
  // «Órdenes de hoy» del Inicio: se leen una vez, al entrar (la Table los toma como iniciales).
  const [params, setParams] = useSearchParams()
  const [delInicio] = useState(() => leerFiltrosDelInicio(params))
  const { info, alerta, puedeCargar } = avisosDeOrdenes(ventanaDe(ahora))
  const lista = ordenes.data ?? []
  const orden = ordenAbierta ? lista.find((o) => o.id === ordenAbierta.id) : undefined
  // AP sin ETF activos (p. ej. autorización pendiente de Caja): no hay con qué cargar.
  const sinEtfs = Boolean(etfs.data) && etfs.data.length === 0
  const pendiente = pendientes()[0]
  const motivoSinEtfs = pendiente
    ? `Tu autorización como AP en ${pendiente.etfId} está pendiente de aprobación de Caja.`
    : 'No tenés ETFs activos como AP.'

  /** Si el usuario cambia los filtros, la URL deja de decir los del Inicio. */
  const alCambiarFiltros = () => {
    const p = sinFiltrosDelInicio(params)
    if (p) setParams(p, { replace: true })
  }

  /** «Nueva orden» arranca con el ETF activo o, si no hay, con el primero que tenga PCF válido. */
  const abrirNuevaOrden = () => {
    const disponibles = etfs.data ?? []
    const inicial = etfActivo ?? (disponibles.find((e) => e.pcfHoy.estado === 'VALIDO') ?? disponibles[0])?.id
    if (inicial) setNuevaOrden(inicial)
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes' }]}
        titulo="Órdenes"
        subtitulo="Órdenes de creación y destrucción que registraste como AP"
        // Sin ETF activos, «Nueva orden» sale de la Table (su botón no lleva motivo) y va acá
        // con el motivo a la vista, como en el Inicio («nunca un botón deshabilitado mudo»).
        acciones={
          sinEtfs ? (
            <DisabledReason type="primary" leadingIcon={<Icon name="add" />} motivo={motivoSinEtfs}>
              Nueva orden
            </DisabledReason>
          ) : null
        }
      />

      {avisosVisibles && alerta && (
        <div className="layout-span-12">
          <Alert feedback={alerta.feedback} size="large" title={alerta.titulo} description={alerta.texto} closeIcon={false} />
        </div>
      )}

      <Table
        title={
          <>
            Órdenes
            <InfoToggletip titulo={info.titulo} label={info.titulo}>
              {info.texto}
            </InfoToggletip>
          </>
        }
        primaryAction={sinEtfs ? undefined : { label: 'Nueva orden', icon: <Icon name="add" />, disabled: !puedeCargar || !etfs.data?.length, onClick: abrirNuevaOrden }}
        searchable
        filterDrawer
        exportable={{ archivo: `ordenes-mis-etf-${isoFecha(ahora)}` }}
        filters={filtrosOrdenesAp(lista, ahora, delInicio)}
        defaultState={{ filters: valoresDelInicio(delInicio) }}
        onFiltersChange={alCambiarFiltros}
        columns={columnasOrdenesAp(ahora)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => {
          const editable = edicionDeOrden(o, o.derivada.estado, ahora).editable
          const abrir = (modo: ModoOrden) => () => setOrdenAbierta({ id: o.id, modo })
          // `secondary`: las tres van al menú «⋮» de la fila, sólo texto (sin íconos).
          return [
            { label: 'Ver detalle', secondary: true, onClick: abrir('ver') },
            { label: 'Modificar', secondary: true, disabled: !editable, onClick: abrir('modificar') },
            { label: 'Dar de baja', secondary: true, disabled: !editable, onClick: abrir('baja') },
          ]
        }}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        // Sin «Filas por página»: el pie del frame (TablePagination 3633:23012) no lo tiene.
        pageSize={10}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        error={ordenes.error ? { title: 'No pudimos cargar tus órdenes.', description: ordenes.error.message, onRetry: () => ordenes.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          title: sinEtfs ? (pendiente ? `Tu autorización como AP en ${pendiente.etfId} está pendiente` : 'No tenés ETFs activos como AP') : 'Todavía no registraste órdenes',
          description: sinEtfs
            ? pendiente
              ? `Tu autorización como AP en ${pendiente.etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder cargar órdenes y las vas a ver acá.`
              : 'Para cargar órdenes, el Emisor de un ETF tiene que solicitar tu autorización y Caja aprobarla.'
            : 'Cuando cargues una orden de creación o de destrucción la vas a ver acá, con su estado y hasta cuándo la podés editar.',
          // Sin ETF no hay con qué cargar: el vacío no ofrece el botón (antes no hacía nada).
          actionLabel: puedeCargar && etfs.data?.length ? 'Nueva orden' : undefined,
          actionIcon: <Icon name="add" />,
          onAction: abrirNuevaOrden,
          filteredTitle: 'Ninguna orden coincide con los filtros.',
          filteredDescription: (filtros: Record<string, any>, busqueda?: string) =>
            vacioDelInicio(filtros, (e) => defEstadoEnOrdenes(e as Orden['derivada']['estado'])?.label ?? e, busqueda) ??
            'Probá con otro ETF, estado, fecha o tipo, o limpiá los filtros.',
        }}
      />

      {nuevaOrden && (
        <NuevaOrdenModal
          etfId={nuevaOrden}
          etfs={etfs.data}
          onCambiarEtf={(id) => {
            elegirEtfActivo(id)
            setNuevaOrden(id)
          }}
          onModificarOrden={(id) => {
            setNuevaOrden(null)
            setOrdenAbierta({ id, modo: 'modificar' })
          }}
          onCerrar={() => setNuevaOrden(null)}
        />
      )}

      {orden && ordenAbierta && (
        <OrdenModal key={`${orden.id}-${ordenAbierta.modo}`} orden={orden} modo={ordenAbierta.modo} etfs={etfs.data} onCerrar={() => setOrdenAbierta(null)} />
      )}
    </>
  )
}
