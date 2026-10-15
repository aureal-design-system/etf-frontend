/**
 * ETF Mercado Primario — PCF del día (AP) · arquetipo detalle + listado
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», PCF del AP (nodo 2102:15287, desde
 *   captura) y F02-pcf-del-dia.md (comportamiento).
 *
 * REQUERIMIENTO
 *   El AP consulta la canasta vigente del ETF con el que opera para armar
 *   la orden: valuación por UMC, régimen de cash in lieu y composición, sin
 *   acciones de edición.
 *
 * FICHA
 *   Actor: AP · Objetivo: consultar para operar · Entidad: PCF ·
 *   Acciones: «Nueva orden» (primaria) · «ETF activo» (cambiar de ETF).
 *
 * CONTENIDO (en el orden del diseño)
 *   Migas «Inicio › PCF»
 *   Régimen de cash in lieu → Message del kit (aviso permanente, sin cierre)
 *   «PCF del día» + ticker · nombre | Emisor | Fecha operativa T0 → PageHeader
 *   ETF activo → Input selector del kit (label + panel de opciones)
 *   Nueva orden → Button primary: abre el modal «Nueva orden» (no sale del
 *     PCF). Deshabilitado sin PCF vigente o fuera de la ventana; el motivo
 *     lo dice el aviso de la página (Alert), no un texto bajo el botón.
 *   Valuación por UMC → Panel L + KeyValue en 6 columnas; cash in lieu → Tag
 *   Composición de la canasta · por UMC → Table estática con fila de total
 *
 * SIN PCF VÁLIDO HOY (antes de la publicación, día no hábil, rechazado)
 *   La pantalla no queda vacía: muestra el último PCF publicado con un
 *   Alert warning que dice por qué no hay uno vigente y que ese «No es el
 *   vigente» (HU-1.3: nunca se presenta como el de hoy). «Nueva orden»
 *   queda deshabilitado con el motivo.
 *
 * TRAZABILIDAD
 *   HU-1.4 resumen (NAV, cash component, régimen) → Panel «Valuación por UMC» + Message
 *   HU-1.4 composición completa → columnas de la Table
 *   «Las filas no sustituibles se distinguen con texto, no sólo con color» → Tag «Sí» / «No»
 *   F02 «Cargar orden con este PCF» → «Nueva orden» con el ETF activo (modal)
 *
 * SUPUESTOS
 *   - Los montos van con «$» como en el diseño (el resto de la app usa «ARS»).
 *
 * PENDIENTES ⚠️
 *   - Descarga del PCF: no está en el diseño del AP; sigue disponible para
 *     Emisor y Caja.
 */
import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { valuarPcf } from '../../../domain/pcf/pcfRules'
import type { EspecieValuada, PcfDelDia } from '../../../domain/pcf/types'
import KeyValue from '../../../shared/components/KeyValue'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtEntero, fmtFecha, fmtNumero, minutosDe } from '../../../shared/format/format'
import { Alert, Button, Input, Message, Panel, Table, Tag } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import NuevaOrdenModal from '../../orders/components/NuevaOrdenModal'

const pesos = (n: number | null | undefined) => (n == null ? '—' : `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`)
const porcentaje = (n: number | null | undefined) => (n == null ? '—' : `${fmtNumero(n)} %`)
const margen = (n: number | null | undefined) => (n == null ? '—' : `${String(n).replace('.', ',')} %`)
const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} - ${e.nombre}`

type Fila = EspecieValuada & { total?: boolean }

interface Props {
  d: PcfDelDia
  etfId: string
  etfs: EtfConPcfHoy[]
  /** Avisos de estado (nueva versión del PCF) debajo del encabezado. */
  avisos?: ReactNode
  /** Lo que se muestra si hoy no hay PCF válido (sin PCF, día no hábil). */
  sinPcf?: ReactNode
}

export default function PcfDelDiaAp({ d, etfId, etfs, avisos, sinPcf }: Props) {
  const navigate = useNavigate()
  const ahora = useAhora(30000)
  const [, elegirEtfActivo] = useEtfActivo()
  const [nuevaOrdenAbierta, setNuevaOrden] = useState(false)
  const v = ventanaDe(ahora)
  const vigente = Boolean(d.pcf && d.valuacion && d.estado === 'VALIDO')
  // Sin PCF válido hoy: el último publicado, como referencia (no vigente).
  const pcf = vigente ? d.pcf : d.ultimoValido
  const val = vigente ? d.valuacion : pcf ? valuarPcf(pcf, d.etf.unidadesPorUmc) : null
  const antesDePublicar = ahora.getHours() * 60 + ahora.getMinutes() < minutosDe(REGLAS.PCF_LIMITE_PUBLICACION)
  const motivoSinPcf = !d.habil
    ? 'Hoy no es día hábil: no se cargan órdenes.'
    : antesDePublicar
      ? `El PCF de ${etfId} de hoy todavía no se publicó (el Emisor lo publica antes de las ${REGLAS.PCF_LIMITE_PUBLICACION}).`
      : `${etfId} no tiene PCF válido hoy: la operatoria está suspendida.`

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}`)
  }

  // Deshabilitado sin texto debajo: el porqué lo dice el aviso de la página.
  const puedeCargar = vigente && v.abierta
  const nuevaOrden = (
    <Button type="primary" disabled={!puedeCargar} onClick={() => setNuevaOrden(true)}>
      Nueva orden
    </Button>
  )

  const acciones = (
    <div className="etf-pcf-ap__acciones">
      <Input
        className="etf-pcf-ap__etf"
        label="ETF activo"
        value={opcionEtf(d.etf)}
        options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
        onSelect={cambiarEtf}
        showClear={false}
        inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
      />
      {nuevaOrden}
    </div>
  )

  const subtitulo = (
    <span className="etf-pcf-ap__meta">
      <strong>{d.etf.id}:</strong> {d.etf.nombre} | <strong>Emisor:</strong> {d.etf.emisor} | <strong>Fecha operativa T0:</strong> {fmtFecha(d.fecha)}
    </span>
  )

  const aviso = pcf && (
    <div className="etf-pcf-ap__aviso">
      <Message>
        Régimen de cash in lieu: los títulos integrables en $ pueden reemplazarse por efectivo a precio de cierre de T0 más el margen indicado. Si falta
        un título no integrable, la creación se difiere.
      </Message>
    </div>
  )

  const filas: Fila[] = pcf
    ? [...val.filas, { ...({} as EspecieValuada), ticker: '', descripcion: 'Total', valor: val.valorCanasta, pct: 100, total: true }]
    : []

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF' }]}
        aviso={aviso}
        titulo="PCF del día"
        tituloDocumento={`PCF ${d.etf.id}`}
        subtitulo={subtitulo}
        acciones={acciones}
      />

      {avisos}

      {vigente && !v.abierta && (
        <div className="layout-span-12">
          <Alert
            feedback="informative"
            size="large"
            title={v.fase === 'PRE_APERTURA' ? `Las órdenes se habilitan a las ${REGLAS.VENTANA_APERTURA}.` : 'Fuera de horario: la ventana de órdenes de hoy cerró.'}
            description={`Las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE} de días hábiles. El PCF sigue disponible para consultar.`}
            closeIcon={false}
          />
        </div>
      )}

      {nuevaOrdenAbierta && vigente && (
        <NuevaOrdenModal etf={d.etf} fecha={d.fecha} pcf={d.pcf} valuacion={d.valuacion} onCerrar={() => setNuevaOrden(false)} />
      )}

      {!vigente && pcf && (
        <div className="layout-span-12">
          <Alert
            feedback="warning"
            size="large"
            title={motivoSinPcf}
            description={`Te mostramos el último PCF publicado de ${etfId}: el del ${fmtFecha(pcf.fecha)} (versión ${pcf.version}). No es el vigente: sirve de referencia, no para cargar órdenes.`}
            closeIcon={false}
          />
        </div>
      )}

      {!pcf ? (
        sinPcf
      ) : (
        <>
          <Panel
            size="L"
            title="Valuación por UMC"
            subtitle={vigente ? 'Valores de referencia del PCF vigente para armar la orden' : `Valores del último PCF publicado (${fmtFecha(pcf.fecha)}). No vigente.`}
          >
            <KeyValue
              columnas={6}
              items={[
                { label: 'UMC', valor: `${fmtEntero(val.unidadesPorUmc)} unidades ETF`, numerico: true },
                { label: 'Valor de la canasta / UMC', valor: pesos(val.valorCanasta), numerico: true },
                { label: 'Cash component / UMC', valor: pesos(val.cashComponentPorUmc), numerico: true },
                { label: 'NAV / UMC', valor: pesos(val.navUmc), numerico: true },
                { label: 'NAV / unidad', valor: pesos(val.navUnidad), numerico: true },
                {
                  label: 'Cash in lieu',
                  valor: val.sustituibles ? (
                    <Tag color="light-blue" showIcon={false}>
                      Habilitado · {val.sustituibles} de {val.especies} especies
                    </Tag>
                  ) : (
                    <Tag color="gray" showIcon={false}>
                      No habilitado
                    </Tag>
                  ),
                },
              ]}
            />
          </Panel>

          <Table
            title="Composición de la canasta · por UMC"
            subtitle={`${val.especies} especies · ${val.sustituibles} integrables en $ · vigencia ${fmtFecha(pcf.fecha)}${vigente ? '' : ' (no vigente)'} · sin acciones de edición`}
            interactive={false}
            pagination={false}
            columns={[
              { id: 'ticker', header: 'Ticker', nowrap: true },
              { id: 'descripcion', header: 'Especie', cell: (r: Fila) => (r.total ? <strong>Total</strong> : r.descripcion) },
              { id: 'codigoCV', header: 'Cód. CVSA', nowrap: true },
              { id: 'nominalPorUmc', header: 'Nominal / UMC', type: 'number', cell: (r: Fila) => (r.total ? '' : fmtEntero(r.nominalPorUmc)) },
              { id: 'precioCierre', header: 'Cierre T0', type: 'number', cell: (r: Fila) => (r.total ? '' : pesos(r.precioCierre)) },
              { id: 'valor', header: 'Valor / UMC', type: 'number', cell: (r: Fila) => (r.total ? <strong>{pesos(r.valor)}</strong> : pesos(r.valor)) },
              { id: 'pct', header: '% Portfolio', type: 'number', cell: (r: Fila) => (r.total ? <strong>{porcentaje(r.pct)}</strong> : porcentaje(r.pct)) },
              {
                id: 'integrableCash',
                header: 'Integrable en $',
                cell: (r: Fila) =>
                  r.total ? null : r.integrableCash ? (
                    <Tag color="teal" showIcon={false}>
                      Sí
                    </Tag>
                  ) : (
                    <Tag color="gray" showIcon={false}>
                      No
                    </Tag>
                  ),
              },
              { id: 'margen', header: 'Margen', type: 'number', cell: (r: Fila) => (r.total ? '' : r.integrableCash ? margen(r.margen) : '—') },
              { id: 'fechaVigencia', header: 'Vigencia', type: 'date', cell: (r: Fila) => (r.total ? '' : fmtFecha(r.fechaVigencia)) },
            ]}
            data={filas}
            getRowId={(r: Fila) => (r.total ? 'total' : r.ticker)}
            getRowLabel={(r: Fila) => (r.total ? 'Total' : r.ticker)}
          />
        </>
      )}
    </>
  )
}
