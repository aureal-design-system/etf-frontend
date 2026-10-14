/**
 * ETF Mercado Primario — Centro de notificaciones · arquetipo listado con filtros
 *
 * FUENTE
 *   F09-notificaciones-y-alertas.md. HU-5.3, HU-5.4, HU-1.2, HU-0.1.
 *
 * REQUERIMIENTO
 *   «Avisar a cada rol de los eventos que requieren su atención… Cada
 *   notificación lleva directo al lugar donde se actúa.» · «"Marcar todas
 *   como leídas" y "Ver todas" (/notificaciones, con filtros por tipo y
 *   estado leído).»
 *
 * FICHA
 *   Actor: los tres roles · Cardinalidad: muchos · Grupos: Requiere acción /
 *   Informativas · Filtros: tipo, leída · Acción de fila: «Ir» (la marca
 *   leída y navega) · Acción global: «Marcar todas como leídas».
 *
 * CONTENIDO
 *   Grupos → Tabs · Grilla → Table con severidad (ícono + texto, nunca sólo color).
 *
 * TRAZABILIDAD
 *   «Tocar una notificación la marca leída y navega al destino» → onRowClick
 *   «Sin notificaciones: "No tenés notificaciones."» → emptyState
 *   «Error al cargar: mensaje + Reintentar; la app sigue usable» → error de la Table
 *   «El destino ya no está en el alcance» → el guard de la ruta lleva a Acceso denegado
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Table, Tabs, Tag } from '../../components/ui'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import useCarga from '../../components/useCarga'
import { useToast } from '../../components/Toaster'
import { useAuth } from '../../auth/AuthContext'
import { etfApi } from '../../services/etfApi'
import { clock } from '../../services/clock'
import { SEVERIDADES, TONOS } from '../../domain/statusCatalog'
import { aDate, fmtHace } from '../../domain/format'

const TIPOS = { PCF: 'PCF', ORDEN: 'Orden', AUTORIZACION: 'Autorización' }

export default function NotificacionesPage() {
  const { rol } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [grupo, setGrupo] = useState('accion')
  const carga = useCarga(() => etfApi.getNotificaciones(), [rol], { vivo: true, cadaMs: 60000 })
  const todas = carga.datos ?? []
  const accion = todas.filter((n) => n.requiereAccion)
  const filas = grupo === 'accion' ? accion : grupo === 'info' ? todas.filter((n) => !n.requiereAccion) : todas
  const noLeidas = todas.filter((n) => !n.leida)
  const ahora = clock.now()

  const abrir = async (n) => {
    await etfApi.marcarLeida(n.id)
    navigate(n.destino)
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Panel', ruta: '/panel' }, { label: 'Notificaciones' }]}
        titulo="Notificaciones"
        subtitulo="Eventos que necesitan tu atención: PCF rechazado, órdenes diferidas, caídas o en falla y resultado de las autorizaciones."
      />

      <div className="layout-span-12">
        <Tabs
          label="Grupos de notificaciones"
          value={grupo}
          onChange={setGrupo}
          items={[
            { id: 'accion', label: `Requiere acción (${accion.length})`, panelId: 'tabla-notificaciones' },
            { id: 'info', label: 'Informativas', panelId: 'tabla-notificaciones' },
            { id: 'todas', label: 'Todas', panelId: 'tabla-notificaciones' },
          ]}
        />
      </div>

      <Table
        key={grupo}
        id="tabla-notificaciones"
        role="tabpanel"
        title={grupo === 'accion' ? 'Requieren tu acción' : grupo === 'info' ? 'Informativas' : 'Todas'}
        subtitle={`${noLeidas.length} sin leer. Tocá una para ir a resolverla.`}
        secondaryActions={[
          {
            label: 'Marcar todas como leídas',
            icon: <Icon name="done_all" />,
            disabled: !noLeidas.length,
            onClick: async () => {
              await etfApi.marcarTodasLeidas(noLeidas.map((n) => n.id))
              toast.mostrar({ estado: 'positive', titulo: 'Marcaste todas como leídas.' })
            },
          },
        ]}
        loading={carga.cargando ? 'skeleton' : false}
        error={carga.error ? { title: 'No pudimos cargar las notificaciones.', description: carga.error.message, onRetry: carga.recargar } : null}
        filters={[
          { id: 'tipo', columnId: 'tipo', label: 'Tipo', type: 'select', options: Object.values(TIPOS) },
          { id: 'leida', columnId: 'leida', label: 'Estado', type: 'select', options: ['Sin leer', 'Leída'] },
        ]}
        columns={[
          {
            id: 'severidad',
            header: 'Severidad',
            type: 'status',
            accessor: (r) => SEVERIDADES[r.severidad].label,
            sortValue: (r) => ['danger', 'warning', 'info', 'success'].indexOf(r.severidad),
            cell: (r) => (
              <Tag color={TONOS[SEVERIDADES[r.severidad].tono].color} icon={<Icon name={SEVERIDADES[r.severidad].icono} />}>
                {SEVERIDADES[r.severidad].label}
              </Tag>
            ),
          },
          {
            id: 'titulo',
            header: 'Notificación',
            maxWidth: '36rem',
            cell: (r) => (
              <span className="etf-notif">
                <span className={r.leida ? 'etf-notif__titulo' : 'etf-notif__titulo etf-notif__titulo--nueva'}>{r.titulo}</span>
                <span className="etf-nota">{r.texto}</span>
              </span>
            ),
          },
          { id: 'tipo', header: 'Tipo', accessor: (r) => TIPOS[r.tipo] },
          { id: 'at', header: 'Cuándo', sortValue: (r) => aDate(r.at).getTime(), cell: (r) => fmtHace(r.at, ahora) },
          { id: 'leida', header: 'Estado', accessor: (r) => (r.leida ? 'Leída' : 'Sin leer') },
        ]}
        initialSort={{ columnId: 'at', direction: 'desc' }}
        data={filas}
        pagination={filas.length > 10}
        getRowId={(r) => r.id}
        getRowLabel={(r) => r.titulo}
        onRowClick={abrir}
        rowActions={(r) => [{ label: 'Ir a resolver', icon: <Icon name="arrow_forward" />, onClick: () => abrir(r) }]}
        emptyState={
          todas.length === 0
            ? { title: 'No tenés notificaciones.', description: 'Cuando haya un evento que te toque, lo vas a ver acá.', illustrationType: 'no notification', filteredTitle: 'Ninguna notificación coincide con los filtros.' }
            : {
                title: grupo === 'accion' ? 'Nada requiere tu acción por ahora.' : 'No hay notificaciones informativas.',
                description: `Tenés ${todas.length} ${todas.length === 1 ? 'notificación' : 'notificaciones'} en total: mirá la pestaña «Todas».`,
                illustrationType: 'no notification',
                filteredTitle: 'Ninguna notificación coincide con los filtros.',
              }
        }
      />
    </>
  )
}
