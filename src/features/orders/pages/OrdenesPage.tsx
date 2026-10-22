/**
 * ETF Mercado Primario — Órdenes · arquetipo listado con filtros
 *
 * FUENTE
 *   F06-ordenes-listado-y-detalle.md, flujo «listado». HU-2.6, 2.7, 2.8.
 *
 * REQUERIMIENTO
 *   «Que cada rol siga las órdenes dentro de su alcance y entienda, para
 *   cada una, en qué paso está, quién tiene que actuar y qué falta.»
 *
 * FICHA
 *   Actor: AP (las propias) · Emisor (las de sus ETFs) · Caja (todas) ·
 *   Entidad: orden · Cardinalidad: muchos · Acción primaria (AP): Nueva
 *   orden · De fila: Ver (y la fila entera abre el detalle) ·
 *   Filtros: fecha, ETF, estado (multi), AP (Emisor/Caja) · Vistas: Todas /
 *   Creación / Destrucción.
 *
 * AP → la vista del maquetado en alta (`components/OrdenesAp`).
 * Emisor → «Órdenes de los AP» (`components/OrdenesEmisor`, capturas del
 * 20/10/2026). Caja → este listado de gestión.
 *
 * CONTENIDO (Emisor y Caja)
 *   Vistas → Tabs · Grilla → Table (filtros del kit en Chips, 3+ criterios)
 *   Estado → StatusBadge con el dato variable · Tipo → Tag con ícono
 *   «Requiere tu acción» → Tag naranja en la fila
 *
 * TRAZABILIDAD
 *   «La pestaña y los filtros se reflejan en la URL» → useSearchParams ↔ state.filters
 *   «Fecha default hoy; incluye diferidas o reprogramadas de días
 *   anteriores que siguen abiertas, rotuladas con su fecha de origen» → match del filtro fecha + columna T0
 *   «Columna "AP" y filtro por AP: Emisor y Caja» → can('ordenes.columnaAp')
 *   «"Volver a órdenes" conserva filtros y posición» → URL + ScrollRestoration
 *   «AP sin órdenes / Emisor sin órdenes / filtros sin resultados» → emptyState por rol
 *
 * SUPUESTOS
 *   - «Limpiar filtros» también quita la fecha (muestra todos los días).
 */
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ButtonDropdown, Link, Table, Tabs, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_ORDEN, TIPOS_ORDEN, tipoDesdeSlug } from '../../../domain/orders/estados'
import { aDate, aIso, fmtFecha, fmtFechaCorta, fmtFechaHoraCorta, fmtHace, isoFecha } from '../../../shared/format/format'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { EstadoOrden, TipoBadge, requiereMiAccion, textoCash } from '../components/ordenes.shared'
import { useOrdenes } from '../hooks/useOrdenes'
import OrdenesAp from '../components/OrdenesAp'
import OrdenesEmisor from '../components/OrdenesEmisor'

const ABIERTAS = ['DIFERIDA', 'REPROGRAMADA', 'PENDIENTE_FONDEO', 'VINCULANTE', 'PENDIENTE_ENTREGA', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'LIQUIDADA']

/** Una pantalla por rol: AP (sus órdenes), Emisor (las de los AP de su ETF), Caja (gestión). */
export default function OrdenesPage() {
  const { rol } = useAuth()
  if (rol === 'AP') return <OrdenesAp />
  if (rol === 'EMISOR') return <OrdenesEmisor />
  return <OrdenesGestion />
}

function OrdenesGestion() {
  const { rol, can, sesion } = useAuth()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const ahora = useAhora(30000)
  const hoy = isoFecha(ahora)
  const carga = useOrdenes()
  const conAp = can('ordenes.columnaAp')

  const tipo = params.get('tipo') ?? 'todas'
  const fecha = params.has('fecha') ? params.get('fecha') : hoy
  // Los filtros viven en estado local (el campo de fecha puede estar a
  // medio escribir) y se reflejan en la URL sólo cuando están completos.
  const [filtros, setFiltros] = useState(() => ({
    fecha: fecha ? fmtFecha(fecha) : '',
    etf: params.get('etf') ?? '',
    estado: params.get('estado') ? params.get('estado').split(',') : [],
    ...(conAp ? { ap: params.get('ap') ?? '' } : null),
  }))
  const pagina = Number(params.get('pagina') ?? 1)

  const actualizarUrl = (cambios: Record<string, unknown>) => {
    const p = new URLSearchParams(params)
    Object.entries(cambios).forEach(([k, v]) => {
      if (v === undefined || v === null || (Array.isArray(v) && !v.length) || (v === '' && k !== 'fecha')) p.delete(k)
      else p.set(k, Array.isArray(v) ? v.join(',') : String(v))
    })
    setParams(p, { replace: true })
  }

  const todas = carga.data ?? []
  const filas = todas.filter((o) => tipo === 'todas' || TIPOS_ORDEN[o.tipo].slug === tipo)
  const etfs = [...new Set(todas.map((o) => o.etfId))].sort()
  const aps = [...new Set(todas.map((o) => o.apNombre))].sort()
  const v = ventanaDe(ahora)

  const vacio =
    rol === 'AP'
      ? {
          title: 'Todavía no cargaste órdenes.',
          description: v.abierta ? 'Cargá tu primera orden de creación o destrucción.' : `Las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}.`,
          actionLabel: v.abierta ? 'Nueva orden de creación' : 'Ver PCF del día',
          onAction: () => navigate(v.abierta ? '/ordenes/nueva/creacion' : '/pcf'),
        }
      : rol === 'EMISOR'
        ? { title: 'Los APs de tus ETFs todavía no cargaron órdenes.', description: 'Cuando los APs de tus ETFs carguen órdenes las vas a ver acá.' }
        : { title: 'No hay órdenes.', description: 'Cuando los APs carguen órdenes las vas a ver acá.' }

  const columnas = [
    {
      id: 'id',
      header: 'N.º',
      nowrap: true,
      cell: (r) => (
        <span className="etf-celda-orden">
          <strong>{r.id}</strong>
          {requiereMiAccion(r, rol, sesion.user.entityId) && (
            <Tag color="orange" icon={<Icon name="priority_high" />}>
              Requiere tu acción
            </Tag>
          )}
        </span>
      ),
    },
    { id: 'tipo', header: 'Tipo', type: 'status', accessor: (r) => TIPOS_ORDEN[r.tipo].label, cell: (r) => <TipoBadge tipo={r.tipo} /> },
    { id: 'etfId', header: 'ETF' },
    ...(conAp ? [{ id: 'ap', header: 'AP', accessor: (r) => r.apNombre }] : []),
    { id: 'umc', header: 'UMC', type: 'number' },
    {
      id: 'estado',
      header: 'Estado',
      type: 'status',
      accessor: (r) => r.derivada.estado,
      sortValue: (r) => Object.keys(ESTADOS_ORDEN).indexOf(r.derivada.estado),
      cell: (r) => <EstadoOrden derivada={r.derivada} />,
    },
    {
      id: 'fechaT0',
      header: 'T0',
      type: 'date',
      accessor: (r) => fmtFecha(r.fechaT0),
      cell: (r) => (r.fechaT0 === hoy ? 'Hoy' : fmtFechaCorta(r.fechaT0)),
    },
    {
      id: 'vinculante',
      header: 'Vinculante',
      sortValue: (r) => aDate(r.derivada.vinculanteAt).getTime(),
      cell: (r) => (r.derivada.estado === 'CANCELADA' ? '—' : ahora >= aDate(r.derivada.vinculanteAt) ? 'Sí' : `A las ${REGLAS.VENTANA_CIERRE}`),
    },
    { id: 'cash', header: 'Cash component', sortValue: (r) => r.derivada.cash.monto, cell: (r) => textoCash(r.derivada.cash, ['REGISTRADA', 'VINCULANTE'].includes(r.derivada.estado)), maxWidth: '16rem' },
    {
      id: 'actualizada',
      header: 'Última actualización',
      sortValue: (r) => r.derivada.historial.at(-1)?.at,
      cell: (r) => fmtHace(r.derivada.historial.at(-1)?.at ?? r.registradaAt, ahora),
    },
  ]

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes' }]}
        titulo="Órdenes"
        subtitulo={
          rol === 'AP' ? 'Las órdenes que cargaste. Abrí una para ver en qué paso está y qué falta.' : rol === 'EMISOR' ? 'Las órdenes de los APs de tus ETFs, en modo lectura.' : 'Todas las órdenes de todos los ETFs, en modo lectura.'
        }
        acciones={
          can('ordenes.cargar') &&
          (v.abierta ? (
            <ButtonDropdown
              label="Nueva orden"
              options={['Orden de creación', 'Orden de destrucción']}
              onSelect={(o) => navigate(o === 'Orden de creación' ? '/ordenes/nueva/creacion' : '/ordenes/nueva/destruccion')}
            />
          ) : (
            <span className="etf-nota">
              <Icon name="schedule" size={16} /> Las órdenes se cargan de {REGLAS.VENTANA_APERTURA} a {REGLAS.VENTANA_CIERRE}.
            </span>
          ))
        }
      />

      <div className="layout-span-12">
        <Tabs
          label="Tipo de orden"
          value={tipo}
          onChange={(t) => actualizarUrl({ tipo: t === 'todas' ? null : t, pagina: null })}
          items={[
            { id: 'todas', label: 'Todas', panelId: 'tabla-ordenes' },
            { id: 'creacion', label: 'Creación', panelId: 'tabla-ordenes' },
            { id: 'destruccion', label: 'Destrucción', panelId: 'tabla-ordenes' },
          ]}
        />
      </div>

      <Table
        id="tabla-ordenes"
        role="tabpanel"
        title={tipo === 'todas' ? 'Todas las órdenes' : `Órdenes de ${TIPOS_ORDEN[tipoDesdeSlug(tipo)].label.toLowerCase()}`}
        subtitle={fecha === hoy ? 'De hoy, más las de días anteriores que siguen abiertas (con su fecha de origen en T0).' : fecha ? `Del ${fmtFecha(fecha)}.` : 'Todas las fechas.'}
        loading={carga.isLoading ? 'skeleton' : false}
        error={carga.error ? { title: 'No pudimos cargar las órdenes.', description: carga.error.message, onRetry: carga.refetch } : null}
        filters={[
          {
            id: 'fecha',
            columnId: 'fechaT0',
            label: 'Fecha',
            type: 'date',
            match: (r, valor) => {
              const f = aIso(valor)
              if (!f) return true
              return r.fechaT0 === f || (f === hoy && r.fechaT0 < f && ABIERTAS.includes(r.derivada.estado))
            },
          },
          { id: 'etf', columnId: 'etfId', label: 'ETF', type: 'select', options: etfs },
          {
            id: 'estado',
            columnId: 'estado',
            label: 'Estado',
            type: 'multiselect',
            options: Object.entries(ESTADOS_ORDEN).map(([value, d]) => ({ value, label: d.label })),
          },
          ...(conAp ? [{ id: 'ap', columnId: 'ap', label: 'AP', type: 'select', options: aps }] : []),
        ]}
        state={{ filters: filtros, page: pagina }}
        onFiltersChange={(f) => {
          setFiltros(f)
          const iso = f.fecha ? aIso(f.fecha) : ''
          actualizarUrl({
            ...(iso !== null ? { fecha: iso } : null),
            etf: f.etf || null,
            estado: f.estado ?? [],
            ap: f.ap || null,
            pagina: null,
          })
        }}
        onPageChange={(p) => actualizarUrl({ pagina: p === 1 ? null : String(p) })}
        onReset={() => {
          setFiltros({ fecha: '', etf: '', estado: [], ...(conAp ? { ap: '' } : null) })
          setParams(new URLSearchParams(tipo === 'todas' ? { fecha: '' } : { tipo, fecha: '' }), { replace: true })
        }}
        initialSort={{ columnId: 'actualizada', direction: 'desc' }}
        columns={columnas}
        data={filas}
        pagination={filas.length > 10}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `orden ${r.id}`}
        onRowClick={(r) => navigate(`/ordenes/${r.id}`)}
        rowActions={(r) => [{ label: 'Ver detalle', icon: <Icon name="visibility" />, onClick: () => navigate(`/ordenes/${r.id}`) }]}
        pageSize={10}
        emptyState={
          todas.length === 0
            ? { ...vacio, filteredTitle: vacio.title, filteredDescription: vacio.description }
            : { ...vacio, filteredTitle: 'Ninguna orden coincide con los filtros.', filteredDescription: 'Probá con otra fecha o quitá algún filtro.' }
        }
        note={
          <>
            Las cifras del cash component son estimadas hasta el cierre de T0.{' '}
            <Link type="accent" size="small" href="/cronograma" onClick={(e) => (e.preventDefault(), navigate('/cronograma'))}>
              Ver cronograma
            </Link>
          </>
        }
      />
    </>
  )
}
