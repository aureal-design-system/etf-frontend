/**
 * ETF Mercado Primario — Historial de órdenes (Emisor y Caja) · arquetipo listado con filtros
 *
 * FUENTE
 *   Capturas del diseño en alta, «Historial de órdenes» y el detalle de una
 *   orden liquidada: Emisor (20/10/2026, vista de ARGBL) y Caja (22/10/2026,
 *   todos los ETF). HU-2.11.
 *
 * REQUERIMIENTO
 *   HU-2.11 «Como AP / Emisor / Caja quiero consultar las órdenes de ruedas
 *   anteriores dentro de mi alcance, para revisar su resultado final.» «El
 *   usuario visualiza las órdenes de los últimos 30 días dentro de su
 *   alcance.» «Ruta: Inicio > Órdenes > Historial. Sin "Nueva orden" ni
 *   aviso de ventana de carga.» «El detalle se abre en un modal de solo
 *   lectura.»
 *
 * FICHA
 *   Actor: Emisor · Caja · Objetivo: revisar cómo terminaron las órdenes de
 *   los AP (Emisor: de su ETF; Caja: de todos) · Entidad: orden · Acción de
 *   fila: ícono de documento → OrdenConsultaModal · Filtros: uno por columna
 *   (Chips + buscador + Drawer). El AP sigue con su historial de 3 meses
 *   (OrdenesHistorialPage, pedido del usuario); Emisor y Caja, 30 días
 *   (HU-2.11 y las capturas).
 *
 * CONTENIDO
 *   Migas «Inicio › Órdenes › Historial» (sin título visible, como la captura)
 *   «Historial de órdenes» + Emisor: «Órdenes de ruedas anteriores de los
 *     AP de ARGBL · últimos 30 días»; Caja: «Órdenes de ruedas anteriores de
 *     todos los ETF · últimos 30 días» → Table del kit
 *     (columnasHistorialConsulta: «Liquidación» en lugar de «Edición»), con
 *     «Exportar CSV» (filas filtradas y ordenadas, columnas visibles)
 *
 * ESTADOS
 *   Carga → skeleton · Sin órdenes → EmptyState · Filtro sin resultados →
 *   «No hay órdenes para este filtro» + «Quitar filtros» · Error sin datos →
 *   ErrorState de la Table + «Reintentar» · Error de recarga → Alert warning.
 *
 * SUPUESTOS
 *   - «Últimos 30 días» = de hoy menos 30 días al día hábil anterior a hoy
 *     (las de hoy están en «Órdenes de los AP»).       [no viene del pedido]
 */
import { useState } from 'react'
import { clock } from '../../../core/clock'
import { anteriorHabil } from '../../../domain/jornada/calendario'
import type { Orden } from '../../../domain/orders/types'
import Icon from '../../../shared/components/Icon'
import { fmtFecha, isoFecha } from '../../../shared/format/format'
import { Table } from '../../../shared/ui'
import { useApsDeEtf } from '../../aps/hooks/useAps'
import AlertaDeCarga from '../../pcf/components/AlertaDeCarga'
import type { RolConsulta } from '../avisosOrdenesConsulta'
import { useOrdenes } from '../hooks/useOrdenes'
import { liquidacionDeOrden } from '../mensajesOrden'
import EncabezadoOrdenesConsulta, { useEtfDelEmisor } from './EncabezadoOrdenesConsulta'
import OrdenConsultaModal from './OrdenConsultaModal'
import { columnasHistorialConsulta, filtrosOrdenesConsulta, vacioFiltradoConsulta } from './tablaOrdenesConsulta'

const DIAS = 30

export default function OrdenesHistorialConsulta({ rol }: { rol: RolConsulta }) {
  const caja = rol === 'CAJA'
  const { etfId, etfs, reintentarEtfs } = useEtfDelEmisor()
  const [abierta, setAbierta] = useState<string | null>(null)

  const hoy = clock.now()
  const inicio = new Date(hoy)
  inicio.setDate(inicio.getDate() - DIAS)
  const desde = isoFecha(inicio)
  const hasta = anteriorHabil(isoFecha(hoy))

  const ordenes = useOrdenes({ desde, hasta })
  const aps = useApsDeEtf(caja ? null : etfId)
  const lista: Orden[] = caja ? (ordenes.data ?? []) : (ordenes.data ?? []).filter((o: Orden) => o.etfId === etfId)
  const nombresAps = (aps.data ?? []).filter((a: any) => a.estado === 'ACTIVA').map((a: any) => a.entidad)
  const idsEtfs = etfs.map((e) => e.id)
  const vacioFiltrado = vacioFiltradoConsulta(rol, etfId ?? '', idsEtfs)

  return (
    <>
      <EncabezadoOrdenesConsulta
        titulo="Historial de órdenes"
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes', ruta: '/ordenes' }, { label: 'Historial' }]}
        etfId={etfId}
        etfs={caja ? [] : etfs}
      />

      {ordenes.data && (
        <AlertaDeCarga
          tipo="recarga"
          que="el historial de órdenes"
          error={ordenes.error}
          onReintentar={() => ordenes.refetch()}
          desactualizado="si alguna orden terminó de liquidarse, todavía no lo ves"
        />
      )}

      <Table
        key={caja ? 'todos' : (etfId ?? 'sin-etf')}
        title="Historial de órdenes"
        subtitle={caja ? `Órdenes de ruedas anteriores de todos los ETF · últimos ${DIAS} días` : `Órdenes de ruedas anteriores de los AP de ${etfId ?? 'tus ETF'} · últimos ${DIAS} días`}
        searchable
        filterDrawer
        exportable={{ archivo: `historial-ordenes-${caja ? 'todos-los-etf' : (etfId ?? 'sin-etf')}-${isoFecha(hoy)}` }}
        filters={filtrosOrdenesConsulta(lista, {
          rol,
          aps: nombresAps,
          etfs: idsEtfs,
          min: fmtFecha(desde),
          max: fmtFecha(hasta),
          ultima: { id: 'liquidacion', label: 'Liquidación', valor: liquidacionDeOrden },
        })}
        columns={columnasHistorialConsulta(rol, liquidacionDeOrden)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => [{ label: `Ver el detalle de la orden ${o.id}`, icon: <Icon name="description" />, onClick: () => setAbierta(o.id) }]}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        pageSize={10}
        pagination={lista.length > 10}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        error={
          ordenes.error && !ordenes.data
            ? {
                title: 'No pudimos cargar el historial de órdenes',
                description: 'Hubo un problema de comunicación con el servicio. Intentá de nuevo en unos segundos.',
                illustrationType: 'no internet',
                onRetry: () => {
                  ordenes.refetch()
                  if (!etfId || caja) reintentarEtfs()
                },
              }
            : null
        }
        emptyState={{
          illustrationType: 'no messages',
          title: caja ? `No hay órdenes en los últimos ${DIAS} días` : `No hay órdenes de ${etfId ?? 'tu ETF'} en los últimos ${DIAS} días`,
          description: 'Las órdenes de ruedas anteriores aparecen acá con cómo terminaron: liquidadas, caídas o dadas de baja. Las de hoy están en «Órdenes».',
          filteredIllustrationType: 'no messages',
          filteredTitle: vacioFiltrado.titulo,
          filteredDescription: vacioFiltrado.descripcion,
          filteredActionLabel: 'Quitar filtros',
          filteredActionIcon: <Icon name="filter_alt_off" />,
        }}
      />

      {abierta && <OrdenConsultaModal key={abierta} rol={rol} ordenId={abierta} orden={lista.find((o) => o.id === abierta)} onCerrar={() => setAbierta(null)} />}
    </>
  )
}
