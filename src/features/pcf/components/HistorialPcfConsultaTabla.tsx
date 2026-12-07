/**
 * ETF Mercado Primario — PCF publicados (Emisor y Caja) · tabla de «Historial de PCF»
 *
 * FUENTE
 *   Capturas del diseño en alta, vista de ARGBL: Emisor (20/10/2026) y Caja
 *   (22/10/2026, «H2 · Historial de PCF» y «E3 · Historial · filtro sin
 *   resultados»), con los 7 días y con el filtro de fecha sin resultados,
 *   + HU-1.7. Fidelidad: alta. Los dos roles tienen el mismo diseño; sólo
 *   cambia el texto del vacío (ver `vacio`).
 *
 * REQUERIMIENTO
 *   HU-1.7 «Tabla con una fila por PCF: fecha operativa, PCF, estado
 *   (Vigente / Histórico), especies, integrables en ARS, valor de la canasta
 *   / UMC, cash component / UMC, NAV / UMC, NAV / unidad y acción de
 *   detalle.» «Filtros con Filter Chips por columna; el chip "Fecha
 *   operativa" abre un Calendar de rango que solo habilita los días hábiles
 *   del historial. Results Summary indica filtros aplicados y cantidad de
 *   resultados.» «El action icon de detalle abre un modal de solo consulta.»
 *
 * FICHA
 *   Actor: Emisor · Caja · Objetivo: consultar los PCF publicados de los últimos 7
 *   días hábiles · Entidad: PCF (uno por día) · Acción de fila: ícono de
 *   documento → DetallePcfModal (sólo lectura, con paginación) · Filtros:
 *   uno por columna (Chips + buscador + Drawer). Tabla de los roles de
 *   consulta (Emisor y Caja): la del AP (HistorialPcfTabla) filtra la fecha con una lista y lleva el
 *   Toggletip en el título; esta no.
 *
 * CONTENIDO (en el orden de las capturas)
 *   «PCF publicados · últimos 7 días hábiles» + «Del … al …» → Table del kit
 *   Filtro «Fecha operativa» → `dateRange` (Calendar de rango) acotado a la
 *     ventana de 7 días hábiles (min / max)
 *   Columnas: Fecha operativa («14/10/2026») · PCF · Estado (Tag Vigente
 *     verde / Histórico gris) · Especies · Integrables en ARS · Valor de la
 *     canasta / UMC · Cash component / UMC · NAV / UMC · NAV / unidad ·
 *     Acciones (ícono de documento). PCF: «PCF-AAAA-MM-DD-ETF», con «· vN»
 *     si ese día hubo más de una versión (el mismo nombre que el detalle).
 *   «Exportar CSV» (pedido de producto): las filas filtradas y ordenadas,
 *     el Estado como su etiqueta y los montos como se ven.
 *   Sin resultados → «No hay PCF en el rango elegido» + «Entre el … y el …
 *     no hubo días hábiles…» + «Quitar filtros» (props del kit
 *     `filteredDescription` como función y `filteredActionLabel`)
 *
 * DATOS
 *   usePcfHistorial(etf, desde, hasta) → GET /api/pcf/:etf/history. Para el
 *   Emisor y Caja el servidor devuelve todas las versiones (rechazadas incluidas);
 *   «PCF publicados» son las válidas, la última de cada día
 *   (`publicadosPorDia`). La valuación sale de valuarPcf (dominio).
 *
 * CAMINO CON ERROR (AlertaDeCarga: Alert del kit, nunca Toast)
 *   - Falla la carga inicial → Alert error «No pudimos cargar el historial
 *     de PCF de …» + «Reintentar»; la tabla no se muestra (no hay dato).
 *   - Falla una recarga con filas a la vista → Alert warning «No pudimos
 *     actualizar …» + «Reintentar»; las filas quedan (la Table no recibe
 *     `error`, que las reemplazaría por su ErrorState).
 *   Probar: «Hora simulada › Simular error de carga».
 *
 * SUPUESTOS
 *   - «Últimos 7 días hábiles» = hoy (o el próximo hábil) y los 6 hábiles
 *     anteriores, como el AP (calendario S9).
 *   - Ícono de «Quitar filtros»: `filter_alt_off`. La captura muestra el
 *     ícono de relleno del kit (un banco).          [dato de la fuente]
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - HU-1.7: alcance (7 días hábiles o más) y fuente del calendario de
 *     días hábiles y feriados.
 *
 * PEDIDOS AL KIT ⚠️
 *   - Calendar: deshabilitar días sueltos (fines de semana y feriados). Hoy
 *     sólo acota con min / max (HU-1.7 «solo habilita los días hábiles»).
 *   - Filter Chip `dateRange`: la captura muestra el rango corto
 *     («10/10 – 12/10»); el chip escribe la fecha completa.
 */
import { useState } from 'react'
import { clock } from '../../../core/clock'
import { anteriorHabil, esHabil, habilDesde, siguienteHabil } from '../../../domain/jornada/calendario'
import { valuarPcf } from '../../../domain/pcf/pcfRules'
import type { Etf } from '../../../domain/etf/types'
import type { Pcf } from '../../../domain/pcf/types'
import Icon from '../../../shared/components/Icon'
import { aIso, fmtEntero, fmtFecha, fmtFechaCorta, isoFecha } from '../../../shared/format/format'
import { Table, Tag } from '../../../shared/ui'
import { usePcfHistorial } from '../hooks/usePcf'
import { nombrePcf, pesos } from './composicionPcf'
import AlertaDeCarga from './AlertaDeCarga'
import DetallePcfModal from './DetallePcfModal'
import type { RolConsulta } from './PcfDelDiaConsulta'

const DIAS = 7

interface FilaHistorial {
  id: string
  fecha: string
  nombre: string
  vigente: boolean
  especies: number
  integrables: number
  valorCanasta: number
  cashComponent: number
  navUmc: number
  navUnidad: number
}

type RangoFecha = { from?: string; to?: string } | undefined

/** Rango numérico desde / hasta sobre una columna (un solo criterio en Chips y Drawer). */
const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

/** «PCF publicados»: las versiones válidas, la última de cada día (la lista llega ordenada de la más nueva). */
function publicadosPorDia(lista: Pcf[]): Pcf[] {
  const vistos = new Set<string>()
  return lista.filter((p) => p.estado === 'VALIDO' && !vistos.has(p.fecha) && Boolean(vistos.add(p.fecha)))
}

/** ¿Hay algún día hábil entre dos fechas ISO (inclusive)? */
function hayHabilEntre(desde: string, hasta: string) {
  for (let d = desde; d <= hasta; d = siguienteHabil(d)) if (esHabil(d)) return true
  return false
}

/** Descripción del vacío sin filtros, por rol: el Emisor publica desde su endpoint; Caja lo espera. */
const vacio: Record<RolConsulta, string> = {
  EMISOR: 'Cuando el PCF de tu endpoint supere la validación lo vas a ver acá, con su valuación por UMC.',
  CAJA: 'Cuando el Emisor publique un PCF que supere la validación lo vas a ver acá, con su valuación por UMC.',
}

/** «10/10» de un «DD/MM/AAAA» del filtro. */
const corta = (dmy: string) => fmtFechaCorta(aIso(dmy))

export default function HistorialPcfConsultaTabla({ rol, etf }: { rol: RolConsulta; etf: Pick<Etf, 'id' | 'unidadesPorUmc'> }) {
  const etfId = etf.id
  const [detalle, setDetalle] = useState<string | null>(null)
  const [fechaFiltrada, setFechaFiltrada] = useState<RangoFecha>(undefined)

  // Hoy (o el próximo hábil) y los 6 días hábiles anteriores.
  const hasta = habilDesde(isoFecha(clock.now()))
  let desde = hasta
  for (let i = 1; i < DIAS; i += 1) desde = anteriorHabil(desde)

  const carga = usePcfHistorial(etfId, { desde, hasta })

  const filas: FilaHistorial[] = publicadosPorDia(carga.data ?? []).map((p: Pcf) => {
    const v = valuarPcf(p, etf.unidadesPorUmc)
    return {
      id: p.id,
      fecha: p.fecha,
      nombre: nombrePcf(p),
      vigente: Boolean(p.esVigente),
      especies: v.especies,
      integrables: v.sustituibles,
      valorCanasta: v.valorCanasta,
      cashComponent: v.cashComponentPorUmc,
      navUmc: v.navUmc,
      navUnidad: v.navUnidad,
    }
  })

  const conFecha = Boolean(fechaFiltrada?.from || fechaFiltrada?.to)

  /** Descripción del vacío filtrado: nombra el rango elegido. */
  const descripcionFiltrada = (filtros: Record<string, any>) => {
    const r: RangoFecha = filtros.fecha
    const a = r?.from || r?.to
    const b = r?.to || r?.from
    if (!a || !b) return 'Probá con otros criterios o quitá los filtros.'
    const sinHabiles = !hayHabilEntre(aIso(a) ?? '', aIso(b) ?? '')
    return sinHabiles
      ? `Entre el ${corta(a)} y el ${corta(b)} no hubo días hábiles. Probá con otro rango de fechas.`
      : `Entre el ${corta(a)} y el ${corta(b)} ningún PCF coincide con los otros filtros. Probá con otros criterios.`
  }

  const que = `el historial de PCF de ${etfId}`
  const reintentar = () => carga.refetch()

  // Sin filas: el error inicial ocupa el lugar de la tabla.
  if (carga.error && !carga.data) {
    return <AlertaDeCarga tipo="inicial" que={que} error={carga.error} onReintentar={reintentar} impacto="los PCF publicados" />
  }

  return (
    <>
      <AlertaDeCarga tipo="recarga" que={que} error={carga.error} onReintentar={reintentar} />

      <Table
        key={etfId}
        title={`PCF publicados · últimos ${DIAS} días hábiles`}
        subtitle={`Del ${fmtFecha(desde)} al ${fmtFecha(hasta)}`}
        searchable
        filterDrawer
        onFiltersChange={(f: Record<string, any>) => setFechaFiltrada(f.fecha)}
        filters={[
          // HU-1.7: Calendar de rango, sólo dentro de la ventana de 7 días hábiles.
          { id: 'fecha', columnId: 'fecha', label: 'Fecha operativa', type: 'dateRange', min: fmtFecha(desde), max: fmtFecha(hasta) },
          { id: 'pcf', columnId: 'nombre', label: 'PCF', type: 'text', placeholder: nombrePcf({ fecha: hasta, etfId, version: 1 }) },
          {
            id: 'estado',
            columnId: 'estado',
            label: 'Estado',
            type: 'multiselect',
            options: ['Vigente', 'Histórico'],
            match: (r: FilaHistorial, valores: string[]) => valores.includes(r.vigente ? 'Vigente' : 'Histórico'),
          },
          ...rango('especies', 'Especies'),
          ...rango('integrables', 'Integrables en ARS'),
          ...rango('valorCanasta', 'Valor de la canasta / UMC'),
          ...rango('cashComponent', 'Cash component / UMC'),
          ...rango('navUmc', 'NAV / UMC'),
          ...rango('navUnidad', 'NAV / unidad'),
        ]}
        columns={[
          {
            id: 'fecha',
            header: 'Fecha operativa',
            nowrap: true,
            sortValue: (r: FilaHistorial) => r.fecha,
            // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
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
          { id: 'especies', header: 'Especies', type: 'number', cell: (r: FilaHistorial) => fmtEntero(r.especies) },
          { id: 'integrables', header: 'Integrables en ARS', type: 'number', cell: (r: FilaHistorial) => fmtEntero(r.integrables) },
          { id: 'valorCanasta', header: 'Valor de la canasta / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.valorCanasta) },
          { id: 'cashComponent', header: 'Cash component / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.cashComponent) },
          { id: 'navUmc', header: 'NAV / UMC', type: 'number', cell: (r: FilaHistorial) => pesos(r.navUmc) },
          { id: 'navUnidad', header: 'NAV / unidad', type: 'number', cell: (r: FilaHistorial) => pesos(r.navUnidad) },
        ]}
        data={filas}
        exportable={{ archivo: `historial-pcf-${etfId}-${hasta}` }}
        getRowId={(r: FilaHistorial) => r.id}
        getRowLabel={(r: FilaHistorial) => `PCF del ${fmtFecha(r.fecha)}`}
        rowActions={(r: FilaHistorial) => [{ label: 'Ver detalle del PCF', icon: <Icon name="description" />, onClick: () => setDetalle(r.id) }]}
        initialSort={{ columnId: 'fecha', direction: 'desc' }}
        pageSize={10}
        // Las capturas no muestran paginación con 7 filas: sólo si hay más de una página.
        pagination={filas.length > 10}
        loading={carga.isLoading ? 'skeleton' : carga.isRefetching ? 'refresh' : false}
        emptyState={{
          illustrationType: 'no data',
          title: `No hay PCF publicados de ${etfId} en los últimos ${DIAS} días hábiles.`,
          description: vacio[rol],
          filteredTitle: conFecha ? 'No hay PCF en el rango elegido' : 'Ningún PCF coincide con los filtros.',
          filteredDescription: descripcionFiltrada,
          filteredActionLabel: 'Quitar filtros',
          filteredActionIcon: <Icon name="filter_alt_off" />,
        }}
      />

      {detalle && <DetallePcfModal key={detalle} pcfId={detalle} variante="consulta" paginacion="siempre" onCerrar={() => setDetalle(null)} />}
    </>
  )
}
