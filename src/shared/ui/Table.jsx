import { useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import ActionIcon from './ActionIcon'
import Button from './Button'
import Checkbox from './Checkbox'
import CircularButton from './CircularButton'
import EmptyState from './EmptyState'
import ErrorState from './ErrorState'
import Pagination from './Pagination'
import Panel, { ContextoPanel } from './Panel'
import Skeleton from './Skeleton'
import TooltipTrigger from './TooltipTrigger'
import { ChevronDownIcon, DownloadIcon } from './icons'

import ColumnSettings from './table/ColumnSettings'
import ResultSummary from './table/ResultSummary'
import RowActions, { MenuDeAcciones } from './table/RowActions'
import TableFilters, { contarCriteriosActivos } from './table/TableFilters'
import TablePagination from './table/TablePagination'
import TableRow from './table/TableRow'
import TableTC from './table/TableTC'
import TableTH from './table/TableTH'
import useArrastreColumnas from './table/useArrastreColumnas'
import useTableState, { motivoParaNoOcultar, ordenarIds } from './table/useTableState'
import { contarFiltrosActivos, erroresDeFiltros, filtrosVigentes, normalizarColumna, procesarFilas } from './table/datos'
import { descargarCsv, nombreDeArchivo, tablaACsv, textoPlano } from './table/exportar'

export { aNumero, comparar, aFecha, filtroActivo, normalizarColumna, procesarFilas } from './table/datos'
export {
  ColumnSettings,
  ResultSummary,
  TableFilters,
  TablePagination,
  TableRow,
  TableTC,
  TableTH,
  useTableState,
}

/* ===================================================================
   TABLE — AUREAL 3.0

   Guía:  componentes/tables-aureal-guia.md  (la de Diseño, con anatomía,
          recetas, flujos y checklist de aceptación)
   Spec:  componentes/table-system-especificacion.md (Figma, pixel a pixel)
   Doc:   docs/Table.md
   Figma: UI KIT - Desktop M — fileKey ERctFM7NerRqafhMAGTNiu
          · TableTH / los seis estados de orden ... 20000:59570
          · Composición de referencia ............. 20177:50740

   ─── QUÉ ES ─────────────────────────────────────────────────────────

   Tables NO es un componente único: es un conjunto de piezas que se
   encastran dentro de un Panel. Este archivo es el ORQUESTADOR — arma
   las piezas en el orden fijo de la guía y les da un estado compartido —
   pero cada pieza vive en su archivo y se exporta suelta, para la
   pantalla que necesite componer distinto:

       Panel ........................ el contenedor (obligatorio)
       ├── Título · botones · CTA ... table__header
       ├── Filtros .................. table/TableFilters
       ├── Result Summary ........... table/ResultSummary
       ├── Grilla
       │   ├── TableTH (default · select · add)
       │   ├── TableRow (default · collapsible)
       │   └── TableTC
       └── TablePagination

   El orden vertical NUNCA cambia. Si una pieza opcional no se usa, no
   aparece, y las demás conservan su orden.

   ─── EL ESTADO ──────────────────────────────────────────────────────

   Todas las piezas leen y escriben en un solo estado (table/
   useTableState). Ninguna modifica a otra directamente. Las reglas en
   cadena —filtrar, ordenar o cambiar el tamaño de página vuelven a la
   página 1; una columna con filtro activo no se oculta; ocultar una
   columna retira su filtro— viven en el reducer, no repartidas entre
   componentes.

   ─── ESTÁTICA O INTERACTIVA ─────────────────────────────────────────

   `interactive` (default `true`) es la variante de la guía. Una tabla
   estática sólo presenta datos: no ordena, no tiene hover, no se
   reorganiza ni se configura. La interactiva suma ordenamiento, glow de
   hover en las filas, arrastre de encabezados, configuración de
   columnas (TableTH type=add) y, si se piden, selección y filas
   colapsables.

   ─── COMPATIBILIDAD ─────────────────────────────────────────────────

   La API del kit sigue funcionando sin cambios: `filters` como slot,
   `actions` circulares, `headerActions`, `rowKey`, `sort`/`page`
   controlados y `children` para reemplazar el cuerpo. Las pantallas que
   ya la usaban no se tocan.
   =================================================================== */

/** Por debajo de este ancho la tabla pasa a su forma compacta: los
 *  filtros se pliegan al Drawer y la paginación se achica (guía §18). Se
 *  mide el ancho de LA TABLA, no del viewport: así responde igual en una
 *  columna angosta de un dashboard o en el preview de breakpoints. */
const ANCHO_COMPACTO = 640
/** Filas del skeleton: tantas como la página, con un tope — un skeleton
 *  de 50 filas no ayuda a nadie. */
const MAXIMO_FILAS_ESQUELETO = 10

export default function Table({
  // — Encabezado —
  title,
  subtitle,
  headerActions = [],
  primaryAction,
  secondaryActions = [],
  // — Filtros —
  filters = null,
  filterPattern = 'auto',
  filterDrawer = false,
  searchable = false,
  actions = [],
  /** Exportar a CSV lo que se ve (filtros, búsqueda, orden y columnas
   *  visibles; todas las filas, no sólo la página). `true` o
   *  `{ archivo, label }`: `archivo` es el nombre sin extensión (por
   *  defecto, el título); `label`, el texto del botón y su tooltip.
   *  Ver `table/exportar.js`. */
  exportable = false,
  // — Datos —
  columns = [],
  rows,
  data,
  getRowId,
  rowKey,
  getRowLabel,
  mode = 'client',
  totalCount,
  totalRows,
  unfilteredCount,
  // — Variante —
  interactive = true,
  columnSettings,
  reorderable,
  // — Filas —
  selectable = false,
  bulkActions = [],
  collapsible = false,
  renderExpanded,
  rowActions,
  rowActionsHeader = 'Acciones',
  onRowClick,
  highlightedRowIds = [],
  // — Orden —
  initialSort = null,
  sort,
  onSortChange,
  // — Paginación —
  page,
  onPageChange,
  pageSize = 10,
  pageSizeOptions = null,
  onPageSizeChange,
  paginationType = 'extended',
  paginationRange = 5,
  fastForward = true,
  groupPages = true,
  showPagination = true,
  pagination = true,
  // — Estado —
  state,
  defaultState,
  onStateChange,
  onFiltersChange,
  onSearchChange,
  onColumnsChange,
  onSelectionChange,
  onRowExpand,
  onReset,
  // — Estados de la grilla —
  loading = false,
  error = null,
  /** Vacío sin datos y sin resultados. Opcionales del vacío filtrado
   *  (ETF Emisor · Historial de PCF, 20/10/2026): `filteredActionLabel` /
   *  `filteredActionIcon` cambian el botón «Limpiar filtros» (que sigue
   *  limpiando), y `filteredDescription` puede ser una función
   *  `(filtros, búsqueda) => texto`. */
  emptyState,
  emptyMessage,
  /** Fila de totales: `{ [columnId]: contenido }`. Va siempre al final de
   *  la página, con el estilo de la grilla, y NO se ordena, filtra ni
   *  pagina con el resto (una fila de datos «Total» saltaba de lugar al
   *  ordenar). No se muestra si la tabla está vacía. */
  totalRow = null,
  // — Varios —
  note,
  label,
  size = 'L',
  children = null,
  className = '',
  ...rest
}) {
  const idBase = useId()
  const idTitulo = `${idBase}-titulo`
  const idInstrucciones = `${idBase}-instrucciones`
  const enPanel = useContext(ContextoPanel)

  // ── Definiciones ────────────────────────────────────────────────
  const filas = rows ?? data ?? []
  const defs = Array.isArray(filters) ? filters : []
  const slotFiltros = Array.isArray(filters) ? null : filters

  const columnasDef = columns.map((c) => {
    const n = normalizarColumna(c)
    return interactive ? n : { ...n, sortable: false, reorderable: false }
  })
  const porId = new Map(columnasDef.map((c) => [c.id, c]))

  const conConfig = interactive && (columnSettings ?? true)
  const conArrastre = interactive && (reorderable ?? true)
  const conSeleccion = interactive && selectable
  const conExpandir = Boolean(collapsible && renderExpanded)
  const conAcciones = typeof rowActions === 'function'
  const conUltima = conConfig || conAcciones

  // `page` o `sort` controlados por el kit = esa parte la resuelve afuera.
  const paginaServidor = mode === 'server' || page !== undefined
  const ordenServidor = mode === 'server' || sort !== undefined
  const filtroServidor = mode === 'server'

  // ── Estado único ────────────────────────────────────────────────
  const { estado, despachar } = useTableState({
    columnas: columnasDef,
    defs,
    estadoInicial: { pageSize, ...defaultState },
    estado: {
      ...state,
      ...(sort !== undefined ? { sort } : null),
      ...(page !== undefined ? { page } : null),
      // Sin selector de filas por página, el tamaño es el de la prop —
      // salvo que el consumidor lo haya puesto en `state`/`defaultState`.
      ...(pageSizeOptions || state?.pageSize !== undefined || defaultState?.pageSize !== undefined
        ? null
        : { pageSize }),
    },
    ordenInicial: initialSort,
    onStateChange,
    eventos: {
      onSortChange,
      onFiltersChange,
      onSearchChange,
      onPageChange,
      onPageSizeChange,
      onColumnsChange,
      onSelectionChange,
      onRowExpand,
      onReset,
    },
  })

  const columnasOrdenadas = ordenarIds(columnasDef, estado.columnOrder).map((id) => porId.get(id))
  const visibles = columnasOrdenadas.filter((c) => !estado.hiddenColumns.includes(c.id))
  // Una columna oculta retira su criterio de la interfaz (guía §12).
  const defsVisibles = defs.filter((d) => !estado.hiddenColumns.includes(d.columnId))
  const errores = erroresDeFiltros(defsVisibles, estado.filters)
  // Un filtro con error no se aplica (`procesarFilas` lo saltea): tampoco
  // se cuenta como aplicado en el resumen.
  const vigentes = filtrosVigentes(estado.filters, errores)
  const hayFiltrosActivos =
    contarFiltrosActivos(defsVisibles, vigentes) > 0 || Boolean(estado.search)

  // ── Datos: filtrar → buscar → ordenar → paginar ─────────────────
  const procesadas = procesarFilas({
    filas,
    columnas: columnasDef,
    columnasVisibles: visibles,
    defs: filtroServidor ? [] : defsVisibles,
    estado: {
      ...estado,
      search: filtroServidor ? '' : estado.search,
      sort: ordenServidor ? null : estado.sort,
    },
    errores,
  })

  const tamano = estado.pageSize
  const total = paginaServidor ? (totalCount ?? totalRows ?? filas.length) : procesadas.length
  const totalSinFiltrar = filtroServidor ? unfilteredCount : filas.length
  const totalPaginas = Math.max(1, Math.ceil(total / tamano))
  const paginaActual = Math.min(Math.max(estado.page, 1), totalPaginas)
  const desde = (paginaActual - 1) * tamano
  // Sin paginación se muestran TODAS las filas: antes `pagination={false}`
  // sólo ocultaba el paginador y la tabla seguía cortando en `pageSize`,
  // así que las filas de más se perdían sin aviso.
  const filasPagina = paginaServidor || !pagination ? procesadas : procesadas.slice(desde, desde + tamano)

  // Si la página actual dejó de existir (se filtró, se borraron
  // registros), se va a la última válida en vez de mostrar una vacía.
  useEffect(() => {
    if (!paginaServidor && estado.page > totalPaginas) despachar({ tipo: 'pagina', valor: totalPaginas })
  }, [paginaServidor, estado.page, totalPaginas, despachar])

  // ── Identidad de las filas ──────────────────────────────────────
  // El id tiene que ser estable para que la selección, la expansión y
  // el highlight sobrevivan a un cambio de página o de orden. Sin
  // `getRowId`, `id` del dato; sin eso, la posición en `rows`.
  const indiceOriginal = new Map(filas.map((f, i) => [f, i]))
  const idDe = (f) => String((getRowId ?? rowKey)?.(f) ?? f?.id ?? f?.key ?? indiceOriginal.get(f))
  const etiquetaDe = (f) => {
    if (getRowLabel) return getRowLabel(f)
    const primera = visibles[0]
    return primera ? String(primera.accessor(f) ?? '') : ''
  }

  const idsPagina = filasPagina.map(idDe)
  const seleccionadas = new Set(estado.selectedRowIds)
  const marcadasEnPagina = idsPagina.filter((id) => seleccionadas.has(id)).length
  const todasMarcadas = idsPagina.length > 0 && marcadasEnPagina === idsPagina.length
  const resaltadas = new Set(highlightedRowIds.map(String))

  // ── Fase de carga ───────────────────────────────────────────────
  // Primera carga → skeleton con la forma de la tabla. Recarga (filtrar,
  // ordenar, paginar) → las filas actuales atenuadas y una barra de
  // progreso, sin volver al skeleton (guía §14). `true` decide solo;
  // 'skeleton' o 'refresh' fuerzan una de las dos.
  const yaMostroDatosRef = useRef(false)
  const fase =
    loading === 'skeleton'
      ? 'skeleton'
      : loading === 'refresh'
        ? 'recarga'
        : loading
          ? yaMostroDatosRef.current
            ? 'recarga'
            : 'skeleton'
          : null
  useEffect(() => {
    if (!loading && !error) yaMostroDatosRef.current = true
  }, [loading, error])

  const vacia = !fase && !error && filasPagina.length === 0
  const columnasTotales =
    (conSeleccion ? 1 : 0) + (conExpandir ? 1 : 0) + visibles.length + (conUltima ? 1 : 0)

  // ── Medidas: ancho de la tabla y desborde de la grilla ──────────
  const raizRef = useRef(null)
  const scrollRef = useRef(null)
  const paginacionRef = useRef(null)
  const [compacto, setCompacto] = useState(false)
  const [desborde, setDesborde] = useState({ inicio: false, fin: false, ancho: 0 })

  useLayoutEffect(() => {
    const raiz = raizRef.current
    if (!raiz) return undefined
    const observador = new ResizeObserver(([e]) => setCompacto(e.contentRect.width < ANCHO_COMPACTO))
    observador.observe(raiz)
    return () => observador.disconnect()
  }, [])

  // La grilla avisa si tiene contenido fuera de vista a cada lado: con
  // eso la columna fija de la derecha muestra su sombra sólo cuando hay
  // algo pasando por debajo.
  useLayoutEffect(() => {
    const area = scrollRef.current
    if (!area) return undefined
    const medir = () => {
      const inicio = area.scrollLeft > 1
      const fin = area.scrollLeft + area.clientWidth < area.scrollWidth - 1
      const ancho = area.clientWidth
      setDesborde((d) => (d.inicio === inicio && d.fin === fin && d.ancho === ancho ? d : { inicio, fin, ancho }))
    }
    medir()
    area.addEventListener('scroll', medir, { passive: true })
    const observador = new ResizeObserver(medir)
    observador.observe(area)
    if (area.firstElementChild) observador.observe(area.firstElementChild)
    return () => {
      area.removeEventListener('scroll', medir)
      observador.disconnect()
    }
  }, [children, fase, visibles.length])

  // Durante una recarga, la grilla y la paginación no responden: un
  // click en «página 3» mientras llega la página 2 sólo genera carreras.
  useEffect(() => {
    const bloquear = fase === 'recarga'
    if (scrollRef.current) scrollRef.current.inert = bloquear
    if (paginacionRef.current) paginacionRef.current.inert = bloquear
  })

  // ── Anuncios para lector de pantalla ────────────────────────────
  const [anuncio, setAnuncio] = useState('')
  const anunciar = useCallback((texto) => {
    // Se vacía primero para que dos anuncios iguales seguidos se lean.
    setAnuncio('')
    requestAnimationFrame(() => setAnuncio(texto))
  }, [])

  // ── Interacciones ───────────────────────────────────────────────
  const reenfocarEncabezado = (id) =>
    requestAnimationFrame(() =>
      scrollRef.current?.querySelector(`th[data-columna="${CSS.escape(id)}"] .table__sort`)?.focus(),
    )

  const posicionTrasMover = (id, antesDe) => {
    const resto = visibles.filter((c) => c.id !== id)
    const i = antesDe == null ? resto.length : resto.findIndex((c) => c.id === antesDe)
    return (i < 0 ? resto.length : i) + 1
  }

  const { arrastre, alApretar, suprimirClick } = useArrastreColumnas({
    scrollRef,
    onSoltar: (id, antesDe) => {
      despachar({ tipo: 'moverColumna', id, antesDe })
      anunciar(`${porId.get(id)?.header}: posición ${posicionTrasMover(id, antesDe)} de ${visibles.length}.`)
    },
  })

  const ordenar = (columnId) => {
    if (suprimirClick()) return
    const actual = estado.sort
    const siguiente =
      actual?.columnId !== columnId ? 'asc' : actual.direction === 'asc' ? 'desc' : null
    despachar({ tipo: 'alternarOrden', columnId })
    const nombre = porId.get(columnId)?.header
    anunciar(
      siguiente
        ? `Ordenado por ${nombre}, ${siguiente === 'asc' ? 'ascendente' : 'descendente'}.`
        : `${nombre}: sin orden.`,
    )
  }

  const moverConTeclado = (id, delta) => {
    const movibles = visibles.filter((c) => c.reorderable)
    const i = movibles.findIndex((c) => c.id === id)
    const destino = i + delta
    if (i < 0 || destino < 0 || destino >= movibles.length) return
    const antesDe = delta < 0 ? movibles[destino].id : (movibles[destino + 1]?.id ?? null)
    despachar({ tipo: 'moverColumna', id, antesDe })
    reenfocarEncabezado(id)
    anunciar(`${porId.get(id)?.header}: posición ${destino + 1} de ${movibles.length}.`)
  }

  const restablecer = () => {
    despachar({ tipo: 'restablecer' })
    anunciar('Se limpiaron los filtros.')
  }

  // ── Piezas ──────────────────────────────────────────────────────
  const secundariasVisibles = secondaryActions.slice(0, 2)
  const secundariasMenu = secondaryActions.slice(2)
  const conHeader =
    title || subtitle || headerActions.length > 0 || secondaryActions.length > 0 || primaryAction
  const conExportar = Boolean(exportable) && !paginaServidor
  const conFiltros = defs.length > 0 || searchable || Boolean(slotFiltros) || actions.length > 0 || conExportar
  const conResumen = defs.length > 0 || searchable || Boolean(slotFiltros) || conSeleccion
  // Exportar: la misma pastilla circular que el resto de las acciones de la
  // barra de filtros, con el ícono de descarga del kit. Con paginación del
  // servidor no hay filas que exportar del lado del cliente.
  const opcionesExportar = typeof exportable === 'object' && exportable ? exportable : {}
  const accionExportar = {
    label: opcionesExportar.label ?? 'Exportar CSV',
    icon: <DownloadIcon />,
    disabled: Boolean(fase) || Boolean(error) || procesadas.length === 0,
    onClick: () => {
      const titulo = typeof title === 'string' ? title : label
      const archivo = opcionesExportar.archivo ?? nombreDeArchivo(titulo)
      descargarCsv(tablaACsv({ columnas: visibles, filas: procesadas, totalRow }), archivo)
    },
  }
  // En la recarga el pie se QUEDA (inerte): si desapareciera mientras
  // llega la página nueva, la tabla saltaría dos veces.
  const mostrarPaginacion =
    showPagination && pagination && fase !== 'skeleton' && !error && !vacia && !children

  const esqueleto = fase === 'skeleton'

  const encabezado = conHeader && (
    <header className="table__header">
      {(title || subtitle) && (
        <div className="table__titles">
          {esqueleto ? (
            <>
              {title && <Skeleton variant="block" width="16rem" height="1.875rem" />}
              {subtitle && <Skeleton width="60%" />}
            </>
          ) : (
            <>
              {title && (
                <h2 className="table__title" id={idTitulo}>
                  {title}
                </h2>
              )}
              {subtitle && <p className="table__subtitle">{subtitle}</p>}
            </>
          )}
        </div>
      )}

      {(headerActions.length > 0 || secondaryActions.length > 0 || primaryAction) && (
        <div className="table__header-actions">
          {esqueleto ? (
            <>
              {[...headerActions, ...secondaryActions].slice(0, 2).map((a) => (
                <Skeleton key={a.label} variant="block" width="7.5rem" height="2.5rem" />
              ))}
              {primaryAction && <Skeleton variant="block" width="9rem" height="2.5rem" />}
            </>
          ) : (
            <>
              {headerActions.map((a) => (
                <Button
                  key={a.label}
                  type={a.type || 'primary'}
                  size={a.size || 'medium'}
                  leadingIcon={a.icon}
                  disabled={a.disabled}
                  onClick={a.onClick}
                >
                  {a.label}
                </Button>
              ))}
              {secundariasVisibles.map((a) =>
                a.iconOnly ? (
                  <TooltipTrigger key={a.label} label={a.label}>
                    <CircularButton
                      type="tertiary"
                      size="medium"
                      icon={a.icon}
                      label={a.label}
                      disabled={a.disabled}
                      onClick={a.onClick}
                    />
                  </TooltipTrigger>
                ) : (
                  <Button
                    key={a.label}
                    type="secondary"
                    size="medium"
                    leadingIcon={a.icon}
                    disabled={a.disabled}
                    onClick={a.onClick}
                  >
                    {a.label}
                  </Button>
                ),
              )}
              {secundariasMenu.length > 0 && (
                <MenuDeAcciones acciones={secundariasMenu} disparador="circular" />
              )}
              {/* El CTA va SIEMPRE último, el más a la derecha, y hay uno
                  solo: es un objeto, no un array, a propósito. */}
              {primaryAction && (
                <Button
                  type="primary"
                  size="medium"
                  leadingIcon={primaryAction.icon}
                  disabled={primaryAction.disabled}
                  onClick={primaryAction.onClick}
                >
                  {primaryAction.label}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </header>
  )

  const filtros =
    conFiltros &&
    (esqueleto ? (
      <div className="table__filters" aria-hidden="true">
        <div className="table__filters-fields">
          {(defs.length ? defs : [{ id: 'a' }, { id: 'b' }]).slice(0, 4).map((d) => (
            // 69px: label (21) + gap (8) + campo (40), lo que mide un Input.
            <Skeleton key={d.id} variant="block" width="11.25rem" height="4.3125rem" />
          ))}
        </div>
      </div>
    ) : (
      <TableFilters
        defs={defsVisibles}
        valores={estado.filters}
        errores={errores}
        onFiltro={(id, valor) => despachar({ tipo: 'filtro', id, valor })}
        onFiltrosParciales={(valores) => despachar({ tipo: 'filtrosParciales', valores })}
        onFiltros={(valores) => despachar({ tipo: 'filtros', valores })}
        pattern={filterPattern}
        drawer={filterDrawer}
        searchable={searchable}
        busqueda={estado.search}
        onBuscar={(valor) => despachar({ tipo: 'busqueda', valor })}
        compacto={compacto}
        slot={slotFiltros}
        acciones={
          actions.length > 0 || conExportar
            ? [...(conExportar ? [accionExportar] : []), ...actions].map((a) => (
                <TooltipTrigger key={a.label} label={a.label}>
                  <CircularButton
                    type={a.type || 'tertiary'}
                    size={a.size || 'medium'}
                    icon={a.icon}
                    label={a.label}
                    disabled={a.disabled}
                    options={a.options}
                    onSelect={a.onSelect}
                    onClick={a.onClick}
                  />
                </TooltipTrigger>
              ))
            : null
        }
      />
    ))

  const resumen =
    conResumen &&
    (esqueleto ? (
      <div className="table__summary" aria-hidden="true">
        <Skeleton width="10rem" />
      </div>
    ) : children ? (
      /* Con `children` (API del kit) la pantalla puso su propio loading,
         error o vacío en lugar de la grilla: el conteo de filas no dice
         nada útil —«0 resultados» mientras carga sería falso—. Se deja
         el espacio reservado, sin texto, para que no salte al volver. */
      <div className="table__summary" aria-hidden="true" />
    ) : (
      <ResultSummary
        shown={total}
        total={hayFiltrosActivos ? totalSinFiltrar : undefined}
        hasActiveFilters={hayFiltrosActivos}
        activeFilters={defsVisibles.length > 0 ? contarCriteriosActivos(defsVisibles, vigentes) : undefined}
        search={estado.search}
        onClearFilters={defs.length > 0 || searchable ? restablecer : undefined}
        selectedCount={conSeleccion ? estado.selectedRowIds.length : 0}
        onClearSelection={() => despachar({ tipo: 'limpiarSeleccion' })}
        bulkActions={bulkActions.map((a) => ({
          ...a,
          onClick: () => a.onClick?.(estado.selectedRowIds),
        }))}
      />
    ))

  // — Encabezado de la grilla —
  const filaEncabezado = (
    <tr className="table__row table__row--header">
      {conSeleccion && (
        <TableTH type="select">
          {esqueleto ? (
            <Skeleton variant="block" width="1.25rem" height="1.25rem" />
          ) : (
            <Checkbox
              aria-label="Seleccionar todas las filas de esta página"
              checked={todasMarcadas}
              indeterminate={marcadasEnPagina > 0 && !todasMarcadas}
              disabled={idsPagina.length === 0 || Boolean(error)}
              onChange={() => despachar({ tipo: 'seleccion', ids: idsPagina, valor: !todasMarcadas })}
            />
          )}
        </TableTH>
      )}
      {conExpandir && (
        <TableTH type="select" className="table__th--expandir">
          <span className="visually-hidden">Detalle</span>
        </TableTH>
      )}
      {visibles.map((c) =>
        esqueleto ? (
          <th scope="col" className={`table__th table__th--${c.align}`} key={c.id}>
            <span className="visually-hidden">{c.header}</span>
            <Skeleton width={c.numeric ? '4rem' : '60%'} />
          </th>
        ) : (
          <TableTH
            key={c.id}
            columna={c}
            orden={estado.sort}
            onOrdenar={ordenar}
            onArrastreInicio={conArrastre ? alApretar : undefined}
            onMoverConTeclado={moverConTeclado}
            instruccionesId={idInstrucciones}
            arrastrada={arrastre?.id === c.id}
          />
        ),
      )}
      {conUltima &&
        (conConfig ? (
          <TableTH type="add" sticky={interactive}>
            {/* La última columna es a la vez la configuración y la de
                acciones de fila: el ⊕ va arriba de los íconos de cada
                fila, como en la anatomía de la guía. El nombre de la
                columna para el lector de pantalla es «Acciones». */}
            {conAcciones && <span className="visually-hidden">{rowActionsHeader}</span>}
            {esqueleto ? (
              <Skeleton variant="circle" width="1.25rem" />
            ) : (
              <ColumnSettings
                columnas={columnasOrdenadas.filter((c) => c.type !== 'actions')}
                ocultas={estado.hiddenColumns}
                motivoParaNoOcultar={(id) => motivoParaNoOcultar(id, estado, defs, columnasDef)}
                onVisibilidad={(id, mostrar) => despachar({ tipo: 'visibilidad', id, visible: mostrar })}
                onMover={(id, antesDe) => despachar({ tipo: 'moverColumna', id, antesDe })}
                anunciar={anunciar}
              />
            )}
          </TableTH>
        ) : (
          // Estática con acciones de fila: la columna también queda fija (Figma
          // «TableTH · fija», 2388:5249), sin el ⊕ de configuración.
          <th
            scope="col"
            className={['table__th', 'table__th--center', 'table__th--acciones', conAcciones && 'table__cell--sticky']
              .filter(Boolean)
              .join(' ')}
          >
            <span className="table__sort table__sort--static">
              <span className="table__th-label">{rowActionsHeader}</span>
            </span>
          </th>
        ))}
    </tr>
  )

  // — Cuerpo —
  let cuerpo
  if (esqueleto) {
    const cantidad = Math.min(tamano, MAXIMO_FILAS_ESQUELETO)
    cuerpo = Array.from({ length: cantidad }, (_, i) => (
      <tr className="table__row" key={`esqueleto-${i}`}>
        {conSeleccion && (
          <td className="table__cell table__cell--control">
            <Skeleton variant="block" width="1.25rem" height="1.25rem" />
          </td>
        )}
        {conExpandir && (
          <td className="table__cell table__cell--control">
            <Skeleton variant="circle" width="1.25rem" />
          </td>
        )}
        {visibles.map((c) => (
          <td className={`table__cell table__cell--${c.align}`} key={c.id}>
            <Skeleton
              width={c.numeric ? '4.5rem' : c.type === 'date' ? '4.5rem' : c.type === 'status' ? '5.5rem' : '75%'}
              variant={c.type === 'status' ? 'block' : 'text'}
              height={c.type === 'status' ? '1.5rem' : undefined}
            />
          </td>
        ))}
        {conUltima && (
          <td className="table__cell table__cell--actions">
            {conAcciones && <Skeleton variant="circle" width="1.25rem" />}
          </td>
        )}
      </tr>
    ))
  } else if (error || vacia) {
    const tamanoEstado = compacto ? 'XS' : 'S'
    cuerpo = (
      <tr className="table__row table__row--estado">
        <td className="table__cell table__cell--estado" colSpan={columnasTotales}>
          {/* Sticky a la izquierda y del ancho visible: en una tabla más
              ancha que la pantalla, el estado queda centrado en lo que se
              ve y no en el medio de 1700px de columnas. */}
          <div className="table__estado">
            {error ? (
              <ErrorState
                size={tamanoEstado}
                illustrationType={error.illustrationType ?? 'error'}
                title={error.title ?? 'No pudimos cargar la información.'}
                description={error.description ?? 'Probá de nuevo en unos minutos.'}
                primaryAction={error.onRetry ? (error.retryLabel ?? 'Reintentar') : undefined}
                onPrimary={error.onRetry}
              />
            ) : hayFiltrosActivos ? (
              <EmptyState
                size={tamanoEstado}
                illustrationType={emptyState?.filteredIllustrationType ?? 'no results'}
                title={emptyState?.filteredTitle ?? 'No encontramos resultados para los filtros aplicados.'}
                description={
                  // Una función arma el texto con los filtros aplicados
                  // (ej. «Entre el 10/10 y el 12/10 no hubo días hábiles»).
                  (typeof emptyState?.filteredDescription === 'function'
                    ? emptyState.filteredDescription(estado.filters, estado.search)
                    : emptyState?.filteredDescription) ?? 'Probá con otros criterios o limpiá los filtros.'
                }
                primaryAction={emptyState?.filteredActionLabel ?? 'Limpiar filtros'}
                primaryIcon={emptyState?.filteredActionIcon}
                onPrimary={restablecer}
              />
            ) : (
              <EmptyState
                size={tamanoEstado}
                illustrationType={emptyState?.illustrationType ?? 'no data'}
                title={emptyState?.title ?? emptyMessage ?? 'Todavía no hay registros.'}
                description={emptyState?.description}
                primaryAction={emptyState?.actionLabel ?? primaryAction?.label}
                onPrimary={emptyState?.onAction ?? primaryAction?.onClick}
                primaryIcon={emptyState?.actionIcon}
                secondaryAction={emptyState?.secondaryLabel}
                onSecondary={emptyState?.onSecondary}
              />
            )}
          </div>
        </td>
      </tr>
    )
  } else {
    cuerpo = filasPagina.map((f) => {
      const id = idDe(f)
      const etiqueta = etiquetaDe(f)
      const seleccionada = seleccionadas.has(id)
      const expandible = conExpandir && (typeof collapsible === 'function' ? collapsible(f) : true)
      const expandida = expandible && estado.expandedRowIds.includes(id)
      const detalleId = `${idBase}-detalle-${id}`

      return (
        <TableRow
          key={id}
          interactive={interactive}
          selected={seleccionada}
          expanded={expandida}
          highlighted={resaltadas.has(id)}
          onClick={interactive && onRowClick ? () => onRowClick(f) : undefined}
          detalle={expandible ? renderExpanded(f) : undefined}
          detalleId={detalleId}
          columnas={columnasTotales}
        >
          {conSeleccion && (
            <td className="table__cell table__cell--control">
              <Checkbox
                aria-label={`Seleccionar ${etiqueta}`}
                checked={seleccionada}
                onChange={() => despachar({ tipo: 'seleccion', ids: [id], valor: !seleccionada })}
              />
            </td>
          )}
          {conExpandir && (
            <td className="table__cell table__cell--control">
              {expandible && (
                <ActionIcon
                  type="base"
                  size={20}
                  icon={<ChevronDownIcon />}
                  className={['table__expandir', expandida && 'table__expandir--abierto'].filter(Boolean).join(' ')}
                  label={`${expandida ? 'Ocultar' : 'Mostrar'} el detalle de ${etiqueta}`}
                  aria-expanded={expandida}
                  aria-controls={detalleId}
                  onClick={() => despachar({ tipo: 'expandir', id })}
                />
              )}
            </td>
          )}
          {visibles.map((c) => (
            <TableTC key={c.id} columna={c} fila={f} />
          ))}
          {conUltima && (
            <td
              className={['table__cell', 'table__cell--actions', (interactive || conAcciones) && 'table__cell--sticky']
                .filter(Boolean)
                .join(' ')}
            >
              {conAcciones && (
                <RowActions acciones={rowActions(f) || []} fila={f} etiquetaFila={etiqueta} compacto={compacto} />
              )}
            </td>
          )}
        </TableRow>
      )
    })
    if (totalRow && filasPagina.length) {
      cuerpo.push(
        <tr key="__total" className="table__row table__row--total">
          {conSeleccion && <td className="table__cell table__cell--control" />}
          {conExpandir && <td className="table__cell table__cell--control" />}
          {visibles.map((c) => (
            <TableTC key={c.id} columna={c} fila={{}}>
              {totalRow[c.id] ?? ''}
            </TableTC>
          ))}
          {conUltima && <td className="table__cell table__cell--actions" />}
        </tr>,
      )
    }
  }

  const grilla = (
    <div className="table__grilla">
      <div
        ref={scrollRef}
        className="table__scroll scrollbar"
        data-desborde-inicio={desborde.inicio || undefined}
        data-desborde-fin={desborde.fin || undefined}
        style={{ '--table-ancho-visible': `${desborde.ancho}px` }}
      >
        <table
          className="table__grid"
          aria-labelledby={title && !esqueleto ? idTitulo : undefined}
          aria-label={title && !esqueleto ? undefined : (label ?? title ?? 'Tabla')}
        >
          <thead>{filaEncabezado}</thead>
          <tbody>{cuerpo}</tbody>
        </table>

        {/* La línea que marca dónde va a caer la columna, ANTES de soltar. */}
        {arrastre && !arrastre.quieto && (
          <span
            className="table__indicador"
            style={{ left: arrastre.indicadorX, height: arrastre.alto }}
            aria-hidden="true"
          />
        )}
      </div>

      {fase === 'recarga' && (
        <div className="table__progreso" role="progressbar" aria-label="Actualizando la tabla" />
      )}
    </div>
  )

  // El skeleton también lleva su pie (guía §14: título, filtros,
  // encabezado, filas Y paginación), así nada se mueve al llegar los datos.
  const pieEsqueleto = esqueleto && showPagination && pagination && !children && (
    <div className="table__pagination" aria-hidden="true">
      <div className="table__pagination-esqueleto">
        {/* 24px: el alto de los botones del Pagination. */}
        {Array.from({ length: compacto ? 2 : 6 }, (_, i) => (
          <Skeleton key={i} variant="block" width="1.5rem" height="1.5rem" />
        ))}
      </div>
      {/* 21px: el renglón «X - Y de Z» del Pagination (14px × 1,5). */}
      {groupPages && <Skeleton width="5rem" height="1.3125rem" />}
    </div>
  )

  const pie = mostrarPaginacion && (
    <TablePagination ref={paginacionRef}>
      {pageSizeOptions && (
        <label className="table__page-size">
          <span className="table__page-size-label">Filas por página</span>
          <select
            className="table__page-size-select"
            value={tamano}
            onChange={(e) => despachar({ tipo: 'tamano', valor: Number(e.target.value) })}
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      )}
      <Pagination
        page={paginaActual}
        totalPages={totalPaginas}
        onChange={(p) => despachar({ tipo: 'pagina', valor: p })}
        type={compacto ? 'simple' : paginationType}
        fastForward={!compacto && fastForward}
        range={paginationRange}
        groupPages={groupPages}
        rangeStart={total === 0 ? 0 : desde + 1}
        rangeEnd={desde + filasPagina.length}
        total={total}
        label="Paginación de la tabla"
      />
    </TablePagination>
  )

  const contenido = (
    <div
      ref={raizRef}
      className={[
        'table',
        compacto && 'table--compacta',
        !interactive && 'table--estatica',
        fase === 'recarga' && 'table--recargando',
        esqueleto && 'table--esqueleto',
        enPanel && 'table--en-panel',
        !mostrarPaginacion && 'table--sin-paginacion',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-busy={fase ? true : undefined}
      {...(enPanel ? rest : null)}
    >
      {encabezado}
      {filtros}
      {resumen}

      {/* El slot `children` del kit reemplaza grilla y pie: es donde las
          pantallas ya ponían su LoadingScreen, ErrorState o EmptyState. */}
      {children ? <div className="table__state">{children}</div> : grilla}

      {note && <p className="table__note">{note}</p>}
      {!children && pie}
      {pieEsqueleto}

      <p className="visually-hidden" id={idInstrucciones}>
        Alt más flecha izquierda o derecha mueve la columna.
      </p>
      <p className="visually-hidden" role="status" aria-live="polite">
        {/* `title` puede ser un nodo (título con Toggletip): se anuncia su texto, no «[object Object]». */}
        {esqueleto ? `Cargando ${textoPlano(title) || label || 'la tabla'}…` : anuncio}
      </p>

      {/* La copia flotante del encabezado mientras se arrastra. En portal,
          para que ningún `overflow` la recorte. */}
      {arrastre &&
        createPortal(
          <div
            className="table__fantasma"
            data-theme={raizRef.current?.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined}
            style={{ left: arrastre.x, top: arrastre.y, width: arrastre.ancho }}
            aria-hidden="true"
          >
            {arrastre.etiqueta}
          </div>,
          document.body,
        )}
    </div>
  )

  // Toda tabla vive en un Panel. Si la pantalla ya la envolvió en uno, no
  // se arma un segundo (guía §5.1: nunca un Panel dentro de otro para la
  // misma tabla).
  if (enPanel) return contenido
  return (
    <Panel size={size} className="table-panel" {...rest}>
      {contenido}
    </Panel>
  )
}
