/**
 * ETF Mercado Primario — Historial de órdenes (Emisor) · arquetipo listado con filtros
 *
 * FUENTE
 *   Capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL:
 *   «Historial de órdenes» y el detalle de una orden liquidada. HU-2.11.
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
 *   Actor: Emisor · Objetivo: revisar cómo terminaron las órdenes de los AP
 *   de su ETF · Entidad: orden · Acción de fila: ícono de documento →
 *   OrdenEmisorModal · Filtros: uno por columna (Chips + buscador + Drawer).
 *   Pantalla propia del Emisor: el AP sigue con su historial de 3 meses
 *   (OrdenesHistorialPage, pedido del usuario); el Emisor, 30 días (HU-2.11
 *   y la captura).
 *
 * CONTENIDO
 *   Migas «Inicio › Órdenes › Historial» (sin título visible, como la captura)
 *   «Historial de órdenes» + «Órdenes de ruedas anteriores de los AP de
 *     ARGBL · últimos 30 días» → Table del kit (columnasHistorialEmisor:
 *     «Liquidación» en lugar de «Edición»)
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
import { useOrdenes } from '../hooks/useOrdenes'
import { liquidacionDeOrden } from '../mensajesOrden'
import EncabezadoOrdenesEmisor, { useEtfDelEmisor } from './EncabezadoOrdenesEmisor'
import OrdenEmisorModal from './OrdenEmisorModal'
import { columnasHistorialEmisor, filtrosOrdenesEmisor, vacioFiltradoEmisor } from './tablaOrdenesEmisor'

const DIAS = 30

export default function OrdenesHistorialEmisor() {
  const { etfId, etfs, reintentarEtfs } = useEtfDelEmisor()
  const [abierta, setAbierta] = useState<string | null>(null)

  const hoy = clock.now()
  const inicio = new Date(hoy)
  inicio.setDate(inicio.getDate() - DIAS)
  const desde = isoFecha(inicio)
  const hasta = anteriorHabil(isoFecha(hoy))

  const ordenes = useOrdenes({ desde, hasta })
  const aps = useApsDeEtf(etfId)
  const lista: Orden[] = (ordenes.data ?? []).filter((o: Orden) => o.etfId === etfId)
  const nombresAps = (aps.data ?? []).filter((a: any) => a.estado === 'ACTIVA').map((a: any) => a.entidad)
  const vacioFiltrado = vacioFiltradoEmisor(etfId ?? '')

  return (
    <>
      <EncabezadoOrdenesEmisor
        titulo="Historial de órdenes"
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes', ruta: '/ordenes' }, { label: 'Historial' }]}
        etfId={etfId}
        etfs={etfs}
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
        key={etfId ?? 'sin-etf'}
        title="Historial de órdenes"
        subtitle={`Órdenes de ruedas anteriores de los AP de ${etfId ?? 'tus ETF'} · últimos ${DIAS} días`}
        searchable
        filterDrawer
        filters={filtrosOrdenesEmisor(lista, {
          aps: nombresAps,
          min: fmtFecha(desde),
          max: fmtFecha(hasta),
          ultima: { id: 'liquidacion', label: 'Liquidación', valor: liquidacionDeOrden },
        })}
        columns={columnasHistorialEmisor(liquidacionDeOrden)}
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
                  if (!etfId) reintentarEtfs()
                },
              }
            : null
        }
        emptyState={{
          illustrationType: 'no messages',
          title: `No hay órdenes de ${etfId ?? 'tu ETF'} en los últimos ${DIAS} días`,
          description: 'Las órdenes de ruedas anteriores aparecen acá con cómo terminaron: liquidadas, caídas o dadas de baja. Las de hoy están en «Órdenes».',
          filteredIllustrationType: 'no messages',
          filteredTitle: vacioFiltrado.titulo,
          filteredDescription: vacioFiltrado.descripcion,
          filteredActionLabel: 'Quitar filtros',
          filteredActionIcon: <Icon name="filter_alt_off" />,
        }}
      />

      {abierta && <OrdenEmisorModal key={abierta} ordenId={abierta} orden={lista.find((o) => o.id === abierta)} onCerrar={() => setAbierta(null)} />}
    </>
  )
}
