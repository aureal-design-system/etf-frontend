/**
 * ETF Mercado Primario — Detalle de PCF (modal) · arquetipo detalle
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», «PCF · Historial · Detalle de PCF
 *   (modal XL)» (2218:951). Vista del AP: «V2 · PCF · Historial · Detalle
 *   de PCF (modal XL)» (2856:4274, cambios del Analista Funcional): los
 *   mismos datos que «PCF del día» V2 del AP.
 *
 * VARIANTE (`variante`)
 *   'ap' (V2): valuación de 9 datos en filas de 5 (UMC · canasta · cash
 *     component · NAV / UMC · total cuotapartes · fecha de liquidación ·
 *     aforo · etapa · versión) y la composición V2 (Ticker · ISIN · Cód.
 *     CVSA · Especie · Precio acción · Integrable en ARS · Cantidad
 *     acciones · Valor / UMC · Margen · Vigencia; Total sin %).
 *   'consulta' (Emisor y Caja): la de abajo, sin cambios.
 *
 * REQUERIMIENTO
 *   «A la tabla de PCF agregale el ícono en la columna de acciones y este
 *   modal de historial de detalle de PCF.»
 *
 * FICHA
 *   Actor: Emisor / Caja (permiso pcf.historial) · Objetivo: consultar una
 *   versión del PCF sin salir del historial · Entidad: PCF (una versión) ·
 *   Sólo lectura: sin acciones en el pie (el Footer del frame está oculto).
 *
 * CONTENIDO (pieza → componente, en el orden del frame; 24 entre bloques)
 *   «PCF del 13/10/2026» → Modal size XL (1408 × 920), title
 *   Tag de estado + «PCF-… · ETF · nombre · Emisor: …» → Tag del kit + texto
 *     gris (Vigente verde · Histórico gris · Rechazado rojo)
 *   Valuación por UMC → KeyValue 6 columnas (las mismas 6 que «PCF del día»)
 *   Divider secondary
 *   «Composición de la canasta · por UMC» + «N especies · N integrables en
 *     ARS» → título montserrat/16 semibold + bajada
 *   Tabla → Table del kit, estática, dentro de ContextoPanel (la modal es el
 *     contenedor), con la fila Total y la paginación; mismas columnas que
 *     «PCF del día» sin Vigencia; «Exportar CSV» (pedido de producto: la
 *     composición como se ve, con el Total)
 *   «Solo consulta. Las órdenes se registran contra el PCF vigente del día.»
 *     → nota lato/12
 *
 * PAGINACIÓN (`paginacion`)
 *   'auto' (default, AP): sólo con más de 10 especies, a pedido del usuario.
 *   'siempre' (Emisor y Caja): sus capturas muestran «1 - 6 de 6».
 *
 * SCROLL Y RESPONSIVE (pedido: «scroll a la tabla, horizontal y vertical,
 * pensá mucho en el responsive»)
 *   - La modal toma el alto de su contenido (un PCF de pocas especies se ve
 *     entero, sin scroll interno), con tope de 920 o la ventana menos 64.
 *     Pedido: «achicá el modal, no se ven los datos de la tabla cómodamente».
 *   - La paginación aparece sólo con más de 10 especies («1 - 6 de 6» no
 *     aporta y le quita alto a la tabla).
 *   - Los datos de arriba quedan fijos y la tabla ocupa el resto: scrollea
 *     en vertical (encabezado y Total quedan a la vista) y en horizontal
 *     cuando las columnas no entran (S: 1280, o con zoom).
 *   - Con muy poco alto la tabla conserva un mínimo y scrollea el cuerpo
 *     entero de la modal, para que nunca quede sin filas a la vista.
 *   - La valuación pasa de 6 columnas a menos cuando no entran (KeyValue).
 *
 * DATOS
 *   usePcfVersion → PcfRepository.version → GET /api/pcf/versions/:pcfId
 *   (contrato.ts). Hoy lo responde la API mock.
 *
 * SUPUESTOS
 *   - Una versión rechazada muestra su motivo en un Alert arriba de la
 *     valuación.                                           [no viene del pedido]
 *   - Si el día tuvo más de una versión, el nombre suma «· v2» (`nombrePcf`,
 *     el mismo que la columna PCF del historial).          [no viene del pedido]
 *   - «Vigente» es el PCF que «PCF del día» presenta como vigente
 *     (`esVigente` del servidor): con el de hoy inválido, o en día no hábil,
 *     el último válido (HU-1.2), igual que en la tabla del historial.
 */
import { textoDeError } from '../../../core/http/errors'
import { ESTADOS_PCF } from '../../../domain/pcf/estados'
import KeyValue from '../../../shared/components/KeyValue'
import { fmtFecha } from '../../../shared/format/format'
import { Alert, ContextoPanel, Divider, Modal, Spinner, Table, Tag } from '../../../shared/ui'
import { usePcfVersion } from '../hooks/usePcf'
import {
  columnasComposicion,
  columnasComposicionAp,
  itemsValuacion,
  itemsValuacionAp,
  nombrePcf,
  totalComposicion,
  totalComposicionAp,
} from './composicionPcf'

interface Props {
  pcfId: string
  /** 'ap': datos V2 del AP (como su «PCF del día») · 'consulta': Emisor y Caja. */
  variante: 'ap' | 'consulta'
  /** 'auto': paginación sólo con más de 10 especies (AP) · 'siempre': como la captura del Emisor. */
  paginacion?: 'auto' | 'siempre'
  onCerrar: () => void
}

export default function DetallePcfModal({ pcfId, variante, paginacion = 'auto', onCerrar }: Props) {
  const v2 = variante === 'ap'
  const carga = usePcfVersion(pcfId)
  const d = carga.data
  const pcf = d?.pcf
  const val = d?.valuacion ?? null

  const vigente = Boolean(pcf && d?.esVigente)
  const rechazado = pcf?.estado === 'RECHAZADO'
  const tag = vigente
    ? { color: 'green', texto: 'Vigente' }
    : rechazado
      ? { color: 'red', texto: ESTADOS_PCF.RECHAZADO?.label ?? 'Rechazado' }
      : { color: 'gray', texto: 'Histórico' }

  return (
    <Modal size="XL" className="etf-detalle-pcf" title={pcf ? `PCF del ${fmtFecha(pcf.fecha)}` : 'Detalle del PCF'} onClose={onCerrar}>
      <div className="etf-detalle-pcf__contenido">
        {carga.isLoading && (
          <span className="etf-detalle-pcf__cargando">
            <Spinner size="S" label="Cargando el PCF" />
          </span>
        )}

        {carga.error && (
          <Alert
            feedback="error"
            size="large"
            title="No pudimos cargar este PCF."
            description={`${textoDeError(carga.error)} Cerrá y volvé a abrirlo, o probá en unos minutos.`}
            closeIcon={false}
            actionLabel="Reintentar"
            onAction={() => carga.refetch()}
          />
        )}

        {d && pcf && (
          <>
            <p className="etf-detalle-pcf__meta">
              <Tag color={tag.color} showIcon={false}>
                {tag.texto}
              </Tag>
              <span>
                {`${nombrePcf(pcf)} · ${d.etf.id} · ${d.etf.nombre}${d.etf.emisor ? ` · Emisor: ${d.etf.emisor}` : ''}`}
              </span>
            </p>

            {rechazado && pcf.motivoRechazo && (
              <Alert
                feedback="error"
                size="large"
                title="Esta versión fue rechazada en la validación."
                description={`${pcf.motivoRechazo} No se usó para cargar órdenes.`}
                closeIcon={false}
              />
            )}

            {v2 ? (
              <KeyValue columnas={6} className="etf-pcf-ap__valuacion" items={itemsValuacionAp(val, pcf)} />
            ) : (
              <KeyValue columnas={6} items={itemsValuacion(val)} />
            )}

            <Divider type="secondary" />

            <div className="etf-detalle-pcf__composicion">
              <h4 className="etf-detalle-pcf__titulo">Composición de la canasta · por UMC</h4>
              {val && (
                <p className="etf-detalle-pcf__bajada">
                  {val.especies} especies · {val.sustituibles} integrables en ARS
                </p>
              )}
            </div>

            {val && (
              <div className="etf-detalle-pcf__tabla">
              <ContextoPanel.Provider value>
                <Table
                  interactive={false}
                  label={`Composición del ${nombrePcf(pcf)}`}
                  exportable={{ archivo: `pcf-${pcf.etfId}-${pcf.fecha}${pcf.version > 1 ? `-v${pcf.version}` : ''}` }}
                  columns={v2 ? columnasComposicionAp() : columnasComposicion({ vigencia: false })}
                  data={val.filas}
                  getRowId={(r) => r.ticker}
                  getRowLabel={(r) => `${r.ticker} · ${r.descripcion}`}
                  pageSize={10}
                  pagination={paginacion === 'siempre' || val.filas.length > 10}
                  totalRow={v2 ? totalComposicionAp(val) : totalComposicion(val)}
                />
              </ContextoPanel.Provider>
              </div>
            )}

            <p className="etf-detalle-pcf__nota">Solo consulta. Las órdenes se registran contra el PCF vigente del día.</p>
          </>
        )}
      </div>
    </Modal>
  )
}
