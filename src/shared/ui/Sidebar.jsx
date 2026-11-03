import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import Divider from './Divider'
import Link from './Link'
import TooltipTrigger from './TooltipTrigger'

/**
 * Sidebar 2.0 — AUREAL 3.0
 * Spec: componentes/sidebar-especificacion.md (Figma «Sidebar 2.0 · Spec
 * técnico», 22621:14414)
 * Figma: `Sidebar 2.0` 21629:4046 · `_Menu Item` 21628:3240 · `_Flyout`
 * 22382:2005 (UI KIT - Desktop M, `ERctFM7NerRqafhMAGTNiu`, página
 * «📦 Sidebar», sección «Sidebar · NUEVO 28/10/2026»).
 *
 * Navegación lateral principal. Vive como un RAIL de 76 px que ocupa
 * lugar en el layout y se EXPANDE a 260 px superpuesto: la raíz mide
 * siempre 76 y el panel (`<nav>`) es absoluto encima del contenido, así
 * que el área de contenido nunca cambia de ancho. No hay estado fijado.
 *
 * Reemplaza al Sidebar 1.0 (riel de 152 px con ícono arriba y label
 * abajo). Las props del 1.0 (`items`, `active`, `onSelect`, `showFooter`,
 * `showVersion`) siguen funcionando: ver «Compatibilidad», abajo.
 *
 * ── PIEZAS INTERNAS ─────────────────────────────────────────────────
 *
 * Los dos componentes privados de Figma (prefijo `_`) son internos de
 * este archivo, sin export, igual que en el kit:
 *
 *   MenuItem   `_Menu Item` — la fila. Layout expanded (niveles 1 a 3),
 *              collapsed (rail, sólo nivel 1) y flyout (niveles 2 y 3).
 *              Estados default · hover · active · current · disabled.
 *   Flyout     `_Flyout` — el submenú de una sección en el rail: título
 *              + opciones, con el nivel 3 desplegable adentro.
 *   Nodo       un `<li>` del árbol: la fila y, si es sección, su lista.
 *   ScrollSuperpuesto  el Scrollbar de AUREAL dibujado encima de la
 *              lista: la barra del sistema queda oculta y no corre el
 *              contenido ni cambia el ancho de los ítems (spec §9.6).
 *
 * ── CURRENT Y ACTIVE (spec §9.4) ────────────────────────────────────
 *
 *   current  la página actual; y una sección CERRADA que la contiene
 *            (en el rail, el ícono de la sección). Fondo + indicador de
 *            4 px + texto en bold.
 *   active   una sección ABIERTA: mismo fondo que default, chevron hacia
 *            arriba. Si contiene la página actual, la marca la opción.
 *   Un ítem nunca es las dos cosas a la vez.
 *
 * ── GUÍAS (spec §9.3) ───────────────────────────────────────────────
 *
 * Pseudo-elementos de 1 px (`divider/secondary`), no nodos ni props: la
 * fila dibuja su tramo hasta el borde inferior del texto (y = 31) y el
 * `<li>` que NO es el último de su lista continúa la línea hasta el
 * siguiente (de −4 a +4 de su caja: cubre el gap de 8). En nivel 3 la
 * guía del nivel 1 sigue sola, porque la dibuja el `<li>` del padre de
 * nivel 2 mientras no sea el último. Todo en sidebar.css.
 *
 * ── COMPATIBILIDAD CON EL 1.0 ───────────────────────────────────────
 *
 *   items       = un solo grupo (sin agrupar). `groups` es lo nuevo.
 *   active      = `currentId` (el id de un ítem es su `label` si no trae `id`).
 *   onSelect    se sigue llamando con `{ ...item, parent }` en los hijos.
 *   showScrollbar ya no hace nada: el scroll lo resuelve el componente.
 */

/* Duraciones de `semantic motion` (spec §10) para los cambios que se
   sincronizan desde JS. Los mismos valores están en sidebar.css. */
const DURACION = { exit: 150, control: 200 }
/** Separación del flyout con el rail. Figma la marca `[VERIFICAR]`: 8 px (spacing/8). */
const SEPARACION_FLYOUT = 8
const NIVEL_MAXIMO = 3

const reducido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/* ─── Glifos exactos del kit ─────────────────────────────────────────
   Exportados con get_design_context y guardados en src/assets/sidebar/.
   Van inlineados con `fill="currentColor"` (el export trae #FDFDFD
   horneado) para que sigan el token de cada estado en los dos temas,
   igual que la flecha del Tooltip. */

const glifo = (size, path) => {
  const Glifo = () => (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} fill="currentColor" aria-hidden="true" focusable="false">
      <path d={path} />
    </svg>
  )
  return Glifo
}

/** `24px/compress-horizontal` (22039:22224): «Contraer menú». */
const ContraerGlyph = glifo(
  24,
  'M9.61905 4H11.5238L11.5238 20H9.61905L9.61905 4ZM12.4762 4H14.381V20H12.4762L12.4762 4ZM2 11H5.04762L3.52381 9.4L4.85714 8L8.66667 12L4.85714 16L3.52381 14.6L5 13H2V11ZM15.3333 12L19.1429 8L20.4762 9.4L18.9524 11H22V13H18.9524L20.4762 14.6L19.1429 16L15.3333 12Z',
)
/** `24px/expand-horizontal` (22039:22221): «Expandir menú». */
const ExpandirGlyph = glifo(
  24,
  'M2 4H4V20H2V4ZM5 12L9 8L10.4 9.4L8.85 11H15.15L13.6 9.4L15 8L19 12L15 16L13.6 14.6L15.15 13H8.85L10.4 14.6L9 16L5 12ZM20 4H22V20H20V4Z',
)
/** `20px/keyboard_arrow_down`: sección cerrada. */
const ChevronAbajoGlyph = glifo(20, 'M10 15L2 6.571L3.49105 5L10 11.858L16.509 5L18 6.571L10 15Z')
/** `20px/keyboard_arrow_up`: sección abierta. */
const ChevronArribaGlyph = glifo(20, 'M10 8.14201L3.49105 15L2 13.429L10 5L18 13.429L16.509 15L10 8.14201Z')
/** `16px/keyboard_arrow_right` a 12 px: indicador de submenú en el rail. */
const IndicadorGlyph = glifo(12, 'M7.1148 6L3 2.33871L3.9426 1.5L9 6L3.9426 10.5L3 9.66129L7.1148 6Z')

/* ─── Datos ───────────────────────────────────────────────────────── */

/** `id` explícito o el `label`; los hijos, recursivo. */
function conIds(items, nivel = 1) {
  return items.map((item) => {
    const hijos = item.children?.length ? item.children : null
    if (import.meta.env.DEV && hijos && nivel >= NIVEL_MAXIMO) {
      console.warn(`[AUREAL/Sidebar] «${item.label}» tiene hijos en el nivel ${nivel}: el Sidebar llega hasta el nivel ${NIVEL_MAXIMO}.`)
    }
    return {
      ...item,
      id: item.id ?? item.label,
      children: hijos && nivel < NIVEL_MAXIMO ? conIds(hijos, nivel + 1) : null,
    }
  })
}

/** Cada id → sus ancestros (de nivel 1 hacia abajo). */
function indexar(grupos) {
  const mapa = new Map()
  const recorrer = (items, ancestros) =>
    items.forEach((item) => {
      mapa.set(item.id, { item, ancestros })
      if (item.children) recorrer(item.children, [...ancestros, item])
    })
  grupos.forEach((g) => recorrer(g, []))
  return mapa
}

/** Estado visual de un ítem según la regla de spec §9.4. */
function estadoDe(item, { currentId, rutaActual, abierto, layout }) {
  if (item.id === currentId) return 'current'
  if (!item.children) return null
  const contieneActual = rutaActual.has(item.id)
  if (layout === 'collapsed') return contieneActual ? 'current' : null
  if (abierto) return 'active'
  return contieneActual ? 'current' : null
}

/* ─── _Menu Item ──────────────────────────────────────────────────── */

function MenuItem({ item, level, layout, estado, abierto, controlsId, onActivar, triggerRef }) {
  const seccion = Boolean(item.children)
  const clases = [
    'sidebar-item',
    `sidebar-item--${layout}`,
    `sidebar-item--n${level}`,
    estado && `sidebar-item--${estado}`,
    item.disabled && 'sidebar-item--disabled',
  ]
    .filter(Boolean)
    .join(' ')

  const contenido = (
    <>
      {/* El fondo no ocupa toda la fila en niveles 2 y 3 (arranca después
          de la guía): por eso es una capa propia y no el background del
          botón. El indicador de `current` es su ::before. */}
      <span className="sidebar-item__fondo" aria-hidden="true" />
      {level === 1 && layout !== 'flyout' && (
        <span className="sidebar-item__icono" aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span className="sidebar-item__label">{item.label}</span>
      {seccion && layout !== 'collapsed' && (
        <span className="sidebar-item__chevron" aria-hidden="true">
          {abierto ? <ChevronArribaGlyph /> : <ChevronAbajoGlyph />}
        </span>
      )}
      {seccion && layout === 'collapsed' && (
        <span className="sidebar-item__indicador" aria-hidden="true">
          <IndicadorGlyph />
        </span>
      )}
    </>
  )

  const comunes = { className: clases, ref: triggerRef, onClick: (e) => onActivar(item, e) }
  let fila

  if (seccion) {
    fila = (
      <button type="button" {...comunes} aria-expanded={abierto} aria-controls={controlsId} disabled={item.disabled}>
        {contenido}
      </button>
    )
  } else if (item.href && !item.disabled) {
    fila = (
      <a {...comunes} href={item.href} aria-current={estado === 'current' ? 'page' : undefined}>
        {contenido}
      </a>
    )
  } else {
    // Sin `href` (la navegación la resuelve `onNavigate`, como en el 1.0)
    // o deshabilitado: un botón. Deshabilitado sale del Tab (spec §11.1).
    fila = (
      <button type="button" {...comunes} aria-current={estado === 'current' ? 'page' : undefined} disabled={item.disabled}>
        {contenido}
      </button>
    )
  }

  // En el rail el nombre visible es el Tooltip (Direction=Start, spec §9.5).
  return layout === 'collapsed' ? (
    <TooltipTrigger label={item.label} direction="Start">
      {fila}
    </TooltipTrigger>
  ) : (
    fila
  )
}

/* ─── Un <li> del árbol ───────────────────────────────────────────── */

function Nodo({ item, level, layout, esUltimo, ctx }) {
  const subId = `${ctx.baseId}-${layout}-${item.id}`.replace(/\s+/g, '-')
  const abiertos = layout === 'flyout' ? ctx.abiertosFlyout : ctx.abiertos
  const abierto = Boolean(item.children) && (layout === 'collapsed' ? ctx.flyoutId === item.id : abiertos.has(item.id))
  const estado = estadoDe(item, { currentId: ctx.currentId, rutaActual: ctx.rutaActual, abierto, layout })
  const desplegable = Boolean(item.children) && layout !== 'collapsed'

  return (
    <li className={['sidebar-nodo', `sidebar-nodo--n${level}`, esUltimo && 'sidebar-nodo--ultimo'].filter(Boolean).join(' ')}>
      <MenuItem
        item={item}
        level={level}
        layout={layout}
        estado={estado}
        abierto={abierto}
        controlsId={layout === 'collapsed' ? ctx.flyoutDomId : subId}
        triggerRef={layout === 'collapsed' && item.children ? ctx.registrarDisparador(item.id) : undefined}
        onActivar={(it, e) => ctx.activar(it, e, { layout, parent: ctx.padreDe(it.id) })}
      />
      {desplegable && (
        /* Montada siempre: el despliegue anima el alto con
           `grid-template-rows` y eso exige el contenido en el DOM.
           Cerrada va `inert` (por la propiedad del DOM, como Accordion). */
        <div
          className="sidebar-nodo__sub"
          data-abierto={abierto || undefined}
          ref={(el) => {
            if (el) el.inert = !abierto
          }}
        >
          <ul id={subId} className="sidebar-nodo__lista">
            {item.children.map((hijo, i) => (
              <Nodo key={hijo.id} item={hijo} level={level + 1} layout={layout} esUltimo={i === item.children.length - 1} ctx={ctx} />
            ))}
          </ul>
        </div>
      )}
    </li>
  )
}

/* ─── _Flyout ─────────────────────────────────────────────────────── */

function Flyout({ seccion, id, top, saliendo, showTitle, ctx, refFlyout }) {
  const tituloId = `${id}-titulo`
  return (
    <div
      id={id}
      ref={refFlyout}
      className={['sidebar-flyout', saliendo && 'sidebar-flyout--saliendo'].filter(Boolean).join(' ')}
      style={{ '--sidebar-flyout-top': `${top}px` }}
      role="group"
      aria-labelledby={showTitle ? tituloId : undefined}
      aria-label={showTitle ? undefined : seccion.label}
    >
      {showTitle && (
        <p id={tituloId} className="sidebar-flyout__titulo">
          {seccion.label}
        </p>
      )}
      {/* Una sección larga no sale del alto del Sidebar: scrollea con el
          mismo Scrollbar superpuesto que la lista (el spec no define este
          caso). */}
      <ScrollSuperpuesto className="sidebar-flyout__scroll">
        <ul className="sidebar-flyout__lista">
          {seccion.children.map((hijo, i) => (
            <Nodo key={hijo.id} item={hijo} level={2} layout="flyout" esUltimo={i === seccion.children.length - 1} ctx={ctx} />
          ))}
        </ul>
      </ScrollSuperpuesto>
    </div>
  )
}

/* ─── Scrollbar de AUREAL superpuesto (spec §5.7 y §9.6) ─────────── */

const MARGEN_TRACK = 4
const SLIDER_MINIMO = 24

function ScrollSuperpuesto({ className, children }) {
  const areaRef = useRef(null)
  const [barra, setBarra] = useState(null)

  const medir = useCallback(() => {
    const area = areaRef.current
    if (!area) return
    const { scrollTop, scrollHeight, clientHeight } = area
    if (scrollHeight <= clientHeight + 1) {
      setBarra(null)
      return
    }
    const track = clientHeight - MARGEN_TRACK * 2
    const alto = Math.max(SLIDER_MINIMO, (track * clientHeight) / scrollHeight)
    const top = ((track - alto) * scrollTop) / (scrollHeight - clientHeight)
    setBarra((b) => (b && b.alto === alto && b.top === top && b.track === track ? b : { alto, top, track }))
  }, [])

  useLayoutEffect(() => {
    const area = areaRef.current
    if (!area) return undefined
    medir()
    area.addEventListener('scroll', medir, { passive: true })
    const observador = new ResizeObserver(medir)
    observador.observe(area)
    if (area.firstElementChild) observador.observe(area.firstElementChild)
    return () => {
      area.removeEventListener('scroll', medir)
      observador.disconnect()
    }
  }, [medir])

  // El slider se arrastra: cada px de recorrido del slider equivale a la
  // proporción de scroll que le corresponde.
  const arrastrar = (e) => {
    const area = areaRef.current
    if (!area || !barra) return
    e.preventDefault()
    const slider = e.currentTarget
    slider.setPointerCapture(e.pointerId)
    const inicioY = e.clientY
    const inicioScroll = area.scrollTop
    const factor = (area.scrollHeight - area.clientHeight) / (barra.track - barra.alto)
    const mover = (ev) => {
      area.scrollTop = inicioScroll + (ev.clientY - inicioY) * factor
    }
    const soltar = () => {
      slider.removeEventListener('pointermove', mover)
      slider.removeEventListener('pointerup', soltar)
      slider.removeEventListener('pointercancel', soltar)
    }
    slider.addEventListener('pointermove', mover)
    slider.addEventListener('pointerup', soltar)
    slider.addEventListener('pointercancel', soltar)
  }

  // Clic en el track: avanza una página hacia donde se hizo clic.
  const saltar = (e) => {
    const area = areaRef.current
    if (!area || !barra || e.target !== e.currentTarget) return
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top
    area.scrollBy({ top: y < barra.top ? -area.clientHeight : area.clientHeight })
  }

  return (
    <div className={['sidebar-scroll', className].filter(Boolean).join(' ')}>
      <div ref={areaRef} className="sidebar-scroll__area">
        {children}
      </div>
      {barra && (
        // Sólo visual: la rueda, el teclado y el foco scrollean el área.
        <div className="sidebar-scroll__track" aria-hidden="true" onPointerDown={saltar}>
          <div
            className="sidebar-scroll__slider"
            style={{ height: `${barra.alto}px`, transform: `translateY(${barra.top}px)` }}
            onPointerDown={arrastrar}
          />
        </div>
      )}
    </div>
  )
}

/* ─── Sidebar 2.0 ─────────────────────────────────────────────────── */

export const SIDEBAR_GROUPINGS = ['grouped', 'ungrouped']

export default function Sidebar({
  /** `NavItem[][]`: cada array es un grupo. Con `grouping="grouped"` va un Divider entre grupos. */
  groups,
  /** 1.0 · `NavItem[]`: equivale a un solo grupo. */
  items,
  /** `grouped` · `ungrouped`. Por defecto, agrupado si hay más de un grupo. */
  grouping,
  /** Página actual: el `id` de un ítem de cualquier nivel (o su `label` si no trae `id`). */
  currentId,
  /** 1.0 · alias de `currentId`. */
  active,
  /** `(item, event) => void` al elegir una página. */
  onNavigate,
  /** 1.0 · `(item) => void`; en los hijos recibe `{ ...item, parent }`. */
  onSelect,
  /** Arranca expandido. Spec §9.1: siempre `false` en el uso previsto. */
  defaultExpanded = false,
  version,
  showVersion = true,
  /** Un `<Tag>` armado para el pie (System Tag · `[POR DEFINIR]` en Figma). */
  systemTag = null,
  showFooter = true,
  /** El flyout del rail muestra el nombre de la sección arriba (`Show Title`). */
  showFlyoutTitle = true,
  /** Divider · Type=tertiary entre el toggle y el primer ítem (no está en Figma: pedido de producto). */
  showToggleDivider = false,
  'aria-label': ariaLabel = 'Navegación principal',
  // 1.0: el scroll ahora es siempre el Scrollbar de AUREAL superpuesto.
  showScrollbar: _showScrollbar,
  className = '',
  ...rest
}) {
  const baseId = useId().replace(/:/g, '')
  const panelId = `${baseId}-panel`
  const flyoutDomId = `${baseId}-flyout`

  const grupos = useMemo(() => (groups?.length ? groups : [items ?? []]).map((g) => conIds(g)), [groups, items])
  const agrupado = (grouping ?? (grupos.length > 1 ? 'grouped' : 'ungrouped')) === 'grouped'
  const indice = useMemo(() => indexar(grupos), [grupos])
  const actual = currentId ?? active
  const rutaActual = useMemo(() => new Set(indice.get(actual)?.ancestros.map((a) => a.id) ?? []), [indice, actual])

  /* `expandido` es el ancho (lo que anima); `layout` es qué se dibuja.
     Al contraer, el layout pasa a collapsed recién cuando termina de
     angostarse: así los labels se recortan en vez de desaparecer. */
  const [expandido, setExpandido] = useState(defaultExpanded)
  const [layout, setLayout] = useState(defaultExpanded ? 'expanded' : 'collapsed')
  const [abiertos, setAbiertos] = useState(() => (defaultExpanded ? new Set(rutaActual) : new Set()))
  const [flyout, setFlyout] = useState(null) // { id, top }
  const [flyoutSaliendo, setFlyoutSaliendo] = useState(false)
  const [abiertosFlyout, setAbiertosFlyout] = useState(() => new Set())

  const raizRef = useRef(null)
  const toggleRef = useRef(null)
  const flyoutRef = useRef(null)
  const disparadores = useRef(new Map())
  const timers = useRef({})
  // Lo último que se dibujó, para decidir sin efectos dentro de un setState.
  const vivo = useRef({})
  vivo.current = { abiertos, flyout, flyoutSaliendo }

  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), [])

  const programar = useCallback((clave, fn, ms) => {
    clearTimeout(timers.current[clave])
    if (!ms || reducido()) fn()
    else timers.current[clave] = setTimeout(fn, ms)
  }, [])

  /* ── Flyout del rail (spec §9.5) ── */

  const cerrarFlyout = useCallback(
    ({ inmediato = false, devolverFoco = false } = {}) => {
      const f = vivo.current.flyout
      if (!f) return
      if (devolverFoco) disparadores.current.get(f.id)?.focus()
      if (inmediato || reducido()) {
        clearTimeout(timers.current.flyout)
        setFlyout(null)
        setFlyoutSaliendo(false)
        return
      }
      if (vivo.current.flyoutSaliendo) return
      setFlyoutSaliendo(true)
      programar(
        'flyout',
        () => {
          setFlyout(null)
          setFlyoutSaliendo(false)
        },
        DURACION.exit,
      )
    },
    [programar],
  )

  const abrirFlyout = (item) => {
    const disparador = disparadores.current.get(item.id)
    const raiz = raizRef.current
    if (!disparador || !raiz) return
    clearTimeout(timers.current.flyout)
    setFlyoutSaliendo(false)
    const top = disparador.getBoundingClientRect().top - raiz.getBoundingClientRect().top
    // Abierta de entrada la sección de nivel 2 que contiene la página actual.
    setAbiertosFlyout(new Set([...rutaActual].filter((id) => indice.get(id)?.ancestros[0]?.id === item.id)))
    setFlyout({ id: item.id, top })
  }

  /* ── Expandir / contraer (spec §9.1 y §10) ── */

  const expandir = () => {
    clearTimeout(timers.current.contraer)
    clearTimeout(timers.current.layout)
    cerrarFlyout({ inmediato: true })
    // Al expandir se abren las secciones que contienen la página actual.
    setAbiertos(new Set(rutaActual))
    setLayout('expanded')
    setExpandido(true)
  }

  const contraer = useCallback(() => {
    // Con secciones abiertas: primero se cierran y después se angosta.
    const conAbiertas = vivo.current.abiertos.size > 0
    if (conAbiertas) setAbiertos(new Set())
    programar('contraer', () => setExpandido(false), conAbiertas ? DURACION.control : 0)
  }, [programar])

  // El layout pasa a collapsed cuando termina la salida del ancho.
  useEffect(() => {
    if (!expandido && layout === 'expanded') programar('layout', () => setLayout('collapsed'), DURACION.exit)
    // Sólo cuando cambia el ancho pedido.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandido])

  // Un solo flyout por vez, que no sale del alto del Sidebar; al abrirse,
  // el foco va a su primera opción (Esc lo devuelve al ícono).
  useLayoutEffect(() => {
    const el = flyoutRef.current
    const raiz = raizRef.current
    if (!flyout || !el || !raiz || flyoutSaliendo) return
    const maximo = Math.max(SEPARACION_FLYOUT, raiz.clientHeight - el.offsetHeight - SEPARACION_FLYOUT)
    if (flyout.top > maximo) setFlyout((f) => (f ? { ...f, top: maximo } : f))
  }, [flyout, flyoutSaliendo])

  useEffect(() => {
    if (flyout && !flyoutSaliendo) flyoutRef.current?.querySelector('a, button:not(:disabled)')?.focus()
    // Sólo al abrir otro flyout, no al reacomodar el top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyout?.id])

  /* ── Cierre: clic afuera, Esc y foco fuera del Sidebar ── */

  useEffect(() => {
    if (!expandido && !flyout) return undefined
    const fuera = (e) => {
      if (raizRef.current?.contains(e.target)) return
      cerrarFlyout()
      if (expandido) contraer()
    }
    const alTeclear = (e) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      if (flyout) cerrarFlyout({ devolverFoco: true })
      else if (expandido) {
        contraer()
        toggleRef.current?.querySelector('button')?.focus()
      }
    }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('focusin', fuera)
    document.addEventListener('keydown', alTeclear, true)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('focusin', fuera)
      document.removeEventListener('keydown', alTeclear, true)
    }
  }, [expandido, flyout, cerrarFlyout, contraer])

  /* ── Activar un ítem ── */

  const activar = (item, event, { layout: donde, parent }) => {
    if (item.disabled) return
    if (item.children) {
      if (donde === 'collapsed') {
        if (flyout?.id === item.id && !flyoutSaliendo) cerrarFlyout()
        else abrirFlyout(item)
        return
      }
      // Varias secciones abiertas a la vez: no es un acordeón (spec §9.2).
      const alternar = (prev) => {
        const next = new Set(prev)
        if (next.has(item.id)) next.delete(item.id)
        else next.add(item.id)
        return next
      }
      if (donde === 'flyout') setAbiertosFlyout(alternar)
      else setAbiertos(alternar)
      return
    }
    onNavigate?.(item, event)
    onSelect?.(parent ? { ...item, parent } : item)
    // Al navegar se cierran el menú expandido y el flyout.
    cerrarFlyout()
    if (expandido) contraer()
  }

  const registrarDisparador = (id) => (el) => {
    if (el) disparadores.current.set(id, el)
    else disparadores.current.delete(id)
  }

  const ctx = {
    baseId,
    currentId: actual,
    rutaActual,
    abiertos,
    abiertosFlyout,
    flyoutId: flyout && !flyoutSaliendo ? flyout.id : null,
    flyoutDomId,
    activar,
    padreDe: (id) => indice.get(id)?.ancestros.at(-1) ?? null,
    registrarDisparador,
  }

  const seccionFlyout = flyout ? indice.get(flyout.id)?.item : null
  const navegables = agrupado ? grupos : [grupos.flat()]

  const lista = (grupo) => (
    <ul className="sidebar__grupo">
      {grupo.map((item, i) => (
        <Nodo key={item.id} item={item} level={1} layout={layout} esUltimo={i === grupo.length - 1} ctx={ctx} />
      ))}
    </ul>
  )

  return (
    <aside
      ref={raizRef}
      className={['sidebar', `sidebar--${layout}`, agrupado ? 'sidebar--grouped' : 'sidebar--ungrouped', className]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <nav id={panelId} className="sidebar__panel" data-expandido={expandido || undefined} aria-label={ariaLabel}>
        {/* Link no reenvía `ref`: el foco (Esc) se devuelve a través del contenedor. */}
        <div className="sidebar__toggle" ref={toggleRef}>
          <Link
            as="button"
            type="base"
            size="small"
            leadingIcon={layout === 'expanded' ? <ContraerGlyph /> : <ExpandirGlyph />}
            showText={layout === 'expanded'}
            aria-expanded={expandido}
            aria-controls={panelId}
            aria-label={layout === 'expanded' ? undefined : 'Expandir menú'}
            onClick={() => (expandido ? contraer() : expandir())}
          >
            Contraer menú
          </Link>
          {showToggleDivider && (
            <div className="sidebar__toggle-divider">
              <Divider type="tertiary" role="presentation" />
            </div>
          )}
        </div>

        <ScrollSuperpuesto className="sidebar__items">
          <div className="sidebar__grupos">
            {navegables.map((grupo, gi) => (
              <div className="sidebar__bloque" key={gi}>
                {/* Group header: Divider · Type=tertiary centrado en 24 px. */}
                {gi > 0 && (
                  <div className="sidebar__separador">
                    <Divider type="tertiary" role="presentation" />
                  </div>
                )}
                {lista(grupo)}
              </div>
            ))}
          </div>
        </ScrollSuperpuesto>

        {showFooter && (
          <div className="sidebar__bottom">
            <div className="sidebar__bottom-divider">
              <Divider type="primary" role="presentation" />
            </div>
            {(systemTag || (showVersion && version)) && (
              <div className="sidebar__system">
                {systemTag}
                {showVersion && version && <p className="sidebar__version">{version}</p>}
              </div>
            )}
          </div>
        )}
      </nav>

      {seccionFlyout?.children && layout === 'collapsed' && (
        <Flyout
          id={flyoutDomId}
          refFlyout={flyoutRef}
          seccion={seccionFlyout}
          top={flyout.top}
          saliendo={flyoutSaliendo}
          showTitle={showFlyoutTitle}
          ctx={ctx}
        />
      )}
    </aside>
  )
}
