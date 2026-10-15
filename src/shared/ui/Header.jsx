import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import Badge from './Badge'
import CircularButton from './CircularButton'
import NavigationBar from './NavigationBar'
import ProfileChip from './ProfileChip'
import SecondLevelMenu from './SecondLevelMenu'
import { ChevronDownIcon, ChevronUpIcon, HelpIcon, NotificationIcon } from './icons'
import useDismiss from './useDismiss'
import logoPointClaro from '../../assets/logos/logo_point.svg'
import logoPointOscuro from '../../assets/logos/logo_point_light.svg'
import LogoTema from './LogoTema'

/* El avatar se carga BAJO DEMANDA, no con un import estático.
   `Avatar.jsx` trae los 9 avatares de la grilla como SVG de 2,1 MB cada
   uno: con un import estático, cualquier plataforma que use el Header
   metía 19 MB en su build aunque lo montara con `showAvatar={false}`.
   Con `lazy`, el módulo y sus assets sólo se piden si el avatar se
   muestra. */
const AvatarButton = lazy(() => import('./Avatar').then((m) => ({ default: m.AvatarButton })))
const AvatarModal = lazy(() => import('./Avatar').then((m) => ({ default: m.AvatarModal })))

/** Gap real de `.header__nav` (25px, verificado en vivo — ver header.css).
 * Se repite acá porque el cálculo de overflow necesita el mismo número
 * en JS para sumar anchos + gaps entre ítems reales. */
const NAV_GAP_PX = 25

/**
 * Mide en vivo cuántos ítems de `nav` entran en el ancho visible de
 * `.header__nav` y devuelve ese conteo (`visibleCount`). El resto se
 * cuelga del botón "Más" — ver docs/Header.md §9 para el porqué (Figma
 * no define un comportamiento de overflow para el menú, y los breakpoints
 * del sistema —Quick start/Quick Start.md §11— tampoco lo cubren: este
 * cálculo es una decisión de implementación, no un dato verificado).
 *
 * Técnica: un clon oculto (`measureRef`) con los mismos N ítems + el
 * propio trigger "Más" se mantiene siempre montado con
 * `position: absolute; visibility: hidden`, así conserva su ancho
 * natural (sin recortar) sin importar cuántos ítems se estén mostrando
 * en ese momento — evita el problema de "medir algo que cambia de
 * tamaño según lo que ya medí". `ResizeObserver` sobre el contenedor
 * real recalcula en cada cambio de ancho (ventana, sidebar, etc.), sin
 * depender de breakpoints fijos.
 */
function useHeaderNavOverflow(containerRef, measureRef, itemCount, deps) {
  const [visibleCount, setVisibleCount] = useState(itemCount)

  useEffect(() => {
    const container = containerRef.current
    const measure = measureRef.current
    if (!container || !measure || itemCount === 0) {
      setVisibleCount(itemCount)
      return undefined
    }

    const recalc = () => {
      const available = container.clientWidth
      const clones = Array.from(measure.children)
      const widths = clones.slice(0, itemCount).map((el) => el.offsetWidth)
      const moreWidth = clones[itemCount] ? clones[itemCount].offsetWidth : 0

      const fullWidth = widths.reduce((sum, w) => sum + w, 0) + NAV_GAP_PX * Math.max(widths.length - 1, 0)
      if (fullWidth <= available) {
        setVisibleCount(itemCount)
        return
      }

      // Ancho necesario para mostrar los primeros `n` ítems + el
      // trigger "Más" (con su gap) para el resto.
      const widthFor = (n) => {
        if (n === 0) return moreWidth
        const itemsWidth = widths.slice(0, n).reduce((sum, w) => sum + w, 0) + NAV_GAP_PX * (n - 1)
        return itemsWidth + NAV_GAP_PX + moreWidth
      }

      let best = 0
      for (let n = 0; n <= widths.length; n++) {
        if (widthFor(n) <= available) best = n
        else break
      }
      setVisibleCount(best)
    }

    recalc()
    const observer = new ResizeObserver(recalc)
    observer.observe(container)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, measureRef, itemCount, ...deps])

  return visibleCount
}

/**
 * Header — AUREAL 3.0
 * Spec: docs/Header.md (Figma 16085:1209)
 *
 * Barra superior en dos niveles: la principal de 72px (logo, menú,
 * acciones de usuario) y la de navegación secundaria de 64px.
 *
 * Reutiliza Logos, Circular Button, Badge, AvatarButton y Profile Chip
 * (§6.1).
 *
 * §2 y §6.2: el archivo fuente separa los bloques con un `gap: 642px`
 * fijo, que solo funciona al ancho exacto de 1920px del ejemplo. El
 * propio spec pide reemplazarlo por `space-between`; así está.
 *
 * §6.3: `_NavbarOptions` y `Navigation bar` quedaron fuera del alcance
 * del spec — son sistemas de navegación con su propia complejidad. Lo
 * implementado es la estructura y el comportamiento de despliegue; el
 * detalle de estados de cada ítem necesita su propia especificación.
 *
 * §6.4: el ícono del Circular Button genérico de HeaderEnd no está
 * especificado. Se acepta por prop con un ícono de ayuda por defecto.
 *
 * La barra secundaria es una instancia del componente `Navigation bar`
 * (nodo 9794:1650), no una barra propia — antes se reimplementaba con
 * otro gap, otro padding y un estado "current" con subrayado teal que no
 * existe en Figma (`_HeaderLink` solo tiene default/hover/active/
 * disabled). Por eso desapareció la prop `currentNavbar`.
 *
 * §9: cuando `nav` no entra completo en el ancho disponible, los ítems
 * que no caben se agrupan detrás de un botón "Más" con su propio menú
 * — reemplaza el scroll horizontal silencioso que había antes (ver
 * docs/Header.md §9, decisión de implementación no verificada contra
 * Figma).
 *
 * Slots opcionales agregados para poder reutilizar este Header en
 * plataformas distintas de BYMA POINT, sin duplicar el componente. Los
 * tres son aditivos: sin pasarlos, el Header renderiza exactamente lo
 * mismo que antes.
 *
 *   `logo`       reemplaza la imagen fija de BYMA POINT. El spec §6.1
 *                dice que el bloque es una instancia de `Logos`, un
 *                component set con una variante por plataforma — o sea
 *                que el logo ES una variante, no un valor fijo. El
 *                default sigue siendo POINT para no cambiar nada de lo
 *                que ya existe.
 *   `search`     nodo libre que se inserta al principio de HeaderEnd.
 *                ⚠️ NO está en el archivo fuente: el spec del Header no
 *                documenta ningún campo de búsqueda (§2 solo lista
 *                logo, menú, ayuda, notificaciones, avatar y perfil). Es
 *                un slot para que la pantalla que lo necesite lo aporte,
 *                no un elemento nuevo del componente.
 *   `showAvatar` permite apagar el AvatarButton. En Figma es un nodo
 *                fijo, pero `Notifications` ya viene con `hidden: true`
 *                dentro del mismo symbol, así que HeaderEnd no es una
 *                fila cerrada: sus piezas se prenden y apagan.
 *   `showHelp`   ídem para el botón de ayuda (FAQs). Mismo argumento:
 *                si `Notifications` puede venir apagado dentro del
 *                symbol, HeaderEnd es una fila de piezas opcionales y no
 *                un bloque cerrado. Hace falta para las plataformas que
 *                no tienen centro de ayuda propio — sin esto, el botón
 *                queda visible apuntando a un `onHelp` que no existe.
 *
 * Corrección de funcionamiento: `AvatarButton` no tenía `onClick` ni
 * estado — el click no abría nada. Ahora abre un `AvatarModal
 * floating`, con Backdrop y el mismo comportamiento de overlay que
 * Modal/Drawer (Escape, foco atrapado, scroll bloqueado). El modal
 * tampoco devolvía la selección: "Guardar" cerraba sin aplicar nada.
 * Ahora `onSave` actualiza el estado local y `AvatarButton` pasa a
 * mostrar la foto propia o el avatar elegido de la grilla. Ver
 * Avatar.jsx y docs/Avatar.md.
 */
export default function Header({
  nav = [],
  navbar = [],
  logo = null,
  search = null,
  showAvatar = true,
  showHelp = true,
  user,
  /* `notifications` acepta un número (el conteo del badge) o `false`
     para ocultar la campana entera. En Figma el frame `Notifications`
     viene con `hidden: true` dentro del symbol del Header, o sea que es
     un elemento opcional de la composición, no fijo — el ejemplo por
     defecto del kit no lo muestra. */
  notifications = false,
  onNotifications,
  helpIcon = null,
  avatarImage,
  onHelp,
  onNavbarSelect,
  className = '',
  ...rest
}) {
  const [openIndex, setOpenIndex] = useState(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [avatarOpen, setAvatarOpen] = useState(false)
  const [avatarImageState, setAvatarImageState] = useState(avatarImage)
  const ref = useRef(null)
  const measureRef = useRef(null)

  const panelOpen = openIndex !== null || moreOpen
  useDismiss(
    ref,
    panelOpen,
    useCallback(() => {
      setOpenIndex(null)
      setMoreOpen(false)
    }, [])
  )

  const visibleCount = useHeaderNavOverflow(ref, measureRef, nav.length, [nav])
  const overflowCount = nav.length - visibleCount

  // Si el layout cambia (resize) mientras hay un menú abierto, se
  // cierra en vez de dejarlo "flotando" en un contexto que ya no existe
  // (un ítem puede pasar de la fila visible al panel "Más" o viceversa).
  useEffect(() => {
    setOpenIndex(null)
    setMoreOpen(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleCount])

  const visibleItems = nav.slice(0, visibleCount)
  const overflowItems = nav.slice(visibleCount)

  const seleccionarOverflow = () => {
    setOpenIndex(null)
    setMoreOpen(false)
  }

  return (
    <header className={['header', className].filter(Boolean).join(' ')} {...rest}>
      <div className="header__bar">
        <div className="header__start">
          {logo ?? (
            <LogoTema className="header__logo" claro={logoPointClaro} oscuro={logoPointOscuro} alt="BYMA POINT" />
          )}
        </div>

        <nav className="header__nav" aria-label="Navegación principal" ref={ref}>
          {visibleItems.map((item, i) => (
            <span className="header__nav-anchor" key={item.label}>
              <button
                type="button"
                className="header__nav-item"
                aria-expanded={item.items ? openIndex === i : undefined}
                aria-haspopup={item.items ? 'menu' : undefined}
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
              >
                {item.label}
                {item.items && <ChevronDownIcon width={16} height={16} />}
              </button>
              {openIndex === i && item.items && (
                <span className="header__submenu">
                  <SecondLevelMenu items={item.items} onSelect={() => setOpenIndex(null)} />
                </span>
              )}
            </span>
          ))}

          {overflowCount > 0 && (
            <span className="header__nav-anchor">
              <button
                type="button"
                className="header__nav-item"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                aria-label={`Más opciones de navegación (${overflowCount})`}
                onClick={() => {
                  setMoreOpen((v) => !v)
                  setOpenIndex(null)
                }}
              >
                Más
                {moreOpen ? <ChevronUpIcon width={16} height={16} /> : <ChevronDownIcon width={16} height={16} />}
              </button>

              {moreOpen && (
                <div className="header__nav-panel" role="menu" aria-label="Más opciones de navegación">
                  {overflowItems.map((item, localI) => {
                    const i = visibleCount + localI
                    const abierto = openIndex === i
                    return (
                      <div className="header__nav-panel-row" key={item.label}>
                        <button
                          type="button"
                          role="menuitem"
                          className="header__nav-panel-item"
                          aria-haspopup={item.items ? 'menu' : undefined}
                          aria-expanded={item.items ? abierto : undefined}
                          onClick={() => (item.items ? setOpenIndex(abierto ? null : i) : seleccionarOverflow())}
                        >
                          <span className="header__nav-panel-item-label">{item.label}</span>
                          {item.items &&
                            (abierto ? (
                              <ChevronUpIcon width={16} height={16} />
                            ) : (
                              <ChevronDownIcon width={16} height={16} />
                            ))}
                        </button>
                        {abierto && item.items && (
                          <div className="header__nav-panel-submenu">
                            <SecondLevelMenu items={item.items} onSelect={seleccionarOverflow} />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </span>
          )}

          {/* Medidor oculto: mismos ítems + trigger "Más", siempre
              montado (visibility:hidden) para conservar su ancho
              natural y poder recalcular cuántos entran de verdad. No se
              ve ni es interactivo (aria-hidden, sin botones reales). */}
          <span className="header__nav-measure" aria-hidden="true">
            {nav.map((item) => (
              <span className="header__nav-item" key={item.label}>
                {item.label}
                {item.items && <ChevronDownIcon width={16} height={16} />}
              </span>
            ))}
            <span className="header__nav-item">
              Más
              <ChevronDownIcon width={16} height={16} />
            </span>
          </span>
        </nav>

        <div className="header__end">
          {/* Slot de búsqueda: sin estilos propios acá a propósito — el
              ancho y el layout los define quien lo pasa, porque el
              componente no tiene un dato de Figma del que sacarlos. */}
          {search}

          {showHelp && (
            <CircularButton
              type="tertiary"
              size="medium"
              icon={helpIcon ?? <HelpIcon />}
              label="Ayuda"
              onClick={onHelp}
            />
          )}

          {notifications !== false && (
            <span className="header__notifications">
              <CircularButton
                type="tertiary"
                size="medium"
                icon={<NotificationIcon />}
                label={`Notificaciones${notifications ? `: ${notifications} sin leer` : ''}`}
                onClick={onNotifications}
              />
              {/* §2.1: Badge type=number si hay conteo, overflow si pasa
                  de 99. Sin conteo, la campana va sola. */}
              {notifications > 0 && (
                <span className="header__notifications-badge">
                  <Badge type={notifications > 99 ? 'overflow' : 'number'} size="s">
                    {notifications}
                  </Badge>
                </span>
              )}
            </span>
          )}

          {showAvatar && (
            /* Mientras llega el módulo, un hueco de 40px del mismo tamaño
               que el botón: sin él, el Profile Chip saltaría de lugar. */
            <Suspense fallback={<span className="header__avatar-placeholder" aria-hidden="true" />}>
              <AvatarButton image={avatarImageState} active={avatarOpen} onClick={() => setAvatarOpen(true)} />
            </Suspense>
          )}

          {user && <ProfileChip name={user.name} email={user.email} {...user} />}
        </div>
      </div>

      {/* Corregido — la barra secundaria es una instancia del componente
          `Navigation bar` (nodo 9794:1650 dentro del symbol del Header),
          no una barra propia. Antes se reimplementaba acá con otro gap,
          otro padding y un subrayado teal que no existe en el diseño.
          Ahora se usa el componente, que además aporta el panel de
          dropdown por ítem que el Header no tenía. */}
      {navbar.length > 0 && (
        <NavigationBar
          items={navbar.map((item) => (typeof item === 'string' ? { label: item } : item))}
          onSelect={onNavbarSelect}
        />
      )}

      {avatarOpen && (
        <Suspense fallback={null}>
          <AvatarModal
            floating
            onClose={() => setAvatarOpen(false)}
            onSave={(image) => image && setAvatarImageState(image)}
          />
        </Suspense>
      )}
    </header>
  )
}
