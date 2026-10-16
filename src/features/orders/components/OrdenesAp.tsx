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
 *   Acciones: «+ Nueva orden» (modal, primaria de la Table) · De fila: ver
 *   detalle (ícono y click en la fila).
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › Órdenes»
 *   Ventana de carga → Message del kit (avisosOrdenes: cambia con la hora;
 *     17:45–18:00 pasa a Alert warning con cuenta regresiva)
 *   «Órdenes» + subtítulo → PageHeader
 *   Tabla → Table del kit (tablaOrdenesAp): título «Órdenes», «+ Nueva orden»,
 *     un filtro por columna (Chips + buscador + Drawer de filtros, el mismo
 *     diseño que la tabla del PCF), orden por columna, paginación, acción
 *     «Ver detalle»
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
 * SUPUESTOS
 *   - «Registrada» filtra por fecha de registro (que es la T0 de la orden).
 *   - «PCF de referencia» se muestra como PCF-{T0}-{ETF}; el diseño usa
 *     «PCF-D-…» en las destrucciones, pero el PCF es uno solo por día.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { Orden } from '../../../domain/orders/types'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { Alert, Message, Table } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { avisosDeOrdenes } from '../avisosOrdenes'
import { useOrdenes } from '../hooks/useOrdenes'
import NuevaOrdenModal from './NuevaOrdenModal'
import { columnasOrdenesAp, filtrosOrdenesAp } from './tablaOrdenesAp'

export default function OrdenesAp() {
  const navigate = useNavigate()
  // Cada 15 s: la columna «Edición» y el aviso cambian solos al llegar las 18:00.
  const ahora = useAhora(15000)
  const ordenes = useOrdenes()
  const etfs = useInstrumentos('ordenes.cargar')
  const [etfActivo, elegirEtfActivo] = useEtfActivo(etfs.data?.map((e) => e.id))
  const [nuevaOrden, setNuevaOrden] = useState<string | null>(null)
  const { aviso, puedeCargar } = avisosDeOrdenes(ventanaDe(ahora))
  const lista = ordenes.data ?? []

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
        aviso={aviso.componente === 'message' && <div className="etf-ordenes-ap__aviso"><Message>{aviso.texto}</Message></div>}
        titulo="Órdenes"
        subtitulo="Órdenes de creación y destrucción que registraste como AP"
      />

      {aviso.componente === 'alert' && (
        <div className="layout-span-12">
          <Alert feedback={aviso.feedback} size="large" title={aviso.titulo} description={aviso.texto} closeIcon={false} />
        </div>
      )}

      <Table
        title="Órdenes"
        primaryAction={{ label: 'Nueva orden', icon: <Icon name="add" />, disabled: !puedeCargar || !etfs.data?.length, onClick: abrirNuevaOrden }}
        searchable
        filterDrawer
        filters={filtrosOrdenesAp(lista, ahora)}
        columns={columnasOrdenesAp(ahora)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        onRowClick={(o: Orden) => navigate(`/ordenes/${o.id}`)}
        rowActions={(o: Orden) => [{ label: `Ver el detalle de la orden ${o.id}`, icon: <Icon name="description" />, onClick: () => navigate(`/ordenes/${o.id}`) }]}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        pageSize={10}
        pageSizeOptions={[10, 20]}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        error={ordenes.error ? { title: 'No pudimos cargar tus órdenes.', description: ordenes.error.message, onRetry: () => ordenes.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          title: 'Todavía no registraste órdenes',
          description: 'Cuando cargues una orden de creación o de destrucción la vas a ver acá, con su estado y hasta cuándo la podés editar.',
          actionLabel: puedeCargar ? 'Nueva orden' : undefined,
          actionIcon: <Icon name="add" />,
          onAction: abrirNuevaOrden,
          filteredTitle: 'Ninguna orden coincide con los filtros.',
          filteredDescription: 'Probá con otro ETF, estado, fecha o tipo, o limpiá los filtros.',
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
          onCerrar={() => setNuevaOrden(null)}
        />
      )}
    </>
  )
}
