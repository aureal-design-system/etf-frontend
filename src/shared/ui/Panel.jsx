import { createContext } from 'react'
import Button from './Button'
import CircularButton from './CircularButton'

/**
 * Panel — AUREAL 3.0
 * Figma: `Panel`, nodo 251:1514 (verificado en vivo sobre
 * `a5evjrYOTwO5YGw1kGRPKN`, frame "Normativas" 251:9780, que lo usa tres
 * veces con contenidos distintos).
 *
 * Descripción del propio componente en Figma: "El Panel es un componente
 * de superficie que se utiliza para contener y estructurar contenido
 * dentro de la interfaz. Su aplicación permite organizar información,
 * acciones o secciones relacionadas sobre una base visual uniforme,
 * aportando consistencia, orden y jerarquía sin sobrecargar el diseño."
 *
 * ⚠️ Este componente no existía en el proyecto: es la superficie de
 * sección del sistema y faltaba, así que las pantallas venían usando
 * `Widget` en su lugar. **No son lo mismo**, y la diferencia es la que
 * importa para armar un dashboard:
 *
 *   Panel   → alto que se ajusta al contenido. Sin alto mínimo.
 *             Header de 40px (título) o 64px (título + subtítulo), sin
 *             borde inferior. Título Montserrat 20 **Medium**.
 *   Widget  → alto FIJO por `orientation` (horizontal 444 / vertical
 *             920), header de 88px con borde inferior y glow propio.
 *             Título Montserrat 20 Semibold.
 *
 * Widget es el contenedor de un dashboard con tarjetas arrastrables y
 * alto de grilla; Panel es la sección de una pantalla. Usar Widget para
 * una sección de contenido deja 200–300px de vacío cuando el contenido
 * no llega a los 444px.
 *
 * Geometría verificada nodo por nodo sobre las tres instancias del frame
 * de referencia (251:9790 / 251:11118 / 251:12257):
 *
 *   Panel (size=L)      1704 × auto
 *   ├── Header  x=32 y=32  1640×40   → padding 32, sin borde inferior
 *   │   ├── Title (Montserrat 20 Medium)
 *   │   └── Circular Button tertiary/medium, alineado a la derecha
 *   └── Slot    x=32 y=92  1640×auto → gap de 20px con el header
 *                                       (92 = 32 + 40 + 20)
 *
 * Las tres instancias del frame miden 306, 420 y 522 de alto: el alto lo
 * pone el contenido, no el componente.
 *
 * Tokens (get_variable_defs sobre 251:12257):
 *   panel/background  → #0f2144 (blue-800)
 *   panel/typography  → #fdfdfd (neutral-50)
 *   montserrat/20px/medium, spacing/32px, icons/size/20px
 *   button/circular/tertiary/background/default → #152d5c
 *
 * `actions` sigue el mismo contrato que `Widget.actions`
 * (`[{ icon, label, onClick }]`) y renderiza Circular Button
 * tertiary/medium, que es lo que trae el archivo fuente. Los íconos se
 * reciben por prop: el ejemplo de Figma no fija ninguno.
 *
 * `headerActions` — agregado (opcional, retrocompatible): botones CON
 * TEXTO a la derecha del título, `[{ label, type, size, icon, onClick,
 * disabled }]`. Mismo contrato que `Table.headerActions`. Lo pide el
 * frame "Home BYMA POINT" (Figma `vY1RPJ43TeveHI887V9Zl7`, nodo
 * 6094:18201): "Ver más información", "Ver calendario", "Ver más
 * sistemas" y los dos botones de Ayuda son Button tertiary/small en el
 * header del Panel. Defaults: `type="tertiary"`, `size="small"`. Van
 * antes de las `actions` circulares si hubiera ambas.
 *
 * Sin `children` no se renderiza el slot: un slot vacío sumaba el gap de
 * 20px bajo el header (el Panel "Ayuda" del mismo frame es sólo header).
 */
/** `true` adentro de un Panel. La Table lo lee para no armar un segundo
 *  contenedor cuando la pantalla ya la envolvió en uno: la guía de Tables
 *  pide las dos cosas —toda tabla vive en un Panel, y nunca un Panel
 *  adentro de otro para la misma tabla. */
export const ContextoPanel = createContext(false)

export default function Panel({
  title,
  subtitle,
  size = 'L',
  showHeader = true,
  actions = [],
  headerActions = [],
  showScrollbar = false,
  children,
  className = '',
  ...rest
}) {
  const conAcciones = actions.length > 0 || headerActions.length > 0
  const conSlot = children !== undefined && children !== null && children !== false

  return (
    <section
      className={['panel', `panel--${size}`, className].filter(Boolean).join(' ')}
      {...rest}
    >
      {showHeader && (title || subtitle || conAcciones) && (
        <header className="panel__header">
          <div className="panel__title">
            {title && <h3 className="panel__title-text">{title}</h3>}
            {subtitle && <p className="panel__subtitle">{subtitle}</p>}
          </div>

          {conAcciones && (
            <div className="panel__actions">
              {headerActions.map((a) => (
                <Button
                  key={a.label}
                  type={a.type || 'tertiary'}
                  size={a.size || 'small'}
                  leadingIcon={a.icon}
                  disabled={a.disabled}
                  onClick={a.onClick}
                >
                  {a.label}
                </Button>
              ))}
              {actions.map((a) => (
                <CircularButton
                  key={a.label}
                  type="tertiary"
                  size="medium"
                  icon={a.icon}
                  label={a.label}
                  onClick={a.onClick}
                />
              ))}
            </div>
          )}
        </header>
      )}

      {/* Slot libre. La Scrollbar del kit es opcional y viene apagada en
          el archivo fuente (`hidden: true` en las tres instancias). */}
      {conSlot && (
        <div className={['panel__slot', showScrollbar && 'scrollbar'].filter(Boolean).join(' ')}>
          <ContextoPanel.Provider value>{children}</ContextoPanel.Provider>
        </div>
      )}
    </section>
  )
}
