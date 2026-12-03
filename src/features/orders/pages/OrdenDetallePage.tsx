/**
 * ETF Mercado Primario — Detalle de orden · arquetipo detalle
 *
 * FUENTE
 *   F06 «Flujo principal — detalle» + F07 (variantes y excepciones). HU-6.1, HU-2.5, HU-3.x a HU-5.x.
 *
 * REQUERIMIENTO
 *   «El detalle es la vista donde se lee la operación completa: datos de
 *   la orden, línea de estados y la coreografía de instrucciones de
 *   liquidación.»
 *
 * FICHA
 *   Actor: AP dueño (con acciones) · Emisor / Caja (lectura) · Entidad: orden ·
 *   Acciones (AP, antes de vinculante): Modificar, Dar de baja ·
 *   Atributos: tipo, estado, ETF, AP, UMC, PCF, T0, T1, registro, importes,
 *   instrucciones, historial.
 *
 * CONTENIDO
 *   Encabezado → PageHeader + TipoBadge + EstadoOrden
 *   Situación actual → Panel M (qué pasó, qué falta, quién actúa)
 *   Datos → Panel S + KeyValue
 *   Verificación (destrucción) → Table M estática: condición · Tag Cumplida / Falta
 *   Diferimiento → Panel con el medidor «día N de 5» (DeferralMeter)
 *   Cash in lieu / cantidades entregadas → Table estática
 *   Instrucciones → Table con «Te toca» y el detalle de la discrepancia
 *   Historial → Stepper (línea de estados con origen Sistema / Usuario)
 *   Simulación (sólo mock) → ButtonDropdown «Escenario», rotulado «Simulación»
 *
 * ESTADOS
 *   Carga → skeleton · 404 o fuera de alcance (403) → el MISMO mensaje, «No
 *   encontramos la orden CR-0013 en tu alcance.» + «Volver a órdenes», sin
 *   «Reintentar» (antes el 403 iba a /acceso-denegado y el 404 no: la
 *   diferencia revelaba si la orden existía) · error de red / 5xx → «No
 *   pudimos cargar la orden.» + «Reintentar» · dada de baja → lectura sin
 *   instrucciones · actualización en vivo (30 s) → aviso «La orden se
 *   actualizó» sin mover el scroll.
 *
 * NOMBRES Y MONTOS
 *   Los del diseño de la modal (OrdenModal, Figma 07b/07c/07h): «Dar de
 *   baja» / «Dada de baja» y montos en «$» (antes acá «Cancelar orden» y «ARS»).
 *
 * TRAZABILIDAD
 *   HU-6.1 columnas Paso, Instrucción, Cargada por, Origen, Destino, Especies, Cash, Matching, Estado → Table
 *   «Una discrepancia de matching se muestra en la fila con su detalle» → celda Matching
 *   HU-2.5 «Antes de las 18:00 habilitadas; después, deshabilitadas con el motivo» → DisabledReason
 *   «Se vuelve vinculante con el detalle abierto: las acciones pasan a deshabilitadas sin recargar» → useAhora
 *   «Resaltado "Te toca" en instrucciones» → Tag por rol
 *
 * SIN COMPONENTE
 *   - Medidor de diferimiento (F07 DeferralMeter): pariente más cercano
 *     Slider; no se usó porque no es un control. Sólo tokens.
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Mecanismo de actualización en vivo (polling vs push). Mecanismo del
 *     cash component negativo (HU-5.2).
 */
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { Alert, Button, ButtonDropdown, ErrorState, Link, Panel, Table, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import KeyValue from '../../../shared/components/KeyValue'
import Stepper from '../../../shared/components/Stepper'
import DisabledReason from '../../../shared/components/DisabledReason'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import useIrA from '../../../shared/hooks/useIrA'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { env } from '../../../core/env'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_INSTRUCCION, ESTADOS_ORDEN, MATCHING, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { aDate, fmtDiaCorto, fmtEntero, fmtFecha, fmtFechaCorta, fmtFechaHoraCorta, fmtHora } from '../../../shared/format/format'
import { puedeEditar } from '../../../domain/orders/orderRules'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { EstadoOrden, TipoBadge, monto, requiereMiAccion, textoCash } from '../components/ordenes.shared'
import { useCancelarOrden, useOrden } from '../hooks/useOrdenes'
import { confirmacionBaja, esOrdenFueraDeAlcance, ordenFueraDeAlcance, toastDadaDeBaja } from '../mensajesOrden'
// MOCK: selector de escenario de la simulación (F07).
import EscenarioDeOrden from '../../simulacion/components/EscenarioDeOrden'

const ROL_INTERVINIENTE = { AP: 'AP', EMISOR: 'Emisor', CAJA: 'CVSA' }

/** Emisor y Caja: el detalle es la modal sobre su listado de órdenes (las notificaciones llegan acá). */
export default function OrdenDetallePage() {
  const { id } = useParams()
  const { rol } = useAuth()
  if (rol === 'EMISOR' || rol === 'CAJA') return <Navigate to={`/ordenes?orden=${encodeURIComponent(id ?? '')}`} replace />
  return <OrdenDetalle />
}

function OrdenDetalle() {
  const { id } = useParams()
  const { rol, sesion } = useAuth()
  const navigate = useNavigate()
  const { state: estadoRuta } = useLocation()
  const irA = useIrA()
  const toast = useToast()
  const ahora = useAhora(15000)
  const carga = useOrden(id)
  const cancelarOrden = useCancelarOrden()
  const [cancelar, setCancelar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorAccion, setErrorAccion] = useState(null)
  const [cambio, setCambio] = useState(null)
  const anterior = useRef(null)

  // F06: si el estado cambia mientras se mira, aviso + resaltado, sin mover el scroll.
  useEffect(() => {
    const o = carga.data
    if (!o) return
    if (anterior.current && anterior.current.id === o.id && anterior.current.estado !== o.derivada.estado) {
      setCambio({ de: anterior.current.estado, a: o.derivada.estado })
    }
    anterior.current = { id: o.id, estado: o.derivada.estado }
  }, [carga.data])

  const migas = [{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes', ruta: '/ordenes' }, { label: `#${id}` }]

  if (carga.isLoading) {
    return (
      <>
        <PageHeader migas={migas} titulo={`Orden #${id}`} />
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
        <PageHeader migas={migas} titulo={`Orden #${id}`} />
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
  if (carga.error) {
    return (
      <>
        <PageHeader migas={migas} titulo={`Orden #${id}`} />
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

  const o = carga.data
  const d = o.derivada
  const tipo = TIPOS_ORDEN[o.tipo]
  const esDueno = rol === 'AP' && o.apId === sesion.user.entityId
  const edicion = puedeEditar(o, d.estado, ahora)
  const v = ventanaDe(ahora)
  const cancelada = d.estado === 'CANCELADA'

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

  const acciones = esDueno && (
    <>
      {cancelada ? (
        v.abierta && (
          <Button type="primary" onClick={() => navigate(`/ordenes/nueva/${tipo.slug}?etf=${o.etfId}`)}>
            Cargar una nueva
          </Button>
        )
      ) : (
        <>
          <DisabledReason type="secondary" motivo={REGLAS.ALLOW_CANCEL_BEFORE_BINDING ? edicion.motivo : 'La baja antes de la vinculación no está habilitada.'} onClick={() => setCancelar(true)}>
            Dar de baja
          </DisabledReason>
          <DisabledReason type="primary" motivo={REGLAS.ALLOW_EDIT_BEFORE_BINDING ? edicion.motivo : 'La modificación antes de la vinculación no está habilitada.'} onClick={() => navigate(`/ordenes/${o.id}/editar`)}>
            Modificar
          </DisabledReason>
        </>
      )}
    </>
  )

  const subtitulo = `${o.etfId} · ${o.umc} UMC (${fmtEntero(d.unidades)} unidades) · T0 ${fmtFechaCorta(o.fechaT0)} · liquida T1 ${fmtDiaCorto(d.t1)} · registrada ${fmtFechaHoraCorta(o.registradaAt)}`

  return (
    <>
      <PageHeader
        migas={migas}
        titulo={`Orden de ${tipo.label.toLowerCase()} #${o.id}`}
        tituloDocumento={`Orden ${o.id}`}
        subtitulo={subtitulo}
        estados={
          <>
            <TipoBadge tipo={o.tipo} />
            <EstadoOrden derivada={d} corto={false} />
            {requiereMiAccion(o, rol, sesion.user.entityId) && (
              <Tag color="orange" icon={<Icon name="priority_high" />}>
                Requiere tu acción
              </Tag>
            )}
          </>
        }
        acciones={acciones}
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

      {esDueno && d.estado === 'REGISTRADA' && edicion.puede && (
        <div className="layout-span-12">
          <Alert feedback="informative" size="large" title={`Podés modificarla hasta las ${REGLAS.VENTANA_CIERRE}.`} description="Después es vinculante: ya no se puede modificar ni dar de baja." closeIcon={false} />
        </div>
      )}

      {env.USE_MOCKS && !cancelada && <EscenarioDeOrden orden={o} />}

      <div className="etf-columna etf-columna--principal">
        <Panel size="M" title="Situación actual">
          <p className={['etf-situacion', `etf-situacion--${ESTADOS_ORDEN[d.estado].tono}`].join(' ')}>
            <Icon name={ESTADOS_ORDEN[d.estado].icono} size={24} />
            <span>{d.situacion}</span>
          </p>
          {!cancelada && (
            <Link type="accent" size="medium" href={`/liquidacion?orden=${o.id}`} onClick={irA(`/liquidacion?orden=${o.id}`)} trailingIcon={<Icon name="chevron_right" />}>
              Ver en el monitor de liquidación
            </Link>
          )}
        </Panel>

        {d.verificacion && <Verificacion verificacion={d.verificacion} />}
        {d.diferimiento && d.estado === 'DIFERIDA' && <Diferimiento dif={d.diferimiento} />}
        {d.reprogramacion && (
          <Panel size="M" title="Reprogramación" subtitle="HU-5.6">
            <KeyValue
              items={[
                { label: 'Parte fallida', valor: d.reprogramacion.parteFallida },
                { label: 'Reprogramada para', valor: fmtDiaCorto(d.reprogramacion.para) },
                { label: 'Orden original', valor: `#${d.reprogramacion.original}` },
              ]}
            />
          </Panel>
        )}
      </div>

      <div className="etf-columna etf-columna--lateral">
        <Panel size="S" title="Datos de la orden">
          <KeyValue
            items={[
              { label: 'ETF', valor: `${o.etf.id} — ${o.etf.nombre}` },
              { label: 'AP', valor: o.apNombre },
              { label: 'Cantidad', valor: `${o.umc} UMC · ${fmtEntero(d.unidades)} unidades`, numerico: true },
              {
                label: 'PCF de referencia',
                valor: (
                  <Link type="accent" size="small" href={`/pcf/${o.etfId}/version/${o.pcfId}`} onClick={irA(`/pcf/${o.etfId}/version/${o.pcfId}`)}>
                    {`${fmtFechaCorta(o.fechaT0)} · versión ${o.pcfId.split('-').pop()}`}
                  </Link>
                ),
              },
              { label: 'Fecha T0', valor: fmtFecha(o.fechaT0) },
              { label: 'Liquidación T1', valor: `${fmtFecha(d.t1)} · ${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}` },
              { label: 'Registrada', valor: `${fmtFechaHoraCorta(o.registradaAt)} por ${o.registradaPor}` },
              { label: 'Vinculante', valor: cancelada ? '—' : ahora >= aDate(d.vinculanteAt) ? `Sí, desde las ${fmtHora(d.vinculanteAt)}` : `A las ${fmtHora(d.vinculanteAt)}` },
            ]}
          />
        </Panel>

        <Panel size="S" title="Importes">
          <KeyValue
            items={[
              { label: 'Cash component', valor: textoCash(d.cash, ['REGISTRADA', 'VINCULANTE'].includes(d.estado)), nota: ['REGISTRADA', 'VINCULANTE'].includes(d.estado) ? 'El definitivo se calcula con los precios de cierre de T0.' : null },
              d.cashInLieu && {
                label: 'Cash in lieu',
                valor: monto(d.cashInLieu.reduce((s, e) => s + (e.montoCash ?? 0), 0)),
                numerico: true,
              },
            ]}
          />
        </Panel>
      </div>

      {d.cashInLieu?.some((e) => e.enCash || e.pendiente) && <CashInLieu filas={d.cashInLieu} />}
      {d.cantidades && d.estado !== 'REGISTRADA' && d.estado !== 'VINCULANTE' && <Cantidades filas={d.cantidades} />}

      {!cancelada && (
        <Table
          title="Instrucciones de liquidación"
          subtitle={`Coreografía de ${tipo.label.toLowerCase()} (pasos ${d.instrucciones[0]?.paso} a ${d.instrucciones.at(-1)?.paso}). ${d.progreso.liquidadas} de ${d.progreso.total} liquidadas.`}
          interactive={false}
          pagination={false}
          columns={columnasInstrucciones(rol)}
          data={d.instrucciones}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `paso ${r.paso}`}
        />
      )}

      <Panel size="L" title="Historial de estados" subtitle="Cada cambio, con su fecha, hora y origen.">
        <Stepper
          label="Historial de estados"
          pasos={d.historial.map((h, i) => ({
            id: `${h.at}-${i}`,
            estado: 'hecho',
            titulo: `${ESTADOS_ORDEN[h.estado]?.label ?? h.estado} · ${fmtFechaHoraCorta(h.at)}`,
            texto: `${h.detalle} Origen: ${h.origen}.`,
          }))}
        />
      </Panel>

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

/** HU-4.1: verificación de destrucción con detalle de lo faltante (ConditionChecklist). */
function Verificacion({ verificacion }) {
  return (
    <Table
      size="M"
      title="Verificación de condiciones"
      subtitle="HU-4.1: las dos tienen que cumplirse para liquidar."
      interactive={false}
      pagination={false}
      columns={[
        { id: 'label', header: 'Condición', cell: (c) => (c.ok ? c.label : c.faltante) },
        {
          id: 'ok',
          header: 'Estado',
          align: 'center',
          cell: (c) =>
            c.ok ? (
              <Tag color="green" icon={<Icon name="check_circle" />}>Cumplida</Tag>
            ) : (
              <Tag color="red" icon={<Icon name="cancel" />}>Falta</Tag>
            ),
        },
      ]}
      data={verificacion}
      getRowId={(c) => c.id}
    />
  )
}

/** HU-5.3: diferimiento con contador de días hábiles (DeferralMeter). Sin componente en el kit. */
function Diferimiento({ dif }) {
  return (
    <Panel size="M" title="Diferimiento" subtitle={`Si no se regulariza en ${dif.de} días hábiles, la creación cae.`}>
      <div className="etf-medidor" role="img" aria-label={`Día ${dif.dia} de ${dif.de}`}>
        {Array.from({ length: dif.de }, (_, i) => (
          <span key={i} className={['etf-medidor__dia', i < dif.dia && 'etf-medidor__dia--usado'].filter(Boolean).join(' ')} />
        ))}
      </div>
      <KeyValue
        items={[
          { label: 'Día', valor: `${dif.dia} de ${dif.de}` },
          { label: 'Fecha límite', valor: `${fmtFecha(dif.limite)} a las ${REGLAS.CICLO_FIN}` },
          dif.proximoReintento && { label: 'Próximo reintento', valor: fmtFechaHoraCorta(dif.proximoReintento) },
        ]}
      />
    </Panel>
  )
}

/** HU-5.1: desglose por especie (CashBreakdown). */
function CashInLieu({ filas }) {
  return (
    <Table
      title="Integración de la canasta"
      subtitle="HU-5.1: lo entregado en especie, lo integrado en cash (precio T0 + margen) y lo pendiente no sustituible."
      interactive={false}
      pagination={false}
      columns={[
        { id: 'ticker', header: 'Especie' },
        { id: 'nominal', header: 'Nominal', type: 'number', cell: (r) => fmtEntero(r.nominal) },
        { id: 'enEspecie', header: 'En especie', type: 'number', cell: (r) => fmtEntero(r.enEspecie) },
        { id: 'enCash', header: 'Integrado en cash', type: 'number', cell: (r) => (r.enCash ? `${fmtEntero(r.enCash)} · ${monto(r.montoCash)}` : '—') },
        {
          id: 'pendiente',
          header: 'Pendiente',
          type: 'number',
          cell: (r) =>
            r.pendiente ? (
              <span className="etf-celda-icono etf-celda-icono--alerta">
                <Icon name="block" size={16} /> {fmtEntero(r.pendiente)} no sustituible
              </span>
            ) : (
              '—'
            ),
        },
      ]}
      data={filas.filter((f) => f.enCash || f.pendiente).concat(filas.filter((f) => !f.enCash && !f.pendiente))}
      getRowId={(r) => r.ticker}
    />
  )
}

/** HU-4.2: solicitado / recibido del Emisor / entregado (= mínimo). */
function Cantidades({ filas }) {
  return (
    <Table
      title="Entrega de la canasta"
      subtitle="HU-4.2: al AP se le entrega el mínimo entre lo solicitado y lo recibido del Emisor."
      interactive={false}
      pagination={filas.length > 10}
      columns={[
        { id: 'ticker', header: 'Especie' },
        { id: 'solicitada', header: 'Solicitada', type: 'number', cell: (r) => fmtEntero(r.solicitada) },
        { id: 'recibida', header: 'Recibida del Emisor', type: 'number', cell: (r) => fmtEntero(r.recibida) },
        { id: 'entregada', header: 'Entregada al AP', type: 'number', cell: (r) => fmtEntero(r.entregada) },
      ]}
      data={filas}
      getRowId={(r) => r.ticker}
    />
  )
}

export function columnasInstrucciones(rol, conOrden = false) {
  return [
    ...(conOrden ? [{ id: 'ordenId', header: 'Orden' }] : []),
    { id: 'paso', header: 'Paso', nowrap: true },
    { id: 'nombre', header: 'Instrucción' },
    {
      id: 'cargadaPor',
      header: 'Cargada por',
      cell: (r) => (
        <span className="etf-celda-estado">
          {r.cargadaPor}
          {ROL_INTERVINIENTE[rol] === r.cargadaPor && (
            <Tag color="teal" icon={<Icon name="person_pin" />}>
              Te toca
            </Tag>
          )}
        </span>
      ),
    },
    { id: 'origen', header: 'Origen' },
    { id: 'destino', header: 'Destino' },
    { id: 'especies', header: 'Especies', type: 'number', cell: (r) => (r.especies ? r.especies : r.unidades ? `${fmtEntero(r.unidades)} u.` : '—') },
    { id: 'cash', header: 'Cash', type: 'number', cell: (r) => (r.cash ? monto(r.cash) : '—') },
    {
      id: 'matching',
      header: 'Matching',
      align: 'center',
      type: 'status',
      cell: (r) =>
        r.matching ? (
          <span className="etf-celda-estado etf-celda-estado--columna">
            <StatusBadge catalogo={MATCHING} estado={r.matching} />
            {r.discrepancia && <span className="etf-nota">{r.discrepancia}</span>}
          </span>
        ) : (
          '—'
        ),
    },
    { id: 'estado', header: 'Estado', align: 'center', type: 'status', cell: (r) => <StatusBadge catalogo={ESTADOS_INSTRUCCION} estado={r.estado} /> },
  ]
}
