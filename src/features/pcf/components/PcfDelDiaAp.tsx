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
 *   Migas «Panel › PCF»
 *   Régimen de cash in lieu → Message del kit (aviso permanente, sin cierre)
 *   «PCF del día» + ticker · nombre | Emisor | Fecha operativa T0 → PageHeader
 *   ETF activo → Input selector del kit (label + panel de opciones)
 *   Nueva orden → Button primary (DisabledReason fuera de la ventana)
 *   Valuación por UMC → Panel L + KeyValue en 6 columnas; cash in lieu → Tag
 *   Composición de la canasta · por UMC → Table estática con fila de total
 *
 * TRAZABILIDAD
 *   HU-1.4 resumen (NAV, cash component, régimen) → Panel «Valuación por UMC» + Message
 *   HU-1.4 composición completa → columnas de la Table
 *   «Las filas no sustituibles se distinguen con texto, no sólo con color» → Tag «Sí» / «No»
 *   F02 «Cargar orden con este PCF» → «Nueva orden» con el ETF activo
 *
 * SUPUESTOS
 *   - Las migas dicen «Panel» y no «Inicio»: es el nombre de la sección en
 *     el menú de la app.
 *   - «Nueva orden» abre la orden de creación del ETF activo (el formulario
 *     permite pasar a destrucción desde el menú «Nueva orden» de Órdenes).
 *   - Los montos van con «$» como en el diseño (el resto de la app usa «ARS»).
 *
 * PENDIENTES ⚠️
 *   - Descarga del PCF: no está en el diseño del AP; sigue disponible para
 *     Emisor y Caja.
 */
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { EspecieValuada, PcfDelDia } from '../../../domain/pcf/types'
import DisabledReason from '../../../shared/components/DisabledReason'
import KeyValue from '../../../shared/components/KeyValue'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { Button, Input, Message, Panel, Table, Tag } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'

const pesos = (n: number | null | undefined) => (n == null ? '—' : `$ ${fmtNumero(n)}`)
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
  const v = ventanaDe(ahora)
  const val = d.valuacion
  const vigente = Boolean(d.pcf && val && d.estado === 'VALIDO')

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}`)
  }

  const nuevaOrden = !vigente ? (
    <DisabledReason type="primary" motivo={`${etfId} no tiene PCF válido hoy: la operatoria está suspendida.`}>
      Nueva orden
    </DisabledReason>
  ) : v.abierta ? (
    <Button type="primary" onClick={() => navigate(`/ordenes/nueva/creacion?etf=${etfId}`)}>
      Nueva orden
    </Button>
  ) : (
    <DisabledReason type="primary" motivo={`Fuera de horario: las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`}>
      Nueva orden
    </DisabledReason>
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

  const aviso = vigente && (
    <div className="etf-pcf-ap__aviso">
      <Message>
        Régimen de cash in lieu: los títulos integrables en $ pueden reemplazarse por efectivo a precio de cierre de T0 más el margen indicado. Si falta
        un título no integrable, la creación se difiere.
      </Message>
    </div>
  )

  const filas: Fila[] = vigente
    ? [...val.filas, { ...({} as EspecieValuada), ticker: '', descripcion: 'Total', valor: val.valorCanasta, pct: 100, total: true }]
    : []

  return (
    <>
      <PageHeader
        migas={[{ label: 'Panel', ruta: '/panel' }, { label: 'PCF' }]}
        aviso={aviso}
        titulo="PCF del día"
        tituloDocumento={`PCF ${d.etf.id}`}
        subtitulo={subtitulo}
        acciones={acciones}
      />

      {avisos}

      {!vigente ? (
        sinPcf
      ) : (
        <>
          <Panel size="L" title="Valuación por UMC" subtitle="Valores de referencia del PCF vigente para armar la orden">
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
            subtitle={`${val.especies} especies · ${val.sustituibles} integrables en $ · vigencia ${fmtFecha(d.pcf.fecha)} · sin acciones de edición`}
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
