/**
 * ETF Mercado Primario — Inicio (AP) · arquetipo home / dashboard
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», sección «HOME - AP» (2431:15822):
 *   H1 Inicio (2388:5081), A1 Inicio · PCF del día no recibido (2388:5305)
 *   y sus destinos: D1 Nueva orden (modal), D2 Detalle de la orden, D3 PCF
 *   del día. F01-panel.md (comportamiento).
 *
 * REQUERIMIENTO
 *   Que el AP, al entrar, sepa cómo está la rueda de hoy para el ETF con el
 *   que opera (PCF, ventana de carga, sus órdenes, la liquidación), qué
 *   tiene que resolver y pueda cargar una orden sin salir del Inicio.
 *
 * FICHA
 *   Actor: AP · Objetivo: orientarse y actuar · Entidad: ETF activo ·
 *   Acciones: «+ Crear orden» (primaria, modal D1) · «ETF activo» (selector).
 *
 * CONTENIDO (en el orden del diseño)
 *   «Inicio» + «Fecha operativa T0: martes 14/10/2026 · Rueda abierta»
 *     (lato/14 bold) → PageHeader
 *   ETF activo («ARGBL · Argentina Blue Chip ETF») → Input selector del kit
 *   + Crear orden → Button primary con ícono → NuevaOrdenModal (D1)
 *   Estado del día → 4 StatusSummary M: PCF del día («Ver PCF» → D3) ·
 *     Carga de órdenes · Mis órdenes de hoy («Ver órdenes») · Liquidación (T1)
 *     («Ver monitor»)
 *   Acciones pendientes («3 órdenes · 1 vence hoy») → Panel M + ActionList
 *     (Link accent): «Revisar» abre la orden para modificarla (OrdenModal) y
 *     «Ver detalle» va al detalle (D2); «Ver pendientes» abre Órdenes
 *     filtrado por esos estados
 *   Agenda de hoy → Panel S + StatusTracker (las cinco etapas T0 → T1)
 *   Mis órdenes recientes → Table estática: las órdenes del ETF activo de
 *     los últimos 7 días hábiles, las 7 más recientes («Últimos 7 días
 *     hábiles (del 05/10/2026 al 14/10/2026) · 7 de 12 órdenes»), con
 *     filtros por columna y buscador (no están en el frame: pedido del
 *     usuario; sin «Exportar», también pedido);
 *     «Ver todas» (secondary) → Historial de órdenes con esa fecha de
 *     registro aplicada (D4); acción de fila → detalle (D2)
 *
 * VARIANTE A1 · PCF DEL DÍA NO RECIBIDO
 *   Alert informative (avisosDelPcf, el mismo del PCF del día) y «Crear
 *   orden» deshabilitada; los bloques del día lo dicen en gris. El mismo
 *   Alert cubre las otras franjas (sin PCF pasadas las 10:00, pre-apertura,
 *   cierre en 15 min, vinculante, día no hábil).
 *
 * ESTADOS
 *   Cada bloque carga y falla por separado (Skeleton / ErrorSeccion con
 *   Reintentar). AP sin ETFs activos → Panel L + EmptyState (autorización
 *   pendiente de Caja). Eventos críticos sin abrir (F09) → Alert error.
 *
 * RESPONSIVE (Quick start §11)
 *   Resúmenes: en fila mientras cada uno tenga sus 280 de kit (container
 *     query sobre el ancho del contenido); si no, 2 × 2; angosto, 1.
 *   ≥ 1600: Atención (8) + Agenda (4); < 1600 una debajo de la otra.
 *   < 768: una columna (screens.css); la Table usa su forma compacta.
 *
 * SUPUESTOS
 *   - Fechas y horas como las escribe el diseño («martes 14/10/2026»,
 *     «15/10/2026», «6:00 p.m.»): fmtDiaLargo / fmtFecha / fmtHora12.
 *   - «Crear orden», como en H1 y A1 (antes «Nueva orden»).
 *   - Los Tag de estado usan el catálogo (TONOS): «Registrada» va en azul
 *     en la lista y en la tabla (el diseño la pinta celeste en la lista).
 *   - Los textos de «Acciones pendientes» salen del estado de la orden
 *     (inicioAp.ts); los del diseño son de ejemplo.
 *   - «Liquidación (T1)» cuenta las órdenes de ruedas anteriores que siguen
 *     en el ciclo; «con error»: diferidas o reprogramadas.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import { ventanaDe } from '../../../domain/jornada/ventana'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import type { Orden } from '../../../domain/orders/types'
import { Cargando, ErrorSeccion, Vacio } from '../../../shared/components/EstadoSeccion'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtDiaLargo, fmtEntero, fmtFecha, fmtHora12, isoFecha } from '../../../shared/format/format'
import { anteriorHabil, esHabil } from '../../../domain/jornada/calendario'
import { REGLAS } from '../../../domain/jornada/reglas'
import { edicionDeOrden } from '../../../domain/orders/orderRules'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import { ActionList, Alert, Button, Input, Panel, StatusSummary, StatusTracker, Table } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { useMarcarLeida, useNotificaciones } from '../../notificaciones/hooks/useNotificaciones'
import NuevaOrdenModal from '../../orders/components/NuevaOrdenModal'
import OrdenModal, { type ModoOrden } from '../../orders/components/OrdenModal'
import { filtrosOrdenesRecientes, referenciaPcf, TagEstado, textoEstado } from '../../orders/components/tablaOrdenesAp'
import { useOrdenes } from '../../orders/hooks/useOrdenes'
import { avisosDelPcf } from '../../pcf/avisosPcf'
import {
  agendaDelDia,
  enLiquidacion,
  estadoRueda,
  ordenesDeHoy,
  pcfVigente,
  pendientesDelAp,
  plural,
  resumenCarga,
  resumenLiquidacion,
  resumenOrdenesHoy,
  resumenPcf,
  subtituloPendientes,
  type Resumen,
} from '../inicioAp'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`
const SIN_ORDENES: Orden[] = []
/** «Acciones pendientes» muestra las más urgentes; el resto, en «Ver pendientes». */
const MAX_PENDIENTES = 4
/** «Mis órdenes recientes»: las 7 más recientes de los últimos 7 días hábiles (H1). */
const RECIENTES = 7
const DIAS_RECIENTES = 7

export default function InicioAp() {
  const avisosVisibles = useAvisosVisibles()
  const navigate = useNavigate()
  const { pendientes: autorizacionesPendientes } = useAuth()
  // Cada 15 s: las cuentas regresivas y los cambios de franja se ven solos.
  const ahora = useAhora(15000)
  const v = ventanaDe(ahora)
  const hoy = isoFecha(ahora)

  const etfs = useInstrumentos('pcf.ver')
  const etfsCarga = useInstrumentos('ordenes.cargar')
  const [guardado, elegirEtfActivo] = useEtfActivo(etfs.data?.map((e) => e.id))
  const ordenes = useOrdenes()
  const notificaciones = useNotificaciones()
  const marcarLeida = useMarcarLeida()

  const [nuevaOrden, setNuevaOrden] = useState(false)
  // Se guarda el id, no la orden: si la lista se refresca, la modal muestra el dato nuevo.
  const [ordenAbierta, setOrdenAbierta] = useState<{ id: string; modo: ModoOrden } | null>(null)

  const lista = etfs.data ?? []
  // ETF activo: el elegido; si no hay, el primero con PCF válido (como el PCF del día).
  const etf: EtfConPcfHoy | undefined = lista.find((e) => e.id === guardado) ?? lista.find((e) => e.pcfHoy.estado === 'VALIDO') ?? lista[0]
  const vigente = pcfVigente(etf)
  const { aviso, puedeCargar } = avisosDelPcf({ ahora, ventana: v, vigente, etfId: etf?.id ?? '', pantalla: 'inicio' })

  // Eventos críticos sin abrir (F09): banner persistente hasta que se abren.
  const criticas = (notificaciones.data ?? []).filter((n) => n.severidad === 'danger' && !n.leida && n.tipo === 'ORDEN')

  // lato/14 bold, como el frame: es el dato que orienta toda la pantalla.
  const subtitulo = (
    <strong className="etf-inicio-ap__fecha">{`Fecha operativa T0: ${fmtDiaLargo(v.fase === 'NO_HABIL' ? hoy : v.fecha)} · ${estadoRueda(v, vigente)}`}</strong>
  )

  // Un error al refrescar no tapa la pantalla si ya hay ETFs cargados.
  if (etfs.isLoading || (etfs.error && !etfs.data) || !etf) {
    const pendiente = autorizacionesPendientes()[0]
    return (
      <>
        <PageHeader titulo="Inicio" subtitulo={subtitulo} />
        <Panel size="L" showHeader={false}>
          {etfs.isLoading ? (
            <Cargando lineas={6} label="Cargando el inicio" />
          ) : etfs.error ? (
            <ErrorSeccion error={etfs.error} titulo="No pudimos cargar tus ETFs." onReintentar={etfs.refetch} />
          ) : (
            <div className="etf-estado-centrado">
              <Vacio
                ilustracion="no event"
                titulo={pendiente ? `Tu autorización como AP en ${pendiente.etfId} está pendiente` : 'No tenés ETFs activos como AP'}
                descripcion={
                  pendiente
                    ? `Tu autorización como AP en ${pendiente.etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder ver el PCF y cargar órdenes.`
                    : 'Para operar, el Emisor de un ETF tiene que solicitar tu autorización y Caja aprobarla.'
                }
              />
            </div>
          )}
        </Panel>
      </>
    )
  }

  const delEtf = (ordenes.data ?? SIN_ORDENES).filter((o) => o.etfId === etf.id)
  const deHoy = ordenesDeHoy(delEtf, hoy)
  const enCurso = enLiquidacion(delEtf, hoy)
  const pendientes = pendientesDelAp(delEtf, ahora)
  // Últimos 7 días hábiles: hoy (o el último hábil) y los 6 anteriores.
  const hastaRecientes = esHabil(hoy) ? hoy : anteriorHabil(hoy)
  let desdeRecientes = hastaRecientes
  for (let i = 1; i < DIAS_RECIENTES; i += 1) desdeRecientes = anteriorHabil(desdeRecientes)
  const enVentana = delEtf
    .filter((o) => o.registradaAt.slice(0, 10) >= desdeRecientes && o.registradaAt.slice(0, 10) <= hastaRecientes)
    .sort((a, b) => b.registradaAt.localeCompare(a.registradaAt))
  const recientes = enVentana.slice(0, RECIENTES)
  const edicion = (o: Orden) => {
    const e = edicionDeOrden(o, o.derivada.estado, ahora)
    return e.editable ? `Editable hasta ${fmtHora12(REGLAS.VENTANA_CIERRE)}` : e.texto
  }
  const orden = ordenAbierta ? delEtf.find((o) => o.id === ordenAbierta.id) : undefined

  /** Mientras cargan (o si fallan) las órdenes, los dos resúmenes que dependen de ellas lo dicen. */
  const deOrdenes = (resumen: () => Resumen): Resumen =>
    ordenes.isPending
      ? { status: 'sin-datos', statusLabel: 'Cargando', value: '—', description: 'Cargando tus órdenes…' }
      : ordenes.error
        ? { status: 'sin-datos', statusLabel: 'Sin datos', value: '—', description: 'No pudimos cargar tus órdenes.' }
        : resumen()

  const cambiarEtf = (opcion: string) => {
    const elegido = lista.find((e) => opcionEtf(e) === opcion)
    if (elegido) elegirEtfActivo(elegido.id)
  }

  const verPendientes = `/ordenes?estado=${[...new Set(pendientes.map((p) => delEtf.find((o) => o.id === p.id)?.derivada.estado))].join(',')}`

  return (
    <>
      <PageHeader
        titulo="Inicio"
        subtitulo={subtitulo}
        acciones={
          <div className="etf-pcf-ap__acciones etf-inicio-ap__acciones">
            <Input
              className="etf-pcf-ap__etf"
              label="ETF activo"
              value={opcionEtf(etf)}
              options={lista.map((e) => ({ label: opcionEtf(e), selected: e.id === etf.id }))}
              onSelect={cambiarEtf}
              showClear={false}
              inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
            />
            <Button type="primary" leadingIcon={<Icon name="add" />} disabled={!puedeCargar} onClick={() => setNuevaOrden(true)}>
              Crear orden
            </Button>
          </div>
        }
      />

      {avisosVisibles && criticas.map((n) => (
        <div className="layout-span-12" key={n.id}>
          <Alert
            feedback="error"
            size="large"
            title={n.titulo}
            description={n.texto}
            closeIcon={false}
            actionLabel="Ver detalle"
            onAction={() => marcarLeida.mutateAsync(n.id).then(() => navigate(n.destino))}
          />
        </div>
      ))}

      {avisosVisibles && aviso && (
        <div className="layout-span-12">
          <Alert feedback={aviso.feedback} size="large" title={aviso.titulo} description={aviso.texto} closeIcon={false} />
        </div>
      )}

      <section className="etf-inicio-ap__resumen layout-span-12" aria-labelledby="etf-inicio-ap-estado">
        <h2 id="etf-inicio-ap-estado" className="visually-hidden">
          Estado del día
        </h2>
        <div className="etf-inicio-ap__resumen-grilla">
        <StatusSummary
          title="PCF del día"
          {...resumenPcf(etf, v, ahora)}
          actionLabel={vigente ? 'Ver PCF' : undefined}
          onAction={() => navigate(`/pcf/${etf.id}`)}
        />
        <StatusSummary title="Carga de órdenes" {...resumenCarga(v, vigente)} />
        <StatusSummary
          title="Mis órdenes de hoy"
          {...deOrdenes(() => resumenOrdenesHoy(deHoy, ahora))}
          actionLabel={deHoy.length ? 'Ver órdenes' : ordenes.error ? 'Reintentar' : undefined}
          onAction={() => (ordenes.error ? ordenes.refetch() : navigate(`/ordenes?fecha=${hoy}`))}
        />
        <StatusSummary
          title="Liquidación (T1)"
          {...deOrdenes(() => resumenLiquidacion(enCurso, v))}
          actionLabel={ordenes.error ? 'Reintentar' : 'Ver monitor'}
          onAction={() => (ordenes.error ? ordenes.refetch() : navigate('/liquidacion'))}
        />
        </div>
      </section>

      <div className="etf-columna etf-columna--principal etf-inicio-ap__columna">
        <Panel size="M" title="Acciones pendientes" subtitle={ordenes.data ? (pendientes.length ? subtituloPendientes(pendientes) : 'Nada pendiente') : undefined}>
          {ordenes.error ? (
            <ErrorSeccion error={ordenes.error} titulo="No pudimos cargar tus pendientes." onReintentar={ordenes.refetch} />
          ) : ordenes.isPending ? (
            <ActionList loading />
          ) : pendientes.length ? (
            <>
              <ActionList
                items={pendientes.slice(0, MAX_PENDIENTES).map(({ accion, ...p }) => ({
                  ...p,
                  key: p.id,
                  actionLabel: accion === 'revisar' ? 'Revisar' : 'Ver detalle',
                  actionProps: { 'aria-label': `${accion === 'revisar' ? 'Revisar' : 'Ver detalle de'} la orden ${p.id}` },
                  onAction: () => (accion === 'revisar' ? setOrdenAbierta({ id: p.id, modo: 'modificar' }) : navigate(`/ordenes/${p.id}`)),
                }))}
              />
              <div className="etf-inicio-ap__pie">
                <Button type="tertiary" size="small" onClick={() => navigate(verPendientes)}>
                  Ver pendientes
                </Button>
              </div>
            </>
          ) : (
            <div className="etf-estado-centrado">
              <Vacio
                ilustracion="no event"
                titulo="No tenés pendientes por ahora"
                descripcion="Cuando una de tus órdenes necesite algo de vos, aparece acá con el acceso para resolverlo."
              />
            </div>
          )}
        </Panel>
      </div>

      <div className="etf-columna etf-columna--lateral etf-inicio-ap__columna">
        <Panel size="S" title="Agenda de hoy" subtitle={v.fase === 'NO_HABIL' ? 'Hoy no hay rueda' : `Rueda T0 · ${fmtDiaLargo(v.fecha)}`}>
          {v.fase === 'NO_HABIL' ? (
            <div className="etf-estado-centrado">
              <Vacio
                ilustracion="no event"
                titulo="Hoy no es día hábil"
                descripcion={`La próxima rueda es el ${fmtDiaLargo(v.proxima)}.`}
              />
            </div>
          ) : (
            <StatusTracker steps={agendaDelDia(etf, v, ahora)} aria-label="Etapas de la rueda de hoy" />
          )}
        </Panel>
      </div>

      <Table
        title="Mis órdenes recientes"
        subtitle={`Últimos ${DIAS_RECIENTES} días hábiles (del ${fmtFecha(desdeRecientes)} al ${fmtFecha(hastaRecientes)})${
          ordenes.data && enVentana.length ? ` · ${fmtEntero(recientes.length)} de ${plural(enVentana.length, 'orden', 'órdenes')}` : ''
        }`}
        headerActions={[
          {
            label: 'Ver todas',
            type: 'secondary',
            // D4: el Historial de órdenes con la misma fecha de registro aplicada.
            onClick: () => navigate(`/ordenes/historial?desde=${desdeRecientes}&hasta=${hastaRecientes}&etf=${etf.id}`),
          },
        ]}
        searchable
        filterDrawer
        filters={filtrosOrdenesRecientes(recientes, edicion, { min: fmtFecha(desdeRecientes), max: fmtFecha(hastaRecientes) })}
        pagination={false}
        columns={[
          { id: 'id', header: 'Nº de orden', nowrap: true },
          { id: 'tipo', header: 'Tipo', accessor: (o: Orden) => TIPOS_ORDEN[o.tipo].label },
          { id: 'umc', header: 'UMC', type: 'number' },
          { id: 'unidades', header: 'Unidades ETF', type: 'number', accessor: (o: Orden) => o.derivada.unidades, cell: (o: Orden) => fmtEntero(o.derivada.unidades) },
          { id: 'pcf', header: 'PCF de referencia', nowrap: true, accessor: referenciaPcf },
          // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
          { id: 'fecha', header: 'Fecha de registro', nowrap: true, sortValue: (o: Orden) => o.registradaAt, accessor: (o: Orden) => fmtFecha(o.registradaAt) },
          { id: 'hora', header: 'Hora de registro', nowrap: true, accessor: (o: Orden) => fmtHora12(o.registradaAt) },
          { id: 'edicion', header: 'Edición', accessor: edicion },
          {
            id: 'estado',
            header: 'Estado',
            align: 'center',
            accessor: textoEstado,
            cell: (o: Orden) => <TagEstado orden={o} />,
          },
        ]}
        data={recientes}
        getRowId={(o: Orden) => o.id}
        getRowLabel={(o: Orden) => `orden ${o.id}`}
        rowActions={(o: Orden) => [{ label: 'Ver detalle', icon: <Icon name="description" />, onClick: () => navigate(`/ordenes/${o.id}`) }]}
        loading={ordenes.isPending ? 'skeleton' : false}
        error={ordenes.error ? { title: 'No pudimos cargar tus órdenes.', description: ordenes.error.message, onRetry: () => ordenes.refetch() } : null}
        emptyState={{
          illustrationType: 'no data',
          filteredTitle: 'Ninguna orden coincide con los filtros.',
          filteredDescription: 'Probá con otra fecha, estado o tipo, o limpiá los filtros.',
          title: `No registraste órdenes en ${etf.id} en los últimos ${DIAS_RECIENTES} días hábiles`,
          description: 'Cuando cargues una orden de creación o de destrucción la vas a ver acá, con su estado y hasta cuándo la podés editar.',
          actionLabel: puedeCargar ? 'Crear orden' : undefined,
          actionIcon: <Icon name="add" />,
          onAction: () => setNuevaOrden(true),
        }}
      />

      {nuevaOrden && (
        <NuevaOrdenModal
          etfId={etf.id}
          etfs={etfsCarga.data}
          onCambiarEtf={elegirEtfActivo}
          onModificarOrden={(id) => {
            setNuevaOrden(false)
            setOrdenAbierta({ id, modo: 'modificar' })
          }}
          onCerrar={() => setNuevaOrden(false)}
        />
      )}

      {orden && ordenAbierta && (
        <OrdenModal key={`${orden.id}-${ordenAbierta.modo}`} orden={orden} modo={ordenAbierta.modo} etfs={etfsCarga.data} onCerrar={() => setOrdenAbierta(null)} />
      )}
    </>
  )
}
