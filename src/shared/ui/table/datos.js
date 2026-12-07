/* ===================================================================
   TABLE — capa de datos

   Funciones puras, sin React. Hacen el recorrido que la guía de Tables
   (componentes/tables-aureal-guia.md §23) fija para el modo cliente:

       filtrar → buscar → ordenar → paginar

   en ese orden, y siempre en ese orden: paginar antes de filtrar
   mostraría una página con huecos, y ordenar después de paginar
   ordenaría sólo la página visible.

   Se exportan para que una pantalla que pagina del lado del servidor
   pueda usar las mismas reglas —por ejemplo `filtroActivo` para saber
   si mostrar «Limpiar filtros»— sin montar la tabla.
   =================================================================== */

/** Texto comparable: sin tildes, sin mayúsculas, sin espacios de más.
 *  «Liquidación» y «liquidacion» tienen que encontrarse. */
export function normalizar(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Convierte a número los strings formateados del producto para poder
 * compararlos: "1.500.000" → 1500000, "3,80% TNA" → 3.8. Devuelve null
 * si el string no es un número formateado — ahí la comparación cae a
 * texto.
 *
 * Sólo acepta el formato es-AR (punto de miles, coma decimal) con un
 * sufijo de unidad opcional. Una fecha "26/08" NO entra acá a propósito:
 * se ordenaría como 2608 y el resultado sería casual. Las fechas tienen
 * su propio `aFecha`.
 */
export function aNumero(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor) ? valor : null
  if (typeof valor !== 'string') return null

  const limpio = valor.replace(/\s|\$|%|TNA/g, '')
  if (!/^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/.test(limpio)) return null

  const n = Number(limpio.replace(/\./g, '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}

/**
 * "18/08/26" o "18/08/2026" → 20260818, un entero que se compara bien.
 * Devuelve null si no es una fecha COMPLETA y REAL: "31/02/2026" no
 * existe, y "18/08/2" está a medio escribir — en los dos casos el filtro
 * no se aplica todavía.
 *
 * El año de dos dígitos se lee como 20xx: es como lo muestran las tablas
 * del producto ("18/08/26"), y no hay datos del siglo pasado.
 */
/** 'H:MM', 'HH:MM' o 'HH:MM:SS' → 'HH:MM:SS' (comparable como texto), o null. */
export function aHora(valor) {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(valor ?? '').trim())
  if (!m) return null
  const [h, mi, s] = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)]
  if (h > 23 || mi > 59 || s > 59) return null
  return [h, mi, s].map((n) => String(n).padStart(2, '0')).join(':')
}

export function aFecha(valor) {
  if (valor instanceof Date) {
    if (Number.isNaN(valor.getTime())) return null
    return valor.getFullYear() * 10000 + (valor.getMonth() + 1) * 100 + valor.getDate()
  }
  if (typeof valor !== 'string') return null

  const m = valor.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/)
  if (!m) return null

  const dia = Number(m[1])
  const mes = Number(m[2])
  const anio = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])

  const fecha = new Date(anio, mes - 1, dia)
  const real =
    fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia
  return real ? anio * 10000 + mes * 100 + dia : null
}

/** Un `min` / `max` (texto DD/MM/AAAA o Date) como se lee en un mensaje. */
function fechaLegible(valor) {
  if (!(valor instanceof Date)) return String(valor)
  return [valor.getDate(), valor.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('/') + `/${valor.getFullYear()}`
}

/** Aplica la máscara DD/MM/AAAA mientras se escribe: sólo dígitos, y
 *  las barras las pone el campo. */
export function mascaraFecha(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '').slice(0, 8)
  return [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4, 8)].filter(Boolean).join('/')
}

/* ===================================================================
   COLUMNAS
   =================================================================== */

const ALINEACION = { left: 'start', start: 'start', center: 'center', right: 'end', end: 'end' }

/**
 * Lleva cualquier definición de columna a una forma única.
 *
 * La tabla acepta las dos convenciones que conviven en el producto: la
 * del kit (`key`, `render`, `align: 'left' | 'right'`) y la de la guía de
 * Tables (`id`, `accessor`, `cell`, `align: 'start' | 'end'`). Las
 * pantallas que ya existen no se tocan y las nuevas pueden usar la
 * segunda.
 *
 * El tipo decide los defaults: un `number` se alinea a la derecha con
 * cifras tabulares, un `date` ordena por fecha y no alfabéticamente, y
 * `actions` no ordena ni se oculta.
 */
export function normalizarColumna(c) {
  const id = c.id ?? c.key
  const tipo = c.type ?? (c.numeric ? 'number' : 'text')
  const campo = c.accessor ?? c.key ?? id
  const accessor = typeof campo === 'function' ? campo : (fila) => fila?.[campo]

  return {
    ...c,
    id,
    key: id,
    header: c.header ?? c.label ?? id,
    type: tipo,
    accessor,
    align: ALINEACION[c.align] ?? (tipo === 'number' ? 'end' : 'start'),
    numeric: c.numeric ?? tipo === 'number',
    sortable: c.sortable !== false && tipo !== 'actions',
    hideable: c.hideable !== false && tipo !== 'actions',
    reorderable: c.reorderable !== false && tipo !== 'actions',
    cell: c.cell ?? c.render,
  }
}

/** Valor por el que ordena una columna: `sortValue` gana; si no, las
 *  fechas se pasan a número y el resto se compara tal cual. */
function valorDeOrden(columna, fila) {
  if (columna.sortValue) return columna.sortValue(fila)
  const valor = columna.accessor(fila)
  if (columna.type === 'date') return aFecha(valor) ?? valor
  return valor
}

/**
 * Comparador de dos filas para una columna. Números primero (con
 * `aNumero`), texto después con `localeCompare('es-AR')` para que las
 * tildes y la ñ queden donde corresponde.
 *
 * Los vacíos (null, undefined, '' y el guion de "sin valor") van siempre
 * al final, ordene como ordene la columna: una celda sin dato no es "el
 * más chico". Por eso la dirección entra COMO ARGUMENTO y no se resuelve
 * dando vuelta los operandos — invertir a y b invertiría también la
 * regla de los vacíos, y en descendente las filas sin dato subirían al
 * tope.
 */
export function comparar(columna, a, b, dir) {
  const col = columna.accessor ? columna : normalizarColumna(columna)
  const va = valorDeOrden(col, a)
  const vb = valorDeOrden(col, b)

  const vacio = (v) => v === null || v === undefined || v === '' || v === '—'
  if (vacio(va) && vacio(vb)) return 0
  if (vacio(va)) return 1
  if (vacio(vb)) return -1

  const signo = dir === 'desc' ? -1 : 1

  const na = aNumero(va)
  const nb = aNumero(vb)
  if (na !== null && nb !== null) return (na - nb) * signo

  return String(va).localeCompare(String(vb), 'es-AR', { numeric: true, sensitivity: 'base' }) * signo
}

/* ===================================================================
   FILTROS

   Un filtro se define con { id, columnId, label, type, options,
   placeholder, operator, match }. `columnId` es la columna a la que
   PERTENECE: de ahí sale la regla columna ↔ filtro (guía §12).
   =================================================================== */

/** ¿El filtro tiene un valor que recorta algo? Un campo vacío o una
 *  fecha a medio escribir no cuentan: no filtran, no muestran «Limpiar
 *  filtros» y no bloquean la columna. */
export function filtroActivo(def, valor) {
  if (valor === undefined || valor === null) return false
  switch (def.type) {
    case 'multiselect':
      return Array.isArray(valor) && valor.length > 0
    case 'date':
      return aFecha(valor) !== null
    // Un número a medio escribir o inválido («abc», «1.2.3») no filtra:
    // antes contaba como activo y dejaba la tabla vacía.
    case 'number':
      return aNumero(valor) !== null
    case 'dateRange':
      return aFecha(valor?.from) !== null || aFecha(valor?.to) !== null
    case 'time':
      return aHora(valor) !== null
    default:
      return String(valor).trim() !== ''
  }
}

/** Cuántos filtros están recortando datos ahora. */
export function contarFiltrosActivos(defs, valores = {}) {
  return defs.filter((d) => filtroActivo(d, valores[d.id])).length
}

/**
 * Errores de validación de los filtros, por id. Un filtro con error no
 * se aplica: es preferible seguir mostrando los datos a vaciar la tabla
 * por un rango imposible.
 *
 *   · Fecha completa pero inexistente: «31/02/2026».
 *   · Rango invertido: «desde» posterior a «hasta» (guía §11.2). Vale
 *     para un `dateRange` y para el par de filtros `date` con
 *     `operator: 'from' | 'to'` sobre la misma columna.
 *   · Rango numérico invertido: el par `number` «desde» / «hasta» con
 *     «hasta» menor que «desde».
 *   · Número con letras: «abc», «12x». Antes no daba error: el filtro
 *     quedaba inactivo en silencio y el usuario creía estar filtrando.
 *     Un número a medio escribir («1.», «1.50» camino de «1.500») no es
 *     error: no filtra todavía, como una fecha incompleta.
 *   · `dateRange` con una punta completa pero inexistente («99/99/9999»)
 *     o fuera de `min` / `max`. Antes sólo se validaba el rango
 *     invertido, y con una punta inválida la otra se aplicaba sola: el
 *     Drawer aceptaba «99/99/9999 - 01/01/2020» y lo mostraba como chip.
 */
export function erroresDeFiltros(defs, valores = {}) {
  const errores = {}

  for (const d of defs) {
    if (d.type !== 'date') continue
    const v = valores[d.id]
    if (typeof v === 'string' && v.length === 10 && aFecha(v) === null) {
      errores[d.id] = 'No es una fecha válida.'
    } else if (typeof v === 'string' && v.length === 10) {
      // `min` / `max` del filtro (DD/MM/AAAA): una fecha escrita a mano
      // fuera del rango no se aplica, como en el calendario.
      if (d.min && aFecha(v) < aFecha(d.min)) errores[d.id] = `Elegí una fecha desde el ${d.min}.`
      else if (d.max && aFecha(v) > aFecha(d.max)) errores[d.id] = `Elegí una fecha hasta el ${d.max}.`
    }
  }

  for (const hasta of defs.filter((d) => d.type === 'date' && d.operator === 'to')) {
    const desde = defs.find(
      (d) => d.type === 'date' && d.operator === 'from' && d.columnId === hasta.columnId,
    )
    if (!desde || errores[hasta.id]) continue
    const a = aFecha(valores[desde.id])
    const b = aFecha(valores[hasta.id])
    if (a !== null && b !== null && b < a) {
      errores[hasta.id] = `Tiene que ser igual o posterior a «${desde.label}».`
    }
  }

  for (const d of defs) {
    if (d.type !== 'time') continue
    const v = valores[d.id]
    if (typeof v === 'string' && v.length === 8 && aHora(v) === null) errores[d.id] = 'No es una hora válida.'
  }

  for (const hasta of defs.filter((d) => d.type === 'time' && d.operator === 'to')) {
    const desde = defs.find((d) => d.type === 'time' && d.operator === 'from' && d.columnId === hasta.columnId)
    if (!desde || errores[hasta.id]) continue
    const a = aHora(valores[desde.id])
    const b = aHora(valores[hasta.id])
    if (a !== null && b !== null && b < a) {
      errores[hasta.id] = `Tiene que ser igual o posterior a «${desde.label}».`
    }
  }

  for (const hasta of defs.filter((d) => d.type === 'number' && d.operator === 'to')) {
    const desde = defs.find(
      (d) => d.type === 'number' && d.operator === 'from' && d.columnId === hasta.columnId,
    )
    if (!desde) continue
    const a = aNumero(valores[desde.id])
    const b = aNumero(valores[hasta.id])
    if (a !== null && b !== null && b < a) {
      errores[hasta.id] = `Tiene que ser igual o mayor que «${desde.label}».`
    }
  }

  for (const d of defs) {
    if (d.type !== 'number') continue
    const v = valores[d.id]
    if (typeof v !== 'string') continue
    // Lo que `aNumero` acepta además de cifras: separadores, signo y unidad.
    const limpio = v.replace(/\s|\$|%|TNA/gi, '')
    if (limpio && !/^-?[\d.,]*$/.test(limpio)) {
      errores[d.id] = 'Ingresá sólo números, sin letras (por ejemplo, 1.500 o 2,5).'
    }
  }

  for (const d of defs.filter((x) => x.type === 'dateRange')) {
    const v = valores[d.id]
    const completa = (t) => typeof t === 'string' && t.length === 10
    const a = aFecha(v?.from)
    const b = aFecha(v?.to)
    if (completa(v?.from) && a === null) {
      errores[d.id] = `La fecha «desde» (${v.from}) no existe. Revisá el día y el mes (DD/MM/AAAA).`
    } else if (completa(v?.to) && b === null) {
      errores[d.id] = `La fecha «hasta» (${v.to}) no existe. Revisá el día y el mes (DD/MM/AAAA).`
    } else if (a !== null && b !== null && b < a) {
      errores[d.id] = 'La fecha «hasta» tiene que ser igual o posterior a la fecha «desde».'
    } else if (d.min && aFecha(d.min) !== null && ((a !== null && a < aFecha(d.min)) || (b !== null && b < aFecha(d.min)))) {
      errores[d.id] = `Elegí fechas desde el ${fechaLegible(d.min)}.`
    } else if (d.max && aFecha(d.max) !== null && ((a !== null && a > aFecha(d.max)) || (b !== null && b > aFecha(d.max)))) {
      errores[d.id] = `Elegí fechas hasta el ${fechaLegible(d.max)}.`
    }
  }

  return errores
}

/** Los valores de filtro sin los que tienen error: lo que de verdad
 *  recorta la tabla. Para contar «N filtros aplicados» y el badge del
 *  Drawer sin sumar un filtro que no se está aplicando. */
export function filtrosVigentes(valores = {}, errores = {}) {
  return Object.fromEntries(Object.entries(valores).filter(([id]) => !errores[id]))
}

/** ¿La fila pasa este filtro? `columna` es la columna normalizada a la
 *  que pertenece el filtro, para leer el dato con su `accessor`. */
export function cumpleFiltro(def, valor, fila, columna) {
  if (!filtroActivo(def, valor)) return true
  if (def.match) return def.match(fila, valor)

  const dato = columna ? columna.accessor(fila) : fila?.[def.columnId]

  switch (def.type) {
    case 'select': {
      // Si el valor es una de las opciones, igualdad exacta. Si se está
      // escribiendo en el campo, «contiene»: escribir «FCI» no tiene que
      // dejar la tabla en cero mientras se termina de tipear.
      const esOpcion = (def.options ?? []).some(
        (o) => normalizar(typeof o === 'string' ? o : o.value ?? o.label) === normalizar(valor),
      )
      return esOpcion ? normalizar(dato) === normalizar(valor) : normalizar(dato).includes(normalizar(valor))
    }
    case 'multiselect':
      return valor.some((v) => normalizar(v) === normalizar(dato))
    case 'number': {
      const a = aNumero(dato)
      const b = aNumero(valor)
      if (a === null || b === null) return false
      if (def.operator === 'from') return a >= b
      if (def.operator === 'to') return a <= b
      return a === b
    }
    case 'date': {
      const a = aFecha(dato)
      const b = aFecha(valor)
      if (a === null) return false
      if (def.operator === 'from') return a >= b
      if (def.operator === 'to') return a <= b
      return a === b
    }
    case 'time': {
      // HH:MM:SS como texto: el orden alfabético es el cronológico.
      const a = aHora(dato)
      const b = aHora(valor)
      if (a === null) return false
      if (def.operator === 'from') return a >= b
      if (def.operator === 'to') return a <= b
      return a === b
    }
    case 'dateRange': {
      const a = aFecha(dato)
      if (a === null) return false
      const desde = aFecha(valor.from)
      const hasta = aFecha(valor.to)
      return (desde === null || a >= desde) && (hasta === null || a <= hasta)
    }
    default:
      return normalizar(dato).includes(normalizar(valor))
  }
}

/**
 * Búsqueda transversal: la fila pasa si ALGUNA columna visible contiene
 * el texto. Sólo las visibles: si coincidiera una columna oculta, la
 * fila aparecería sin que se viera por qué.
 */
export function cumpleBusqueda(fila, columnas, texto) {
  const t = normalizar(texto)
  if (!t) return true
  return columnas.some((c) => normalizar(c.accessor(fila)).includes(t))
}

/**
 * El recorrido completo del modo cliente, menos la paginación — que la
 * hace la tabla porque necesita el total filtrado para el pie y el
 * Result Summary.
 */
export function procesarFilas({ filas, columnas, columnasVisibles, defs, estado, errores = {} }) {
  let resultado = filas

  const porId = new Map(columnas.map((c) => [c.id, c]))
  const activos = defs.filter((d) => !errores[d.id] && filtroActivo(d, estado.filters?.[d.id]))
  if (activos.length > 0) {
    resultado = resultado.filter((f) =>
      activos.every((d) => cumpleFiltro(d, estado.filters[d.id], f, porId.get(d.columnId))),
    )
  }

  if (estado.search) {
    resultado = resultado.filter((f) => cumpleBusqueda(f, columnasVisibles, estado.search))
  }

  if (estado.sort) {
    const columna = porId.get(estado.sort.columnId)
    if (columna) {
      // Copia antes de ordenar: `sort` muta, y las filas son del consumidor.
      resultado = [...resultado].sort((a, b) => comparar(columna, a, b, estado.sort.direction))
    }
  }

  return resultado
}
