/**
 * ETF Mercado Primario — Órdenes (Emisor y Caja) · arquetipo listado con filtros
 *
 * FUENTE
 *   Emisor: capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL.
 *   Caja: capturas del diseño en alta (22/10/2026), «Órdenes de todos los
 *   ETF» con datos, con el panel de notificaciones abierto, filtro ETF sin
 *   resultados (ARGCR), error de carga y el detalle de una orden registrada
 *   y de una con falla total. HU-2.7, HU-2.8, HU-6.1, R1, R6, R7.
 *   Fidelidad: alta.
 *
 * REQUERIMIENTO
 *   HU-2.7 «Como Emisor quiero consultar las órdenes cargadas por los AP de
 *   mis ETF, para supervisar la operatoria de mis instrumentos.» «Mismo
 *   listado que HU-2.6 con una columna adicional "AP". Sin "Nueva orden" ni
 *   acciones de modificación o baja: la única acción es "Ver detalle".»
 *   HU-2.8 Caja: las órdenes de todos los ETF, sólo consulta.
 *   Caja: «ahora este que es Caja Órdenes» (capturas).
 *
 * POR QUÉ UNA SOLA PANTALLA PARA LOS DOS ROLES
 *   Emisor y Caja sólo CONSULTAN órdenes: mismo diseño (aviso de ventana,
 *   tabla, «Ver historial», detalle de sólo lectura). Cambia el alcance:
 *   el Emisor ve las del ETF activo («Órdenes de los AP» + columna «AP» +
 *   selector de ETF si tiene más de uno); Caja, las de todos los ETF
 *   («Órdenes de todos los ETF» + columna «ETF · AP», sin selector).
 *
 * FICHA
 *   Actor: Emisor · Caja · Objetivo: consultar · Entidad: orden de un AP ·
 *   Cardinalidad: muchas · Acciones: «Ver historial» (cabecera de la tabla) ·
 *   De fila: ícono de documento → OrdenConsultaModal · Filtros: uno por
 *   columna (Chips + buscador + Drawer). La del AP es OrdenesAp.
 *
 * CHROME
 *   Header / Sidebar (Órdenes › Órdenes) / Footer → AppLayout.
 *
 * CONTENIDO (en el orden de las capturas)
 *   Migas «Inicio › Órdenes» (sin título visible, como las capturas; <h1>
 *     oculto para lectores) · Emisor: selector «ETF activo» sólo con más
 *     de un ETF
 *   Ventana de carga de los AP → Message del kit (avisoVentanaConsulta)
 *   Emisor: «Órdenes de los AP» + «Creaciones y destrucciones cargadas por
 *     los AP de ARGBL · solo consulta»; Caja: «Órdenes de todos los ETF» +
 *     «Creaciones y destrucciones de todos los AP · solo consulta»; los dos
 *     con «Ver historial» → Table del kit (tablaOrdenesConsulta)
 *   Detalle → OrdenConsultaModal. También se abre desde una notificación:
 *     `/ordenes/:id` de Emisor y Caja redirige a `/ordenes?orden=:id`.
 *
 * ESTADOS
 *   Desde el Inicio («Órdenes de hoy», `?fecha=&estado=`) → abre con «Órdenes
 *     del día» y «Estado» aplicados (filtrosDelInicio); al cambiar los
 *     filtros, la URL deja de traerlos.
 *   Exportar CSV → «Exportar CSV» de la Table: filas filtradas y ordenadas.
 *   Carga → skeleton de la Table
 *   Sin órdenes → EmptyState
 *   Filtro sin resultados → «No hay órdenes para este filtro» + «Quitar filtros»
 *   Error sin datos → ErrorState de la Table «No pudimos cargar las órdenes»
 *     + «Reintentar» (captura)
 *   Error de una recarga con datos → Alert warning (AlertaDeCarga), nunca Toast
 *   Probar: «Hora simulada › Simular error de carga».
 *
 * TRAZABILIDAD
 *   HU-2.7 «columna adicional "AP"» → Emisor: columna + filtro AP; Caja: «ETF · AP»
 *   HU-2.7 «la única acción es "Ver detalle"» → ícono de documento; sin menú
 *   HU-2.7 «no ve órdenes de ETF de otros emisores» → alcance del backend + ETF activo
 *   HU-2.8 «Caja: todas» → sin filtro de ETF activo; «… de todos los ETF»
 *   HU-2.5 «La columna "Edición" muestra "Editable hasta 18:00" o "Vinculante"» → columna Edición
 *   R7 «Fecha y hora siempre en columnas separadas» → Fecha / Hora de registro
 *   HU-2.11 acceso al historial → «Ver historial»
 *
 * SUPUESTOS
 *   - El listado muestra todas las órdenes del alcance (las de hoy y las
 *     anteriores), como el del AP; «Ver historial» acota a ruedas
 *     anteriores.                                       ← mismo criterio que el AP
 *   - Emisor: selector «ETF activo» sólo si tiene más de un ETF (las
 *     capturas son de un Emisor con uno solo).          [no viene del pedido]
 *   - Caja: «ETF · AP» lleva el nombre de la entidad del AP; las capturas
 *     muestran el número de participante («Part. 265»).    [dato de la fuente]
 *   - El ErrorState del kit no tiene la ilustración del sobre de las
 *     capturas: se usa la de sin conexión.               [hueco del kit]
 */
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { useAhora } from '../../../core/clock'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { Orden } from '../../../domain/orders/types'
import Icon from '../../../shared/components/Icon'
import { fmtFecha, isoFecha } from '../../../shared/format/format'
import { Message, Table } from '../../../shared/ui'
import { useApsDeEtf } from '../../aps/hooks/useAps'
import AlertaDeCarga from '../../pcf/components/AlertaDeCarga'
import { avisoVentanaConsulta, type RolConsulta } from '../avisosOrdenesConsulta'
import { leerFiltrosDelInicio, sinFiltrosDelInicio, valoresDelInicio } from '../filtrosDelInicio'
import { useOrdenes } from '../hooks/useOrdenes'
import EncabezadoOrdenesConsulta, { useEtfDelEmisor } from './EncabezadoOrdenesConsulta'
import OrdenConsultaModal from './OrdenConsultaModal'
import { columnasOrdenesConsulta, filtrosOrdenesConsulta, vacioFiltradoConsulta } from './tablaOrdenesConsulta'
import { edicionEnOrdenes } from './tablaOrdenesAp'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

export default function OrdenesConsulta({ rol }: { rol: RolConsulta }) {
  const avisosVisibles = useAvisosVisibles()
  const navigate = useNavigate()
  // Cada 15 s: «Edición» y el aviso cambian solos a las 18:00.
  const ahora = useAhora(15000)
  const [params, setParams] = useSearchParams()
  const caja = rol === 'CAJA'
  const { etfId, etfs, reintentarEtfs } = useEtfDelEmisor()
  const ordenes = useOrdenes()
  // Emisor: los AP autorizados de su ETF (también los que no cargaron). Caja: los de las órdenes.
  const aps = useApsDeEtf(caja ? null : etfId)
  // Desde una notificación llega `?orden=CR-0099`; desde la tabla, el ícono de la fila.
  const [abierta, setAbierta] = useState<string | null>(params.get('orden'))
  // «Órdenes de hoy» del Inicio: se leen una vez. La Table se vuelve a montar al
  // resolverse el ETF del Emisor (key); hasta que el usuario los cambie, vuelve con ellos.
  const [delInicio] = useState(() => leerFiltrosDelInicio(params))
  const [filtrosIniciales, setFiltrosIniciales] = useState(() => valoresDelInicio(delInicio))

  const lista: Orden[] = caja ? (ordenes.data ?? []) : (ordenes.data ?? []).filter((o: Orden) => o.etfId === etfId)
  const nombresAps = (aps.data ?? []).filter((a: any) => a.estado === 'ACTIVA').map((a: any) => a.entidad)
  const idsEtfs = etfs.map((e) => e.id)
  const fechas = lista.map((o) => o.registradaAt.slice(0, 10)).sort()
  const vacioFiltrado = vacioFiltradoConsulta(rol, etfId ?? '', idsEtfs)
  const titulo = caja ? 'Órdenes de todos los ETF' : 'Órdenes de los AP'

  /**
   * El usuario cambió los filtros: la URL deja de decir los del Inicio y, si
   * cambia de ETF (la Table se vuelve a montar), arranca sin filtros, como antes.
   */
  const alCambiarFiltros = () => {
    setFiltrosIniciales({})
    const p = sinFiltrosDelInicio(params)
    if (p) setParams(p, { replace: true })
  }

  const cerrarDetalle = () => {
    setAbierta(null)
    if (params.has('orden')) {
      const p = new URLSearchParams(params)
      p.delete('orden')
      setParams(p, { replace: true })
    }
  }

  return (
    <>
      <EncabezadoOrdenesConsulta titulo={titulo} migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes' }]} etfId={etfId} etfs={caja ? [] : etfs} />

      {avisosVisibles && (
        <div className="layout-span-12">
          <Message>{avisoVentanaConsulta(ventanaDe(ahora), rol)}</Message>
        </div>
      )}

      {ordenes.data && (
        <AlertaDeCarga
          tipo="recarga"
          que="las órdenes"
          error={ordenes.error}
          onReintentar={() => ordenes.refetch()}
          desactualizado="si un AP cargó, modificó o dio de baja una orden, todavía no lo ves"
        />
      )}

      <Table
        key={caja ? 'todos' : (etfId ?? 'sin-etf')}
        title={titulo}
        subtitle={caja ? 'Creaciones y destrucciones de todos los AP · solo consulta' : `Creaciones y destrucciones cargadas por los AP de ${etfId ?? 'tus ETF'} · solo consulta`}
        primaryAction={{ label: 'Ver historial', onClick: () => navigate('/ordenes/historial') }}
        searchable
        filterDrawer
        exportable={{ archivo: `ordenes-${caja ? 'todos-los-etf' : (etfId ?? 'sin-etf')}-${isoFecha(ahora)}` }}
        defaultState={{ filters: filtrosIniciales }}
        onFiltersChange={alCambiarFiltros}
        filters={filtrosOrdenesConsulta(lista, {
          delInicio,
          ahora,
          rol,
          aps: nombresAps,
          etfs: idsEtfs,
          min: fechas[0] ? fmtFecha(fechas[0]) : undefined,
          max: fmtFecha(isoFecha(ahora)),
          ultima: { id: 'edicion', label: 'Edición', valor: (o) => edicionEnOrdenes(o, ahora) },
        })}
        columns={columnasOrdenesConsulta(rol, ahora)}
        data={lista}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => [{ label: `Ver el detalle de la orden ${o.id}`, icon: <Icon name="description" />, onClick: () => setAbierta(o.id) }]}
        initialSort={{ columnId: 'registradaAt', direction: 'desc' }}
        pageSize={10}
        pagination={lista.length > 10}
        loading={ordenes.isLoading ? 'skeleton' : ordenes.isRefetching ? 'refresh' : false}
        // Sin datos, el error ocupa la tabla (captura); con datos, lo avisa el Alert de arriba.
        error={
          ordenes.error && !ordenes.data
            ? {
                title: 'No pudimos cargar las órdenes',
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
          title: caja ? 'Los AP todavía no cargaron órdenes' : `Los AP de ${etfId ?? 'tu ETF'} todavía no cargaron órdenes`,
          description: 'Cuando un AP registre una creación o una destrucción la vas a ver acá, con su estado y hasta cuándo la puede editar.',
          filteredIllustrationType: 'no messages',
          filteredTitle: vacioFiltrado.titulo,
          filteredDescription: vacioFiltrado.descripcion,
          filteredActionLabel: 'Quitar filtros',
          filteredActionIcon: <Icon name="filter_alt_off" />,
        }}
      />

      {abierta && <OrdenConsultaModal key={abierta} rol={rol} ordenId={abierta} orden={lista.find((o) => o.id === abierta)} onCerrar={cerrarDetalle} />}
    </>
  )
}
