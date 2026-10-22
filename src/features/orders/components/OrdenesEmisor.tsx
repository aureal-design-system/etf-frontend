/**
 * ETF Mercado Primario — Órdenes de los AP (Emisor) · arquetipo listado con filtros
 *
 * FUENTE
 *   Capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL:
 *   «Órdenes de los AP» (con datos, filtro AP sin resultados, error de
 *   carga), el panel de notificaciones abierto y el detalle de una orden.
 *   HU-2.7, HU-6.1, R1, R6, R7. Fidelidad: alta.
 *
 * REQUERIMIENTO
 *   HU-2.7 «Como Emisor quiero consultar las órdenes cargadas por los AP de
 *   mis ETF, para supervisar la operatoria de mis instrumentos.» «Mismo
 *   listado que HU-2.6 con una columna adicional "AP". Sin "Nueva orden" ni
 *   acciones de modificación o baja: la única acción es "Ver detalle".»
 *
 * FICHA
 *   Actor: Emisor · Objetivo: consultar · Entidad: orden de un AP del ETF
 *   activo · Cardinalidad: muchas · Acciones: «Ver historial» (cabecera de
 *   la tabla) · De fila: ícono de documento → OrdenEmisorModal ·
 *   Filtros: uno por columna (Chips + buscador + Drawer).
 *   Pantalla propia del Emisor: la del AP es OrdenesAp; la de Caja,
 *   OrdenesGestion (OrdenesPage).
 *
 * CHROME
 *   Header / Sidebar (Órdenes › Órdenes) / Footer → AppLayout.
 *
 * CONTENIDO (en el orden de las capturas)
 *   Migas «Inicio › Órdenes» (sin título visible, como la captura; <h1>
 *     oculto para lectores) · selector «ETF activo» sólo con más de un ETF
 *   Ventana de carga de los AP → Message del kit (avisoVentanaEmisor)
 *   «Órdenes de los AP» + «Creaciones y destrucciones cargadas por los AP
 *     de ARGBL · solo consulta» + «Ver historial» → Table del kit
 *     (tablaOrdenesEmisor)
 *   Detalle → OrdenEmisorModal. También se abre desde una notificación:
 *     `/ordenes/:id` del Emisor redirige a `/ordenes?orden=:id`.
 *
 * ESTADOS
 *   Carga → skeleton de la Table
 *   Sin órdenes → EmptyState «Los AP de … todavía no cargaron órdenes»
 *   Filtro sin resultados → «No hay órdenes para este filtro» + «Quitar filtros»
 *   Error sin datos → ErrorState de la Table «No pudimos cargar las órdenes»
 *     + «Reintentar» (captura)
 *   Error de una recarga con datos → Alert warning (AlertaDeCarga), nunca Toast
 *   Probar: «Hora simulada › Simular error de carga».
 *
 * TRAZABILIDAD
 *   HU-2.7 «columna adicional "AP"» → columna + filtro AP (nombre de la entidad)
 *   HU-2.7 «la única acción es "Ver detalle"» → ícono de documento; sin menú
 *   HU-2.7 «no ve órdenes de ETF de otros emisores» → alcance del backend + ETF activo
 *   HU-2.5 «La columna "Edición" muestra "Editable hasta 18:00" o "Vinculante"» → columna Edición
 *   R7 «Fecha y hora siempre en columnas separadas» → Fecha / Hora de registro
 *   HU-2.11 acceso al historial → «Ver historial»
 *
 * SUPUESTOS
 *   - El listado muestra todas las órdenes del ETF activo, como el del AP
 *     (las de hoy y las anteriores); «Ver historial» acota a ruedas
 *     anteriores.                                       ← mismo criterio que el AP
 *   - Selector «ETF activo» sólo si el Emisor tiene más de un ETF (las
 *     capturas son de un Emisor con uno solo).          [no viene del pedido]
 *   - El ErrorState del kit no tiene la ilustración del sobre de la
 *     captura: se usa la de sin conexión.                [hueco del kit]
 */
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAhora } from '../../../core/clock'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { Orden } from '../../../domain/orders/types'
import Icon from '../../../shared/components/Icon'
import { fmtFecha, isoFecha } from '../../../shared/format/format'
import { Message, Table } from '../../../shared/ui'
import { useApsDeEtf } from '../../aps/hooks/useAps'
import AlertaDeCarga from '../../pcf/components/AlertaDeCarga'
import { avisoVentanaEmisor } from '../avisosOrdenesEmisor'
import { useOrdenes } from '../hooks/useOrdenes'
import EncabezadoOrdenesEmisor, { useEtfDelEmisor } from './EncabezadoOrdenesEmisor'
import OrdenEmisorModal from './OrdenEmisorModal'
import { columnasOrdenesEmisor, filtrosOrdenesEmisor, vacioFiltradoEmisor } from './tablaOrdenesEmisor'
import { edicionEnOrdenes } from './tablaOrdenesAp'

export default function OrdenesEmisor() {
  const navigate = useNavigate()
  // Cada 15 s: «Edición» y el aviso cambian solos a las 18:00.
  const ahora = useAhora(15000)
  const [params, setParams] = useSearchParams()
  const { etfId, etfs, reintentarEtfs } = useEtfDelEmisor()
  const ordenes = useOrdenes()
  const aps = useApsDeEtf(etfId)
  // Desde una notificación llega `?orden=CR-0099`; desde la tabla, el ícono de la fila.
  const [abierta, setAbierta] = useState<string | null>(params.get('orden'))

  const lista: Orden[] = (ordenes.data ?? []).filter((o: Orden) => o.etfId === etfId)
  const nombresAps = (aps.data ?? []).filter((a: any) => a.estado === 'ACTIVA').map((a: any) => a.entidad)
  const fechas = lista.map((o) => o.registradaAt.slice(0, 10)).sort()
  const vacioFiltrado = vacioFiltradoEmisor(etfId ?? '')

  const cerrarDetalle = () => {
    setAbierta(null)
    if (params.has('orden')) {
      const p = new URLSearchParams(params)
      p.delete('orden')
      setParams(p, { replace: true })
    }
  }

  return (
    <>
      <EncabezadoOrdenesEmisor titulo="Órdenes de los AP" migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes' }]} etfId={etfId} etfs={etfs} />

      <div className="layout-span-12">
        <Message>{avisoVentanaEmisor(ventanaDe(ahora))}</Message>
      </div>

      {ordenes.data && (
        <AlertaDeCarga
          tipo="recarga"
          que="las órdenes"
          error={ordenes.error}
          onReintentar={() => ordenes.refetch()}
          desactualizado="si un AP cargó, modificó o dio de baja una orden, todavía no lo ves"
        />
      )}

      <Table
        key={etfId ?? 'sin-etf'}
        title="Órdenes de los AP"
        subtitle={`Creaciones y destrucciones cargadas por los AP de ${etfId ?? 'tus ETF'} · solo consulta`}
        primaryAction={{ label: 'Ver historial', onClick: () => navigate('/ordenes/historial') }}
        searchable
        filterDrawer
        filters={filtrosOrdenesEmisor(lista, {
          aps: nombresAps,
          min: fechas[0] ? fmtFecha(fechas[0]) : undefined,
          max: fmtFecha(isoFecha(ahora)),
          ultima: { id: 'edicion', label: 'Edición', valor: (o) => edicionEnOrdenes(o, ahora) },
        })}
        columns={columnasOrdenesEmisor(ahora)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => [{ label: `Ver el detalle de la orden ${o.id}`, icon: <Icon name="description" />, onClick: () => setAbierta(o.id) }]}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        pageSize={10}
        pagination={lista.length > 10}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        // Sin datos, el error ocupa la tabla (captura); con datos, lo avisa el Alert de arriba.
        error={
          ordenes.error && !ordenes.data
            ? {
                title: 'No pudimos cargar las órdenes',
                description: 'Hubo un problema de comunicación con el servicio. Intentá de nuevo en unos segundos.',
                illustrationType: 'no internet',
                onRetry: () => {
                  ordenes.refetch()
                  if (!etfId) reintentarEtfs()
                },
              }
            : null
        }
        emptyState={{
          illustrationType: 'no messages',
          title: `Los AP de ${etfId ?? 'tu ETF'} todavía no cargaron órdenes`,
          description: 'Cuando un AP registre una creación o una destrucción la vas a ver acá, con su estado y hasta cuándo la puede editar.',
          filteredIllustrationType: 'no messages',
          filteredTitle: vacioFiltrado.titulo,
          filteredDescription: vacioFiltrado.descripcion,
          filteredActionLabel: 'Quitar filtros',
          filteredActionIcon: <Icon name="filter_alt_off" />,
        }}
      />

      {abierta && <OrdenEmisorModal key={abierta} ordenId={abierta} orden={lista.find((o) => o.id === abierta)} onCerrar={cerrarDetalle} />}
    </>
  )
}
