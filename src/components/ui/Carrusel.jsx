import { useState } from 'react'
import ActionIcon from './ActionIcon'
import Modal from './Modal'
import { ChevronLeftIcon, ChevronRightIcon, DashIcon, OpenInNewIcon } from './icons'

/**
 * Carrusel — AUREAL 3.0
 * Spec: componentes/carrusel-especificacion.md (Figma 13492:3095)
 *
 * Track horizontal de Cards que avanza por páginas. El spec documenta 15
 * cards, 5 visibles y 3 indicadores de paginación (15 ÷ 5 = 3 páginas),
 * con paso de 201px (185px de card + 16px de gap).
 *
 * Decisiones que el archivo fuente deja abiertas:
 * - §6.4: `perPage` es una prop, no 5 fijo. El spec avisa que 5 está
 *   acoplado al ancho documentado (~1029px) y hay que recalcularlo si el
 *   contenedor real es distinto.
 * - §5: el auto-scroll de 2s del kit es un preview de Figma, no la
 *   especificación funcional. No se activa por defecto; con
 *   `autoScroll` se usa la animación declarada en carrusel.css, que
 *   respeta prefers-reduced-motion.
 * - §6.2: la navegación manual salta de a una página completa.
 *
 * Corrección post-lanzamiento: el viewport usaba `overflow: clip`, un
 * valor sin soporte universal (falta en navegadores anteriores a 2023) —
 * si el motor no lo reconoce, cae a `visible` y el track completo (hasta
 * ~3000px para 15 cards) se desborda de la pantalla en vez de recortarse.
 * Reemplazado por `overflow: hidden`, con el mismo efecto visual pero
 * soporte universal. Además, cuando el track tiene más de una página
 * (no entra completo en el ancho disponible), aparece un botón
 * "Expandir" que abre el mismo contenido en un Modal más ancho — para no
 * depender de que el contenedor real sea tan grande como el documentado.
 */
export default function Carrusel({
  items = [],
  perPage = 5,
  autoScroll = false,
  title = 'Carrusel',
  expandable = true,
  className = '',
}) {
  const [page, setPage] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const pages = Math.max(1, Math.ceil(items.length / perPage))
  const needsMoreSpace = expandable && pages > 1

  return (
    <div className={['carrusel', className].filter(Boolean).join(' ')}>
      {needsMoreSpace && (
        <ActionIcon
          className="carrusel__expand"
          icon={<OpenInNewIcon />}
          label="Expandir carrusel"
          size={20}
          onClick={() => setExpanded(true)}
        />
      )}
      <div className="carrusel__row">
        <button
          type="button"
          className="carrusel__arrow"
          aria-label="Anterior"
          disabled={page === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
        >
          <ChevronLeftIcon />
        </button>

        <div className="carrusel__viewport">
          <div
            className={`carrusel__track${autoScroll ? ' carrusel__track--autoscroll' : ''}`}
            style={
              autoScroll
                ? undefined
                : { translate: `calc(var(--carrusel-step) * ${-page * perPage}) 0` }
            }
          >
            {items.map((item, i) => (
              <div className="carrusel__item" key={i}>
                {item}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="carrusel__arrow"
          aria-label="Siguiente"
          disabled={page >= pages - 1}
          onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
        >
          <ChevronRightIcon />
        </button>
      </div>

      {/* §6.3: los indicadores son clickeables y describen la página. */}
      <div className="carrusel__pagination">
        {Array.from({ length: pages }, (_, i) => (
          <button
            type="button"
            key={i}
            className="carrusel__dot"
            aria-current={i === page}
            aria-label={`Página ${i + 1} de ${pages}`}
            onClick={() => setPage(i)}
          >
            <DashIcon />
          </button>
        ))}
      </div>

      {expanded && (
        <Modal size="XL" className="modal--compact" title={title} onClose={() => setExpanded(false)}>
          <div className="carrusel__modal-body">
            <Carrusel
              items={items}
              perPage={Math.min(items.length, perPage + 2)}
              autoScroll={autoScroll}
              expandable={false}
            />
          </div>
        </Modal>
      )}
    </div>
  )
}
