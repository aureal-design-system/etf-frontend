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
 *   modo lectura.»
 *
 * FICHA
 *   Actor: Emisor / Caja · Objetivo: consultar versiones · Cardinalidad: muchos ·
 *   Acción de fila: «Ver versión» (fila clickeable) · Filtros: ETF, desde/hasta, estado.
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
import { useNavigate, useParams } from 'react-router-dom'
import { ButtonDropdown, Table } from '../../components/ui'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import useCarga from '../../components/useCarga'
import { useAuth } from '../../auth/AuthContext'
import { etfApi } from '../../services/etfApi'
import { clock } from '../../services/clock'
import { REGLAS } from '../../config/businessRules'
import { ESTADOS_DISTRIBUCION, ESTADOS_PCF } from '../../domain/statusCatalog'
import { aDate, fmtFecha, fmtHora, isoFecha } from '../../domain/format'

export default function PcfHistorialPage() {
  const { etfId } = useParams()
  const { rol, scope } = useAuth()
  const navigate = useNavigate()
  const carga = useCarga(() => etfApi.getPcfHistorial(etfId), [etfId, rol], { vivo: true })

  const hoy = clock.now()
  const desde = new Date(hoy)
  desde.setDate(desde.getDate() - REGLAS.HISTORIAL_DIAS_DEFAULT)
  const etfs = scope('pcf.historial')

  return (
    <>
      <PageHeader
        migas={[{ label: 'Panel', ruta: '/panel' }, { label: 'PCF del día', ruta: '/pcf' }, { label: etfId, ruta: `/pcf/${etfId}` }, { label: 'Historial' }]}
        titulo={`Historial de PCF — ${etfId}`}
        subtitulo="Todas las versiones recibidas, con su estado de validación y de distribución a BYMA. Tocá una fila para ver esa versión."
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
        loading={carga.cargando ? 'skeleton' : carga.actualizando ? 'refresh' : false}
        error={carga.error ? { title: 'No pudimos cargar el historial.', description: carga.error.message, onRetry: carga.recargar } : null}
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
        data={carga.datos ?? []}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `PCF del ${fmtFecha(r.fecha)} versión ${r.version}`}
        onRowClick={(r) => navigate(`/pcf/${etfId}/version/${r.id}`)}
        rowActions={(r) => [{ label: 'Ver versión', icon: <Icon name="visibility" />, onClick: () => navigate(`/pcf/${etfId}/version/${r.id}`) }]}
        emptyState={{ title: 'No hay versiones en ese rango.', description: 'Ampliá el rango de fechas.', filteredTitle: 'Ninguna versión coincide con los filtros.' }}
      />
    </>
  )
}
