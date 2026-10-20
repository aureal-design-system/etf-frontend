/**
 * ETF Mercado Primario — Historial de PCF · arquetipo listado con filtros
 *
 * FUENTE
 *   F02 «Flujo — ver historial (Emisor, Caja)».
 *
 * REQUERIMIENTO
 *   «Filtros: ETF (dentro del alcance) y rango de fechas (default: últimos
 *   30 días). Tabla: fecha, versión, hora de recepción, estado, motivo de
 *   rechazo, estado de distribución. Tocar una fila abre esa versión en
 *   modo lectura.» + «A la tabla de PCF agregale el ícono en la columna de
 *   acciones y este modal de historial de detalle de PCF» (Figma 2218:951).
 *
 * FICHA
 *   Actor: Emisor / Caja · Objetivo: consultar versiones · Cardinalidad: muchos ·
 *   Acción de fila: ícono de documento «Ver detalle del PCF» → DetallePcfModal
 *   (Modal XL, sólo lectura) · Filtros: ETF, desde/hasta, estado. La fila ya
 *   no navega a la página de la versión: el detalle se ve sin salir del
 *   historial, como en Órdenes.
 *
 * CONTENIDO
 *   Table con filtros del kit (dateRange de dos campos + multiselect de
 *   estado), fila clickeable, StatusBadge en estado y distribución.
 *   ETF → ButtonDropdown en el encabezado (cambia de ruta).
 *
 * SUPUESTOS
 *   - El rango por defecto (30 días) es un filtro de la Table, editable ← F02 «default: últimos 30 días».
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Retención del historial (TODO-NEGOCIO).
 */
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ButtonDropdown, Table } from '../../../shared/ui'
import { usePcfHistorial } from '../hooks/usePcf'
import DetallePcfModal from '../components/DetallePcfModal'
import HistorialPcfAp from '../components/HistorialPcfAp'
import HistorialPcfEmisor from '../components/HistorialPcfEmisor'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import { useAuth } from '../../auth/AuthProvider'
import { clock } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_DISTRIBUCION, ESTADOS_PCF } from '../../../domain/pcf/estados'
import { aDate, fmtFecha, fmtHora, isoFecha } from '../../../shared/format/format'

/**
 * Subsección «Historial» de PCF (menú PCF › Historial). Una vista por rol:
 * el AP ve «PCF publicados · últimos 7 días hábiles» (Figma 2218:951,
 * HistorialPcfAp); el Emisor, su propia versión del diseño en alta
 * (HistorialPcfEmisor, HU-1.7); Caja, todas las versiones con su
 * validación y distribución. Todas abren el mismo detalle (DetallePcfModal).
 * Sin ETF en la ruta (`/pcf/historial`, el destino del menú) abre el ETF activo.
 */
export default function PcfHistorialPage() {
  const { etfId } = useParams()
  const { rol } = useAuth()
  if (!etfId) return <HistorialDelEtfActivo />
  if (rol === 'AP') return <HistorialPcfAp key={etfId} etfId={etfId} />
  if (rol === 'EMISOR') return <HistorialPcfEmisor key={etfId} etfId={etfId} />
  return <HistorialPcfVersiones />
}

/** `/pcf/historial` → el historial del ETF activo (o del primero del alcance). */
function HistorialDelEtfActivo() {
  const { scope } = useAuth()
  const disponibles = scope('pcf.historial')
  const [activo] = useEtfActivo(disponibles)
  const destino = activo ?? disponibles[0]
  return <Navigate to={destino ? `/pcf/${destino}/historial` : '/acceso-denegado'} replace />
}

function HistorialPcfVersiones() {
  const { etfId } = useParams()
  const { scope } = useAuth()
  const navigate = useNavigate()
  const carga = usePcfHistorial(etfId)
  const [detalle, setDetalle] = useState<string | null>(null)

  const hoy = clock.now()
  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - REGLAS.HISTORIAL_DIAS_DEFAULT)
  const etfs = scope('pcf.historial')

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF del día', ruta: '/pcf' }, { label: etfId, ruta: `/pcf/${etfId}` }, { label: 'Historial' }]}
        titulo={`Historial de PCF — ${etfId}`}
        subtitulo="Todas las versiones recibidas, con su estado de validación y de distribución a BYMA. Con el ícono de cada fila ves el detalle de esa versión."
        acciones={
          etfs.length > 1 && (
            <ButtonDropdown
              size="small"
              label={`ETF: ${etfId}`}
              options={etfs.map((id) => ({ label: id, selected: id === etfId }))}
              onSelect={(id) => navigate(`/pcf/${id}/historial`)}
            />
          )
        }
      />
      <Table
        key={etfId}
        title="Versiones"
        subtitle={`Por defecto, los últimos ${REGLAS.HISTORIAL_DIAS_DEFAULT} días.`}
        loading={carga.isLoading ? 'skeleton' : carga.isRefetching ? 'refresh' : false}
        error={carga.error ? { title: 'No pudimos cargar el historial.', description: carga.error.message, onRetry: carga.refetch } : null}
        filters={[
          { id: 'desde', columnId: 'fecha', label: 'Desde', type: 'date', operator: 'from', groupLabel: 'Fecha' },
          { id: 'hasta', columnId: 'fecha', label: 'Hasta', type: 'date', operator: 'to' },
          {
            id: 'estado',
            columnId: 'estado',
            label: 'Estado',
            type: 'multiselect',
            options: Object.entries(ESTADOS_PCF)
              .filter(([k]) => k !== 'SIN_PCF')
              .map(([value, d]) => ({ value, label: d.label })),
          },
        ]}
        defaultState={{ filters: { desde: fmtFecha(isoFecha(desde)) }, pageSize: 10 }}
        columns={[
          { id: 'fecha', header: 'Fecha', type: 'date', accessor: (r) => fmtFecha(r.fecha) },
          { id: 'version', header: 'Versión', type: 'number', cell: (r) => `v${r.version}` },
          { id: 'recibidoAt', header: 'Recepción', cell: (r) => fmtHora(r.recibidoAt), sortValue: (r) => aDate(r.recibidoAt).getTime() },
          {
            id: 'estado',
            header: 'Estado',
            type: 'status',
            cell: (r) => (
              <span className="etf-celda-estado">
                <StatusBadge catalogo={ESTADOS_PCF} estado={r.estado} />
                {r.esVigente && <span className="etf-nota">Vigente</span>}
              </span>
            ),
          },
          { id: 'motivoRechazo', header: 'Motivo', cell: (r) => r.motivoRechazo ?? '—', maxWidth: '28rem' },
          {
            id: 'distribucion',
            header: 'Distribución',
            type: 'status',
            cell: (r) => (r.distribucion ? <StatusBadge catalogo={ESTADOS_DISTRIBUCION} estado={r.distribucion} /> : '—'),
          },
        ]}
        data={carga.data ?? []}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `PCF del ${fmtFecha(r.fecha)} versión ${r.version}`}
        rowActions={(r) => [{ label: 'Ver detalle del PCF', icon: <Icon name="description" />, onClick: () => setDetalle(r.id) }]}
        emptyState={{ title: 'No hay versiones en ese rango.', description: 'Ampliá el rango de fechas.', filteredTitle: 'Ninguna versión coincide con los filtros.' }}
      />

      {detalle && <DetallePcfModal key={detalle} pcfId={detalle} onCerrar={() => setDetalle(null)} />}
    </>
  )
}
