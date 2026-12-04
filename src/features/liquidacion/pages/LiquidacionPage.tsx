/**
 * ETF Mercado Primario — Monitor de T1 (liquidación del ciclo T1) · arquetipo listado con filtros
 *
 * FUENTE
 *   F07-monitor-de-liquidacion.md. HU-3.1 a HU-3.4, HU-4.1 a HU-4.3, HU-5.1 a HU-5.6, HU-6.2. Visión §6.5.
 *
 * REQUERIMIENTO
 *   «Dar visibilidad del ciclo de liquidación de T1 instrucción por
 *   instrucción: qué liquidó, qué está pendiente, qué quedó diferido y qué
 *   falló, dentro del alcance de cada rol.»
 *
 * FICHA
 *   Actor: Emisor (sus ETFs) · Caja (todo) — sólo lectura. El AP tiene su
 *   monitor del Figma (MonitorT1Ap, sección 2571:1807) ·
 *   Cardinalidad: muchos · Vistas: por orden (default) / todas las
 *   instrucciones · Filtros: tipo, cargada por, ETF, AP (Emisor/Caja), estado.
 *
 * CONTENIDO
 *   Fecha de liquidación → DatePickerInput
 *   Fase del ciclo → Alert informative
 *   Contadores por estado de instrucción → Chip (filtran la tabla plana)
 *   Vista → TextSwitch
 *   Por orden → Table con filas colapsables: el detalle trae sus instrucciones
 *   Todas las instrucciones → Table con las columnas de HU-6.1 + Orden
 *
 * TRAZABILIDAD
 *   HU-6.2 «Contadores por estado… tocar uno filtra la tabla. Reflejan solo lo visible» → Chip + filtro estado
 *   «Resumen por orden: estado, progreso "5 de 7" y la situación en una línea» → columnas
 *   «Los estados de atención ordenan primero» → orden del mock (ESTADOS_ATENCION)
 *   «Refresco periódico (mock 15 s); los cambios se resaltan brevemente» → useMonitorLiquidacion (refetchInterval) + highlightedRowIds
 *   «T0, todavía no hay ciclo: banner…» → Alert
 *   «Abre una orden → detalle (F06)» → acción de fila
 *
 * SUPUESTOS
 *   - Se llama «Monitor de T1» en todos lados (menú, migas, título), no
 *     «Liquidación»: es el nombre que el usuario ve en el menú.
 *   - «Fecha de liquidación» acepta sólo fechas que existen y son días
 *     hábiles (sin ciclo de liquidación en fines de semana ni feriados): si
 *     no, el campo explica por qué y el monitor sigue en la última válida.
 *   - AP sin ETF activos (autorización pendiente de Caja): en lugar del
 *     vacío «Cambiá la fecha», se explica la autorización pendiente.
 *   - Los filtros se combinan (y) ← F07 «combinables por defecto; TODO-NEGOCIO».
 *   - «Cargada por» filtra la vista de instrucciones; en la vista por orden
 *     queda la columna de estado de la orden.
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Filtros finales del monitor (HU-6.2), mecanismo de cash negativo (HU-5.2),
 *     penalidades (HU-5.3), horario de corte DFOP (HU-5.1).
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Alert, Chip, DatePickerInput, Table, TextSwitch } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { useAuth } from '../../auth/AuthProvider'
import MonitorT1Ap from '../components/MonitorT1Ap'
import { esHabil, feriadoDe } from '../../../domain/jornada/calendario'
import { useFechaLiquidacionPorDefecto, useMonitorLiquidacion } from '../hooks/useLiquidacion'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_INSTRUCCION, ESTADOS_ORDEN, INTERVINIENTES, TIPOS_ORDEN } from '../../../domain/orders/estados'
import { aDate, aIso, fmtDiaCorto, fmtFecha, isoFecha } from '../../../shared/format/format'
import { cicloDe } from '../../../domain/jornada/ventana'
import { columnasInstrucciones } from '../../orders/components/columnasInstrucciones'
import { EstadoOrden, TipoBadge } from '../../orders/components/ordenes.shared'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

const VISTAS = ['Por orden', 'Todas las instrucciones']
const TITULO = 'Monitor de T1'

/** «DD/MM/AAAA» → ISO si la fecha EXISTE (no 31/02, no 99/99/9999); si no, `null`. */
function fechaExistente(texto: string): string | null {
  const iso = aIso(texto)
  return iso && isoFecha(aDate(iso)) === iso ? iso : null
}

/** El motivo por el que la fecha no sirve, o `null` si sirve. */
function errorDeFecha(texto: string): string | null {
  if (!texto) return 'Ingresá la fecha de liquidación (DD/MM/AAAA).'
  if (texto.length < 10) return null // todavía la está escribiendo
  const iso = fechaExistente(texto)
  if (!iso) return 'La fecha no existe. Escribila como DD/MM/AAAA.'
  if (!esHabil(iso)) {
    const feriado = feriadoDe(iso)
    const motivo = feriado ? `es feriado (${feriado.nombre})` : 'es fin de semana'
    return `El ${fmtFecha(iso)} ${motivo}: no hay ciclo de liquidación. Elegí un día hábil.`
  }
  return null
}

/** La fecha de la URL sólo si es un día hábil que existe. */
const fechaDeUrl = (iso: string | null) => (iso && isoFecha(aDate(iso)) === iso && esHabil(iso) ? iso : null)

/** AP: el Monitor de T1 del Figma (sección 2571:1807). Emisor y Caja: el monitor de F07. */
export default function LiquidacionPage() {
  const { rol } = useAuth()
  return rol === 'AP' ? <MonitorT1Ap /> : <MonitorLiquidacion />
}

function MonitorLiquidacion() {
  const avisosVisibles = useAvisosVisibles()
  const { rol, can, activas, pendientes } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const ahora = useAhora(15000)
  // Sin fecha en la URL: la jornada T1 actual, que define el servidor.
  const porDefecto = useFechaLiquidacionPorDefecto()
  const [elegida, setFecha] = useState<string | null>(() => fechaDeUrl(params.get('fecha')))
  const fecha = elegida ?? porDefecto.data ?? null
  const [textoEditado, setTextoFecha] = useState<string | null>(null)
  const textoFecha = textoEditado ?? (fecha ? fmtFecha(fecha) : '')
  const [vista, setVista] = useState(VISTAS[0])
  const [filtroEstado, setFiltroEstado] = useState([])
  const [filtrosInstr, setFiltrosInstr] = useState({})
  const carga = useMonitorLiquidacion(fecha)
  const conAp = can('liquidacion.filtroAp')
  const ordenParam = params.get('orden')

  // Cambios entre una carga y la siguiente: se resaltan 3 s (la Table los desvanece).
  const previos = useRef(new Map())
  const [cambiadas, setCambiadas] = useState(ordenParam ? [ordenParam] : [])
  useEffect(() => {
    if (!carga.data) return
    const nuevas = []
    carga.data.forEach((o) => {
      const antes = previos.current.get(o.id)
      if (antes && antes !== `${o.derivada.estado}-${o.derivada.progreso.liquidadas}`) nuevas.push(o.id)
      previos.current.set(o.id, `${o.derivada.estado}-${o.derivada.progreso.liquidadas}`)
    })
    if (nuevas.length) setCambiadas(nuevas)
  }, [carga.data])

  const ordenes = carga.data ?? []
  const instrucciones = useMemo(
    () =>
      ordenes.flatMap((o) =>
        o.derivada.instrucciones.map((i) => ({ ...i, tipo: o.tipo, etfId: o.etfId, ap: o.apNombre })),
      ),
    [ordenes],
  )
  const contadores = Object.keys(ESTADOS_INSTRUCCION).map((estado) => ({ estado, n: instrucciones.filter((i) => i.estado === estado).length }))

  const c = cicloDe(ahora)
  const hoy = isoFecha(ahora)
  const banner =
    fecha > hoy
      ? { feedback: 'informative', titulo: `El ciclo de liquidación de estas órdenes es el ${fmtDiaCorto(fecha)} de ${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}.`, texto: 'Mientras tanto las instrucciones figuran como «No cargada».' }
      : fecha === hoy && c.fase === 'ANTES'
        ? { feedback: 'informative', titulo: `El ciclo de hoy empieza a las ${REGLAS.CICLO_INICIO}.`, texto: 'Las instrucciones se van cargando durante el día.' }
        : fecha === hoy && c.fase === 'EN_CURSO'
          ? { feedback: 'informative', titulo: `Ciclo de liquidación en curso (${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}).`, texto: 'Se actualiza cada 15 segundos.' }
          : fecha === hoy && c.fase === 'POST_CICLO'
            ? { feedback: 'informative', titulo: 'Post-ciclo: distribución al Emisor y burn de unidades.', texto: `Hasta las ${REGLAS.POST_CICLO_FIN}.` }
            : null

  const errorFecha = textoEditado === null ? null : errorDeFecha(textoEditado)
  // AP sin ningún ETF activo: no tiene órdenes que liquidar en ninguna fecha.
  const sinEtfActivos = rol === 'AP' && activas().length === 0
  const etfsPendientes = pendientes().map((p) => p.etfId)

  const cambiarFecha = (texto: string) => {
    setTextoFecha(texto)
    const iso = fechaExistente(texto)
    if (iso && esHabil(iso)) {
      setFecha(iso)
      setParams((p) => {
        const n = new URLSearchParams(p)
        n.set('fecha', iso)
        return n
      })
    }
  }

  const filtrosOrden = [
    { id: 'tipo', columnId: 'tipo', label: 'Tipo', type: 'select', options: Object.values(TIPOS_ORDEN).map((t) => t.label) },
    { id: 'etf', columnId: 'etfId', label: 'ETF', type: 'select', options: [...new Set(ordenes.map((o) => o.etfId))] },
    ...(conAp ? [{ id: 'ap', columnId: 'ap', label: 'AP', type: 'select', options: [...new Set(ordenes.map((o) => o.apNombre))] }] : []),
  ]

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: TITULO }]}
        titulo={TITULO}
        subtitulo={`Liquidación del ${fmtFecha(fecha)} (T1). ${rol === 'AP' ? 'Tus órdenes.' : rol === 'EMISOR' ? 'Las órdenes de tus ETFs.' : 'Todas las órdenes.'} Incluye las diferidas y reprogramadas que siguen abiertas.`}
        acciones={<DatePickerInput label="Fecha de liquidación" value={textoFecha} onChange={cambiarFecha} error={errorFecha ?? undefined} />}
      />

      {avisosVisibles && banner && (
        <div className="layout-span-12">
          <Alert feedback={banner.feedback} size="large" title={banner.titulo} description={banner.texto} closeIcon={false} />
        </div>
      )}

      <div className="layout-span-12 etf-contadores-chips" role="group" aria-label="Instrucciones por estado (tocá uno para filtrar)">
        {contadores.map(({ estado, n }) => {
          const activo = filtroEstado.includes(estado)
          return (
            <Chip
              key={estado}
              type="text"
              label={`${ESTADOS_INSTRUCCION[estado].label} ${n}`}
              selected={activo}
              aria-pressed={activo}
              leadingIcon={<Icon name={ESTADOS_INSTRUCCION[estado].icono} />}
              onClick={() => {
                setFiltroEstado(activo ? [] : [estado])
                setVista(VISTAS[1])
              }}
            />
          )
        })}
      </div>

      <div className="layout-span-12 etf-vista">
        <TextSwitch label="Vista" options={VISTAS} value={vista} onChange={setVista} />
      </div>

      {vista === VISTAS[0] ? (
        <Table
          key={`orden-${fecha}`}
          title="Órdenes del ciclo"
          subtitle="Las que requieren atención primero. Abrí una fila para ver sus instrucciones."
          loading={carga.isLoading || !fecha ? 'skeleton' : false}
          error={carga.error ? { title: 'No pudimos cargar el monitor.', description: carga.error.message, onRetry: carga.refetch } : null}
          filters={[
            ...filtrosOrden,
            { id: 'estadoOrden', columnId: 'estado', label: 'Estado', type: 'multiselect', options: Object.entries(ESTADOS_ORDEN).map(([value, d]) => ({ value, label: d.label })) },
          ]}
          columns={[
            { id: 'id', header: 'Orden', cell: (r) => <strong>{r.id}</strong> },
            { id: 'tipo', header: 'Tipo', align: 'center', type: 'status', accessor: (r) => TIPOS_ORDEN[r.tipo].label, cell: (r) => <TipoBadge tipo={r.tipo} /> },
            { id: 'etfId', header: 'ETF' },
            ...(conAp ? [{ id: 'ap', header: 'AP', accessor: (r) => r.apNombre }] : []),
            { id: 'umc', header: 'UMC', type: 'number' },
            { id: 'estado', header: 'Estado', align: 'center', type: 'status', accessor: (r) => r.derivada.estado, cell: (r) => <EstadoOrden derivada={r.derivada} /> },
            { id: 'progreso', header: 'Progreso', type: 'number', sortValue: (r) => r.derivada.progreso.liquidadas / r.derivada.progreso.total, cell: (r) => `${r.derivada.progreso.liquidadas}/${r.derivada.progreso.total}` },
            { id: 'situacion', header: 'Situación', sortable: false, accessor: (r) => r.derivada.situacion, maxWidth: '28rem' },
          ]}
          data={ordenes}
          pagination={ordenes.length > 10}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `orden ${r.id}`}
          collapsible={(r) => r.derivada.instrucciones.length > 0}
          renderExpanded={(r) => (
            <div className="etf-expandido">
              <Table
                label={`Instrucciones de la orden ${r.id}`}
                interactive={false}
                pagination={false}
                columns={columnasInstrucciones(rol)}
                data={r.derivada.instrucciones}
                getRowId={(i) => i.id}
              />
            </div>
          )}
          defaultState={ordenParam ? { expandedRowIds: [ordenParam] } : undefined}
          highlightedRowIds={cambiadas}
          rowActions={(r) => [{ label: 'Ver detalle de la orden', icon: <Icon name="open_in_new" />, onClick: () => navigate(`/ordenes/${r.id}`) }]}
          emptyState={
            sinEtfActivos
              ? {
                  title: 'Todavía no tenés órdenes para liquidar',
                  description: etfsPendientes.length
                    ? `Tu autorización como AP en ${etfsPendientes.join(', ')} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder cargar órdenes y seguir su liquidación acá.`
                    : 'No tenés ETF autorizados como AP. Para operar uno, su Emisor tiene que solicitar tu autorización y Caja, aprobarla.',
                  filteredTitle: 'Ninguna orden coincide con los filtros.',
                }
              : {
                  title: 'No hay órdenes para liquidar en esta fecha.',
                  description: 'Cambiá la fecha de liquidación o revisá las órdenes.',
                  actionLabel: 'Ver órdenes',
                  onAction: () => navigate('/ordenes'),
                  filteredTitle: 'Ninguna orden coincide con los filtros.',
                }
          }
        />
      ) : (
        <Table
          key={`instr-${fecha}`}
          title="Todas las instrucciones"
          subtitle="Una fila por instrucción, con las columnas de HU-6.1."
          loading={carga.isLoading || !fecha ? 'skeleton' : false}
          error={carga.error ? { title: 'No pudimos cargar el monitor.', description: carga.error.message, onRetry: carga.refetch } : null}
          filters={[
            ...filtrosOrden.map((f) => (f.id === 'ap' ? { ...f, columnId: 'apInstr' } : f)),
            { id: 'cargadaPor', columnId: 'cargadaPor', label: 'Cargada por', type: 'select', options: INTERVINIENTES },
            { id: 'estado', columnId: 'estado', label: 'Estado', type: 'multiselect', options: Object.entries(ESTADOS_INSTRUCCION).map(([value, d]) => ({ value, label: d.label })) },
          ]}
          state={{ filters: { ...filtrosInstr, estado: filtroEstado } }}
          onFiltersChange={(f) => {
            setFiltrosInstr(f)
            setFiltroEstado(f.estado ?? [])
          }}
          onReset={() => {
            setFiltrosInstr({})
            setFiltroEstado([])
          }}
          columns={[
            ...columnasInstrucciones(rol, true),
            { id: 'tipo', header: 'Tipo', accessor: (r) => TIPOS_ORDEN[r.tipo].label },
            { id: 'etfId', header: 'ETF' },
            ...(conAp ? [{ id: 'apInstr', header: 'AP', accessor: (r) => r.ap }] : []),
          ]}
          data={instrucciones}
          pagination={instrucciones.length > 20}
          getRowId={(r) => r.id}
          getRowLabel={(r) => `paso ${r.paso} de la orden ${r.ordenId}`}
          onRowClick={(r) => navigate(`/ordenes/${r.ordenId}`)}
          pageSize={20}
          emptyState={
            sinEtfActivos
              ? { title: 'Todavía no tenés instrucciones para liquidar', description: 'Vas a verlas cuando Caja apruebe tu autorización como AP y cargues órdenes.', filteredTitle: 'Ninguna instrucción coincide.' }
              : { title: 'No hay instrucciones en esta fecha.', filteredTitle: 'Ninguna instrucción coincide.' }
          }
        />
      )}
    </>
  )
}

