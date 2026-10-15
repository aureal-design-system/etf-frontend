import { useId, useState } from 'react'
import Divider from './Divider'
import Skeleton from './Skeleton'
import { ChevronDownIcon } from './icons'

/**
 * Accordion — AUREAL 3.0
 * Spec: componentes/accordion-especificacion.md (Figma 15722:2097)
 *
 * Bloques expandibles. Reutiliza Tag (opcional, vía la prop `tag`) y
 * Divider sin redefinir sus estilos (§8.1).
 *
 * Spec §4.3 y §8.4: el AccordionItem completo es el disparador, no solo
 * el encabezado — el área de click abarca toda la fila.
 *
 * Spec §7.3: el archivo fuente no define animación de apertura (en Figma
 * es instantáneo). La rotación del chevron sí se anima, el alto no: una
 * transición de altura sobre contenido variable requiere medirlo, y el
 * spec deja esa decisión a la implementación.
 *
 * Instrucción: se puede tener una, varias o todas las opciones abiertas
 * a la vez, sin límite — el estado de apertura es un Set de índices, no
 * un índice único ni un booleano, así que abrir un item nunca cierra los
 * demás. `defaultOpen` acepta cualquier cantidad de índices.
 *
 * Tema: el componente tiene variante clara y oscura reales, así que sigue
 * el `data-theme` del ancestro más cercano — no trae un selector propio.
 * Para una isla con tema distinto al de la página, basta marcarlo en el
 * contenedor (`<div data-theme="dark"><Accordion …/></div>`), o usar
 * `className="accordion--light"` / `"accordion--dark"` para fijarlo.
 */
/** El componente de Figma admite de 1 a 20 ítems (`Item count`). */
const MAXIMO_ITEMS = 20

export default function Accordion({
  tag = null,
  items = [],
  defaultOpen = [],
  /** Varias secciones abiertas a la vez (default, como pide la
   *  instrucción del archivo fuente) o una sola: abrir una cierra la
   *  otra. El documento no lo restringe — inconsistencia 8 del checklist. */
  multiple = true,
  /* Estado de carga: dibuja `loadingItems` filas con la misma geometría
     —título, chevron y línea— para que el bloque no cambie de alto ni de
     ancho cuando lleguen los datos. */
  loading = false,
  loadingItems = 3,
  className = '',
  ...rest
}) {
  const [open, setOpen] = useState(() => new Set(multiple ? defaultOpen : defaultOpen.slice(0, 1)))
  const idBase = useId()

  if (import.meta.env.DEV && items.length > MAXIMO_ITEMS) {
    console.warn(`[AUREAL/Accordion] ${items.length} ítems: el componente admite de 1 a ${MAXIMO_ITEMS} (Item count).`)
  }

  const toggle = (index) =>
    setOpen((prev) => {
      if (prev.has(index)) {
        const next = new Set(prev)
        next.delete(index)
        return next
      }
      return multiple ? new Set(prev).add(index) : new Set([index])
    })

  return (
    <div className={['accordion', className].filter(Boolean).join(' ')} {...rest}>
      {/* §3: el Tag es opcional y acepta cualquier configuración válida —
          "teal / Activo" es solo el ejemplo del kit.

          Cargando se dibuja el esqueleto del Tag, pero SÓLO si quien usa
          el componente pasó uno: si no, se reservaría un espacio que
          después nunca se llena y el bloque mediría 40px de más. */}
      {tag && (loading ? <Skeleton variant="block" width="5.5rem" height="1.5rem" /> : tag)}
      <div className="accordion__list" aria-busy={loading || undefined}>
        {loading &&
          Array.from({ length: loadingItems }, (_, i) => (
            <div className="accordion__item" key={`cargando-${i}`}>
              <span className="accordion__heading">
                {/* Anchos distintos por fila: una pila de barras todas
                    iguales se lee como una tabla, no como títulos. */}
                <span className="accordion__title">
                  <Skeleton width={['72%', '54%', '63%', '45%'][i % 4]} />
                </span>
                <span className="accordion__chevron" aria-hidden="true">
                  <Skeleton variant="circle" width="1.5rem" />
                </span>
              </span>
              {/* El wrapper colapsado va igual que en el item real: sin él
                  el `gap` del flex cuenta un hijo menos y cada fila queda
                  4px más baja que la de verdad. */}
              <span className="accordion__panel-wrap" aria-hidden="true">
                <span className="accordion__panel" />
              </span>
              <Divider />
            </div>
          ))}
        {!loading &&
          items.slice(0, MAXIMO_ITEMS).map((item, index) => {
          const isOpen = open.has(index)
          const idCabecera = `${idBase}-cabecera-${index}`
          const idPanel = `${idBase}-panel-${index}`
          return (
            /* La CABECERA es el disparador, no el ítem entero. Antes el
               ítem completo era un `<button>`: el contenido no podía
               llevar otros componentes interactivos (botones adentro de
               un botón es HTML inválido) y un click en el texto abierto
               cerraba la sección. Se ve igual: el ítem sigue siendo la
               misma columna, con la cabecera arriba. */
            <div
              className={['accordion__item', isOpen && 'accordion__item--abierto'].filter(Boolean).join(' ')}
              key={item.title}
            >
              <button
                type="button"
                className="accordion__heading"
                id={idCabecera}
                aria-expanded={isOpen}
                aria-controls={idPanel}
                onClick={() => toggle(index)}
              >
                <span className="accordion__title">{item.title}</span>
                <span className="accordion__chevron" aria-hidden="true">
                  <ChevronDownIcon />
                </span>
              </button>
              {/* El panel se monta siempre y lo que colapsa es el wrapper:
                  animar a alto automático con `grid-template-rows` exige
                  que el contenido esté en el DOM. Cerrado va `inert`: ni
                  el lector de pantalla ni el Tab entran a un contenido
                  que no se ve. */}
              <div
                className="accordion__panel-wrap"
                id={idPanel}
                role="region"
                aria-labelledby={idCabecera}
                /* `inert` va por la propiedad del DOM, no como atributo de
                   JSX: React 18 no lo conoce como booleano (pedía la cadena
                   vacía) y React 19 sí, e ignora la cadena vacía. Así anda
                   igual en los dos — mismo recurso que TableRow. */
                ref={(el) => {
                  if (el) el.inert = !isOpen
                }}
              >
                <div className="accordion__panel">
                  {item.description && (
                    <span className="accordion__description">{item.description}</span>
                  )}
                  {/* Contenido libre: texto, imágenes u otros componentes. */}
                  {item.content}
                </div>
              </div>
              <Divider />
            </div>
          )
          })}
      </div>
    </div>
  )
}
