/**
 * ETF Mercado Primario — PCF del día (Emisor) · arquetipo detalle + listado
 *
 * FUENTE
 *   Capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL:
 *   «sin PCF recibido», «PCF inválido» (con el último válido) y «nueva
 *   versión», + Historias de usuario v2 HU-1.2 y HU-1.5. Fidelidad: alta.
 *
 * REQUERIMIENTO
 *   HU-1.5 «Como Emisor quiero consultar el PCF vigente y los PCF de días
 *   anteriores de los ETF de los que soy emisor, para verificar la
 *   composición publicada.» «Misma estructura que "PCF del día" (HU-1.4)
 *   sin el acceso a "Nueva orden".» «El Emisor no carga ni modifica el PCF
 *   desde la plataforma.»
 *
 * FICHA
 *   Actor: Emisor · Objetivo: consultar · Entidad: PCF del día del ETF activo ·
 *   Atributos: valuación por UMC (6 datos) y composición por especie ·
 *   Acciones: «ETF activo» (cambiar de ETF); en el vacío, «Ver historial de
 *   PCF» y «Actualizar» · Estados del dato: recibido, sin recibir, inválido,
 *   nueva versión, día no hábil · carga y error.
 *   Pantalla propia del Emisor: no comparte JSX con la del AP
 *   (PcfDelDiaAp); comparten sólo las columnas y la valuación
 *   (`composicionPcf`), que son el mismo dato con el mismo formato.
 *
 * CHROME
 *   Header / Sidebar (PCF › PCF del día) / Footer → AppLayout (sin cambios).
 *
 * CONTENIDO (pieza → componente, en el orden de las capturas)
 *   Migas «Inicio › PCF» · «PCF del día» · «ARGBL: nombre | Emisor: … |
 *     Fecha operativa T0: …» → PageHeader
 *   ETF activo → Input selector del kit (sin «Nueva orden»: HU-1.5)
 *   Aviso del estado del PCF → Alert large (informative / error / warning)
 *   Nueva versión → Alert informative con «Actualizar» (lo arma PcfPage:
 *     no se reemplaza lo que se está mirando)
 *   Valuación por UMC → Panel L + KeyValue 6 columnas (Tag «Pendiente» sin PCF)
 *   Composición de la canasta: por UMC → Table del kit con el Toggletip de
 *     cash in lieu, fila Total y EmptyState; sin búsqueda ni filtros (las
 *     capturas no los tienen)
 *
 * ESTADOS
 *   Carga → PageHeader + Panel con Cargando + Table skeleton
 *   Camino con error (AlertaDeCarga: Alert del kit, nunca Toast)
 *     · falla la carga inicial → Alert error «No pudimos cargar el PCF de …»
 *       + «Reintentar»; no se muestran valuación ni tabla (no hay dato)
 *     · falla una recarga con datos a la vista → Alert warning «No pudimos
 *       actualizar …» + «Reintentar»; quedan los últimos datos
 *     · falla la lista de ETF → Alert warning; sin selector «ETF activo»
 *     Probar: «Hora simulada › Simular error de carga».
 *   Sin recibir → Alert informative; valuación «—» + «Pendiente»; EmptyState
 *   Inválido → Alert error con el motivo; se muestra el último PCF válido
 *     (HU-1.2: «un PCF inválido no reemplaza al último PCF válido»)
 *   Día no hábil → Alert warning; el último PCF válido
 *
 * TRAZABILIDAD
 *   HU-1.5 «sin el acceso a "Nueva orden"» → acciones: sólo «ETF activo»
 *   HU-1.5 «el Emisor ve solo los ETF bajo su responsabilidad» → opciones del selector (scope pcf.ver)
 *   HU-1.5 «Puede acceder al historial de PCF (HU-1.7)» → menú PCF › Historial y «Ver historial de PCF»
 *   HU-1.2 «Emisor y Caja ven el resultado de la validación» → Alert de inválido con el motivo
 *   HU-1.2 «un PCF inválido no reemplaza al último PCF válido» → valuación y composición del último válido
 *   HU-1.1 «qué se muestra si todavía no se recibió el PCF del día» → Alert + EmptyState
 *   HU-1.4 «el aviso fijo de cash in lieu pasa a toggletip» → InfoToggletip en el título
 *
 * SUPUESTOS
 *   - Sin PCF, la bajada de la tabla dice «Sin PCF vigente | fecha
 *     operativa: …»: la captura repite «6 especies | 4 integrables…» con la
 *     tabla vacía (dato de la fuente, a revisar con diseño).
 *   - La bajada de la valuación «…para armar la orden» se copia de la
 *     captura aunque es lenguaje del AP (a revisar con diseño).
 *   - Día no hábil: Alert warning + último válido.        [no viene del pedido]
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - HU-1.2: quién recibe la alerta de un PCF inválido (hoy sólo la pantalla).
 */
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { valuarPcf } from '../../../domain/pcf/pcfRules'
import type { EspecieValuada, PcfDelDia } from '../../../domain/pcf/types'
import { Cargando } from '../../../shared/components/EstadoSeccion'
import Icon from '../../../shared/components/Icon'
import InfoToggletip from '../../../shared/components/InfoToggletip'
import KeyValue from '../../../shared/components/KeyValue'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtFecha } from '../../../shared/format/format'
import { Alert, Input, Panel, Table } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import AlertaDeCarga from './AlertaDeCarga'
import { columnasComposicion, itemsValuacion, totalComposicion } from './composicionPcf'

const MIGAS = [{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]
const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

interface Props {
  etfId: string
  etfs: EtfConPcfHoy[]
  /** El PCF que se muestra (puede no ser el último que llegó: ver `avisos`). */
  d: PcfDelDia | undefined
  cargando: boolean
  /** Error del último pedido del PCF (con `d`, falló una recarga). */
  error: any
  onReintentar: () => void
  /** Error de la lista de ETF del alcance (el selector «ETF activo»). */
  errorEtfs?: any
  onReintentarEtfs?: () => void
  /** Aviso de nueva versión (PcfPage): se muestra arriba, sin reemplazar el PCF. */
  avisos?: ReactNode
}

export default function PcfDelDiaEmisor({ etfId, etfs, d, cargando, error, onReintentar, errorEtfs, onReintentarEtfs, avisos }: Props) {
  const navigate = useNavigate()
  const [, elegirEtfActivo] = useEtfActivo()

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}`)
  }

  const etf = d?.etf ?? etfs.find((e) => e.id === etfId)
  const que = `el PCF de ${etfId}`
  const alertaEtfs = !etfs.length && errorEtfs && (
    <AlertaDeCarga tipo="etfs" que={que} error={errorEtfs} onReintentar={() => onReintentarEtfs?.()} />
  )
  const selector = etf && etfs.length > 0 && (
    <Input
      className="etf-pcf-emisor__etf"
      label="ETF activo"
      value={opcionEtf(etf)}
      options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
      onSelect={cambiarEtf}
      showClear={false}
      inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
    />
  )

  if (!d) {
    return (
      <>
        <PageHeader migas={MIGAS} titulo="PCF del día" tituloDocumento={`PCF ${etfId}`} acciones={selector} />
        {error && !cargando ? (
          // Un solo aviso: «Reintentar» vuelve a pedir el PCF y la lista de ETF.
          <AlertaDeCarga
            tipo="inicial"
            que={que}
            error={error}
            onReintentar={() => {
              onReintentar()
              if (errorEtfs) onReintentarEtfs?.()
            }}
          />
        ) : (
          <>
            {alertaEtfs}
            <Panel size="L" showHeader={false}>
              <Cargando lineas={4} label="Cargando el PCF" />
            </Panel>
            <Table title="Composición de la canasta: por UMC" loading="skeleton" columns={columnasComposicion()} data={[]} pageSize={6} />
          </>
        )}
      </>
    )
  }

  // Qué PCF se muestra: el de hoy si es válido; si no, el último válido
  // (HU-1.2). Sin ninguno, la pantalla queda en «Pendiente».
  const vigenteHoy = d.habil && d.estado === 'VALIDO' && d.pcf && d.valuacion
  const mostrado = vigenteHoy ? d.pcf : d.estado !== 'SIN_PCF' || !d.habil ? d.ultimoValido : null
  const val = vigenteHoy ? d.valuacion : mostrado ? valuarPcf(mostrado, d.etf.unidadesPorUmc) : null

  const aviso = avisoDelEstado(d, etfId)

  const subtitulo = (
    <span className="etf-pcf-emisor__meta">
      {/* Cada dato es indivisible: si la línea no entra, corta entre datos. */}
      <span>
        <strong>{d.etf.id}:</strong> {d.etf.nombre}
      </span>{' '}
      |{' '}
      <span>
        <strong>Emisor:</strong> {d.etf.emisor}
      </span>{' '}
      |{' '}
      <span>
        <strong>Fecha operativa T0:</strong> {fmtFecha(d.fecha)}
      </span>
    </span>
  )

  const tituloTabla = (
    <>
      Composición de la canasta: por UMC
      <InfoToggletip titulo="Régimen de cash in lieu" label="Régimen de cash in lieu">
        Los integrables en ARS se pagan a cierre de T0 más margen. Si falta un no integrable, la creación se difiere.
      </InfoToggletip>
    </>
  )

  return (
    <>
      <PageHeader migas={MIGAS} titulo="PCF del día" tituloDocumento={`PCF ${d.etf.id}`} subtitulo={subtitulo} acciones={selector} />

      {/* Camino con error primero: lo que se ve abajo puede no estar al día. */}
      <AlertaDeCarga tipo="recarga" que={que} error={error} onReintentar={onReintentar} />
      {alertaEtfs}

      {avisos}

      {aviso && (
        <div className="layout-span-12">
          <Alert feedback={aviso.feedback} size="large" title={aviso.titulo} description={aviso.texto} closeIcon={false} />
        </div>
      )}

      <Panel
        size="L"
        title="Valuación por UMC"
        subtitle={val ? 'Valores de referencia del PCF vigente para armar la orden' : 'Se completa cuando haya un PCF vigente para la fecha operativa'}
      >
        <KeyValue columnas={6} items={itemsValuacion(val)} />
      </Panel>

      <Table
        title={tituloTabla}
        subtitle={
          val && mostrado
            ? `${val.especies} especies | ${val.sustituibles} integrables en pesos | vigencia: ${fmtFecha(mostrado.fecha)}`
            : `Sin PCF vigente | fecha operativa: ${fmtFecha(d.fecha)}`
        }
        columns={columnasComposicion()}
        data={val?.filas ?? []}
        getRowId={(r: EspecieValuada) => r.ticker}
        getRowLabel={(r: EspecieValuada) => `${r.ticker} · ${r.descripcion}`}
        pageSize={10}
        pageSizeOptions={[10, 20]}
        pagination={(val?.filas.length ?? 0) > 10}
        totalRow={val ? totalComposicion(val) : null}
        emptyState={{
          illustrationType: 'no data',
          title: 'Todavía no hay composición para mostrar',
          description: 'La canasta aparece acá cuando el PCF de T0 se reciba y supere la validación.',
          secondaryLabel: 'Ver historial de PCF',
          onSecondary: () => navigate(`/pcf/${etfId}/historial`),
          actionLabel: 'Actualizar',
          actionIcon: <Icon name="refresh" />,
          onAction: onReintentar,
        }}
      />
    </>
  )
}

type Aviso = { feedback: 'informative' | 'error' | 'warning'; titulo: string; texto: string }

/** El aviso de página según el estado del PCF de hoy (capturas del Emisor). */
function avisoDelEstado(d: PcfDelDia, etfId: string): Aviso | null {
  if (!d.habil) {
    return {
      feedback: 'warning',
      titulo: 'Hoy no es día hábil.',
      texto: d.ultimoValido
        ? `Se muestra el último PCF válido (${fmtFecha(d.ultimoValido.fecha)}). No hay operatoria en días no hábiles.`
        : 'No hay operatoria ni PCF en días no hábiles.',
    }
  }
  if (d.estado === 'SIN_PCF') {
    return {
      feedback: 'informative',
      titulo: `Todavía no recibimos el PCF de ${etfId} de hoy.`,
      texto: 'Lo tomamos automáticamente de tu endpoint cuando se publica. Las órdenes de los AP se habilitan cuando el PCF llega y supera la validación.',
    }
  }
  if (d.estado === 'RECHAZADO') {
    const motivo = d.pcf?.motivoRechazo ?? 'Faltan campos obligatorios.'
    const ultimo = d.ultimoValido
      ? `Se muestra el último PCF válido (${fmtFecha(d.ultimoValido.fecha)}) y no se habilitan órdenes hasta recibir uno correcto.`
      : 'No se habilitan órdenes hasta recibir uno correcto.'
    return { feedback: 'error', titulo: 'El PCF recibido hoy es inválido.', texto: `${motivo} ${ultimo}` }
  }
  return null
}
