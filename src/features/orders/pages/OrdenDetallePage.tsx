/**
 * ETF Mercado Primario — Detalle de la orden (AP) · arquetipo detalle
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», sección «HOME - AP» (2431:15822):
 *   D2 «Detalle de la orden CR-0102» (2388:5796). Se llega desde el Inicio
 *   («Ver detalle» de Acciones pendientes y de Mis órdenes recientes), desde
 *   Órdenes y desde las notificaciones. F06 / F07 (comportamiento).
 *
 * REQUERIMIENTO
 *   «Vas a tener que hacer una nueva pantalla de detalle de orden que está
 *   hecha en código mal pero está la nueva versión en Figma.»
 *
 * FICHA
 *   Actor: AP dueño (Emisor y Caja ven la modal sobre su listado) ·
 *   Objetivo: saber en qué está la orden y qué falta · Entidad: orden ·
 *   Acciones (AP, antes de vinculante): Modificar, Dar de baja.
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › Órdenes › CR-0102»
 *   «Orden CR-0102» + Tag de estado («Diferida») · «Creación · ARGBL ·
 *     Participante 312 · Registrada el 09/10/2026 a las 12:30 p.m.» → PageHeader
 *   Alerta de la orden → Alert del kit, según el estado (diferida, caída,
 *     falla total, pendiente de fondeo, reprogramada; registrada: hasta
 *     cuándo se modifica)
 *   Seguimiento («Etapas informadas por Nasdaq») → Panel + StatusTracker:
 *     Registrada · Vinculante · Canasta matcheada · ETF emitido ·
 *     Liquidación (DVP) (destrucción: Registrada · Vinculante · Condiciones
 *     verificadas · Liquidación (entrega de canasta))
 *   Datos de la orden → Panel + KeyValue en 2 columnas (11 datos)
 *   Instrucciones de liquidación («Informadas por Nasdaq · 5 instrucciones»)
 *     → Table: Paso · Instrucción · Origen · Destino · Cash · Fecha · Hora ·
 *     Estado (Tag), con filtros, buscador y «Exportar CSV» (el frame no los
 *     tiene; pedido del usuario: toda tabla con filtros y exportar)
 *
 * ESTADOS
 *   Carga → skeleton · 404 o fuera de alcance (403) → el MISMO mensaje, sin
 *   «Reintentar» (la diferencia revelaba si la orden existía) · error de red
 *   / 5xx → «No pudimos cargar la orden.» + «Reintentar» · dada de baja →
 *   sin instrucciones · actualización en vivo → aviso «La orden se
 *   actualizó» sin mover el scroll.
 *
 * RESPONSIVE
 *   ≥ 1280: Seguimiento y Datos lado a lado (mitades); < 1280, uno debajo
 *   del otro. < 640: los datos en una columna.
 *
 * SUPUESTOS
 *   - Las etapas, los datos y las instrucciones salen de la orden derivada
 *     (mock: `engine/liquidacion.ts`); los nombres de instrucciones y
 *     cuentas del frame son de ejemplo.
 *   - Fecha y hora de una instrucción: cuándo se liquidó; si no, cuándo se
 *     cargó; si no se cargó, «—».
 *   - Tags de instrucción como el frame: Liquidada green, Diferida orange,
 *     No cargada gray (Pendiente / Matcheada light-blue, Cancelada gray).
 *   - Sale lo que el frame no tiene: «Situación actual» (la dice el Alert),
 *     el medidor de diferimiento, las tablas de verificación / cantidades /
 *     cash in lieu y el historial de estados (lo cubre Seguimiento).
 */
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { Alert, ErrorState, Panel, StatusTracker, Table, Tag } from '../../../shared/ui'
import PageHeader from '../../../shared/components/PageHeader'
import KeyValue from '../../../shared/components/KeyValue'
import DisabledReason from '../../../shared/components/DisabledReason'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { env } from '../../../core/env'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_INSTRUCCION, ESTADOS_ORDEN, TIPOS_ORDEN } from '../../../domain/orders/estados'
import type { EstadoOrden, InstruccionLiquidacion, Orden } from '../../../domain/orders/types'
import { fmtEntero, fmtFecha, fmtHora12 } from '../../../shared/format/format'
import { puedeEditar } from '../../../domain/orders/orderRules'
import { monto } from '../components/ordenes.shared'
import { referenciaPcf, TagEstado } from '../components/tablaOrdenesAp'
import { useCancelarOrden, useOrden } from '../hooks/useOrdenes'
import { confirmacionBaja, esOrdenFueraDeAlcance, ordenFueraDeAlcance, toastDadaDeBaja } from '../mensajesOrden'
// MOCK: selector de escenario de la simulación (F07).
import EscenarioDeOrden from '../../simulacion/components/EscenarioDeOrden'

/** Emisor y Caja: el detalle es la modal sobre su listado de órdenes (las notificaciones llegan acá). */
export default function OrdenDetallePage() {
  const { id } = useParams()
  const { rol } = useAuth()
  if (rol === 'EMISOR' || rol === 'CAJA') return <Navigate to={`/ordenes?orden=${encodeURIComponent(id ?? '')}`} replace />
  return <OrdenDetalle />
}

/* ─── Seguimiento ─────────────────────────────────────────────────── */

type Paso = { status: 'completado' | 'en-curso' | 'pendiente' | 'error'; title: string; detail?: string; statusLabel?: string }

/** Las etapas de cada tipo y el hito del historial que las completa. */
const ETAPAS: Record<Orden['tipo'], { titulo: string; hito: EstadoOrden }[]> = {
  CREACION: [
    { titulo: 'Registrada', hito: 'REGISTRADA' },
    { titulo: 'Vinculante', hito: 'VINCULANTE' },
    { titulo: 'Canasta matcheada', hito: 'CANASTA_MATCHEADA' },
    { titulo: 'ETF emitido', hito: 'ETF_EMITIDO' },
    { titulo: 'Liquidación (DVP)', hito: 'LIQUIDADA' },
  ],
  DESTRUCCION: [
    { titulo: 'Registrada', hito: 'REGISTRADA' },
    { titulo: 'Vinculante', hito: 'VINCULANTE' },
    { titulo: 'Condiciones verificadas', hito: 'VERIFICADA' },
    { titulo: 'Liquidación (entrega de canasta)', hito: 'LIQUIDADA' },
  ],
}

/** Estados en que la etapa en juego falló (Tag «Con error»). */
const CON_ERROR: EstadoOrden[] = ['DIFERIDA', 'CAIDA', 'FALLA_TOTAL', 'REPROGRAMADA']
/** Estados del ciclo de T1: la etapa que sigue está «En curso». */
const EN_CICLO: EstadoOrden[] = ['PENDIENTE_ENTREGA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'PENDIENTE_FONDEO', 'PENDIENTE_VERIFICACION', 'VERIFICADA']

const fechaYHora = (iso: string) => `${fmtFecha(iso)} · ${fmtHora12(iso)}`
/** El título que no se entrega en la creación con faltante no sustituible. */
const faltanteDe = (o: Orden): string | undefined => o.derivada.cashInLieu?.find((e: any) => e.pendiente)?.ticker

function motivoDelError(o: Orden): string {
  const d = o.derivada
  const reintento = d.diferimiento?.proximoReintento ? ` · reintento ${fmtFecha(d.diferimiento.proximoReintento)}` : ''
  switch (d.estado) {
    case 'DIFERIDA':
      return d.escenario === 'FALTANTE_NO_SUSTITUIBLE' ? `Falta ${faltanteDe(o) ?? 'un título no sustituible'}${reintento}` : `Falta fondeo${reintento}`
    case 'CAIDA':
      return `Cayó el ${fmtFecha(d.diferimiento?.limite)}`
    case 'FALLA_TOTAL':
      return 'Falla total · no se entregó la canasta'
    case 'REPROGRAMADA':
      return `Reprogramada para el ${fmtFecha(d.reprogramacion?.para)}`
    default:
      return ''
  }
}

function seguimiento(o: Orden): Paso[] {
  const d = o.derivada
  let enJuego = false
  return ETAPAS[o.tipo].map(({ titulo, hito }): Paso => {
    const at = hito === 'REGISTRADA' ? o.registradaAt : d.historial.find((h) => h.estado === hito)?.at
    if (at) return { status: 'completado', title: titulo, detail: fechaYHora(at) }
    const previsto = hito === 'VINCULANTE' ? `${fmtFecha(o.fechaT0)} · ${fmtHora12(REGLAS.VENTANA_CIERRE)}` : `${fmtFecha(d.t1)} (T1)`
    if (enJuego) return { status: 'pendiente', title: titulo, detail: previsto }
    enJuego = true
    if (d.estado === 'CANCELADA') return { status: 'error', title: titulo, statusLabel: 'Dada de baja', detail: o.canceladaAt ? fechaYHora(o.canceladaAt) : undefined }
    if (CON_ERROR.includes(d.estado)) return { status: 'error', title: titulo, detail: motivoDelError(o) }
    if (EN_CICLO.includes(d.estado)) {
      const detalle =
        d.estado === 'PENDIENTE_FONDEO' ? 'Esperando el fondeo del cash component' : d.estado === 'PENDIENTE_VERIFICACION' ? 'En verificación' : `${fmtFecha(d.t1)} · Nasdaq`
      return { status: 'en-curso', title: titulo, detail: detalle }
    }
    return { status: 'pendiente', title: titulo, detail: previsto }
  })
}

/* ─── Alerta de la orden ──────────────────────────────────────────── */

type Alerta = { feedback: 'error' | 'warning' | 'informative'; titulo: string; texto: string }

function alertaDeLaOrden(o: Orden, editable: boolean): Alerta | null {
  const d = o.derivada
  const limite = d.diferimiento?.limite ? fmtFecha(d.diferimiento.limite) : ''
  const reintento = d.diferimiento?.proximoReintento ? fmtFecha(d.diferimiento.proximoReintento) : ''
  switch (d.estado) {
    case 'DIFERIDA':
      return {
        feedback: 'error',
        titulo: 'La liquidación está diferida',
        texto:
          d.escenario === 'FALTANTE_NO_SUSTITUIBLE'
            ? `Falta ${faltanteDe(o) ?? 'un título'} de la canasta, que no es sustituible por efectivo. Nasdaq reintenta el ${reintento}; si no se entrega antes del ${limite} (${REGLAS.DIAS_DIFERIMIENTO}º día hábil desde T1), la orden cae.`
            : `Falta fondeo del cash component (${monto(d.cash.monto)}) en la cuenta del AP. Nasdaq reintenta el ${reintento}; si no se fondea antes del ${limite} (${REGLAS.DIAS_DIFERIMIENTO}º día hábil desde T1), la orden cae.`,
      }
    case 'CAIDA':
      return { feedback: 'error', titulo: 'La orden cayó', texto: d.situacion }
    case 'FALLA_TOTAL':
      return { feedback: 'error', titulo: 'Falla total de la orden', texto: d.situacion }
    case 'PENDIENTE_FONDEO':
      return { feedback: 'warning', titulo: 'Falta el fondeo del cash component', texto: d.situacion }
    case 'REPROGRAMADA':
      return { feedback: 'warning', titulo: 'La orden se reprogramó', texto: d.situacion }
    case 'REGISTRADA':
      return editable
        ? {
            feedback: 'informative',
            // Sin punto final: la hora ya termina en «p.m.».
            titulo: `Podés modificarla hasta las ${fmtHora12(REGLAS.VENTANA_CIERRE)}`,
            texto: 'Después es vinculante: ya no se puede modificar ni dar de baja.',
          }
        : null
    default:
      return null
  }
}

/* ─── Datos de la orden ───────────────────────────────────────────── */

function cashInLieu(o: Orden): string {
  const derivado = o.derivada.cashInLieu?.filter((e: any) => e.enCash)
  if (derivado?.length) return monto(derivado.reduce((s: number, e: any) => s + (e.montoCash ?? 0), 0))
  const declarados = Object.values(o.cashInLieu ?? {}).filter((n) => n > 0).length
  return declarados ? `${declarados} ${declarados === 1 ? 'título' : 'títulos'} en efectivo` : 'Sin cash in lieu'
}

const datosDeLaOrden = (o: Orden) => [
  { label: 'ETF', valor: o.etf ? `${o.etf.id} · ${o.etf.nombre}` : o.etfId },
  { label: 'AP', valor: o.apNombre ?? '—' },
  { label: 'Tipo', valor: TIPOS_ORDEN[o.tipo].label },
  { label: 'PCF de referencia', valor: referenciaPcf(o) },
  { label: 'Fecha de registro', valor: fmtFecha(o.registradaAt), numerico: true },
  { label: 'Hora de registro', valor: fmtHora12(o.registradaAt), numerico: true },
  { label: 'Cantidad de UMC', valor: fmtEntero(o.umc), numerico: true },
  { label: 'Unidades ETF', valor: fmtEntero(o.derivada.unidades), numerico: true },
  { label: 'Cash component', valor: o.derivada.cash.monto ? monto(o.derivada.cash.monto) : 'Sin cash component', numerico: true },
  { label: 'Cash in lieu', valor: cashInLieu(o) },
  { label: 'Liquidación prevista', valor: `${fmtFecha(o.derivada.t1)} (T1)`, numerico: true },
]

/* ─── Instrucciones ───────────────────────────────────────────────── */

type FilaInstruccion = InstruccionLiquidacion & { numero: number }

/** Colores del frame D2 (el catálogo pinta Diferida en amarillo y No cargada en azul). */
const COLOR_INSTRUCCION: Record<string, string> = {
  LIQUIDADA: 'green',
  DIFERIDA: 'orange',
  NO_CARGADA: 'gray',
  PENDIENTE: 'light-blue',
  MATCHEADA: 'light-blue',
  CANCELADA: 'gray',
}

const etiquetaInstruccion = (r: FilaInstruccion) => ESTADOS_INSTRUCCION[r.estado as keyof typeof ESTADOS_INSTRUCCION]?.label ?? r.estado
const momentoInstruccion = (r: FilaInstruccion) => r.liquidadaAt ?? r.cargadaAt

const columnasInstruccionesAp = [
  { id: 'numero', header: 'Paso', nowrap: true },
  { id: 'nombre', header: 'Instrucción' },
  { id: 'origen', header: 'Origen' },
  { id: 'destino', header: 'Destino' },
  { id: 'cash', header: 'Cash', type: 'number', cell: (r: FilaInstruccion) => (r.cash ? monto(r.cash) : '—') },
  // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
  { id: 'fecha', header: 'Fecha', nowrap: true, sortValue: (r: FilaInstruccion) => momentoInstruccion(r) ?? '', accessor: (r: FilaInstruccion) => (momentoInstruccion(r) ? fmtFecha(momentoInstruccion(r)) : '—') },
  { id: 'hora', header: 'Hora', nowrap: true, sortValue: (r: FilaInstruccion) => momentoInstruccion(r)?.slice(11) ?? '', accessor: (r: FilaInstruccion) => (momentoInstruccion(r) ? fmtHora12(momentoInstruccion(r)) : '—') },
  {
    id: 'estado',
    header: 'Estado',
    align: 'center',
    accessor: etiquetaInstruccion,
    cell: (r: FilaInstruccion) => (
      <Tag color={COLOR_INSTRUCCION[r.estado] ?? 'gray'} showIcon={false}>
        {etiquetaInstruccion(r)}
      </Tag>
    ),
  },
]

function filtrosInstrucciones(filas: FilaInstruccion[]) {
  const unicos = (xs: string[]) => [...new Set(xs)]
  return [
    { id: 'instruccion', columnId: 'nombre', label: 'Instrucción', type: 'multiselect', options: unicos(filas.map((r) => r.nombre)) },
    { id: 'origen', columnId: 'origen', label: 'Origen', type: 'multiselect', options: unicos(filas.map((r) => r.origen)).sort() },
    { id: 'destino', columnId: 'destino', label: 'Destino', type: 'multiselect', options: unicos(filas.map((r) => r.destino)).sort() },
    { id: 'fecha', columnId: 'fecha', label: 'Fecha', type: 'dateRange' },
    {
      id: 'estado',
      columnId: 'estado',
      label: 'Estado',
      type: 'multiselect',
      options: unicos(filas.map((r) => r.estado)).map((value) => ({ value, label: ESTADOS_INSTRUCCION[value as keyof typeof ESTADOS_INSTRUCCION]?.label ?? value })),
      match: (r: FilaInstruccion, valores: string[]) => valores.includes(r.estado),
    },
  ]
}

/* ─── Página ──────────────────────────────────────────────────────── */

function OrdenDetalle() {
  const { id } = useParams()
  const { rol, sesion } = useAuth()
  const navigate = useNavigate()
  const { state: estadoRuta } = useLocation()
  const toast = useToast()
  const ahora = useAhora(15000)
  const carga = useOrden(id)
  const cancelarOrden = useCancelarOrden()
  const [cancelar, setCancelar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorAccion, setErrorAccion] = useState(null)
  const [cambio, setCambio] = useState<{ de: EstadoOrden; a: EstadoOrden } | null>(null)
  const anterior = useRef<{ id: string; estado: EstadoOrden } | null>(null)

  // F06: si el estado cambia mientras se mira, aviso, sin mover el scroll.
  useEffect(() => {
    const o = carga.data
    if (!o) return
    if (anterior.current && anterior.current.id === o.id && anterior.current.estado !== o.derivada.estado) {
      setCambio({ de: anterior.current.estado, a: o.derivada.estado })
    }
    anterior.current = { id: o.id, estado: o.derivada.estado }
  }, [carga.data])

  const migas = [{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes', ruta: '/ordenes' }, { label: id ?? '' }]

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
    // 404 y 403 se cuentan igual y sin «Reintentar»: ver mensajesOrden.esOrdenFueraDeAlcance.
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
              primaryAction="Volver a órdenes"
              onPrimary={() => navigate('/ordenes')}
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
              secundaria="Volver a órdenes"
              onSecundaria={() => navigate('/ordenes')}
            />
          </div>
        </Panel>
      </>
    )
  }

  const o: Orden = carga.data
  const d = o.derivada
  const tipo = TIPOS_ORDEN[o.tipo]
  const esDueno = rol === 'AP' && o.apId === sesion.user.entityId
  const edicion = puedeEditar(o, d.estado, ahora)
  const cancelada = d.estado === 'CANCELADA'
  const alerta = alertaDeLaOrden(o, esDueno && edicion.puede)
  const instrucciones: FilaInstruccion[] = d.instrucciones.map((r, i) => ({ ...r, numero: i + 1 }))

  const confirmarCancelacion = async () => {
    setEnviando(true)
    setErrorAccion(null)
    try {
      await cancelarOrden.mutateAsync(o.id)
      setCancelar(false)
      toast.mostrar(toastDadaDeBaja(o.tipo, o.id))
    } catch (e) {
      setErrorAccion(e)
    } finally {
      setEnviando(false)
    }
  }

  // Modificar y Dar de baja: sólo el dueño y mientras la orden no es vinculante.
  const acciones = esDueno && !cancelada && d.estado === 'REGISTRADA' && (
    <>
      <DisabledReason type="secondary" motivo={REGLAS.ALLOW_CANCEL_BEFORE_BINDING ? edicion.motivo : 'La baja antes de la vinculación no está habilitada.'} onClick={() => setCancelar(true)}>
        Dar de baja
      </DisabledReason>
      <DisabledReason type="primary" motivo={REGLAS.ALLOW_EDIT_BEFORE_BINDING ? edicion.motivo : 'La modificación antes de la vinculación no está habilitada.'} onClick={() => navigate(`/ordenes/${o.id}/editar`)}>
        Modificar
      </DisabledReason>
    </>
  )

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
        subtitulo={`${tipo.label} · ${o.etfId} · ${o.apNombre ?? ''} · Registrada el ${fmtFecha(o.registradaAt)} a las ${fmtHora12(o.registradaAt)}`}
        acciones={acciones || null}
      />

      {estadoRuta?.aviso && (
        <div className="layout-span-12">
          <Alert feedback="warning" size="large" title={estadoRuta.aviso} description="Las acciones de la orden ya no están disponibles." closeIcon={false} />
        </div>
      )}

      {cambio && (
        <div className="layout-span-12">
          <Alert
            feedback="informative"
            size="large"
            title="La orden se actualizó."
            description={`Pasó de «${ESTADOS_ORDEN[cambio.de].label}» a «${ESTADOS_ORDEN[cambio.a].label}».`}
            onClose={() => setCambio(null)}
          />
        </div>
      )}

      {alerta && (
        <div className="layout-span-12">
          <Alert feedback={alerta.feedback} size="large" title={alerta.titulo} description={alerta.texto} closeIcon={false} />
        </div>
      )}

      {env.USE_MOCKS && !cancelada && <EscenarioDeOrden orden={o} />}

      <div className="etf-orden-detalle__grilla layout-span-12">
        <Panel size="M" title="Seguimiento" subtitle="Etapas informadas por Nasdaq">
          <StatusTracker steps={seguimiento(o)} aria-label={`Etapas de la orden ${o.id}`} />
        </Panel>

        <Panel size="M" title="Datos de la orden">
          <KeyValue columnas={2} className="etf-orden-detalle__datos" items={datosDeLaOrden(o)} />
        </Panel>
      </div>

      {!cancelada && (
        <Table
          title="Instrucciones de liquidación"
          subtitle={`Informadas por Nasdaq · ${instrucciones.length} ${instrucciones.length === 1 ? 'instrucción' : 'instrucciones'}`}
          searchable
          filterDrawer
          filters={filtrosInstrucciones(instrucciones)}
          exportable={{ archivo: `instrucciones-${o.id}` }}
          pagination={false}
          columns={columnasInstruccionesAp}
          data={instrucciones}
          getRowId={(r: FilaInstruccion) => r.id}
          getRowLabel={(r: FilaInstruccion) => `paso ${r.numero}`}
          emptyState={{
            illustrationType: 'no data',
            title: 'Todavía no hay instrucciones informadas',
            description: 'Nasdaq las informa cuando empieza el ciclo de liquidación de T1.',
            filteredTitle: 'Ninguna instrucción coincide con los filtros.',
            filteredDescription: 'Probá con otro estado, origen o destino, o limpiá los filtros.',
          }}
        />
      )}

      {cancelar && (
        <ConfirmDialog
          titulo={confirmacionBaja(o.id).titulo}
          tipo="error"
          confirmar="Dar de baja"
          destructivo
          cargando={enviando}
          error={errorAccion}
          onConfirmar={confirmarCancelacion}
          onCerrar={() => {
            setCancelar(false)
            setErrorAccion(null)
          }}
        >
          <p>{confirmacionBaja(o.id).texto}</p>
        </ConfirmDialog>
      )}
    </>
  )
}
