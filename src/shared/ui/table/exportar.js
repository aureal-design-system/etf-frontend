import { isValidElement } from 'react'

/* ===================================================================
   EXPORTAR — la tabla a CSV, tal como se ve

   Exporta lo que el usuario está mirando, no el dato crudo:
     · las filas que quedan después de filtrar, buscar y ORDENAR (todas,
       no sólo la página actual: paginar es una forma de mirar, no de
       elegir qué exportar);
     · las columnas VISIBLES, en el orden en que están (si se ocultó o se
       movió una columna con «Configurar columnas», el archivo lo sigue);
     · el texto de cada celda como se ve en pantalla («$ 59.850.000,00»,
       «Vigente», «14/10/2026»), no el valor interno («VALIDO», 59850000);
     · la fila de totales, si la tabla la muestra.

   Formato: CSV con `;` como separador (el que abre Excel en es-AR sin
   asistente), comillas en todos los campos, saltos de línea CRLF y BOM
   UTF-8 (sin BOM, Excel muestra «DescripciÃ³n»).

   Una columna puede definir `exportValue(fila)` si su celda no tiene
   texto que leer (un ícono, un componente que calcula su texto al
   renderizar). Las columnas de tipo `actions` no se exportan.
   =================================================================== */

/** El texto visible de un nodo de React: strings, números, arrays y los
 *  `children` de los elementos. Un componente que calcula su texto al
 *  renderizar no tiene texto acá (devuelve ''). */
export function textoPlano(nodo) {
  if (nodo == null || typeof nodo === 'boolean') return ''
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo)
  if (Array.isArray(nodo)) return nodo.map(textoPlano).join('')
  if (isValidElement(nodo)) return textoPlano(nodo.props?.children)
  return ''
}

/** Lo que muestra una celda, como texto. */
function valorDeCelda(columna, fila) {
  if (columna.exportValue) return String(columna.exportValue(fila) ?? '')
  const crudo = columna.accessor(fila)
  if (columna.cell) {
    const texto = textoPlano(columna.cell(fila)).replace(/\s+/g, ' ').trim()
    if (texto) return texto
  }
  if (crudo == null) return ''
  if (typeof crudo === 'number') return crudo.toLocaleString('es-AR', { maximumFractionDigits: 10, useGrouping: false })
  return String(crudo)
}

const campo = (texto) => `"${String(texto).replace(/"/g, '""')}"`

/** El CSV (con BOM) de las filas y columnas dadas. */
export function tablaACsv({ columnas, filas, totalRow = null }) {
  const cols = columnas.filter((c) => c.type !== 'actions')
  const lineas = [cols.map((c) => campo(textoPlano(c.header) || c.id)).join(';')]
  filas.forEach((f) => lineas.push(cols.map((c) => campo(valorDeCelda(c, f))).join(';')))
  if (totalRow) lineas.push(cols.map((c) => campo(textoPlano(totalRow[c.id]).replace(/\s+/g, ' ').trim())).join(';'))
  return `﻿${lineas.join('\r\n')}\r\n`
}

/** «Órdenes de todos los ETF» → «ordenes-de-todos-los-etf». */
export function nombreDeArchivo(texto) {
  return (
    String(texto || 'tabla')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'tabla'
  )
}

/** Descarga el CSV en el navegador. */
export function descargarCsv(csv, archivo) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = archivo.endsWith('.csv') ? archivo : `${archivo}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Después del click: algunos navegadores leen la URL en el siguiente tick.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
