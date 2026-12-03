/**
 * ETF Mercado Primario — PCF publicados (AP) · tabla de la subsección «Historial»
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», «PCF · Historial · Detalle de PCF»
 *   (2218:951): la pantalla de fondo (vista del AP) y su modal XL.
 *   Columnas y filtros: «Versión 2 · Historial de PCF (AP)» (2856:4059,
 *   cambios del Analista Funcional): sin NAV / unidad y con Etapa.
 *
 * REQUERIMIENTO
 *   «A la tabla de PCF agregale el ícono en la columna de acciones y este
 *   modal de historial de detalle de PCF.» · «El ícono falta donde va ese
 *   modal.» · «Que no esté el botón de ver historial sino el action icon en
 *   la tabla y de ahí salga el modal, no la redirección: que esté todo en la
 *   pantalla principal de PCF.» → «Mejor armalo en una subsección de PCF,
 *   Historial, con un filtrado hasta 7 días hábiles: en otra página al
 *   final.» El AP ve el historial de sus ETFs (19/10/2026).
 *
 * FICHA
 *   Actor: AP · Objetivo: consultar los PCF publicados de los últimos 7 días
 *   hábiles · Entidad: PCF (uno por día) · Acción de fila: ícono de
 *   documento → DetallePcfModal (sólo lectura) · Filtros: uno por columna
 *   (Chips + buscador + Drawer, como las demás tablas).
 *
 * CONTENIDO (en el orden del frame)
 *   La usa HistorialPcfAp (subsección «Historial» del menú PCF).
 *   Filtro «Fecha operativa»: los días hábiles de la ventana de 7, para
 *   marcar, sólo la fecha («14/10/2026», sin el día de la semana); no se
 *   puede pedir más atrás; el usuario prefirió esta lista al date picker.
 *   El resto, uno por columna.
 *   «PCF publicados» + «i» (InfoToggletip «Últimos 7 días hábiles», como
 *   las demás tablas) + «Del … al …» → Table del kit
 *   Columnas: Fecha operativa («14/10/2026», sin el día de la semana) · PCF · Estado (Tag
 *     Vigente verde / Histórico gris) · Etapa (Inicio jornada / Fin jornada)
 *     · Especies · Integrables en ARS · Valor de la canasta / UMC · Cash
 *     component / UMC · NAV / UMC · Acciones (ícono de documento).
 *   Filtro «Etapa»: las dos etapas para marcar. Los filtros van en el orden
 *   de las columnas (pedido del usuario: en el frame Etapa quedaba al final). PCF: «PCF-AAAA-MM-DD-ETF», con «· vN»
 *     si ese día hubo más de una versión (el mismo nombre que el detalle).
 *   «Exportar CSV» (pedido de producto): las filas filtradas y ordenadas,
 *     el Estado como su etiqueta y los montos como se ven.
 *
 * DATOS
 *   usePcfHistorial(etf, desde) → GET /api/pcf/:etf/history?desde= — para el
 *   AP el backend devuelve sólo los PCF publicados (válidos), uno por día.
 *   La valuación de cada día sale de su composición con valuarPcf (dominio,
 *   la misma cuenta que «PCF del día»).
 *
 * SUPUESTOS
 *   - «Últimos 7 días hábiles» = hoy y los 6 hábiles anteriores (calendario S9).
 */
import { useState } from 'react'
import { clock } from '../../../core/clock'
import { anteriorHabil, habilDesde } from '../../../domain/jornada/calendario'
import { ETAPAS_PCF } from '../../../domain/pcf/estados'
import { valuarPcf } from '../../../domain/pcf/pcfRules'
import type { Etf } from '../../../domain/etf/types'
import type { EtapaPcf, Pcf } from '../../../domain/pcf/types'
import Icon from '../../../shared/components/Icon'
import InfoToggletip from '../../../shared/components/InfoToggletip'
import { fmtEntero, fmtFecha, isoFecha } from '../../../shared/format/format'
import { Table, Tag } from '../../../shared/ui'
import { usePcfHistorial } from '../hooks/usePcf'
import { nombrePcf, pesos } from './composicionPcf'
import DetallePcfModal from './DetallePcfModal'

const DIAS = 7

interface FilaHistorial {
  id: string
  fecha: string
  nombre: string
  vigente: boolean
  etapa: EtapaPcf | null
  especies: number
  integrables: number
  valorCanasta: number
  cashComponent: number
  navUmc: number
}

const textoEtapa = (r: FilaHistorial) => (r.etapa ? ETAPAS_PCF[r.etapa].label : '—')

/** Rango numérico desde / hasta sobre una columna (un solo criterio en Chips y Drawer). */
const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

export default function HistorialPcfTabla({ etf }: { etf: Pick<Etf, 'id' | 'unidadesPorUmc'> }) {
  const etfId = etf.id
  const [detalle, setDetalle] = useState<string | null>(null)

  // Hoy (o el próximo hábil) y los 6 días hábiles anteriores.
  const hasta = habilDesde(isoFecha(clock.now()))
  let desde = hasta
  for (let i = 1; i < DIAS; i += 1) desde = anteriorHabil(desde)

  const carga = usePcfHistorial(etfId, { desde, hasta })

  const filas: FilaHistorial[] = (carga.data ?? []).map((p: Pcf) => {
    const v = valuarPcf(p, etf.unidadesPorUmc)
    return {
      id: p.id,
      fecha: p.fecha,
      nombre: nombrePcf(p),
      vigente: Boolean(p.esVigente),
      etapa: p.etapa,
      especies: v.especies,
      integrables: v.sustituibles,
      valorCanasta: v.valorCanasta,
      cashComponent: v.cashComponentPorUmc,
      navUmc: v.navUmc,
    }
  })

  return (
    <>
      <Table
        key={etfId}
        title={
          <>
            PCF publicados
            <InfoToggletip titulo={`Últimos ${DIAS} días hábiles`}>
              {`Ves los PCF publicados de hoy y de los ${DIAS - 1} días hábiles anteriores.`}
            </InfoToggletip>
          </>
        }
        subtitle={`Del ${fmtFecha(desde)} al ${fmtFecha(hasta)}`}
        searchable
        filterDrawer
        filters={[
          {
            // Hasta 7 días hábiles: las opciones son los días de la ventana, nunca uno anterior.
            id: 'fecha',
            columnId: 'fecha',
            label: 'Fecha operativa',
            type: 'multiselect',
            options: filas.map((r) => ({ value: r.fecha, label: fmtFecha(r.fecha) })),
            match: (r: FilaHistorial, valores: string[]) => valores.includes(r.fecha),
          },
          { id: 'pcf', columnId: 'nombre', label: 'PCF', type: 'text', placeholder: nombrePcf({ fecha: hasta, etfId, version: 1 }) },
          {
            id: 'estado',
            columnId: 'estado',
            label: 'Estado',
            type: 'multiselect',
            options: ['Vigente', 'Histórico'],
            match: (r: FilaHistorial, valores: string[]) => valores.includes(r.vigente ? 'Vigente' : 'Histórico'),
          },
          {
            id: 'etapa',
            columnId: 'etapa',
            label: 'Etapa',
            type: 'multiselect',
            options: Object.values(ETAPAS_PCF).map((e) => e.label),
            match: (r: FilaHistorial, valores: string[]) => valores.includes(textoEtapa(r)),
          },
          ...rango('especies', 'Especies'),
          ...rango('integrables', 'Integrables en ARS'),
          ...rango('valorCanasta', 'Valor de la canasta / UMC'),
          ...rango('cashComponent', 'Cash component / UMC'),
          ...rango('navUmc', 'NAV / UMC'),
        ]}
        columns={[
          {
            id: 'fecha',
            header: 'Fecha operativa',
            nowrap: true,
            sortValue: (r: FilaHistorial) => r.fecha,
            // DD/MM/AAAA: así lo compara el filtro de fechas de la Table.
            accessor: (r: FilaHistorial) => fmtFecha(r.fecha),
          },
          { id: 'nombre', header: 'PCF', nowrap: true },
          {
            id: 'estado',
            header: 'Estado',
            align: 'center',
            accessor: (r: FilaHistorial) => (r.vigente ? 'Vigente' : 'Histórico'),
            cell: (r: FilaHistorial) => (
              <Tag color={r.vigente ? 'green' : 'gray'} showIcon={false}>
                {r.vigente ? 'Vigente' : 'Histórico'}
              </Tag>
            ),
          },
          { id: 'etapa', header: 'Etapa', nowrap: true, accessor: textoEtapa },
          { id: 'especies', header: 'Especies', type: 'number', cell: (r: FilaHistorial) => fmtEntero(r.especies) },
          { id: 'integrables', header: 'Integrables en ARS', type: 'number', cell: (r: FilaHistorial) => fmtEntero(r.integrables) },
          { id: 'valorCanasta', header: 'Valor de la canasta / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.valorCanasta) },
          { id: 'cashComponent', header: 'Cash component / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.cashComponent) },
          { id: 'navUmc', header: 'NAV / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.navUmc) },
        ]}
        data={filas}
        exportable={{ archivo: `historial-pcf-${etfId}-${hasta}` }}
        getRowId={(r: FilaHistorial) => r.id}
        getRowLabel={(r: FilaHistorial) => `PCF del ${fmtFecha(r.fecha)}`}
        rowActions={(r: FilaHistorial) => [{ label: 'Ver detalle del PCF', icon: <Icon name="description" />, onClick: () => setDetalle(r.id) }]}
        initialSort={{ columnId: 'fecha', direction: 'desc' }}
        pageSize={10}
        loading={carga.isLoading ? 'skeleton' : carga.isRefetching ? 'refresh' : false}
        error={carga.error ? { title: 'No pudimos cargar el historial de PCF.', description: carga.error.message, onRetry: () => carga.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          title: `No hay PCF publicados de ${etfId} en los últimos ${DIAS} días hábiles.`,
          description: 'Cuando el Emisor publique un PCF válido lo vas a ver acá, con su valuación por UMC.',
          filteredTitle: 'Ningún PCF coincide con los filtros.',
          filteredDescription: 'Probá con otra fecha o limpiá los filtros.',
        }}
      />

      {detalle && <DetallePcfModal key={detalle} pcfId={detalle} variante="ap" onCerrar={() => setDetalle(null)} />}
    </>
  )
}
