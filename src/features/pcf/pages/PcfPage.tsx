/**
 * ETF Mercado Primario — PCF del día · arquetipo detalle + listado
 *
 * FUENTE
 *   F02-pcf-del-dia.md (requerimiento en texto). Fidelidad visual: baja (ASCII).
 *
 * REQUERIMIENTO
 *   «Que cada rol consulte la composición de la canasta vigente de los ETFs
 *   de su alcance desde una única fuente de verdad, sepa con certeza si el
 *   PCF de hoy es válido, lo descargue y (Emisor y Caja) revise su historial.»
 *
 * FICHA
 *   Actor: Emisor / AP / Caja · Objetivo: consultar · Entidad: PCF ·
 *   Atributos: versión, recepción, validación, distribución, valuación,
 *   composición por especie · Acciones: Descargar, Historial (Emisor/Caja),
 *   Cargar orden con este PCF (AP). El PCF entra sólo por API: nadie lo
 *   carga ni lo modifica en la plataforma.
 *   Rutas: /pcf · /pcf/:etfId · /pcf/:etfId/version/:pcfId (modo lectura).
 *
 * CONTENIDO
 *   AP → el diseño en alta V2 (`components/PcfDelDiaAp`, Figma 2854:2152).
 *   Emisor y Caja → el diseño en alta de los roles que sólo consultan
 *   (`components/PcfDelDiaConsulta`, capturas del 20/10 y 22/10/2026).
 *   Versión histórica (/pcf/:etfId/version/:pcfId, «Ver PCF de la orden»)
 *   → esta página (versiones, distribución, descarga), para todos los roles.
 *   Encabezado → PageHeader con StatusBadge de validación y de distribución
 *   ETF → ButtonDropdown con el estado de cada ETF (EtfSelector, doc 02 §6)
 *   Versión histórica → Alert informative «No es el vigente» + «Volver al PCF de hoy»
 *   Rechazado / error de distribución / nueva versión → Alert
 *   Valuación por UMC → Panel S + KeyValue
 *   Régimen de cash in lieu → Panel M
 *   Composición → Table (orden, búsqueda por ticker, ícono + texto en «En cash»)
 *
 * ESTADOS
 *   Carga: Table loading + Skeleton · Error: ErrorState con Reintentar (el
 *   selector de ETF sigue usable) · Sin PCF: EmptyState explícito, sin
 *   mostrar el del día anterior · Día no hábil: último PCF rotulado «No vigente».
 *   Versión que no existe, o que no es del ETF de la ruta (/pcf/ARGBL/version/
 *   PCF-ARGTR-…) → «No encontramos esa versión del PCF de …» + «Ver historial»;
 *   sin permiso → «No tenés acceso a esta versión» + «Volver al PCF de hoy».
 *   Ninguno ofrece «Reintentar»: volver a pedir no cambia la respuesta.
 *
 * DESCARGA (CSV)
 *   Se arma en el navegador con lo que muestra la pantalla (`csvDeLaVersion`):
 *   ETF, PCF, fecha, versión, recepción, estado con su etiqueta («Válido»,
 *   no «VALIDO»), la valuación por UMC y la composición con los encabezados,
 *   el formato (coma decimal) y la fila Total de la tabla (`tablaACsv` del
 *   kit, el mismo de «Exportar CSV»). BOM UTF-8, `;` y CRLF: Excel en es-AR
 *   lo abre directo y con tildes. Antes se pedía al servidor y
 *   `response.text()` perdía el BOM.
 *
 * NUEVA VERSIÓN
 *   El aviso «Hay una nueva versión» aparece sólo si la que llega es
 *   POSTERIOR a la que se mira (otro día, o el mismo con versión mayor). Si
 *   la «nueva» es anterior (la simulación vuelve a «Recibido y válido»), se
 *   muestra sola: avisar «Recibimos la versión 1» mirando la 2 confundía.
 *
 * TRAZABILIDAD
 *   HU-1.4 composición completa → columnas de la Table
 *   HU-1.4 resumen (NAV, cash component, régimen) → Panel Valuación + Panel Régimen
 *   HU-1.3 «sin PCF hoy, decirlo sin mostrar el del día anterior» → Vacio
 *   HU-1.3 «estado de distribución, sin mostrar éxito si falló» → badge + Alert
 *   «AP: mismo mensaje que "sin PCF", sin detalle técnico» → el mock oculta el rechazo al AP
 *   «El PCF cambia mientras se está viendo: aviso no intrusivo [Actualizar]» → Alert + mostrado/último
 *   «Las filas no sustituibles se distinguen con ícono y texto, no solo con gris» → celda «En cash»
 *
 * SUPUESTOS
 *   - PDF aparece deshabilitado en «Descargar» ← F02 «formatos — TODO-NEGOCIO».
 *   - El selector de ETF es un ButtonDropdown (tertiary) ← doc 02 §6 EtfSelector.
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Formatos de descarga, retención del historial, PCF con vigencia futura.
 *   - Si un error de distribución a BYMA debe bloquear la operatoria.
 */
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { Alert, Button, ButtonDropdown, Panel, Table } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import PcfDelDiaAp from '../components/PcfDelDiaAp'
import PcfDelDiaConsulta, { type RolConsulta } from '../components/PcfDelDiaConsulta'
import AlertaDeCarga from '../components/AlertaDeCarga'
import SinEtfsActivos from '../components/SinEtfsActivos'
import { usePcfDelDia, usePcfVersion } from '../hooks/usePcf'
import { nombrePcf } from '../components/composicionPcf'
import { normalizarColumna, ErrorState } from '../../../shared/ui'
import { descargarCsv, tablaACsv } from '../../../shared/ui/table/exportar'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import KeyValue from '../../../shared/components/KeyValue'
import DisabledReason from '../../../shared/components/DisabledReason'
import { Cargando, ErrorSeccion, Vacio } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_DISTRIBUCION, ESTADOS_PCF } from '../../../domain/pcf/estados'
import { fmtEntero, fmtFecha, fmtFechaCorta, fmtHora, fmtMonto, fmtNumero, fmtPct } from '../../../shared/format/format'
import { ventanaDe } from '../../../domain/jornada/ventana'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

export default function PcfPage() {
  const { etfId, pcfId } = useParams()
  const { rol } = useAuth()
  const etfs = useInstrumentos('pcf.ver')
  const [etfActivo, elegirEtfActivo] = useEtfActivo(etfs.data?.map((e) => e.id))

  // El ETF que se mira pasa a ser el activo (lo retoman PCF y el alta de órdenes).
  useEffect(() => {
    if (etfId && etfs.data?.some((e) => e.id === etfId)) elegirEtfActivo(etfId)
  }, [etfId, etfs.data, elegirEtfActivo])

  // /pcf sin ETF: el ETF activo; si no hay, el primero con PCF válido.
  if (!etfId) {
    if (etfs.isLoading) return <PcfEsqueleto />
    if (etfs.error) {
      // Emisor y Caja: el camino con error de sus pantallas es un Alert (AlertaDeCarga).
      if (rol === 'EMISOR' || rol === 'CAJA') {
        return (
          <>
            <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]} titulo="PCF del día" />
            <AlertaDeCarga tipo="inicial" que="tus ETF" error={etfs.error} onReintentar={() => etfs.refetch()} impacto="el PCF del día" />
          </>
        )
      }
      return (
        <>
          <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF del día' }]} titulo="PCF del día" />
          <Panel size="L" showHeader={false}>
            <ErrorSeccion error={etfs.error} titulo="No pudimos cargar tus ETFs." onReintentar={etfs.refetch} />
          </Panel>
        </>
      )
    }
    if (!etfs.data.length) {
      return <SinEtfsActivos titulo="PCF del día" migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]} que="el PCF del día" />
    }
    const primero = etfActivo ?? (etfs.data.find((e) => e.pcfHoy.estado === 'VALIDO') ?? etfs.data[0]).id
    return <Navigate to={`/pcf/${primero}`} replace />
  }

  // Emisor y Caja: la pantalla de consulta (el mismo diseño, sin «Nueva orden»).
  if ((rol === 'EMISOR' || rol === 'CAJA') && !pcfId) {
    return <PcfConsulta key={etfId} rol={rol} etfId={etfId} etfs={etfs.data ?? []} errorEtfs={etfs.error} onReintentarEtfs={() => etfs.refetch()} />
  }

  return <PcfDetalle key={`${etfId}-${pcfId ?? 'hoy'}`} etfId={etfId} pcfId={pcfId} etfs={etfs.data ?? []} />
}

/** ¿`nuevo` es posterior a `visto`? Otro día, o el mismo día con una versión mayor. */
const esPosterior = (nuevo, visto) => nuevo.fecha > visto.fecha || (nuevo.fecha === visto.fecha && nuevo.version > visto.version)

/**
 * Sólo se avisa (sin reemplazar) cuando hay un PCF válido a la vista y llega
 * otra versión válida POSTERIOR. Una anterior (en la demo, volver de «Nueva
 * versión» a «Recibido y válido») se muestra sola: no es una novedad.
 * La usan los dos caminos: Emisor / Caja (PcfConsulta) y el AP (PcfDetalle).
 */
const esOtraVersionValida = (visto, nuevo) =>
  Boolean(
    visto?.estado === 'VALIDO' && nuevo?.estado === 'VALIDO' && visto.pcf && nuevo.pcf && nuevo.pcf.id !== visto.pcf.id && esPosterior(nuevo.pcf, visto.pcf),
  )

/**
 * PCF del día de Emisor y Caja: datos y aviso de nueva versión. La pantalla
 * es `PcfDelDiaConsulta`. F02: el PCF que cambia mientras se mira nunca se
 * reemplaza sin avisar; cualquier otro cambio (no llegó, llegó inválido)
 * se muestra solo.
 */
function PcfConsulta({ rol, etfId, etfs, errorEtfs, onReintentarEtfs }: { rol: RolConsulta; etfId: string; etfs: any[]; errorEtfs: any; onReintentarEtfs: () => void }) {
  const carga = usePcfDelDia(etfId)
  const [mostrado, setMostrado] = useState(null)

  useEffect(() => {
    if (carga.data && !esOtraVersionValida(mostrado, carga.data)) setMostrado(carga.data)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carga.data])

  const d = mostrado ?? carga.data
  const nueva = esOtraVersionValida(d, carga.data) ? carga.data : null

  return (
    <PcfDelDiaConsulta
      rol={rol}
      etfId={etfId}
      etfs={etfs}
      d={d}
      cargando={carga.isLoading}
      error={carga.error}
      onReintentar={() => carga.refetch()}
      errorEtfs={errorEtfs}
      onReintentarEtfs={onReintentarEtfs}
      avisos={
        nueva && (
          <div className="layout-span-12">
            <Alert
              feedback="informative"
              size="large"
              title="Hay una nueva versión del PCF."
              description={`Recibimos la versión ${nueva.pcf.version} de ${etfId}. Actualizá para ver la composición vigente.`}
              closeIcon={false}
              actionLabel="Actualizar"
              onAction={() => setMostrado(nueva)}
            />
          </div>
        )
      }
    />
  )
}

function PcfEsqueleto() {
  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF del día' }]} titulo="PCF del día" />
      <Panel size="L" showHeader={false}>
        <Cargando lineas={6} label="Cargando el PCF" />
      </Panel>
    </>
  )
}

function PcfDetalle({ etfId, pcfId, etfs }) {
  const avisosVisibles = useAvisosVisibles()
  const { rol, can } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const ahora = useAhora(30000)
  const historico = Boolean(pcfId)
  const version = usePcfVersion(pcfId, { enabled: historico })
  const delDia = usePcfDelDia(etfId, { enabled: !historico })
  const carga: { data?: any; isLoading: boolean; error: any; refetch: () => unknown } = historico ? version : delDia
  const [mostrado, setMostrado] = useState(null)

  // F02: el PCF que cambia mientras se mira NUNCA se reemplaza sin avisar.
  // Si no había PCF (todavía no se publicó), el que llega se muestra solo:
  // no hay nada que «reemplazar».
  useEffect(() => {
    if (carga.data && (historico || !esOtraVersionValida(mostrado, carga.data))) setMostrado(carga.data)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carga.data])

  const d = mostrado ?? carga.data
  const hayNuevaVersion = !historico && esOtraVersionValida(d, carga.data)

  const migas = [
    { label: 'Inicio', ruta: '/panel' },
    { label: 'PCF del día', ruta: '/pcf' },
    ...(historico ? [{ label: etfId, ruta: `/pcf/${etfId}` }, { label: 'Historial', ruta: `/pcf/${etfId}/historial` }, { label: 'Versión' }] : [{ label: etfId }]),
  ]

  const selector = etfs.length > 1 && !historico && (
    <ButtonDropdown
      size="small"
      label={`ETF: ${etfId} · ${ESTADOS_PCF[etfs.find((e) => e.id === etfId)?.pcfHoy.estado]?.label ?? ''}`}
      options={etfs.map((e) => ({ label: `${e.id} · ${ESTADOS_PCF[e.pcfHoy.estado].label}`, selected: e.id === etfId }))}
      onSelect={(o) => navigate(`/pcf/${o.split(' · ')[0]}`)}
    />
  )

  if (carga.isLoading && !d) {
    return (
      <>
        <PageHeader migas={migas} titulo={`PCF del día — ${etfId}`} acciones={selector} />
        <Table title="Composición" loading="skeleton" columns={COLUMNAS_ESQUELETO} data={[]} pageSize={8} />
      </>
    )
  }
  // La versión de la ruta tiene que ser de ese ETF: /pcf/ARGBL/version/PCF-ARGTR-…
  // mostraba el PCF de ARGTR bajo las migas de ARGBL.
  const deOtroEtf = historico && d?.pcf && d.pcf.etfId !== etfId
  if (historico && ((carga.error && !d && ['ETF_NOT_FOUND', 'ETF_FORBIDDEN'].includes(carga.error.code)) || deOtroEtf)) {
    const sinPermiso = !deOtroEtf && carga.error.code === 'ETF_FORBIDDEN'
    const conHistorial = can('pcf.historial', etfId)
    return (
      <>
        <PageHeader migas={migas} titulo={`PCF del día — ${etfId}`} />
        <Panel size="L" showHeader={false}>
          {sinPermiso ? (
            <ErrorState
              size="M"
              illustrationType="no access"
              title="No tenés acceso a esta versión del PCF."
              description={`Es de un ETF fuera de tu alcance con tu rol actual. Desde el PCF de ${etfId} podés ver las versiones que te corresponden.`}
              primaryAction="Volver al PCF de hoy"
              onPrimary={() => navigate(`/pcf/${etfId}`)}
              secondaryAction="Ir al panel"
              onSecondary={() => navigate('/panel')}
            />
          ) : (
            <ErrorState
              size="M"
              illustrationType="error 404"
              title={`No encontramos esa versión del PCF de ${etfId}.`}
              description={`El enlace apunta a una versión que no existe o que no es de ${etfId}. ${conHistorial ? `Buscala en el historial de ${etfId}.` : `Volvé al PCF de hoy de ${etfId}.`}`}
              primaryAction={conHistorial ? 'Ver historial' : 'Volver al PCF de hoy'}
              onPrimary={() => navigate(conHistorial ? `/pcf/${etfId}/historial` : `/pcf/${etfId}`)}
              secondaryAction={conHistorial ? 'Volver al PCF de hoy' : 'Ir al panel'}
              onSecondary={() => navigate(conHistorial ? `/pcf/${etfId}` : '/panel')}
            />
          )}
        </Panel>
      </>
    )
  }
  if (carga.error && !d) {
    return (
      <>
        <PageHeader migas={migas} titulo={`PCF del día — ${etfId}`} acciones={selector} />
        <Panel size="L" showHeader={false}>
          <ErrorSeccion
            error={carga.error}
            titulo={`No pudimos cargar el PCF de ${etfId}.`}
            onReintentar={carga.refetch}
            secundaria="Ir al panel"
            onSecundaria={() => navigate('/panel')}
          />
        </Panel>
      </>
    )
  }

  const pcf = d.pcf
  const etf = d.etf
  const estado = historico ? pcf.estado : d.estado
  const verDetalleTecnico = rol !== 'AP'
  const v = ventanaDe(ahora)
  const fecha = historico ? pcf.fecha : d.fecha

  const descargar = (formato) => {
    if (formato !== 'CSV') return
    try {
      descargarCsv(csvDeLaVersion({ d, pcf, estado, verDetalleTecnico }), `pcf-${pcf.etfId}-${pcf.fecha}${pcf.version > 1 ? `-v${pcf.version}` : ''}`)
      toast.mostrar({ estado: 'positive', titulo: `Descargando PCF de ${etfId} del ${fmtFecha(pcf.fecha)}.` })
    } catch {
      toast.mostrar({ estado: 'negative', titulo: 'No pudimos descargar el PCF.', texto: 'Probá de nuevo en unos segundos. Si sigue fallando, avisá a soporte.' })
    }
  }

  const acciones = (
    <>
      {selector}
      {can('pcf.historial', etfId) && (
        <Button type="tertiary" size="small" leadingIcon={<Icon name="history" />} onClick={() => navigate(`/pcf/${etfId}/historial`)}>
          Historial
        </Button>
      )}
      {pcf && d.valuacion && (
        <ButtonDropdown size="small" label="Descargar" options={['CSV', { label: 'PDF (a definir)', disabled: true }]} onSelect={descargar} />
      )}
      {rol === 'AP' && !historico && estado === 'VALIDO' &&
        (v.abierta ? (
          <ButtonDropdown
            size="small"
            label="Cargar orden con este PCF"
            options={['Orden de creación', 'Orden de destrucción']}
            onSelect={(o) => navigate(`/ordenes/nueva/${o === 'Orden de creación' ? 'creacion' : 'destruccion'}?etf=${etfId}`)}
          />
        ) : (
          <DisabledReason type="secondary" size="small" motivo={`Fuera de horario: las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`}>
            Cargar orden con este PCF
          </DisabledReason>
        ))}
    </>
  )

  const sinPcf = (
    <Panel size="L" showHeader={false}>
      <div className="etf-estado-centrado">
        <Vacio
          ilustracion="no data"
          titulo={estado === 'SIN_PCF' && rol === 'AP' && d.versionesDelDia?.length === 0 && ahora.getHours() >= 10 ? `${etfId} no tiene PCF válido hoy` : `Todavía no hay PCF de ${etfId} para hoy (${fmtFechaCorta(fecha)})`}
          descripcion={`Mientras no haya un PCF válido no se pueden cargar órdenes de ${etfId}: la operatoria queda suspendida. El Emisor lo publica antes de las ${REGLAS.PCF_LIMITE_PUBLICACION}.`}
          accion="Ir al panel"
          onAccion={() => navigate('/panel')}
          secundaria={can('pcf.historial', etfId) ? 'Ver historial' : undefined}
          onSecundaria={() => navigate(`/pcf/${etfId}/historial`)}
        />
      </div>
    </Panel>
  )

  const avisoNuevaVersion = hayNuevaVersion && (
      <div className="layout-span-12">
        <Alert
          feedback="informative"
          size="large"
          title="Hay una nueva versión del PCF."
          description={`Recibimos la versión ${carga.data.pcf?.version ?? ''} de ${etfId}. Actualizá para ver la composición vigente.`}
          closeIcon={false}
          actionLabel="Actualizar"
          onAction={() => setMostrado(carga.data)}
        />
      </div>
  )

  // AP: el diseño en alta V2 del PCF del AP (Figma 2854:2152).
  if (rol === 'AP' && !historico) {
    return (
      <PcfDelDiaAp
        d={d}
        etfId={etfId}
        etfs={etfs}
        avisos={avisoNuevaVersion}
        onActualizar={() => carga.refetch()}
      />
    )
  }

  const subtitulo = pcf
    ? `${fmtFecha(pcf.fecha)} · versión ${pcf.version} · recibido ${fmtHora(pcf.recibidoAt)}${verDetalleTecnico ? ` · ${pcf.origen}` : ''}`
    : `${fmtFecha(fecha)} · ${etf.emisor}`

  const estados = pcf && (
    <>
      <StatusBadge catalogo={ESTADOS_PCF} estado={estado} />
      {verDetalleTecnico && pcf.distribucion && <StatusBadge catalogo={ESTADOS_DISTRIBUCION} estado={pcf.distribucion} />}
    </>
  )

  return (
    <>
      <PageHeader migas={migas} titulo={`PCF del día — ${etf.id} ${etf.nombre}`} tituloDocumento={`PCF ${etf.id}`} subtitulo={subtitulo} estados={estados} acciones={acciones} />

      {avisosVisibles && historico && (
        <div className="layout-span-12">
          <Alert
            feedback="informative"
            size="large"
            title={`Estás viendo el PCF del ${fmtFecha(pcf.fecha)} (versión ${pcf.version}).${d.esVigente ? '' : ' No es el vigente.'}`}
            description="Esta versión es de sólo lectura y no se puede usar para cargar órdenes."
            closeIcon={false}
            actionLabel="Volver al PCF de hoy"
            onAction={() => navigate(`/pcf/${etfId}`)}
          />
        </div>
      )}

      {avisosVisibles && avisoNuevaVersion}

      {!d.habil && !historico ? (
        <NoHabil d={d} etfId={etfId} navigate={navigate} />
      ) : !pcf ? (
        sinPcf
      ) : (
        <ContenidoPcf d={d} pcf={pcf} estado={estado} etfId={etfId} verDetalleTecnico={verDetalleTecnico} historico={historico} />
      )}
    </>
  )
}

function NoHabil({ d, etfId, navigate }) {
  const avisosVisibles = useAvisosVisibles()
  if (!avisosVisibles) return null
  return (
    <>
      <div className="layout-span-12">
        <Alert
          feedback="warning"
          size="large"
          title="Hoy no es día hábil."
          description={d.ultimoValido ? `Te mostramos el último PCF publicado, del ${fmtFecha(d.ultimoValido.fecha)}. No vigente: no se usa para cargar órdenes.` : 'No hay órdenes ni PCF en días no hábiles.'}
          closeIcon={false}
          actionLabel={d.ultimoValido ? 'Ver ese PCF' : undefined}
          onAction={() => navigate(`/pcf/${etfId}/version/${d.ultimoValido.id}`)}
        />
      </div>
    </>
  )
}

function ContenidoPcf({ d, pcf, estado, etfId, verDetalleTecnico, historico }) {
  const avisosVisibles = useAvisosVisibles()
  const val = d.valuacion
  return (
    <>
      {avisosVisibles && estado === 'RECHAZADO' && verDetalleTecnico && (
        <div className="layout-span-12">
          <Alert
            feedback="error"
            size="large"
            title={historico ? 'Versión rechazada' : 'Operatoria suspendida hoy'}
            description={`${pcf.motivoRechazo}${pcf.especiesAfectadas.length ? ` Especies afectadas: ${pcf.especiesAfectadas.join(', ')}.` : ''}${historico ? '' : ` Mientras no haya un PCF válido no se pueden cargar órdenes de ${etfId}.`}`}
            closeIcon={false}
          />
        </div>
      )}
      {avisosVisibles && estado === 'REEMPLAZADO' && (
        <div className="layout-span-12">
          <Alert feedback="informative" size="large" title="Versión reemplazada" description={pcf.motivoRechazo ?? 'Hubo una versión posterior válida.'} closeIcon={false} />
        </div>
      )}
      {avisosVisibles && pcf.distribucion === 'ERROR' && verDetalleTecnico && (
        <div className="layout-span-12">
          <Alert
            feedback="warning"
            size="large"
            title="El PCF es válido, pero no se distribuyó a BYMA"
            description={`${pcf.detalleDistribucion ?? ''} La distribución no bloquea la operatoria en la plataforma (a confirmar con negocio).`}
            closeIcon={false}
          />
        </div>
      )}

      {/* Un PCF rechazado no tiene valuación vigente: mostrar su NAV
          confundiría (HU-1.2, «no se usa»). Queda la composición recibida
          con los campos faltantes señalados. */}
      {estado !== 'RECHAZADO' && (
      <>
      <Panel size="S" title="Valuación por UMC" subtitle={`Precios de cierre de T0 · ${fmtFecha(pcf.fecha)}`}>
        <KeyValue items={itemsValuacionVersion(val)} />
      </Panel>

      <Panel size="M" title="Régimen de cash in lieu" subtitle="Qué se puede sustituir por cash si falta en la canasta.">
        <div className="etf-texto">
          <p>
            <Icon name="check_circle" size={20} />
            <span>
              <strong>{val.sustituibles} de {val.especies} especies</strong> se pueden integrar en cash, al precio de cierre de T0 más el margen de cada una.
            </span>
          </p>
          <p>
            <Icon name="block" size={20} />
            <span>
              <strong>{val.noSustituibles} {val.noSustituibles === 1 ? 'especie no es sustituible' : 'especies no son sustituibles'}</strong>: si faltan, la creación se difiere.
            </span>
          </p>
          <p>
            <Icon name="info" size={20} />
            <span>En destrucción no aplica cash in lieu: la canasta se entrega completa en especie.</span>
          </p>
        </div>
      </Panel>
      </>
      )}

      <Table
        title={estado === 'RECHAZADO' ? `Composición recibida (${val.especies} especies)` : `Composición (${val.especies} especies)`}
        subtitle={
          estado === 'RECHAZADO'
            ? 'Lo que llegó en esta versión, con los campos faltantes señalados. No se usa para operar.'
            : `Vigencia ${fmtFecha(pcf.fecha)}. Ordená por cualquier columna o buscá por ticker.`
        }
        searchable
        columns={columnasComposicion(verDetalleTecnico)}
        data={val.filas}
        totalRow={estado === 'RECHAZADO' ? null : totalVersion(val)}
        getRowId={(r) => r.ticker}
        getRowLabel={(r) => r.ticker}
        pageSize={20}
        pagination={val.filas.length > 20}
        emptyState={{ filteredTitle: 'Ningún ticker coincide con la búsqueda.' }}
      />
    </>
  )
}

const falta = (r, campo) => r.faltantes?.includes(campo)
const Falta = () => (
  <span className="etf-celda-falta">
    <Icon name="error" size={16} /> Falta
  </span>
)

function columnasComposicion(detalle) {
  return [
    { id: 'ticker', header: 'Ticker', cell: (r) => <strong>{r.ticker}</strong>, nowrap: true },
    { id: 'descripcion', header: 'Descripción' },
    { id: 'codigoCV', header: 'Cód. CVSA', nowrap: true },
    // `exportValue`: <Falta /> calcula su texto al renderizar; el CSV tiene que decir «Falta» igual que la celda.
    { id: 'nominalPorUmc', header: 'Nominal por UMC', type: 'number', cell: (r) => (falta(r, 'nominalPorUmc') ? <Falta /> : fmtEntero(r.nominalPorUmc)), exportValue: (r) => (falta(r, 'nominalPorUmc') ? 'Falta' : fmtEntero(r.nominalPorUmc)) },
    { id: 'precioCierre', header: 'Precio cierre T0', type: 'number', cell: (r) => fmtNumero(r.precioCierre) },
    { id: 'valor', header: 'Valor', type: 'number', cell: (r) => fmtNumero(r.valor) },
    { id: 'pct', header: '% del portfolio', type: 'number', cell: (r) => (falta(r, 'pct') ? <Falta /> : fmtPct(r.pct)), exportValue: (r) => (falta(r, 'pct') ? 'Falta' : fmtPct(r.pct)) },
    {
      id: 'integrableCash',
      header: 'En cash',
      type: 'status',
      sortValue: (r) => (r.integrableCash ? 0 : 1),
      cell: (r) =>
        r.integrableCash ? (
          <span className="etf-celda-icono">
            <Icon name="check_circle" size={16} /> Sí
          </span>
        ) : (
          <span className="etf-celda-icono etf-celda-icono--alerta">
            <Icon name="block" size={16} /> No sustituible
          </span>
        ),
    },
    { id: 'margen', header: 'Margen', type: 'number', cell: (r) => (r.margen == null ? '—' : fmtPct(r.margen)) },
    { id: 'valorCash', header: 'Valor integración cash', type: 'number', cell: (r) => (r.valorCash == null ? '—' : fmtNumero(r.valorCash)), visible: detalle },
    { id: 'fechaVigencia', header: 'Vigencia', type: 'date', cell: (r) => fmtFecha(r.fechaVigencia), visible: false },
  ]
}

const COLUMNAS_ESQUELETO = columnasComposicion(true)

/** Valuación por UMC de la versión: la misma lista en pantalla y en el CSV. */
function itemsValuacionVersion(val) {
  const cash = val.cashComponentPorUmc
  return [
    { label: 'Unidades por UMC', valor: fmtEntero(val.unidadesPorUmc), numerico: true },
    { label: 'Valor de canasta', valor: fmtMonto(val.valorCanasta), numerico: true },
    {
      label: 'Cash component',
      valor: fmtMonto(cash),
      numerico: true,
      nota: cash >= 0 ? 'En creación, a cargo del AP. En destrucción, a favor del AP.' : 'En creación, a favor del AP. En destrucción, a cargo del AP.',
    },
    { label: 'NAV por UMC', valor: fmtMonto(val.navUmc), numerico: true },
    { label: 'NAV por unidad', valor: fmtMonto(val.navUnidad), numerico: true },
  ]
}

/** Fila Total de la composición de la versión (como las demás composiciones). Un rechazado no la tiene: le faltan datos. */
const totalVersion = (val) => ({ descripcion: 'Total', valor: fmtNumero(val.valorCanasta), pct: fmtPct(100) })

const campoCsv = (texto) => `"${String(texto ?? '').replace(/"/g, '""')}"`

/**
 * El CSV de «Descargar» en la vista de una versión: lo que dice la pantalla.
 * Encabezado (ETF, PCF, fecha, versión, recepción, estado con su etiqueta;
 * Emisor y Caja, también origen y distribución), la valuación por UMC y la
 * composición con las columnas visibles por defecto de la tabla, su texto
 * y su Total (`tablaACsv`, el exportador del kit). BOM UTF-8, `;`, CRLF.
 */
function csvDeLaVersion({ d, pcf, estado, verDetalleTecnico }) {
  const val = d.valuacion
  const rechazado = estado === 'RECHAZADO'
  const lineas = [
    ['ETF', `${d.etf.id} · ${d.etf.nombre}`],
    ['PCF', nombrePcf(pcf)],
    ['Fecha', fmtFecha(pcf.fecha)],
    ['Versión', pcf.version],
    ['Recibido', fmtHora(pcf.recibidoAt)],
    ...(verDetalleTecnico ? [['Origen', pcf.origen]] : []),
    ['Estado', ESTADOS_PCF[estado]?.label ?? estado],
    ...(verDetalleTecnico && pcf.distribucion ? [['Distribución', ESTADOS_DISTRIBUCION[pcf.distribucion]?.label ?? pcf.distribucion]] : []),
    ...(rechazado ? [['Motivo del rechazo', pcf.motivoRechazo ?? '']] : []),
    [],
    // Un rechazado no muestra valuación en pantalla (HU-1.2): tampoco en el archivo.
    ...(rechazado ? [] : [['Valuación por UMC'], ...itemsValuacionVersion(val).map((i) => [i.label, i.valor]), []]),
    [rechazado ? `Composición recibida (${val.especies} especies)` : `Composición (${val.especies} especies)`],
  ]
  const columnas = columnasComposicion(verDetalleTecnico)
    .filter((c) => c.visible !== false)
    .map(normalizarColumna)
  const tabla = tablaACsv({ columnas, filas: val.filas, totalRow: rechazado ? null : totalVersion(val) }).replace(/^\uFEFF/, '')
  return `\uFEFF${lineas.map((l) => l.map(campoCsv).join(';')).join('\r\n')}\r\n${tabla}`
}
