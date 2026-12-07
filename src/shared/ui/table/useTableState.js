import { useCallback, useRef, useState } from 'react'
import { filtroActivo } from './datos'

/* ===================================================================
   TABLE — estado compartido

   La guía de Tables (§9) pone a todas las piezas de la tabla a leer y
   escribir en UN SOLO estado. Ninguna pieza toca a otra: el Chip no le
   avisa al Drawer, el filtro no le avisa a la paginación. Escriben acá,
   y las reglas en cadena las resuelve el reducer:

       cambia un filtro o la búsqueda ... página 1
       cambia el orden ................. página 1
       cambia el tamaño de página ...... página 1
       se oculta una columna ........... su filtro sale de la interfaz
       hay un filtro activo ............ su columna no se puede ocultar
       se restablece ................... filtros, búsqueda y orden por
                                         defecto, página 1

   Así un Chip y un Drawer que filtran lo mismo no pueden mostrar
   valores distintos: no hay dos estados que sincronizar.

   CONTROLADO, NO CONTROLADO O MITAD Y MITAD
   `state` puede traer cualquier subconjunto de claves. Las que trae
   mandan; las que no, las guarda la tabla. Es lo que hace falta cuando
   el backend pagina y ordena pero las columnas visibles son
   preferencia local, por ejemplo.
   =================================================================== */

export const ESTADO_INICIAL = {
  filters: {},
  search: '',
  sort: null,
  page: 1,
  pageSize: 10,
  columnOrder: [],
  hiddenColumns: [],
  selectedRowIds: [],
  expandedRowIds: [],
}

/** El orden se acepta en las dos formas que conviven en el producto —
 *  `{ columnId, direction }` de la guía y `{ key, dir }` del kit— y se
 *  devuelve con las dos, para que ningún consumidor tenga que traducir. */
export function normalizarOrden(sort) {
  if (!sort) return null
  const columnId = sort.columnId ?? sort.key
  const direction = sort.direction ?? sort.dir
  if (!columnId || (direction !== 'asc' && direction !== 'desc')) return null
  return { columnId, direction, key: columnId, dir: direction }
}

/** El orden completo de columnas, reconciliado con la definición: las
 *  que ya no existen se descartan y las nuevas entran al final. */
export function ordenarIds(columnas, columnOrder = []) {
  const ids = columnas.map((c) => c.id)
  const conocidos = columnOrder.filter((id) => ids.includes(id))
  return [...conocidos, ...ids.filter((id) => !conocidos.includes(id))]
}

/**
 * Por qué una columna NO se puede ocultar, o null si se puede.
 *
 *   'fija'   la columna lo declara (`hideable: false`) o es de acciones
 *   'filtro' tiene un filtro activo: ocultarla dejaría datos recortados
 *            por un criterio que ya no se ve (guía §12)
 *   'ultima' es la única visible: una tabla sin columnas no es una tabla
 */
export function motivoParaNoOcultar(columnId, estado, defs, columnas) {
  const columna = columnas.find((c) => c.id === columnId)
  if (!columna || !columna.hideable) return 'fija'
  if (defs.some((d) => d.columnId === columnId && filtroActivo(d, estado.filters[d.id]))) {
    return 'filtro'
  }
  const visibles = columnas.filter((c) => c.hideable && !estado.hiddenColumns.includes(c.id))
  if (visibles.length === 1 && visibles[0].id === columnId) return 'ultima'
  return null
}

const vacio = (v) =>
  v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

/**
 * Todas las transiciones del estado. Es una función pura: recibe el
 * estado, la acción y el contexto (columnas, filtros y orden inicial) y
 * devuelve el estado nuevo — o el MISMO objeto si no cambió nada, que es
 * como la tabla sabe que no tiene que avisar.
 */
export function reducirEstado(estado, accion, ctx) {
  switch (accion.tipo) {
    case 'filtro': {
      const filters = { ...estado.filters }
      if (vacio(accion.valor)) delete filters[accion.id]
      else filters[accion.id] = accion.valor
      return { ...estado, filters, page: 1 }
    }

    // Un Chip aplica sólo su criterio (uno o dos filtros, si es un rango).
    case 'filtrosParciales': {
      const filters = { ...estado.filters }
      for (const [id, v] of Object.entries(accion.valores ?? {})) {
        if (vacio(v)) delete filters[id]
        else filters[id] = v
      }
      return { ...estado, filters, page: 1 }
    }

    // El Drawer aplica todos los criterios de una vez.
    case 'filtros': {
      const filters = {}
      for (const [id, v] of Object.entries(accion.valores ?? {})) if (!vacio(v)) filters[id] = v
      return { ...estado, filters, page: 1 }
    }

    case 'busqueda':
      if (estado.search === accion.valor) return estado
      return { ...estado, search: accion.valor, page: 1 }

    case 'orden':
      return { ...estado, sort: normalizarOrden(accion.valor), page: 1 }

    // El ciclo del click en un encabezado: asc → desc → sin orden.
    // Ordenar por otra columna arranca de nuevo en asc.
    case 'alternarOrden': {
      const actual = estado.sort
      const siguiente =
        actual?.columnId !== accion.columnId
          ? { columnId: accion.columnId, direction: 'asc' }
          : actual.direction === 'asc'
            ? { columnId: accion.columnId, direction: 'desc' }
            : null
      return { ...estado, sort: normalizarOrden(siguiente), page: 1 }
    }

    case 'pagina':
      if (estado.page === accion.valor) return estado
      return { ...estado, page: accion.valor }

    case 'tamano':
      return { ...estado, pageSize: accion.valor, page: 1 }

    // Mover una columna para que quede ANTES de otra (o al final si
    // `antesDe` es null). Se expresa así y no con un índice porque el
    // encabezado sólo ve las columnas visibles y el panel de columnas
    // las ve todas: «antes de Estado» significa lo mismo en los dos.
    case 'moverColumna': {
      const resto = ordenarIds(ctx.columnas, estado.columnOrder).filter((id) => id !== accion.id)
      const i = accion.antesDe == null ? -1 : resto.indexOf(accion.antesDe)
      resto.splice(i < 0 ? resto.length : i, 0, accion.id)
      const previo = ordenarIds(ctx.columnas, estado.columnOrder)
      if (previo.join() === resto.join()) return estado
      return { ...estado, columnOrder: resto }
    }

    case 'ordenColumnas':
      return { ...estado, columnOrder: [...accion.valor] }

    case 'visibilidad': {
      const oculta = estado.hiddenColumns.includes(accion.id)
      const ocultar = accion.visible === undefined ? !oculta : !accion.visible
      if (ocultar === oculta) return estado
      if (ocultar && motivoParaNoOcultar(accion.id, estado, ctx.defs, ctx.columnas)) return estado

      const hiddenColumns = ocultar
        ? [...estado.hiddenColumns, accion.id]
        : estado.hiddenColumns.filter((id) => id !== accion.id)

      // Ocultar retira de la interfaz los criterios de esa columna, y al
      // volver a mostrarla reaparecen vacíos (guía §12). Sólo se llega
      // acá sin filtro activo, así que no se pierde nada aplicado.
      const filters = { ...estado.filters }
      for (const d of ctx.defs) if (d.columnId === accion.id) delete filters[d.id]

      return { ...estado, hiddenColumns, filters }
    }

    case 'seleccion': {
      const ids = new Set(estado.selectedRowIds)
      for (const id of accion.ids) {
        if (accion.valor) ids.add(id)
        else ids.delete(id)
      }
      return { ...estado, selectedRowIds: [...ids] }
    }

    case 'limpiarSeleccion':
      if (estado.selectedRowIds.length === 0) return estado
      return { ...estado, selectedRowIds: [] }

    case 'expandir': {
      const abierta = estado.expandedRowIds.includes(accion.id)
      return {
        ...estado,
        expandedRowIds: abierta
          ? estado.expandedRowIds.filter((id) => id !== accion.id)
          : [...estado.expandedRowIds, accion.id],
      }
    }

    // Guía §10, flujo 7: «Limpiar filtros» y «Restablecer» hacen lo mismo
    // — se vacían filtros y búsqueda, el orden vuelve al de defecto y la
    // tabla vuelve SIEMPRE a la página 1. Las columnas y la selección son
    // preferencias del usuario y no se tocan.
    case 'restablecer':
      return {
        ...estado,
        filters: {},
        search: '',
        sort: normalizarOrden(ctx.ordenInicial),
        page: 1,
      }

    default:
      return estado
  }
}

/** Avisa con el evento puntual de cada parte del estado que cambió. */
function emitirEventos(antes, despues, accion, ev) {
  if (antes.sort !== despues.sort) ev.onSortChange?.(despues.sort)
  if (antes.filters !== despues.filters) ev.onFiltersChange?.(despues.filters)
  if (antes.search !== despues.search) ev.onSearchChange?.(despues.search)
  if (antes.page !== despues.page) ev.onPageChange?.(despues.page)
  if (antes.pageSize !== despues.pageSize) ev.onPageSizeChange?.(despues.pageSize)
  if (antes.columnOrder !== despues.columnOrder || antes.hiddenColumns !== despues.hiddenColumns) {
    ev.onColumnsChange?.({ columnOrder: despues.columnOrder, hiddenColumns: despues.hiddenColumns })
  }
  if (antes.selectedRowIds !== despues.selectedRowIds) ev.onSelectionChange?.(despues.selectedRowIds)
  if (accion.tipo === 'expandir') {
    ev.onRowExpand?.(accion.id, despues.expandedRowIds.includes(accion.id))
  }
  if (accion.tipo === 'restablecer') ev.onReset?.()
}

/** Las claves que el consumidor controla: las que vienen definidas. */
function definidas(objeto) {
  const salida = {}
  if (!objeto) return salida
  for (const [k, v] of Object.entries(objeto)) if (v !== undefined) salida[k] = v
  return salida
}

/**
 * useTableState — el estado único de la tabla.
 *
 *   const { estado, despachar } = useTableState({
 *     columnas, defs, estadoInicial, estado, onStateChange, eventos,
 *   })
 *
 * `despachar({ tipo, ... })` es la única forma de cambiarlo. Las piezas
 * de la tabla lo reciben y no se conocen entre sí.
 */
export default function useTableState({
  columnas,
  defs = [],
  estadoInicial,
  estado: controlado,
  ordenInicial = null,
  onStateChange,
  eventos = {},
}) {
  const [interno, setInterno] = useState(() => {
    const inicial = definidas(estadoInicial)
    return {
      ...ESTADO_INICIAL,
      ...inicial,
      sort: normalizarOrden(inicial.sort ?? ordenInicial),
      columnOrder: ordenarIds(columnas, inicial.columnOrder),
      hiddenColumns: inicial.hiddenColumns ?? columnas.filter((c) => c.visible === false).map((c) => c.id),
    }
  })

  const actual = { ...interno, ...definidas(controlado) }
  if (controlado?.sort !== undefined) actual.sort = normalizarOrden(controlado.sort)

  // Refs: `despachar` es estable y siempre lee lo último, aunque dos
  // acciones se disparen en el mismo tick (filtrar y volver a página 1).
  const actualRef = useRef(actual)
  actualRef.current = actual
  const ctxRef = useRef(null)
  ctxRef.current = { columnas, defs, ordenInicial }
  const avisosRef = useRef(null)
  avisosRef.current = { onStateChange, eventos }

  const despachar = useCallback((accion) => {
    const antes = actualRef.current
    const despues = reducirEstado(antes, accion, ctxRef.current)
    if (despues === antes) return
    actualRef.current = despues
    setInterno((previo) => ({ ...previo, ...despues }))
    avisosRef.current.onStateChange?.(despues, accion)
    emitirEventos(antes, despues, accion, avisosRef.current.eventos)
  }, [])

  return { estado: actual, despachar }
}
