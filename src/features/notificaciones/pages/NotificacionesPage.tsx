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
 *
 * SUPUESTOS
 *   - «Requiere acción»: lo que tenés que hacer o revisar, con el mismo
 *     criterio que «Para hoy» del Inicio (lo decide el backend,
 *     `requiereAccion`). El subtítulo y el vacío hablan de la pestaña que
 *     se ve, no del total.
 *   - Una notificación sin destino (`destino: null`, p. ej. «Caja aprobó a
 *     X en ARGTR» para el Emisor) no navega: tocarla sólo la marca leída.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Table, Tabs, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useMarcarLeida, useMarcarTodasLeidas, useNotificaciones } from '../hooks/useNotificaciones'
import { clock } from '../../../core/clock'
import { SEVERIDADES, TONOS } from '../../../shared/components/tonos'
import { aDate, fmtHace } from '../../../shared/format/format'

const TIPOS = { PCF: 'PCF', ORDEN: 'Orden', AUTORIZACION: 'Autorización' }

export default function NotificacionesPage() {
  const { rol } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [grupo, setGrupo] = useState('accion')
  const carga = useNotificaciones()
  const marcarLeida = useMarcarLeida()
  const marcarTodasLeidas = useMarcarTodasLeidas()
  const todas = carga.data ?? []
  const accion = todas.filter((n) => n.requiereAccion)
  const informativas = todas.filter((n) => !n.requiereAccion)
  const filas = grupo === 'accion' ? accion : grupo === 'info' ? informativas : todas
  const noLeidas = todas.filter((n) => !n.leida)
  const sinLeerDeLaPestana = filas.filter((n) => !n.leida).length
  const ahora = clock.now()

  const abrir = async (n) => {
    if (!n.leida) await marcarLeida.mutateAsync(n.id)
    if (n.destino) navigate(n.destino)
  }

  // Lo que dice el subtítulo, según la pestaña que se ve.
  const sinLeer = sinLeerDeLaPestana === 0 ? 'Todas leídas' : `${sinLeerDeLaPestana} sin leer`
  const subtitulo =
    grupo === 'accion'
      ? accion.length
        ? `${sinLeer}. Lo que tenés que resolver o revisar; tocá una para ir.`
        : 'Lo que tenés que resolver o revisar va a aparecer acá.'
      : grupo === 'info'
        ? informativas.length
          ? `${sinLeer}. Avisos para que estés al tanto; no requieren que hagas nada.`
          : 'Los avisos que no requieren que hagas nada van a aparecer acá.'
        : `${sinLeer} de ${todas.length}.`

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Notificaciones' }]}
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
            { id: 'info', label: `Informativas (${informativas.length})`, panelId: 'tabla-notificaciones' },
            { id: 'todas', label: `Todas (${todas.length})`, panelId: 'tabla-notificaciones' },
          ]}
        />
      </div>

      <Table
        key={grupo}
        id="tabla-notificaciones"
        role="tabpanel"
        title={grupo === 'accion' ? 'Requieren tu acción' : grupo === 'info' ? 'Informativas' : 'Todas'}
        subtitle={subtitulo}
        secondaryActions={[
          {
            label: 'Marcar todas como leídas',
            icon: <Icon name="done_all" />,
            disabled: !noLeidas.length,
            onClick: async () => {
              await marcarTodasLeidas.mutateAsync(noLeidas.map((n) => n.id))
              toast.mostrar({ estado: 'positive', titulo: 'Marcaste todas como leídas.' })
            },
          },
        ]}
        loading={carga.isLoading ? 'skeleton' : false}
        error={carga.error ? { title: 'No pudimos cargar las notificaciones.', description: carga.error.message, onRetry: carga.refetch } : null}
        filters={[
          { id: 'tipo', columnId: 'tipo', label: 'Tipo', type: 'select', options: Object.values(TIPOS) },
          { id: 'leida', columnId: 'leida', label: 'Estado', type: 'select', options: ['Sin leer', 'Leída'] },
        ]}
        columns={[
          {
            id: 'severidad',
            header: 'Severidad',
            align: 'center',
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
        rowActions={(r) =>
          r.destino
            ? [{ label: r.requiereAccion ? 'Ir a resolver' : 'Ver detalle', icon: <Icon name="arrow_forward" />, onClick: () => abrir(r) }]
            : r.leida
              ? []
              : [{ label: 'Marcar como leída', icon: <Icon name="done" />, onClick: () => abrir(r) }]
        }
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
