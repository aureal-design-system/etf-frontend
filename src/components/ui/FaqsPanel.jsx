import { useRef, useState } from 'react'
import Accordion from './Accordion'
import CircularButton from './CircularButton'
import FloatingButton from './FloatingButton'
import Searchbar from './Searchbar'
import { ChevronRightIcon, ChevronUpBarIcon, FilterIcon } from './icons'

/**
 * FaqsPanel — AUREAL 3.0
 * Spec: componentes/faqs-panel-especificacion.md (Figma 10285:1531)
 *
 * Panel de preguntas frecuentes con buscador y filtro. Reutiliza
 * Accordion, Searchbar, Circular Button, Scrollbar, Floating Button y
 * Divider (§5.1).
 *
 * Dos modos:
 *   inline → panel autocontenido, con las FAQs agrupadas por categoría
 *            en un Accordion por categoría
 *   side   → maestro-detalle, reutilizando el patrón de Dual Panel
 *
 * ⚠️ §5.2 marca la ambigüedad más importante del componente: en modo
 * `side panel` el archivo fuente lista las preguntas como _AccordionItem
 * sueltos, sin agruparlas. No queda claro si ahí el click despliega el
 * acordeón o selecciona la pregunta para mostrar la respuesta a la
 * derecha. Se implementó lo segundo, que es lo que sugiere el patrón de
 * Dual Panel reutilizado — pero es una decisión pendiente de diseño.
 *
 * §5.4: el botón de volver arriba solo aparece con scroll activo.
 */
export default function FaqsPanel({
  display = 'inline',
  title = 'Preguntas frecuentes',
  categories = [],
  questions = [],
  onFilter,
  className = '',
  ...rest
}) {
  const [busqueda, setBusqueda] = useState('')
  const [seleccionada, setSeleccionada] = useState(questions[0]?.title ?? null)
  const [scrolleado, setScrolleado] = useState(false)
  const listRef = useRef(null)

  const actual = questions.find((q) => q.title === seleccionada)

  const header = (
    <header className="faqs-panel__header">
      <h3 className="faqs-panel__title">{title}</h3>
      <div className="faqs-panel__search">
        <Searchbar value={busqueda} onChange={setBusqueda} label="Buscar en las preguntas" />
        <CircularButton
          type="tertiary"
          size="medium"
          icon={<FilterIcon />}
          label="Filtrar"
          onClick={onFilter}
        />
      </div>
    </header>
  )

  if (display === 'side') {
    return (
      <div className={['faqs-panel', 'faqs-panel--side', className].filter(Boolean).join(' ')} {...rest}>
        {header}
        <div className="faqs-panel__split">
          <div className="faqs-panel__questions scrollbar">
            {questions.map((q) => (
              <button
                type="button"
                key={q.title}
                className="faqs-panel__question"
                aria-current={q.title === seleccionada}
                onClick={() => setSeleccionada(q.title)}
              >
                {q.title}
                <ChevronRightIcon width={20} height={20} />
              </button>
            ))}
          </div>
          <div className="faqs-panel__answer scrollbar">
            {actual && (
              <>
                <h4 className="faqs-panel__answer-title">{actual.title}</h4>
                {/* El slot `Content` de Figma trae `_Header` con Title y
                    **Subtitle**, más el Content Description debajo. El
                    subtítulo no estaba implementado. */}
                {actual.subtitle && (
                  <p className="faqs-panel__answer-subtitle">{actual.subtitle}</p>
                )}
                <p>{actual.description}</p>
              </>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={['faqs-panel', 'faqs-panel--inline', className].filter(Boolean).join(' ')} {...rest}>
      {header}
      <div
        ref={listRef}
        className="faqs-panel__list scrollbar"
        onScroll={(e) => setScrolleado(e.currentTarget.scrollTop > 0)}
      >
        {/* §2: cada categoría es un Accordion independiente. */}
        {categories.map((cat) => (
          <Accordion key={cat.title} tag={cat.tag} items={cat.items} />
        ))}
      </div>
      {scrolleado && (
        <span className="faqs-panel__top">
          <FloatingButton
            size="M"
            icon={<ChevronUpBarIcon />}
            label="Volver arriba"
            onClick={() => listRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          />
        </span>
      )}
    </div>
  )
}
