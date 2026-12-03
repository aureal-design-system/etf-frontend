/**
 * ETF Mercado Primario — PCF del día (Emisor y Caja) · arquetipo detalle + listado
 *
 * FUENTE
 *   Emisor: capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL.
 *   Caja: capturas del diseño en alta (22/10/2026), vista Caja de ARGBL:
 *   «no publicado», «inválido», «nueva versión» y «ETF activo» abierto.
 *   Los dos: «sin PCF», «PCF inválido» (con el último válido) y «nueva
 *   versión», + Historias de usuario v2 HU-1.2 y HU-1.5. Fidelidad: alta.
 *
 * REQUERIMIENTO
 *   HU-1.5 «Como Emisor quiero consultar el PCF vigente y los PCF de días
 *   anteriores de los ETF de los que soy emisor, para verificar la
 *   composición publicada.» «Misma estructura que "PCF del día" (HU-1.4)
 *   sin el acceso a "Nueva orden".» «El Emisor no carga ni modifica el PCF
 *   desde la plataforma.»
 *   Caja: «crea este flujo que es para el rol Caja de PCF» (capturas).
 *
 * POR QUÉ UNA SOLA PANTALLA PARA LOS DOS ROLES
 *   Emisor y Caja sólo CONSULTAN el PCF: el diseño es el mismo (selector
 *   «ETF activo», valuación, composición, avisos), sin «Nueva orden». Lo que
 *   cambia por rol está en `TEXTOS`: el copy de los avisos y del vacío, y
 *   «Ver historial» junto al selector (sólo Caja). La del AP es otra
 *   pantalla (PcfDelDiaAp); comparten las columnas y la valuación
 *   (`composicionPcf`), que son el mismo dato con el mismo formato.
 *
 * FICHA
 *   Actor: Emisor · Caja · Objetivo: consultar · Entidad: PCF del día del
 *   ETF activo · Atributos: valuación por UMC (6 datos) y composición por
 *   especie · Acciones: «ETF activo» (cambiar de ETF); Caja: «Ver historial»;
 *   en el vacío, «Ver historial de PCF» y «Actualizar» · Estados del dato:
 *   recibido, sin recibir, inválido, nueva versión, día no hábil · carga y
 *   error. Emisor: sólo sus ETF; Caja: todos (scope `pcf.ver`).
 *
 * CHROME
 *   Header / Sidebar (PCF › PCF del día) / Footer → AppLayout (sin cambios).
 *
 * CONTENIDO (pieza → componente, en el orden de las capturas)
 *   Migas «Inicio › PCF» · «PCF del día» · «ARGBL: nombre | Emisor: … |
 *     Fecha operativa T0: …» → PageHeader
 *   ETF activo → Input selector del kit (sin «Nueva orden»: HU-1.5)
 *   Ver historial (Caja) → Button secondary, a la derecha del selector
 *   Aviso del estado del PCF → Alert large (informative / error / warning)
 *   Nueva versión → Alert informative con «Actualizar» (lo arma PcfPage:
 *     no se reemplaza lo que se está mirando)
 *   Valuación por UMC → Panel L + KeyValue 6 columnas (Tag «Pendiente» sin PCF)
 *   Composición de la canasta: por UMC → Table del kit con el Toggletip de
 *     cash in lieu, fila Total y EmptyState; sin búsqueda ni filtros (las
 *     capturas no los tienen); «Exportar CSV» (pedido de producto: lo que
 *     se ve, con el orden aplicado y el Total) cuando hay composición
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
 *   Probar los estados: «Hora simulada › PCF de ARGBL: …».
 *
 * TRAZABILIDAD
 *   HU-1.5 «sin el acceso a "Nueva orden"» → acciones: «ETF activo» (+ «Ver historial» en Caja)
 *   HU-1.5 «el Emisor ve solo los ETF bajo su responsabilidad» → opciones del selector (scope pcf.ver)
 *   HU-1.5 «Puede acceder al historial de PCF (HU-1.7)» → menú PCF › Historial y «Ver historial de PCF»
 *   HU-1.2 «Emisor y Caja ven el resultado de la validación» → Alert de inválido con el motivo
 *   HU-1.2 «un PCF inválido no reemplaza al último PCF válido» → valuación y composición del último válido
 *   HU-1.1 «qué se muestra si todavía no se recibió el PCF del día» → Alert + EmptyState
 *   HU-1.4 «el aviso fijo de cash in lieu pasa a toggletip» → InfoToggletip en el título
 *   Caja «Ver historial» (captura) → Button secondary en las acciones del encabezado
 *   Caja «El Emisor lo publica antes de las 10:00; la pantalla se actualiza
 *     sola cuando llegue» → usePcfDelDia refresca cada 30 s
 *
 * SUPUESTOS
 *   - Sin PCF, la bajada de la tabla dice «Sin PCF vigente | fecha
 *     operativa: …»: las capturas repiten «6 especies | 4 integrables…» con
 *     la tabla vacía (dato de la fuente, a revisar con diseño).
 *   - La bajada de la tabla dice «integrables en ARS» (antes «en pesos»),
 *     como la columna, el Toggletip y el detalle del historial.
 *   - La bajada de la valuación «…para armar la orden» se copia de las
 *     capturas aunque es lenguaje del AP (a revisar con diseño).
 *   - Día no hábil: Alert warning + último válido.        [no viene del pedido]
 *   - Caja: «Ver historial» lleva al historial del ETF activo, igual que
 *     «Ver historial de PCF» del vacío.                   [no viene del pedido]
 *   - El Sidebar dice «Inicio» (menú del producto); una captura de Caja dice
 *     «Home» y otra «Inicio».                             [dato de la fuente]
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - HU-1.2: quién recibe la alerta de un PCF inválido (hoy sólo la pantalla).
 *   - Caja dejó de ver en esta pantalla las versiones del día y su
 *     distribución a BYMA (la vista anterior): el diseño no las tiene.
 *     Siguen en «Ver PCF de la orden» (/pcf/:etf/version/:id).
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
import { REGLAS } from '../../../domain/jornada/reglas'
import { fmtFecha } from '../../../shared/format/format'
import { Alert, Button, Input, Panel, Table } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import AlertaDeCarga from './AlertaDeCarga'
import { columnasComposicion, itemsValuacion, totalComposicion } from './composicionPcf'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

const MIGAS = [{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]
const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

/** Los roles que sólo consultan el PCF (el AP tiene su pantalla: PcfDelDiaAp). */
export type RolConsulta = 'EMISOR' | 'CAJA'

/** Lo que cambia por rol: el copy de las capturas de cada uno y «Ver historial». */
const TEXTOS: Record<RolConsulta, { sinPcf: (etfId: string) => Aviso; vacio: string; verHistorial: boolean }> = {
  EMISOR: {
    sinPcf: (etfId) => ({
      feedback: 'informative',
      titulo: `Todavía no recibimos el PCF de ${etfId} de hoy.`,
      texto: 'Lo tomamos automáticamente de tu endpoint cuando se publica. Las órdenes de los AP se habilitan cuando el PCF llega y supera la validación.',
    }),
    vacio: 'La canasta aparece acá cuando el PCF de T0 se reciba y supere la validación.',
    verHistorial: false,
  },
  CAJA: {
    sinPcf: (etfId) => ({
      feedback: 'informative',
      titulo: `El PCF de ${etfId} de hoy todavía no se publicó.`,
      texto: `El Emisor lo publica antes de las ${REGLAS.PCF_LIMITE_PUBLICACION}; la pantalla se actualiza sola cuando llegue. Las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`,
    }),
    vacio: 'La canasta aparece acá cuando el Emisor publique el PCF de T0 y supere la validación.',
    verHistorial: true,
  },
}

interface Props {
  rol: RolConsulta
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

export default function PcfDelDiaConsulta({ rol, etfId, etfs, d, cargando, error, onReintentar, errorEtfs, onReintentarEtfs, avisos }: Props) {
  const avisosVisibles = useAvisosVisibles()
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
  const textos = TEXTOS[rol]
  const verHistorial = () => navigate(`/pcf/${etfId}/historial`)
  const selector = etf && etfs.length > 0 && (
    <Input
      className="etf-pcf-consulta__etf"
      label="ETF activo"
      value={opcionEtf(etf)}
      options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
      onSelect={cambiarEtf}
      showClear={false}
      inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
    />
  )
  const acciones = (selector || textos.verHistorial) && (
    <div className="etf-pcf-consulta__acciones">
      {selector}
      {textos.verHistorial && (
        <Button type="secondary" onClick={verHistorial}>
          Ver historial
        </Button>
      )}
    </div>
  )

  if (!d) {
    return (
      <>
        <PageHeader migas={MIGAS} titulo="PCF del día" tituloDocumento={`PCF ${etfId}`} acciones={acciones} />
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

  const aviso = avisoDelEstado(d, etfId, textos.sinPcf)

  const subtitulo = (
    <span className="etf-pcf-consulta__meta">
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
      <PageHeader migas={MIGAS} titulo="PCF del día" tituloDocumento={`PCF ${d.etf.id}`} subtitulo={subtitulo} acciones={acciones} />

      {/* Camino con error primero: lo que se ve abajo puede no estar al día. */}
      <AlertaDeCarga tipo="recarga" que={que} error={error} onReintentar={onReintentar} />
      {alertaEtfs}

      {avisosVisibles && avisos}

      {avisosVisibles && aviso && (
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
            ? `${val.especies} especies | ${val.sustituibles} integrables en ARS | vigencia: ${fmtFecha(mostrado.fecha)}`
            : `Sin PCF vigente | fecha operativa: ${fmtFecha(d.fecha)}`
        }
        exportable={val && mostrado ? { archivo: `pcf-${etfId}-${mostrado.fecha}${mostrado.version > 1 ? `-v${mostrado.version}` : ''}` } : false}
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
          description: textos.vacio,
          secondaryLabel: 'Ver historial de PCF',
          onSecondary: verHistorial,
          actionLabel: 'Actualizar',
          actionIcon: <Icon name="refresh" />,
          onAction: onReintentar,
        }}
      />
    </>
  )
}

type Aviso = { feedback: 'informative' | 'error' | 'warning'; titulo: string; texto: string }

/** El aviso de página según el estado del PCF de hoy (capturas del Emisor y de Caja). */
function avisoDelEstado(d: PcfDelDia, etfId: string, sinPcf: (etfId: string) => Aviso): Aviso | null {
  if (!d.habil) {
    return {
      feedback: 'warning',
      titulo: 'Hoy no es día hábil.',
      texto: d.ultimoValido
        ? `Se muestra el último PCF válido (${fmtFecha(d.ultimoValido.fecha)}). No hay operatoria en días no hábiles.`
        : 'No hay operatoria ni PCF en días no hábiles.',
    }
  }
  if (d.estado === 'SIN_PCF') return sinPcf(etfId)
  if (d.estado === 'RECHAZADO') {
    const motivo = d.pcf?.motivoRechazo ?? 'Faltan campos obligatorios.'
    const ultimo = d.ultimoValido
      ? `Se muestra el último PCF válido (${fmtFecha(d.ultimoValido.fecha)}) y no se habilitan órdenes hasta recibir uno correcto.`
      : 'No se habilitan órdenes hasta recibir uno correcto.'
    return { feedback: 'error', titulo: 'El PCF recibido hoy es inválido.', texto: `${motivo} ${ultimo}` }
  }
  return null
}
