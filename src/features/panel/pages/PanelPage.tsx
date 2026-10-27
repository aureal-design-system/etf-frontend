/**
 * ETF Mercado Primario — Panel · arquetipo home / dashboard con lateral
 *
 * FUENTE
 *   F01-panel.md (requerimiento en texto). Fidelidad visual: baja (ASCII).
 *
 * REQUERIMIENTO
 *   «Que cada usuario, al entrar, sepa qué está pasando hoy y qué tiene que
 *   hacer, sin buscar… cada bloque responde una pregunta concreta del rol
 *   y lleva a la pantalla donde se actúa.»
 *
 * FICHA
 *   Actor: Emisor / AP / Caja · Objetivo: orientarse y actuar ·
 *   Bloques: estado del día, «Para hoy» (máx. 5), PCF de hoy por ETF,
 *   contadores de órdenes · Acción primaria (AP): «Nueva orden».
 *
 * CHROME
 *   AppShell (Header, Sidebar active=Panel).
 *
 * LAYOUT
 *   Principal span 8 («Para hoy», «PCF de hoy») + lateral span 4
 *   («Órdenes de hoy»), columnas independientes (skill §6.10). En S la
 *   lateral pasa debajo.
 *
 * CONTENIDO
 *   Estado del día → subtítulo del PageHeader
 *   Alertas críticas sin abrir (Caída, Falla total) → Alert error large (F09)
 *   Para hoy → Table M estática: Prioridad (Tag) · Tarea · Button tertiary
 *   PCF de hoy → Panel M + Card S por ETF (estado primero, en el Tag)
 *   Un único ETF → la tarjeta se completa con las 5 posiciones principales (Table estática)
 *   Contadores → Table S estática: Link por estado (abre Órdenes filtrado) · cantidad
 *   AP sin ETFs activos → Panel L + EmptyState M
 *
 * ESTADOS
 *   Cada bloque carga independiente (Skeleton) y, si falla, muestra su
 *   ErrorState con Reintentar; los demás bloques se siguen viendo.
 *   Día no hábil → «Para hoy» lo dice y lleva al Cronograma.
 *
 * TRAZABILIDAD
 *   «Para hoy: lista corta (máximo 5)» → getTareasPendientes().slice(0, 5)
 *   «Si no hay nada: "No tenés tareas pendientes por ahora." con link a Órdenes» → emptyState de la Table
 *   «tocar un contador abre Órdenes con ese filtro aplicado» → /ordenes?estado=…
 *   «Los eventos danger… muestran un banner persistente en el Panel hasta que se abren» (F09) → Alert
 *   «AP sin ETFs activos: explicación, quién la aprueba (Caja) y link a Cronograma» → EmptyState
 *
 * SUPUESTOS
 *   - Emisor con más de un ETF: «Órdenes de hoy» cuenta las del ETF activo
 *     (el mismo que muestra Órdenes, adonde lleva cada contador) y lo dice
 *     en el subtítulo. Si contara todos sus ETF, el número no coincidiría
 *     con la lista que abre.
 *   - «Nueva orden ▾» es un ButtonDropdown (tertiary) con Creación /
 *     Destrucción: el kit no tiene Button primary con opciones ← F01 «[Nueva orden ▾]».
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Qué métricas de cumplimiento de horarios T0/T1 quiere ver negocio (F01, puntos abiertos).
 */
import { useNavigate } from 'react-router'
import { useMarcarRechazoVisto } from '../../aps/hooks/useAps'
import { useMarcarLeida, useNotificaciones } from '../../notificaciones/hooks/useNotificaciones'
import { useContadores, usePcfDeHoy, useTareas } from '../hooks/usePanel'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { Alert, Button, ButtonDropdown, Card, Link, Panel, Table, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import DisabledReason from '../../../shared/components/DisabledReason'
import useIrA from '../../../shared/hooks/useIrA'
import { Cargando, ErrorSeccion, Vacio } from '../../../shared/components/EstadoSeccion'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_PCF } from '../../../domain/pcf/estados'
import { TONOS } from '../../../shared/components/tonos'
import { fmtDiaLargoTitulo, fmtDuracion, fmtHora, fmtMonto, fmtNumero, fmtPct, isoFecha } from '../../../shared/format/format'
import { textoVentana, ventanaDe } from '../../../domain/jornada/ventana'

/** Prioridad de una tarea de «Para hoy»: el color nunca va solo (Tag con ícono y texto). */
const PRIORIDAD = { danger: 'Urgente', warning: 'Atención', info: 'Aviso' }

const CONTADORES = [
  { id: 'registradas', label: 'Registradas', estados: 'REGISTRADA' },
  { id: 'vinculantes', label: 'Vinculantes', estados: 'VINCULANTE' },
  { id: 'enLiquidacion', label: 'En liquidación', estados: 'PENDIENTE_ENTREGA,CANASTA_MATCHEADA,ETF_EMITIDO,PENDIENTE_VERIFICACION,VERIFICADA,PENDIENTE_FONDEO' },
  { id: 'liquidadas', label: 'Liquidadas o cerradas', estados: 'LIQUIDADA,CERRADA' },
  { id: 'diferidas', label: 'Diferidas o reprogramadas', estados: 'DIFERIDA,REPROGRAMADA' },
  { id: 'fallidas', label: 'Caídas o con falla total', estados: 'CAIDA,FALLA_TOTAL' },
]

export default function PanelPage() {
  const { rol, can, scope, pendientes } = useAuth()
  const navigate = useNavigate()
  const irA = useIrA()
  const ahora = useAhora(30000)
  const v = ventanaDe(ahora)

  const tareas = useTareas()
  const pcfs = usePcfDeHoy()
  // Emisor con varios ETF: Órdenes muestra uno (el activo); los contadores también.
  const etfsOrdenes = useInstrumentos('ordenes.ver', { vivo: false })
  const idsOrdenes = rol === 'EMISOR' ? etfsOrdenes.data?.map((e) => e.id) : undefined
  const [etfGuardado] = useEtfActivo(idsOrdenes ?? [])
  const etfContadores = idsOrdenes && idsOrdenes.length > 1 ? (etfGuardado ?? idsOrdenes[0]) : null
  // Espera a saber cuál es (si la lista falla, cuenta todos: mejor que nada).
  const contadores = useContadores(etfContadores, { enabled: rol !== 'EMISOR' || !etfsOrdenes.isPending })
  const notificaciones = useNotificaciones()
  const marcarLeida = useMarcarLeida()
  const marcarRechazoVisto = useMarcarRechazoVisto()

  const sinAlcance = rol === 'AP' && scope('pcf.ver').length === 0
  const pendiente = pendientes()[0]
  const criticas = (notificaciones.data ?? []).filter((n) => n.severidad === 'danger' && !n.leida && n.tipo === 'ORDEN')

  const subtitulo = `${fmtDiaLargoTitulo(isoFecha(ahora))} · ${textoVentana(v)}${v.fase === 'ABIERTA' ? ` (faltan ${fmtDuracion(v.restanteMs)})` : ''}`

  const accionPrincipal =
    rol === 'AP' && !sinAlcance ? (
      v.abierta ? (
        <ButtonDropdown
          label="Nueva orden"
          options={['Orden de creación', 'Orden de destrucción']}
          onSelect={(o) => navigate(o === 'Orden de creación' ? '/ordenes/nueva/creacion' : '/ordenes/nueva/destruccion')}
        />
      ) : (
        <DisabledReason type="primary" motivo={`Las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE} de días hábiles.`}>
          Nueva orden
        </DisabledReason>
      )
    ) : null

  if (sinAlcance) {
    return (
      <>
        <PageHeader titulo="Inicio" subtitulo={subtitulo} />
        <Panel size="L" title="Todavía no podés operar">
          <div className="etf-estado-centrado">
            <Vacio
              ilustracion="no event"
              titulo={pendiente ? `Tu autorización como AP en ${pendiente.etfId} está pendiente` : 'No tenés ETFs activos como AP'}
              descripcion={
                pendiente
                  ? `Tu autorización como AP en ${pendiente.etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder ver el PCF y cargar órdenes.`
                  : 'Para operar, el Emisor de un ETF tiene que solicitar tu autorización y Caja aprobarla.'
              }
              accion="Ver cronograma"
              onAccion={() => navigate('/cronograma')}
            />
          </div>
        </Panel>
      </>
    )
  }

  return (
    <>
      <PageHeader titulo="Inicio" subtitulo={subtitulo} acciones={accionPrincipal} />

      {criticas.map((n) => (
        <div className="layout-span-12" key={n.id}>
          <Alert
            feedback="error"
            size="large"
            title={n.titulo}
            description={n.texto}
            closeIcon={false}
            actionLabel="Ver detalle"
            onAction={() => marcarLeida.mutateAsync(n.id).then(() => navigate(n.destino))}
          />
        </div>
      ))}

      <div className="etf-columna etf-columna--principal">
        <Table
          size="M"
          title="Para hoy"
          subtitle="Lo que requiere tu acción, con el acceso directo para resolverlo."
          interactive={false}
          pagination={false}
          loading={tareas.isLoading ? 'skeleton' : false}
          error={tareas.error ? { title: 'No pudimos cargar tus tareas.', description: tareas.error.message, onRetry: tareas.refetch } : null}
          columns={[
            {
              id: 'tono',
              header: 'Prioridad',
              cell: (t) => (
                <Tag color={TONOS[t.tono].color} icon={<Icon name={TONOS[t.tono].icono} />}>
                  {PRIORIDAD[t.tono]}
                </Tag>
              ),
            },
            { id: 'texto', header: 'Tarea' },
            {
              id: 'accion',
              header: 'Acción',
              cell: (t) => (
                <Button
                  type="tertiary"
                  size="small"
                  onClick={() => {
                    if (t.autorizacionId) marcarRechazoVisto.mutate(t.autorizacionId)
                    navigate(t.destino)
                  }}
                >
                  {t.accion}
                </Button>
              ),
            },
          ]}
          data={tareas.data ?? []}
          getRowId={(t) => t.id}
          getRowLabel={(t) => t.texto}
          emptyState={{
            illustrationType: 'no event',
            title: 'No tenés tareas pendientes por ahora.',
            actionLabel: can('ordenes.ver') ? 'Ir a órdenes' : undefined,
            onAction: can('ordenes.ver') ? () => navigate('/ordenes') : undefined,
          }}
        />

        <Panel size="M" title="PCF de hoy" subtitle="El estado decide si se puede operar: sin PCF válido, la operatoria del ETF queda suspendida.">
          {pcfs.isLoading ? (
            <Cargando lineas={4} label="Cargando el estado del PCF" />
          ) : pcfs.error ? (
            <ErrorSeccion error={pcfs.error} titulo="No pudimos cargar el estado del PCF." onReintentar={pcfs.refetch} />
          ) : (
            <>
              <div className="etf-tarjetas">
                {pcfs.data.map((e) => (
                  <TarjetaPcf key={e.id} etf={e} rol={rol} ahora={ahora} onVer={() => navigate(`/pcf/${e.id}`)} />
                ))}
              </div>
              {pcfs.data.length === 1 && pcfs.data[0].pcfHoy.valuacion && <PosicionesPrincipales etf={pcfs.data[0]} />}
            </>
          )}
        </Panel>
      </div>

      <div className="etf-columna etf-columna--lateral">
        <Table
          size="S"
          title="Órdenes de hoy"
          subtitle={etfContadores ? `De ${etfContadores}, el ETF activo en Órdenes. Cada estado abre Órdenes con ese filtro.` : 'Cada estado abre Órdenes con ese filtro.'}
          interactive={false}
          pagination={false}
          loading={contadores.isPending ? 'skeleton' : false}
          error={contadores.error ? { title: 'No pudimos cargar los contadores.', description: contadores.error.message, onRetry: contadores.refetch } : null}
          columns={[
            {
              id: 'label',
              header: 'Estado',
              cell: (c) => {
                const ruta = `/ordenes?fecha=${isoFecha(ahora)}&estado=${c.estados}`
                return (
                  <Link type="accent" size="medium" href={ruta} onClick={irA(ruta)}>
                    {c.label}
                  </Link>
                )
              },
            },
            { id: 'cantidad', header: 'Órdenes', type: 'number', cell: (c) => contadores.data?.[c.id] ?? 0 },
          ]}
          data={contadores.data ? CONTADORES : []}
          getRowId={(c) => c.id}
          getRowLabel={(c) => c.label}
        />
      </div>
    </>
  )
}

function TarjetaPcf({ etf, rol, ahora, onVer }) {
  const p = etf.pcfHoy
  const valido = p.estado === 'VALIDO'
  const texto = valido
    ? `NAV por unidad ${fmtNumero(p.valuacion.navUnidad)} · Cash component por UMC ${fmtMonto(p.valuacion.cashComponentPorUmc)} (${p.valuacion.cashComponentPorUmc >= 0 ? 'a cargo del AP' : 'a favor del AP'} en creación).`
    : p.estado === 'RECHAZADO'
      ? `Rechazado a las ${fmtHora(p.recibidoAt)}. Operatoria suspendida hoy.`
      : ahora.getHours() * 60 + ahora.getMinutes() < 600
        ? 'Todavía no se publicó: el Emisor lo publica antes de las 10:00.'
        : 'No hay PCF válido hoy. Mientras tanto no se pueden cargar órdenes.'
  return (
    <Card
      size="S"
      tag={<StatusBadge catalogo={ESTADOS_PCF} estado={p.estado} detalle={p.recibidoAt ? fmtHora(p.recibidoAt) : null} />}
      title={etf.id}
      info={`${etf.nombre}${rol !== 'EMISOR' ? ` · ${etf.emisor}` : ''}`}
      slot={texto}
      showButtons
      buttonContainer={
        <Link type="accent" size="small" as="button" onClick={onVer} trailingIcon={<Icon name="chevron_right" />}>
          {valido ? 'Ver PCF' : 'Ver detalle'}
        </Link>
      }
    />
  )
}

/** Visión §6.1: con un único ETF en alcance, las 5 posiciones principales. */
function PosicionesPrincipales({ etf }) {
  const top = [...etf.pcfHoy.valuacion.filas].sort((a, b) => (b.pct ?? 0) - (a.pct ?? 0)).slice(0, 5)
  return (
    <Table
      title={`Posiciones principales de ${etf.id}`}
      subtitle="Las 5 especies de mayor peso en el PCF de hoy."
      interactive={false}
      pagination={false}
      columns={[
        { id: 'ticker', header: 'Ticker' },
        { id: 'descripcion', header: 'Descripción' },
        { id: 'pct', header: '% del portfolio', type: 'number', cell: (r) => fmtPct(r.pct) },
        { id: 'integrableCash', header: 'En cash', cell: (r) => (r.integrableCash ? 'Sí' : 'No, no sustituible') },
      ]}
      data={top}
      getRowId={(r) => r.ticker}
    />
  )
}
