/**
 * TitulosEnEfectivo — «Títulos a integrar en efectivo · opcional» (cash in
 * lieu) de «Nueva orden» (creación) y «Modificar orden».
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», 07i «Modificar orden · Cash in lieu
 *   con tabla» (2220:26909, vista inicial · 2220:27125, con scroll).
 *
 * CONTENIDO (pieza → componente, en el orden del frame)
 *   Título «Títulos a integrar en efectivo · opcional» → montserrat/16 semibold
 *   «Marcá los títulos sustituibles y cargá la cantidad nominal de cada uno.»
 *     → lato/14 en el gris de las descripciones
 *   «Buscar título» → Searchbar del kit con label («Ticker o especie»)
 *   Tabla → Table del kit, estática y sin paginación, dentro de
 *     ContextoPanel: la modal ya es el contenedor (no se arma un Panel
 *     dentro de otra superficie). Columnas: Checkbox (64) · Título (400) ·
 *     Cantidad nominal (304) — un Input por fila: habilitado con el título
 *     marcado; deshabilitado y con «Hasta N» (el tope) si no.
 *
 * REGLA (RN-06, docs/reglas-de-negocio.md): sólo especies sustituibles del
 * PCF de T0; nominales enteros, > 0 y como máximo los de la orden (nominal
 * por UMC × UMC). El cash estimado lo muestra la modal debajo de la tabla.
 *
 * SUPUESTOS
 *   - Desmarcar un título borra sus nominales.            [no viene del pedido]
 *   - El buscador filtra por ticker o especie; un título marcado que no
 *     coincide sigue contando (sólo se oculta de la vista). [no viene del pedido]
 */
import { useState } from 'react'
import { nominalesDeLaOrden } from '../../../domain/orders/orderRules'
import type { Valuacion } from '../../../domain/pcf/types'
import { fmtEntero } from '../../../shared/format/format'
import { Checkbox, ContextoPanel, Input, Searchbar, Table } from '../../../shared/ui'

type Fila = Valuacion['filas'][number]

const normalizar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')

interface Props {
  /** Especies del PCF de T0: se listan sólo las sustituibles. */
  filas: Valuacion['filas']
  /** Cantidad de UMC de la orden: define el tope de cada título. */
  umc: number
  /** Tickers marcados, en el orden en que se marcaron. */
  titulos: string[]
  /** Lo escrito en cada campo, por ticker. */
  nominales: Record<string, string>
  errores: Record<string, string>
  /** Mostrar también los errores de campos vacíos (después de intentar confirmar). */
  intentado: boolean
  /** Todo deshabilitado (sin PCF vigente u orden bloqueada). */
  deshabilitado?: boolean
  onAlternar: (ticker: string) => void
  onCambiar: (ticker: string, valor: string) => void
}

export default function TitulosEnEfectivo({ filas, umc, titulos, nominales, errores, intentado, deshabilitado = false, onAlternar, onCambiar }: Props) {
  const [busqueda, setBusqueda] = useState('')
  const sustituibles = filas.filter((e) => e.integrableCash)
  const q = normalizar(busqueda.trim())
  const visibles = q ? sustituibles.filter((e) => normalizar(`${e.ticker} ${e.descripcion}`).includes(q)) : sustituibles

  const columnas = [
    {
      id: 'integrar',
      header: <span className="visually-hidden">Integrar en efectivo</span>,
      align: 'center',
      sortable: false,
      cell: (e: Fila) => (
        <Checkbox
          checked={titulos.includes(e.ticker)}
          disabled={deshabilitado}
          onChange={() => onAlternar(e.ticker)}
          aria-label={`Integrar ${e.ticker} en efectivo`}
        />
      ),
    },
    { id: 'titulo', header: 'Título', sortable: false, accessor: (e: Fila) => `${e.ticker} · ${e.descripcion}` },
    {
      id: 'nominal',
      header: 'Cantidad nominal',
      sortable: false,
      cell: (e: Fila) => {
        const marcado = titulos.includes(e.ticker)
        const texto = nominales[e.ticker] ?? ''
        // Un campo vacío no se marca hasta que se intenta confirmar; uno mal escrito, enseguida.
        const error = marcado && errores[e.ticker] && (texto.trim() || intentado) ? errores[e.ticker] : null
        return (
          <Input
            value={marcado ? texto : ''}
            onChange={(v: string) => onCambiar(e.ticker, v)}
            placeholder={umc ? `Hasta ${fmtEntero(nominalesDeLaOrden(e, umc))}` : 'Cargá la cantidad de UMC'}
            state={!marcado || deshabilitado ? 'disabled' : error ? 'error' : 'default'}
            feedback={error ?? undefined}
            showClear={false}
            inputProps={{ name: `nominales-${e.ticker}`, inputMode: 'numeric', 'aria-label': `Cantidad nominal de ${e.ticker} a integrar en efectivo` }}
          />
        )
      },
    },
  ]

  return (
    <section className="etf-titulos" aria-labelledby="etf-titulos-titulo">
      <div className="etf-titulos__encabezado">
        <h4 className="etf-titulos__titulo" id="etf-titulos-titulo">
          Títulos a integrar en efectivo · opcional
        </h4>
        <p className="etf-titulos__ayuda">
          {sustituibles.length
            ? 'Marcá los títulos sustituibles y cargá la cantidad nominal de cada uno.'
            : 'El PCF de T0 no tiene títulos sustituibles: la canasta se entrega completa en especie.'}
        </p>
      </div>

      {sustituibles.length > 0 && (
        <>
          <Searchbar label="Buscar título" showLabel placeholder="Ticker o especie" value={busqueda} onChange={setBusqueda} disabled={deshabilitado} />
          {visibles.length ? (
            <ContextoPanel.Provider value>
              <Table
                className="etf-titulos__tabla"
                interactive={false}
                showPagination={false}
                columns={columnas}
                data={visibles}
                getRowId={(e: Fila) => e.ticker}
                getRowLabel={(e: Fila) => e.ticker}
                pageSize={visibles.length}
              />
            </ContextoPanel.Provider>
          ) : (
            <p className="etf-nota">Ningún título sustituible coincide con «{busqueda.trim()}». Probá con otro ticker o especie.</p>
          )}
        </>
      )}
    </section>
  )
}
