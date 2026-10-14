import { isValidElement } from 'react'
import Link from './Link'
import TextoRecortado from './TextoRecortado'
import { BookmarkIcon, CheckCircleIcon, DragIndicatorIcon, InfoIcon } from './icons'

/**
 * Card — AUREAL 3.0
 * Spec: componentes/cards-especificacion.md (Figma 2657:113696)
 *
 * Cuatro tamaños con estructuras distintas, no un mismo layout escalado:
 *   XS → horizontal compacta (fecha + título + timestamp + 2 líneas)
 *   S  → vertical compacta, alto fijo, con Tag / favorito / botones
 *   M  → vertical con Message Container fuera del padding de Content
 *   L  → vertical completa, título más grande, logo institucional
 *
 * Reutiliza Tag, Link y DropdownIcon como slots (§9.3): se pasan armados
 * por props en vez de reimplementar sus estilos acá.
 *
 * `slot` es contenido libre en los 4 tamaños (§9.2): lo que documenta el
 * spec como contenido "por defecto" es el placeholder de Figma, no
 * contenido fijo del componente.
 *
 * ─── REGLA DE LA ACCIÓN (§13) ───────────────────────────────────────
 *
 * 1. LA ACCIÓN VA SIEMPRE A LA DERECHA. No es responsabilidad de quien
 *    monta la card: `buttonContainer` se envuelve SIEMPRE en
 *    `.card__buttons`, que alinea con `justify-content: flex-end`. Antes
 *    el wrapper lo tenía que poner el consumidor, y quien no lo hacía
 *    (PoolInicioScreen) se quedaba con el Link pegado a la izquierda.
 *
 * 2. O EL ÍCONO, O EL LINK CON SU PALABRA — nunca los dos como piezas
 *    hermanas. Un ícono suelto al lado de un Link con texto duplica el
 *    mismo destino en dos objetivos de click, y el ícono suelto no tiene
 *    nombre accesible. Las dos formas válidas son:
 *
 *      a) Link con texto, y si necesita flecha, va DENTRO como
 *         `trailingIcon` — un solo objetivo de click, un solo nombre:
 *             <Link type="accent" trailingIcon={<ChevronRightIcon />}>
 *               Entrar
 *             </Link>
 *
 *      b) Sólo ícono, como ActionIcon con `aria-label` propio, cuando la
 *         acción no lleva texto.
 *
 *    En DEV, `buttonContainer` se valida contra esta regla y avisa por
 *    consola si llegan ambas piezas (ver `validarAccion`).
 */
/**
 * Card no es interactiva por defecto. Con `onClick` el CONTENEDOR entero
 * pasa a ser el área de click: cursor de mano, foco con Tab y Enter o
 * Espacio para activarla. El documento pide que el área clickeable sea
 * los CTAs o el contenedor, nunca las dos cosas a la vez: si una card
 * clickeable trae además botones (`showButtons` / `buttonContainer`), en
 * desarrollo se avisa.
 */
export default function Card({ size = 'S', className = '', onClick, cardLabel, ...props }) {
  const clickeable = typeof onClick === 'function'
  const classes = ['card', `card--${size.toLowerCase()}`, clickeable && 'card--clickeable', className]
    .filter(Boolean)
    .join(' ')

  if (import.meta.env?.DEV && clickeable && (props.showButtons || props.buttonContainer)) {
    console.warn(
      '[Card] Card clickeable con CTAs: el área de click queda ambigua. El documento admite el ' +
        'contenedor O los CTAs, no los dos (Cards · Comportamiento).',
    )
  }

  if (clickeable) {
    const onKeyDownOriginal = props.onKeyDown
    props = {
      ...props,
      onClick,
      role: 'button',
      tabIndex: 0,
      'aria-label': cardLabel ?? (typeof props.title === 'string' ? props.title : undefined),
      onKeyDown: (e) => {
        onKeyDownOriginal?.(e)
        if (e.target !== e.currentTarget) return
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick(e)
        }
      },
    }
  }

  if (size === 'XS') return <CardXS classes={classes} {...props} />
  if (size === 'S') return <CardS classes={classes} {...props} />
  if (size === 'M') return <CardM classes={classes} {...props} />
  return <CardL classes={classes} {...props} />
}

/**
 * Regla 2 (§13): valida que la acción no traiga ícono suelto Y link con
 * texto a la vez. Sólo corre en desarrollo y sólo avisa — no rompe el
 * render, porque una card mal armada tiene que poder verse para poder
 * arreglarse.
 *
 * Mira un nivel de hijos: alcanza para el caso que la regla ataja (el
 * `DefaultButtons` viejo, que ponía `Link + Link + chevron` como
 * hermanos). Un ícono anidado más profundo dentro de un Link es
 * justamente la forma VÁLIDA, así que no hay que buscarlo.
 */
function validarAccion(nodo) {
  if (!nodo || typeof nodo !== 'object') return
  const hijos = Array.isArray(nodo) ? nodo : (nodo.props?.children ?? nodo)
  const lista = Array.isArray(hijos) ? hijos.filter(Boolean) : [hijos].filter(Boolean)
  if (lista.length < 2) return

  const conTexto = lista.filter((h) => h?.type === Link || typeof h?.props?.children === 'string')
  const iconosSueltos = lista.filter(
    (h) => h?.type !== Link && (h?.props?.['aria-hidden'] === 'true' || h?.props?.className?.includes?.('chevron')),
  )

  if (conTexto.length > 0 && iconosSueltos.length > 0) {
    console.warn(
      '[Card] La acción trae un ícono suelto junto a un link con texto. La regla del componente ' +
        '(docs/Cards.md §13) admite una sola de las dos formas: link con su palabra —con el ícono ' +
        'adentro, como `trailingIcon`— o sólo ícono con `aria-label`. El ícono suelto duplica el ' +
        'destino en dos objetivos de click y no tiene nombre accesible.',
    )
  }
  if (conTexto.length > 1) {
    console.warn(
      '[Card] La acción trae más de un link con texto. La card documenta una acción por card ' +
        '(docs/Cards.md §13).',
    )
  }
}

/**
 * Regla 1 (§13): la acción va SIEMPRE a la derecha. Envuelve lo que
 * llegue por `buttonContainer` en `.card__buttons` —el contenedor que ya
 * alinea a `flex-end`— para que la alineación no dependa de que el
 * consumidor se acuerde de ponerlo.
 *
 * Si lo que llega YA es un `.card__buttons` (los consumidores viejos lo
 * armaban a mano), se usa tal cual en vez de anidar dos contenedores
 * iguales.
 */
/**
 * Recorte de texto de S, M y L — Quick start/Quick Start.md §12.2.
 *
 * El título va a 2 líneas y el texto del slot a 4, con «…». Si el texto
 * quedó cortado, al pasar el mouse (o al llegar con Tab) aparece el
 * Tooltip del kit con el texto completo; si entra, no se monta nada. Lo
 * resuelve `TextoRecortado`, que mide el desborde real.
 *
 * Sólo se recorta texto: el título o el slot como string, o un slot que
 * es un único `<p>` con texto (se conserva su clase y sus props). Un slot
 * armado con JSX —badges, logos, links— se deja tal cual: recortarlo
 * podía esconder una acción o un logo.
 */
const tituloRecortado = (title) =>
  typeof title === 'string' ? <TextoRecortado lineas={2}>{title}</TextoRecortado> : title

const slotRecortado = (slot) => {
  if (typeof slot === 'string') return <TextoRecortado lineas={4}>{slot}</TextoRecortado>
  if (isValidElement(slot) && slot.type === 'p' && typeof slot.props.children === 'string') {
    const { children, title: _sinTitle, ...props } = slot.props
    return (
      <TextoRecortado as="p" lineas={4} {...props}>
        {children}
      </TextoRecortado>
    )
  }
  return slot
}

function Accion({ children }) {
  if (import.meta.env?.DEV) validarAccion(children)

  const yaEnvuelto =
    children?.props?.className?.split?.(' ').includes('card__buttons') ?? false
  if (yaEnvuelto) return children

  return <div className="card__buttons">{children}</div>
}

/** XS — Spec §2. Sin Tag, sin botones, sin ícono de acción. */
function CardXS({ classes, day, month, title, timeStamp, slot, ...rest }) {
  return (
    <article className={classes} {...rest}>
      <div className="card__date">
        <span>{day}</span>
        <span>{month}</span>
      </div>
      <div className="card__xs-content">
        <div className="card__xs-top">
          <h3 className="card__title">{title}</h3>
          {timeStamp && <span className="card__timestamp">{timeStamp}</span>}
        </div>
        <div className="card__xs-slot">{slot}</div>
      </div>
    </article>
  )
}

/** S — Spec §3. Alto fijo, header arriba y botones abajo. */
function CardS({
  classes,
  tag = null,
  title,
  info,
  showFavIcon = false,
  slot,
  showButtons = false,
  buttonContainer = null,
  ...rest
}) {
  return (
    <article className={classes} {...rest}>
      {/* Verificado en vivo (nodo 5526:54929): header + slot forman un
          grupo propio con gap 10 entre sí; el justify-content:space-between
          de la card ocurre entre ESE grupo y los botones, no entre los 3
          hijos por separado (si no, el slot queda flotando en el medio). */}
      <div className="card__body">
        <header className="card__header">
          <div className="card__title-group">
            {tag}
            {/* Título e info-text van con gap 0 entre sí, distinto del
                gap 8 tag→bloque. */}
            <div className="card__title-stack">
              <h3 className="card__title">{tituloRecortado(title)}</h3>
              {info && <span className="card__info">{info}</span>}
            </div>
          </div>
          {showFavIcon && (
            <span className="card__icon card__fav-icon" aria-hidden="true">
              <BookmarkIcon />
            </span>
          )}
        </header>
        <div className="card__slot">{slotRecortado(slot)}</div>
      </div>
      {showButtons && <Accion>{buttonContainer ?? <DefaultButtons />}</Accion>}
    </article>
  )
}

/** M — Spec §4. El padding vive en Content: el Message queda fuera. */
function CardM({
  classes,
  tag = null,
  title,
  subtitle,
  showDragDrop = false,
  slot,
  message = null,
  ...rest
}) {
  return (
    <article className={classes} {...rest}>
      <div className="card__content">
        <header className="card__header">
          <div className="card__title-group">
            {tag}
            <div className="card__title-row">
              <h3 className="card__title">{tituloRecortado(title)}</h3>
              {/* §9.4: el ícono info no tiene acción documentada. */}
              <span className="card__icon" aria-hidden="true">
                <InfoIcon />
              </span>
            </div>
            {subtitle && <span className="card__subtitle">{subtitle}</span>}
          </div>
          {showDragDrop && (
            <span className="card__icon" aria-hidden="true">
              <DragIndicatorIcon />
            </span>
          )}
        </header>
        <div className="card__slot">{slotRecortado(slot)}</div>
      </div>
      {message && (
        <div className="card__message">
          <span className="card__message-icon" aria-hidden="true">
            <CheckCircleIcon />
          </span>
          <span>{message}</span>
        </div>
      )}
    </article>
  )
}

/** L — Spec §5. Título 18px y logo institucional en el slot. */
function CardL({
  classes,
  tag = null,
  title,
  subtitle,
  showDragDrop = false,
  slot,
  showButtons = false,
  buttonContainer = null,
  ...rest
}) {
  return (
    <article className={classes} {...rest}>
      <div className="card__content">
        <header className="card__header">
          <div className="card__title-group">
            {tag}
            <h3 className="card__title">{tituloRecortado(title)}</h3>
            {subtitle && <span className="card__subtitle">{subtitle}</span>}
          </div>
          {showDragDrop && (
            <span className="card__icon" aria-hidden="true">
              <DragIndicatorIcon />
            </span>
          )}
        </header>
        <div className="card__slot">{slotRecortado(slot)}</div>
      </div>
      {showButtons && <Accion>{buttonContainer ?? <DefaultButtons />}</Accion>}
    </article>
  )
}

/**
 * Acción por defecto de S y L: UN Link accent con su palabra, sin ícono
 * (§13, forma válida "a" — el `trailingIcon` es opcional).
 *
 * Antes esto renderizaba `Link base + Link accent + <span> chevron` — tres
 * piezas hermanas, que es exactamente lo que la regla 2 prohíbe: dos links
 * con texto compitiendo por ser la acción, más un chevron suelto sin
 * nombre accesible que apuntaba al mismo destino.
 *
 * El chevron tampoco quedó adentro del Link: la palabra sola alcanza para
 * nombrar la acción, y la flecha no agrega información. Quien la quiera
 * puede pasarla por `buttonContainer` como `trailingIcon` — es la forma
 * válida, sólo no es el default.
 *
 * `.card__chevron` sigue existiendo en cards.css para un ícono decorativo
 * fuera de esta fila.
 */
function DefaultButtons() {
  return (
    <Link type="accent" size="small">
      Botón
    </Link>
  )
}

export { DefaultButtons as CardDefaultButtons }
