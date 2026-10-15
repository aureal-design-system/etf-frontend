import { useEffect, useId, useRef, useState } from 'react'

import ActionIcon from '../ActionIcon'
import Checkbox from '../Checkbox'
import Popover from '../Popover'
import TooltipTrigger from '../TooltipTrigger'
import { DragIndicatorIcon, PlusIcon, SearchIcon } from '../icons'
import { normalizar } from './datos'

const MOTIVO = {
  filtro: 'Quitá el filtro para ocultar esta columna.',
  ultima: 'Tiene que quedar al menos una columna visible.',
  fija: 'Esta columna no se puede ocultar.',
}

/**
 * ColumnSettings — `TableTH type=add`: el control del extremo derecho
 * del encabezado que abre la configuración de columnas (guía §5.8).
 *
 * Adentro del desplegable:
 *
 *   1. Un buscador de columnas.
 *   2. La lista, con un checkbox por columna para mostrarla u ocultarla.
 *   3. Un asa por columna para reordenarla arrastrando.
 *
 * Reordenar acá y arrastrar el encabezado modifican el MISMO orden: los
 * dos escriben `columnOrder` en el estado de la tabla.
 *
 * ── LA REGLA COLUMNA ↔ FILTRO ───────────────────────────────────────
 *
 * Una columna con un filtro activo no se puede ocultar (guía §12). En la
 * lista aparece con el checkbox inhabilitado y la explicación en un
 * tooltip. Se usa `aria-disabled` y no `disabled`: un control
 * deshabilitado no recibe foco, y quien navega con teclado nunca
 * llegaría a leer por qué no puede ocultarla. La explicación también va
 * por `aria-describedby`, no sólo en el tooltip.
 *
 * ── REORDENAR CON TECLADO ───────────────────────────────────────────
 *
 * El asa es un botón. Espacio (o Enter) toma la columna, las flechas la
 * mueven, Espacio la suelta y Escape cancela y la devuelve a su lugar.
 * Cada paso se anuncia por la región en vivo de la tabla.
 */
export default function ColumnSettings({
  columnas,
  ocultas,
  motivoParaNoOcultar,
  onVisibilidad,
  onMover,
  anunciar,
  label = 'Configurar columnas',
}) {
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const anclaRef = useRef(null)
  const idPanel = useId()
  const idInstrucciones = useId()

  // — Teclado: la columna tomada y desde dónde salió (para Escape). —
  const [tomada, setTomada] = useState(null)
  const origenRef = useRef(null)

  // — Puntero: la columna que se arrastra y dónde caería. —
  const [arrastre, setArrastre] = useState(null)
  const listaRef = useRef(null)

  useEffect(() => {
    if (!abierto) {
      setBusqueda('')
      setTomada(null)
      setArrastre(null)
    }
  }, [abierto])

  const visibles = columnas.filter((c) => normalizar(c.header).includes(normalizar(busqueda)))
  const posicion = (id) => columnas.findIndex((c) => c.id === id)
  const nombre = (id) => columnas.find((c) => c.id === id)?.header ?? id

  /** Mover `id` un lugar arriba (-1) o abajo (+1) en el orden completo. */
  const correr = (id, delta) => {
    const i = posicion(id)
    const destino = i + delta
    if (destino < 0 || destino >= columnas.length) return
    // «Antes de» la columna que queda debajo del destino.
    const sinElla = columnas.filter((c) => c.id !== id)
    const antesDe = sinElla[destino]?.id ?? null
    onMover(id, antesDe)
    reenfocar(id)
    anunciar?.(`${nombre(id)}: posición ${destino + 1} de ${columnas.length}.`)
  }

  /* Al reordenar, React puede mover en el DOM justo el nodo que tiene el
     foco —depende de qué elemento quede «fuera de orden»— y un nodo que
     se mueve pierde el foco. Se repone en el asa de la columna movida
     después del render. */
  const reenfocar = (id) => {
    requestAnimationFrame(() => {
      listaRef.current?.querySelector(`[data-columna="${CSS.escape(id)}"] .table__asa`)?.focus()
    })
  }

  const alTeclearAsa = (e, id) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      if (tomada === id) {
        setTomada(null)
        anunciar?.(`${nombre(id)} soltada en la posición ${posicion(id) + 1} de ${columnas.length}.`)
      } else {
        setTomada(id)
        origenRef.current = { id, antesDe: columnas[posicion(id) + 1]?.id ?? null, indice: posicion(id) }
        anunciar?.(
          `${nombre(id)} tomada, posición ${posicion(id) + 1} de ${columnas.length}. ` +
            'Usá las flechas para moverla, Espacio para soltarla y Escape para cancelar.',
        )
      }
      return
    }
    if (tomada !== id) return
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      correr(id, e.key === 'ArrowUp' ? -1 : 1)
    }
    if (e.key === 'Escape') {
      // Que el Escape cancele el movimiento y NO cierre el panel.
      e.preventDefault()
      e.stopPropagation()
      const origen = origenRef.current
      if (origen) onMover(origen.id, origen.antesDe)
      reenfocar(id)
      setTomada(null)
      anunciar?.(`Movimiento cancelado. ${nombre(id)} volvió a la posición ${origen.indice + 1}.`)
    }
  }

  // — Arrastre con puntero sobre el asa —
  const alApretarAsa = (e, id) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setArrastre({ id, antesDe: undefined, y: e.clientY })
  }

  const destinoEn = (y) => {
    const filas = Array.from(listaRef.current?.querySelectorAll('[data-columna]') ?? [])
    for (const fila of filas) {
      const r = fila.getBoundingClientRect()
      if (y < r.top + r.height / 2) return fila.getAttribute('data-columna')
    }
    return null
  }

  const alMoverAsa = (e) => {
    if (!arrastre) return
    setArrastre((a) => ({ ...a, antesDe: destinoEn(e.clientY), y: e.clientY }))
  }

  const alSoltarAsa = () => {
    if (!arrastre) return
    const { id, antesDe } = arrastre
    setArrastre(null)
    if (antesDe === undefined || antesDe === id) return
    onMover(id, antesDe)
    const sinElla = columnas.filter((c) => c.id !== id)
    const destino = antesDe === null ? sinElla.length : sinElla.findIndex((c) => c.id === antesDe)
    anunciar?.(`${nombre(id)} movida a la posición ${destino + 1} de ${columnas.length}.`)
  }

  return (
    <>
      <span ref={anclaRef} className="table__add-ancla">
        <TooltipTrigger label={label}>
          <ActionIcon
            type="accent"
            size={20}
            icon={<PlusIcon />}
            label={label}
            aria-haspopup="dialog"
            aria-expanded={abierto}
            aria-controls={abierto ? idPanel : undefined}
            onClick={() => setAbierto((a) => !a)}
          />
        </TooltipTrigger>
      </span>

      <Popover
        id={idPanel}
        anchorRef={anclaRef}
        open={abierto}
        onClose={() => setAbierto(false)}
        align="end"
        label="Columnas visibles y su orden"
        className="table__columnas"
      >
        <p className="popover__titulo">Columnas</p>

        <div className="listbox__search">
          <input
            className="listbox__search-input"
            type="search"
            placeholder="Buscar columna"
            aria-label="Buscar columna"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          <span className="listbox__search-icon" aria-hidden="true">
            <SearchIcon />
          </span>
        </div>

        <p className="visually-hidden" id={idInstrucciones}>
          Para reordenar: Espacio toma la columna, las flechas la mueven, Espacio la suelta y Escape
          cancela.
        </p>

        <ul className="popover__lista scrollbar table__columnas-lista" ref={listaRef}>
          {visibles.length === 0 && <li className="table__columnas-vacio">Ninguna columna coincide.</li>}

          {visibles.map((c) => {
            const oculta = ocultas.includes(c.id)
            const motivo = oculta ? null : motivoParaNoOcultar(c.id)
            const idMotivo = `${idPanel}-${c.id}-motivo`
            const caeAntes = arrastre && arrastre.antesDe === c.id && arrastre.id !== c.id

            const control = (
              <Checkbox
                label={c.header}
                checked={!oculta}
                aria-disabled={motivo ? true : undefined}
                aria-describedby={motivo ? idMotivo : undefined}
                onChange={() => {
                  if (motivo) return
                  onVisibilidad(c.id, oculta)
                  anunciar?.(`Columna ${c.header} ${oculta ? 'visible' : 'oculta'}.`)
                }}
              />
            )

            return (
              <li
                key={c.id}
                data-columna={c.id}
                className={[
                  'listbox__option',
                  'listbox__option--control',
                  'table__columna',
                  motivo && 'table__columna--bloqueada',
                  tomada === c.id && 'table__columna--tomada',
                  arrastre?.id === c.id && 'table__columna--arrastrada',
                  caeAntes && 'table__columna--cae-antes',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {c.reorderable && !busqueda ? (
                  <button
                    type="button"
                    className="table__asa"
                    aria-label={`Mover ${c.header}`}
                    aria-describedby={idInstrucciones}
                    aria-pressed={tomada === c.id}
                    onKeyDown={(e) => alTeclearAsa(e, c.id)}
                    onBlur={(e) => tomada === c.id && e.relatedTarget && setTomada(null)}
                    onPointerDown={(e) => alApretarAsa(e, c.id)}
                    onPointerMove={alMoverAsa}
                    onPointerUp={alSoltarAsa}
                    onPointerCancel={() => setArrastre(null)}
                  >
                    <DragIndicatorIcon />
                  </button>
                ) : (
                  <span className="table__asa table__asa--inactiva" aria-hidden="true" />
                )}

                {motivo ? (
                  <TooltipTrigger label={MOTIVO[motivo]} direction="Start">
                    {control}
                  </TooltipTrigger>
                ) : (
                  control
                )}
                {motivo && (
                  <span className="visually-hidden" id={idMotivo}>
                    {MOTIVO[motivo]}
                  </span>
                )}
              </li>
            )
          })}
          {arrastre && arrastre.antesDe === null && <li className="table__columnas-fin" aria-hidden="true" />}
        </ul>
        {busqueda && (
          <p className="table__columnas-nota">Para reordenar, borrá la búsqueda: se mueve sobre la lista completa.</p>
        )}
      </Popover>
    </>
  )
}
