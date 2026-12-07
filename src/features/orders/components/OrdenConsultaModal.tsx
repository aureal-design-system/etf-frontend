/**
 * ETF Mercado Primario — Detalle de orden (Emisor y Caja) · arquetipo detalle
 *
 * FUENTE
 *   Capturas del diseño en alta. Emisor (20/10/2026, ARGBL): «Orden CR-0106»
 *   (Registrada), «Orden CR-0099» (Caída, desde una notificación) y «Orden
 *   CR-0101» (Liquidada, desde el historial). Caja (22/10/2026): «Orden
 *   CR-0106» (Registrada), «Orden CR-0098» (Falla total) y «Orden CR-0101»
 *   (Liquidada). HU-2.7, HU-2.8, HU-2.11, HU-6.1. Fidelidad: alta.
 *
 * REQUERIMIENTO
 *   HU-2.7 «Sin "Nueva orden" ni acciones de modificación o baja: la única
 *   acción es "Ver detalle".» HU-6.1 «El detalle se abre en un modal desde
 *   "Ver detalle": Estado y Próximo paso (o fecha de liquidación), datos de
 *   la orden en campos de solo lectura.» «Una orden … de otro usuario se
 *   muestra solo en lectura.»
 *
 * FICHA
 *   Actor: Emisor · Caja · Objetivo: consultar una orden de un AP ·
 *   Entidad: orden · Sólo lectura: la única acción es «Cerrar».
 *   Modal de los roles de consulta: la del AP (OrdenModal) modifica, da de
 *   baja y avisa con Toast; esta no hace nada de eso.
 *
 * CONTENIDO (pieza → componente, en el orden de las capturas)
 *   «Orden CR-0106» + «Creación · <AP> · Registrada el … a las … · Solo
 *     consulta» → Modal L (title + subtitle). Emisor: la bajada nombra al AP
 *     (el ETF es el suyo); Caja: «Creación · ARGTR · <AP> · …» (ve todos).
 *   Estado | segundo dato → KeyValue 2 columnas + TagEstado:
 *     Registrada y editable → «Próximo paso: Vinculante a las 18:00 de T0»
 *     Caída / Falla total → «Motivo»
 *     Liquidada → «Liquidación: 09/10/2026 · T1»
 *     Dada de baja → «Dada de baja: fecha y hora»
 *     resto → «Próximo paso» con la situación del ciclo
 *   ETF | PCF de referencia → Input readOnly («PCF-D-…» en destrucción)
 *   Cantidad de UMC | Unidades ETF → Input readOnly
 *   Títulos a integrar en efectivo → Input disabled (con su chevron, como
 *     la captura) | Cash estimado / integrado / no integrado → Input readOnly
 *     con ayuda «Cash component + cash in lieu»
 *   Nota del pie → qué pasó con la orden, en palabras del Emisor
 *   Pie → «Cerrar» (primaria)
 *
 * ESTADOS
 *   Abierta desde una notificación o un link (sólo el número): carga la
 *   orden → Spinner. Si no existe o no está en el alcance (404 o 403), el
 *   mismo Alert para los dos, sin «Reintentar» («No encontramos la orden
 *   CR-0013 en tu alcance.»; la acción es «Cerrar», que vuelve a la tabla).
 *   Si falla la red o el servicio, Alert error con «Reintentar» (camino con
 *   error en Alert, no Toast).
 *
 * SUPUESTOS
 *   - Falla total: «Motivo: Sin entrega de canasta ni efectivo», cash no
 *     integrado «—» y la nota de la alerta operativa, como la captura de
 *     Caja (la única que muestra el estado; vale para los dos roles).
 *   - En destrucción, «Títulos a integrar en efectivo» dice «No aplica»
 *     (R4: el cash in lieu es sólo de creación).           [no viene del pedido]
 */
import { useAhora } from '../../../core/clock'
import { textoDeError } from '../../../core/http/errors'
import { REGLAS } from '../../../domain/jornada/reglas'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import { edicionDeOrden } from '../../../domain/orders/orderRules'
import type { Orden } from '../../../domain/orders/types'
import KeyValue from '../../../shared/components/KeyValue'
import { fmtEntero, fmtFecha, fmtHora } from '../../../shared/format/format'
import { Alert, Input, Modal, Spinner } from '../../../shared/ui'
import type { RolConsulta } from '../avisosOrdenesConsulta'
import { useOrden } from '../hooks/useOrdenes'
import { esOrdenFueraDeAlcance, ordenFueraDeAlcance } from '../mensajesOrden'
import { pesos } from './ordenes.shared'
import { referenciaPcfConsulta } from './tablaOrdenesConsulta'
import { TagEstado } from './tablaOrdenesAp'

const LIQUIDADAS = ['LIQUIDADA', 'CERRADA']
const textoDeclarado = (d: Record<string, number>) =>
  Object.entries(d)
    .map(([t, nom]) => `${t}: ${fmtEntero(nom)}`)
    .join(' · ')

interface Props {
  rol: RolConsulta
  ordenId: string
  /** La orden, si ya está en la tabla. Sin ella (notificación) se pide por id. */
  orden?: Orden
  onCerrar: () => void
}

export default function OrdenConsultaModal({ rol, ordenId, orden: deLaTabla, onCerrar }: Props) {
  const ahora = useAhora(15000)
  const carga = useOrden(ordenId, { enabled: !deLaTabla })
  const orden = deLaTabla ?? carga.data

  return (
    <Modal
      size="L"
      className="etf-orden-consulta-modal"
      title={`Orden ${ordenId}`}
      subtitle={orden ? subtituloDe(orden, rol) : undefined}
      onClose={onCerrar}
      primaryAction="Cerrar"
      onPrimary={onCerrar}
    >
      <div className="etf-orden-consulta">
        {!orden && carga.isLoading && (
          <span className="etf-orden-consulta__cargando">
            <Spinner size="S" label="Cargando la orden" />
          </span>
        )}
        {!orden && carga.error && esOrdenFueraDeAlcance(carga.error) && (
          <Alert
            feedback="error"
            size="large"
            title={ordenFueraDeAlcance(ordenId).titulo}
            description={ordenFueraDeAlcance(ordenId).texto}
            closeIcon={false}
          />
        )}
        {!orden && carga.error && !esOrdenFueraDeAlcance(carga.error) && (
          <Alert
            feedback="error"
            size="large"
            title={`No pudimos cargar la orden ${ordenId}.`}
            description={`${textoDeError(carga.error)} Probá de nuevo en unos segundos.`}
            closeIcon={false}
            actionLabel="Reintentar"
            onAction={() => carga.refetch()}
          />
        )}
        {orden && <Detalle orden={orden} ahora={ahora} />}
      </div>
    </Modal>
  )
}

/** Emisor: «Creación · <AP> · …» (el ETF es el suyo). Caja: «Creación · ARGTR · <AP> · …». */
const subtituloDe = (o: Orden, rol: RolConsulta) =>
  `${TIPOS_ORDEN[o.tipo].label} · ${rol === 'CAJA' ? `${o.etfId} · ` : ''}${o.apNombre ?? o.apId} · Registrada el ${fmtFecha(o.registradaAt)} a las ${fmtHora(o.registradaAt)} · Solo consulta`

function Detalle({ orden, ahora }: { orden: Orden; ahora: Date }) {
  const d = orden.derivada
  const estado = d.estado
  const creacion = orden.tipo === 'CREACION'
  const editable = edicionDeOrden(orden, estado, ahora).editable
  const declarado = orden.cashInLieu ?? {}
  const t1 = fmtFecha(d.t1)
  const titulos = !creacion ? 'No aplica' : Object.keys(declarado).length ? textoDeclarado(declarado) : 'Sin cash in lieu'

  const segundo = LIQUIDADAS.includes(estado)
    ? { label: 'Liquidación', valor: `${t1} · T1` }
    : estado === 'CAIDA'
      ? { label: 'Motivo', valor: 'Sin fondeo del cash component' }
      : estado === 'FALLA_TOTAL'
        ? { label: 'Motivo', valor: 'Sin entrega de canasta ni efectivo' }
        : estado === 'CANCELADA' && orden.canceladaAt
          ? { label: 'Dada de baja', valor: `${fmtFecha(orden.canceladaAt)} a las ${fmtHora(orden.canceladaAt)}` }
          : { label: 'Próximo paso', valor: editable ? `Vinculante a las ${REGLAS.VENTANA_CIERRE} de T0` : d.situacion }

  const cashLabel = LIQUIDADAS.includes(estado)
    ? 'Cash integrado'
    : ['CAIDA', 'FALLA_TOTAL'].includes(estado)
      ? 'Cash no integrado'
      : d.cash.aCargoDelAp || d.cash.monto === 0
        ? 'Cash estimado a integrar'
        : 'Cash estimado a recibir'

  return (
    <>
      <KeyValue
        columnas={2}
        className="etf-orden-consulta__resumen"
        items={[
          { label: 'Estado', valor: <TagEstado orden={orden} /> },
          { label: segundo.label, valor: segundo.valor },
        ]}
      />

      <div className="etf-orden-consulta__grilla">
        <Input type="readOnly" label="ETF" value={orden.etf?.nombre ? `${orden.etfId} · ${orden.etf.nombre}` : orden.etfId} showCopy={false} inputProps={{ readOnly: true }} />
        <Input type="readOnly" label="PCF de referencia" value={referenciaPcfConsulta(orden)} showCopy={false} inputProps={{ readOnly: true }} />
        <Input type="readOnly" label="Cantidad de UMC" value={fmtEntero(orden.umc)} showCopy={false} inputProps={{ readOnly: true }} />
        <Input type="readOnly" label="Unidades ETF" value={fmtEntero(d.unidades)} showCopy={false} inputProps={{ readOnly: true }} />
        {/* Disabled y con su chevron (el Input lo muestra sólo con `options`), como
            la captura: el campo es el desplegable del alta, sin poder abrirse. */}
        <Input
          label="Títulos a integrar en efectivo"
          value={titulos}
          options={[titulos]}
          state="disabled"
          showClear={false}
          inputProps={{ readOnly: true }}
        />
        <Input
          type="readOnly"
          label={cashLabel}
          // Falla total: no se integró nada (captura de Caja).
          value={estado === 'FALLA_TOTAL' ? '—' : pesos(d.cash.monto)}
          feedback={creacion ? 'Cash component + cash in lieu' : 'Cash component'}
          showCopy={false}
          inputProps={{ readOnly: true }}
        />
      </div>

      <p className="etf-nota">{notaEmisor(orden, editable)}</p>
    </>
  )
}

/** Nota del pie: qué pasó con la orden, contado a quien sólo consulta (capturas del Emisor y de Caja). */
function notaEmisor(orden: Orden, editable: boolean): string {
  const d = orden.derivada
  const t1 = fmtFecha(d.t1)
  switch (d.estado) {
    case 'LIQUIDADA':
    case 'CERRADA':
      return orden.tipo === 'CREACION'
        ? `Orden liquidada. Las unidades ETF se entregaron al AP el ${t1}.`
        : `Orden liquidada. La canasta se entregó al AP y las unidades se cancelaron el ${t1}.`
    case 'CAIDA':
      return 'Superó el 5º día hábil desde T1 sin fondeo. Se notificó al AP y al Emisor; las unidades no se entregaron.'
    case 'FALLA_TOTAL':
      return 'El AP no entregó la canasta ni el efectivo al cierre del ciclo. Se generó una alerta operativa.'
    case 'CANCELADA':
      return `El AP la dio de baja antes de las ${REGLAS.VENTANA_CIERRE} de T0: no se procesa en T1.`
    default:
      return editable ? 'Solo consulta. La orden la gestiona el AP que la cargó.' : `${d.situacion} Solo consulta.`
  }
}
