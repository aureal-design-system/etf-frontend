import { useEffect, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Modal from './Modal'
import { ChevronLeftIcon, ChevronRightIcon, OpenInNewIcon } from './icons'

/**
 * ChipCarrusel — AUREAL 3.0
 * Spec: componentes/chip-especificacion.md §5 (Figma 11328:1440)
 *
 * Scroll horizontal de Chips con flechas, para listas de filtros que no
 * entran en una fila. Los chips de adentro son instancias del Chip base
 * sin ninguna modificación de estilo.
 *
 * §5: el spec no define si las flechas hacen scroll suave o paginan un
 * grupo de chips. Se implementó scroll suave de un ancho de viewport,
 * que es lo menos invasivo, y queda pendiente de decisión de producto.
 *
 * Corrección: se agregó `max-width: 100%` defensivo en chip.css (el
 * track ya scrollea internamente con `overflow-x: auto`, así que no
 * desbordaba la página, pero no tenía ese resguardo explícito). Además,
 * cuando el contenido no entra completo en el ancho visible, aparece un
 * botón "Expandir" que muestra los mismos chips en un Modal, en varias
 * líneas (`flex-wrap`) en vez de una sola fila con scroll.
 */
export default function ChipCarrusel({ children, title = 'Chips', className = '' }) {
  const track = useRef(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = track.current
    if (!el) return
    const check = () => setOverflows(el.scrollWidth > el.clientWidth + 1)
    check()
    const observer = new ResizeObserver(check)
    observer.observe(el)
    return () => observer.disconnect()
  }, [children])

  const scroll = (dir) => {
    const el = track.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }

  return (
    <div className={['chip-carrusel', className].filter(Boolean).join(' ')}>
      <span className="chip-carrusel__arrow--left">
        <ActionIcon size={16} icon={<ChevronLeftIcon />} label="Anterior" onClick={() => scroll(-1)} />
      </span>
      <div className="chip-carrusel__track" ref={track}>
        {children}
      </div>
      <span className="chip-carrusel__arrow--right">
        <ActionIcon size={16} icon={<ChevronRightIcon />} label="Siguiente" onClick={() => scroll(1)} />
      </span>
      {overflows && (
        <ActionIcon
          className="chip-carrusel__expand"
          size={16}
          icon={<OpenInNewIcon />}
          label="Expandir lista de chips"
          onClick={() => setExpanded(true)}
        />
      )}

      {expanded && (
        <Modal size="L" className="modal--compact" title={title} onClose={() => setExpanded(false)}>
          <div className="chip-carrusel__modal-body">{children}</div>
        </Modal>
      )}
    </div>
  )
}
