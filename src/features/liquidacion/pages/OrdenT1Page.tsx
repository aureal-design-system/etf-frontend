/**
 * ETF Mercado Primario — Detalle de la orden desde el Monitor de T1 (AP) ·
 * arquetipo detalle
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», sección «Monitor de T1 · AP»
 *   (2571:1807): D1 «Detalle · orden en curso» (2572:2104), E1 «Detalle ·
 *   liquidación diferida» (2572:2764), E2 «Detalle · diferencia en el
 *   matching» (2573:1407), E3 «Detalle · destrucción reprogramada»
 *   (2573:2128). Se llega con «Ver detalle» de una fila del monitor.
 *
 * FICHA
 *   Actor: AP dueño (Emisor y Caja ven la orden en la modal de su
 *   listado) · Objetivo: entender en qué está la liquidación y qué tiene
 *   que hacer · Entidad: orden · Sólo lectura.
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › Monitor de T1 › CR-0104»
 *   «Orden CR-0104» + Tag de estado · «Creación · ARGBL · 4 UMC ·
 *     registrada el 13/10/2026 a las 4:20 p.m.» → PageHeader
 *   Alerta (alertaT1): E1 error «La liquidación está diferida» · E2
 *     warning «Hay una diferencia en la canasta que entregaste» · E3
 *     warning «La destrucción se reprogramó para el …» (D1: ninguna)
 *   Seguimiento · «Etapas informadas por Nasdaq» → Panel + StatusTracker
 *     HORIZONTAL (creación: Registrada · Vinculante · Canasta matcheada ·
 *     ETF emitido · Liquidada; destrucción: Registrada · Vinculante ·
 *     Verificación · Entrega de canasta · Cancelación de unidades)
 *   Datos de la orden → Panel + KeyValue en una fila de 6 (datosT1)
 *   Instrucciones de liquidación → Table: Paso · Instrucción · Cargada por
 *     · Origen · Destino · Especies · Cash · Matching · Fecha · Hora ·
 *     Estado (Tag); con filtros, buscador y «Exportar CSV» (el frame no
 *     los tiene; pedido del usuario: toda tabla con filtros y exportar)
 *
 * ESTADOS
 *   Carga → skeleton · 404 / 403 → el mismo mensaje, sin «Reintentar» ·
 *   error de red → «No pudimos cargar la orden.» + «Reintentar».
 *
 * RESPONSIVE
 *   Las etapas se reparten el ancho (mínimo 160 px; más angosto, la lista
 *   se desplaza). Los datos pasan de 6 a 3 y a 1 columna.
 */
import { Navigate, useNavigate, useParams } from 'react-router'
import { Alert, ErrorState, Panel, StatusTracker, Table } from '../../../shared/ui'
import PageHeader from '../../../shared/components/PageHeader'
import KeyValue from '../../../shared/components/KeyValue'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import type { Orden } from '../../../domain/orders/types'
import { fmtEntero, fmtFecha, fmtHora12 } from '../../../shared/format/format'
import { useAuth } from '../../auth/AuthProvider'
import { TagEstado } from '../../orders/components/tablaOrdenesAp'
import { useOrden } from '../../orders/hooks/useOrdenes'
import { esOrdenFueraDeAlcance, ordenFueraDeAlcance } from '../../orders/mensajesOrden'
import { alertaT1, columnasT1, datosT1, filtrosDetalleT1, seguimientoT1, type FilaT1 } from '../t1Ap'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

/** Emisor y Caja: la orden se abre en la modal de su listado. */
export default function OrdenT1Page() {
  const { id } = useParams()
  const { rol } = useAuth()
  if (rol !== 'AP') return <Navigate to={`/ordenes?orden=${encodeURIComponent(id ?? '')}`} replace />
  return <OrdenT1 />
}

function OrdenT1() {
  const avisosVisibles = useAvisosVisibles()
  const { id } = useParams()
  const navigate = useNavigate()
  const carga = useOrden(id)
  const migas = [{ label: 'Inicio', ruta: '/panel' }, { label: 'Monitor de T1', ruta: '/liquidacion' }, { label: id ?? '' }]

  if (carga.isLoading) {
    return (
      <>
        <PageHeader migas={migas} titulo={`Orden ${id}`} />
        <Panel size="L" showHeader={false}>
          <Cargando lineas={6} label="Cargando la orden" />
        </Panel>
      </>
    )
  }
  if (carga.error && esOrdenFueraDeAlcance(carga.error)) {
    const mensaje = ordenFueraDeAlcance(id ?? '')
    return (
      <>
        <PageHeader migas={migas} titulo={`Orden ${id}`} />
        <Panel size="L" showHeader={false}>
          <div className="etf-estado-centrado">
            <ErrorState
              size="M"
              illustrationType="error 404"
              title={mensaje.titulo}
              description={mensaje.texto}
              primaryAction="Volver al monitor"
              onPrimary={() => navigate('/liquidacion')}
            />
          </div>
        </Panel>
      </>
    )
  }
  if (carga.error || !carga.data) {
    return (
      <>
        <PageHeader migas={migas} titulo={`Orden ${id}`} />
        <Panel size="L" showHeader={false}>
          <div className="etf-estado-centrado">
            <ErrorSeccion
              error={carga.error}
              titulo="No pudimos cargar la orden."
              onReintentar={carga.refetch}
              secundaria="Volver al monitor"
              onSecundaria={() => navigate('/liquidacion')}
            />
          </div>
        </Panel>
      </>
    )
  }

  const o: Orden = carga.data
  const alerta = alertaT1(o)
  const instrucciones: FilaT1[] = o.derivada.instrucciones.map((i) => ({ ...i, tipo: o.tipo, etfId: o.etfId }))

  return (
    <>
      <PageHeader
        migas={migas}
        titulo={
          <span className="etf-orden-detalle__titulo">
            {`Orden ${o.id}`}
            <TagEstado orden={o} />
          </span>
        }
        tituloDocumento={`Orden ${o.id}`}
        subtitulo={`${TIPOS_ORDEN[o.tipo].label} · ${o.etfId} · ${fmtEntero(o.umc)} UMC · registrada el ${fmtFecha(o.registradaAt)} a las ${fmtHora12(o.registradaAt)}`}
      />

      {avisosVisibles && alerta && (
        <div className="layout-span-12">
          <Alert feedback={alerta.feedback} size="large" title={alerta.titulo} description={alerta.texto} closeIcon={false} />
        </div>
      )}

      <Panel size="L" className="layout-span-12" title="Seguimiento" subtitle="Etapas informadas por Nasdaq">
        <StatusTracker orientation="horizontal" steps={seguimientoT1(o)} aria-label={`Etapas de la orden ${o.id}`} />
      </Panel>

      <Panel size="L" className="layout-span-12" title="Datos de la orden">
        <KeyValue className="etf-orden-t1__datos" items={datosT1(o)} />
      </Panel>

      {o.derivada.estado !== 'CANCELADA' && (
        <Table
          title="Instrucciones de liquidación"
          searchable
          filterDrawer
          filters={filtrosDetalleT1(instrucciones)}
          exportable={{ archivo: `instrucciones-${o.id}` }}
          pagination={false}
          columns={columnasT1({ monitor: false })}
          data={instrucciones}
          getRowId={(r: FilaT1) => r.id}
          getRowLabel={(r: FilaT1) => `paso ${r.paso}`}
          emptyState={{
            illustrationType: 'no data',
            title: 'Todavía no hay instrucciones informadas',
            description: 'Nasdaq las informa cuando empieza el ciclo de liquidación de T1.',
            filteredTitle: 'No hay instrucciones con estos filtros',
            filteredDescription: 'Probá con otros filtros o quitalos para ver todas las instrucciones de la orden.',
            filteredActionLabel: 'Quitar filtros',
          }}
        />
      )}
    </>
  )
}
