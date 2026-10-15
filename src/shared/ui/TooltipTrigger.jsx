import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'
import Tooltip from './Tooltip'

/**
 * TooltipTrigger — AUREAL 3.0
 * Spec: componentes/tooltip-especificacion.md · docs/Tooltip.md §7.1
 *
 * `Tooltip` es sólo la burbuja del symbol de Figma (898:1108): no se
 * posiciona, no se muestra ni se esconde, y no se enlaza con nada. Este
 * componente es el ancla que resuelve esas tres cosas una sola vez.
 *
 * ── POR QUÉ LA BURBUJA VA EN UN PORTAL ─────────────────────────────
 *
 * La primera versión colgaba la burbuja `position: absolute` del propio
 * disparador. Funcionaba en una página suelta, pero dentro de una tabla
 * la burbuja quedaba RECORTADA: `.table` lleva `overflow: hidden` para
 * recortar su radio de 12px, y `.table__scroll` lleva `overflow-x: auto`
 * para el scroll horizontal. Cualquier ancestro con `overflow` distinto
 * de `visible` recorta a sus descendientes absolutos, y no hay z-index
 * que lo evite — el tooltip de "Habilitar cuenta completa" salía cortado
 * contra el borde del panel.
 *
 * Ahora la burbuja se monta en `document.body` con `position: fixed` y
 * coordenadas calculadas desde el rectángulo del disparador. Fuera del
 * árbol del panel, ningún `overflow` de ningún contenedor la alcanza.
 *
 * ── POSICIÓN Y COLISIÓN CON EL VIEWPORT ────────────────────────────
 *
 *   1. La punta de la flecha apunta al centro del disparador, sea cual
 *      sea la dirección: se mide dónde cae la flecha dentro de la burbuja
 *      y se corre la burbuja para que coincida.
 *   2. Si la burbuja se sale del viewport por un costado, se desplaza
 *      hacia adentro hasta dejar 16px de margen, y la flecha se corre en
 *      sentido contrario para seguir apuntando al disparador. La flecha
 *      nunca invade las esquinas redondeadas (8px de radio).
 *   3. Si no entra arriba (o abajo), se espeja: `BottomCenter` pasa a
 *      `TopCenter` y la burbuja aparece del otro lado del disparador.
 *
 * ── CUÁNDO SE MUESTRA ──────────────────────────────────────────────
 *
 *   · Hover: aparece al entrar el puntero y DESAPARECE al salir. Antes
 *     también respondía a `:focus-within`, y como un botón conserva el
 *     foco después del click, el tooltip quedaba pegado en pantalla
 *     aunque el mouse ya se hubiera ido.
 *   · Foco de teclado: aparece sólo con foco VISIBLE (`:focus-visible`),
 *     o sea cuando se llega con Tab. En un botón de ícono el tooltip es
 *     el único nombre visible que hay; sin esto quien navega con teclado
 *     se queda sin él.
 *   · Click: lo cierra. La acción ya se ejecutó.
 *   · Escape: lo cierra (WCAG 1.4.13, contenido descartable).
 *
 * `aria-describedby` se enlaza sólo mientras la burbuja existe: apuntar
 * a un id que no está en el DOM no describe nada. El nombre accesible del
 * disparador sigue siendo su `aria-label` — el tooltip lo describe, no
 * lo nombra.
 *
 * Sin `label` devuelve al hijo tal cual, sin envolverlo.
 */

/** Separación entre la punta de la flecha y el disparador: los 7,333px
 *  de la flecha más aire. */
const SEPARACION = 12
/** Margen mínimo contra los bordes del viewport. */
const MARGEN_VIEWPORT = 16
/** La flecha no puede entrar en las esquinas redondeadas de la burbuja:
 *  8px de radio más la mitad de sus 12px de base. */
const LIMITE_FLECHA = 8 + 6

/** La dirección opuesta, para cuando la burbuja no entra del lado pedido. */
const ESPEJO = {
  TopStart: 'BottomStart',
  TopCenter: 'BottomCenter',
  TopEnd: 'BottomEnd',
  BottomStart: 'TopStart',
  BottomCenter: 'TopCenter',
  BottomEnd: 'TopEnd',
  Start: 'End',
  End: 'Start',
}

/** Offset de la flecha desde el borde en las variantes Start/End (Figma). */
const OFFSET_FLECHA = 16
/** Mitad de la base de 12px de la flecha. */
const MEDIA_BASE_FLECHA = 6

function centroNaturalDeLaFlecha(direccion, anchoBurbuja) {
  if (direccion.endsWith('Start')) return OFFSET_FLECHA + MEDIA_BASE_FLECHA
  if (direccion.endsWith('End')) return anchoBurbuja - OFFSET_FLECHA - MEDIA_BASE_FLECHA
  return anchoBurbuja / 2
}

const acotar = (valor, min, max) => Math.min(Math.max(valor, min), Math.max(min, max))

/**
 * Calcula dónde va la burbuja. Todo en coordenadas de viewport, porque la
 * burbuja es `position: fixed`.
 *
 * `burbuja` y `flecha` son las medidas reales ya renderizadas: el ancho
 * de la burbuja depende del texto, así que no se puede calcular antes.
 */
function calcularPosicion(direccion, disparador, burbuja, flecha, viewport) {
  const lateral = direccion === 'Start' || direccion === 'End'

  if (lateral) {
    // `Start` = flecha en el borde izquierdo → burbuja a la DERECHA.
    const aLaDerecha = direccion === 'Start'
    const left = aLaDerecha
      ? disparador.right + SEPARACION
      : disparador.left - SEPARACION - burbuja.width
    const cabe = aLaDerecha
      ? left + burbuja.width <= viewport.width - MARGEN_VIEWPORT
      : left >= MARGEN_VIEWPORT

    const centroY = disparador.top + disparador.height / 2
    const topIdeal = centroY - burbuja.height / 2
    const top = acotar(topIdeal, MARGEN_VIEWPORT, viewport.height - MARGEN_VIEWPORT - burbuja.height)
    return { cabe, left, top, desplazamiento: topIdeal - top }
  }

  // `Top*` = flecha arriba → burbuja DEBAJO del disparador.
  const debajo = direccion.startsWith('Top')
  const top = debajo
    ? disparador.bottom + SEPARACION
    : disparador.top - SEPARACION - burbuja.height
  const cabe = debajo
    ? top + burbuja.height <= viewport.height - MARGEN_VIEWPORT
    : top >= MARGEN_VIEWPORT

  // Que el centro de la flecha caiga sobre el centro del disparador.
  const centroX = disparador.left + disparador.width / 2
  const leftIdeal = centroX - flecha.centroX
  const left = acotar(leftIdeal, MARGEN_VIEWPORT, viewport.width - MARGEN_VIEWPORT - burbuja.width)

  // Si la burbuja se corrió, la flecha se corre al revés para seguir
  // apuntando al disparador — sin meterse en las esquinas redondeadas.
  const deseado = leftIdeal - left
  const desplazamiento = acotar(
    flecha.centroX + deseado,
    LIMITE_FLECHA,
    burbuja.width - LIMITE_FLECHA,
  ) - flecha.centroX

  return { cabe, left, top, desplazamiento }
}

export default function TooltipTrigger({
  label,
  direction = 'BottomCenter',
  children,
  className = '',
  ...rest
}) {
  const id = useId()
  const anclaRef = useRef(null)
  const burbujaRef = useRef(null)
  const [abierto, setAbierto] = useState(false)
  /* El tema del subárbol donde vive el disparador. La burbuja se monta en
     un portal sobre `document.body`, fuera de ese subárbol, así que no lo
     heredaría: hay que copiárselo. Sin esto, el tooltip de un Access
     Panel en claro salía oscuro si la página estaba en oscuro. */
  const [tema, setTema] = useState(null)
  const [posicion, setPosicion] = useState(null)

  const abrir = useCallback(() => {
    setTema(anclaRef.current?.closest('[data-theme]')?.getAttribute('data-theme') ?? null)
    setAbierto(true)
  }, [])
  const cerrar = useCallback(() => {
    setAbierto(false)
    setPosicion(null)
  }, [])

  const reposicionar = useCallback(() => {
    const ancla = anclaRef.current
    const burbuja = burbujaRef.current
    if (!ancla || !burbuja) return

    // El disparador es el primer hijo del ancla; el ancla es `inline-flex`
    // y mide lo mismo, pero se mide el hijo por si trae márgenes propios.
    const disparador = (ancla.firstElementChild ?? ancla).getBoundingClientRect()
    const cajaBurbuja = burbuja.getBoundingClientRect()
    /* Dónde cae el centro de la flecha dentro de la burbuja, SIN
       desplazamiento. Se calcula de la geometría de Figma y no se mide del
       DOM: al reposicionar durante un scroll la flecha ya está corrida, y
       medirla acumularía el corrimiento en cada evento. */
    const medidaFlecha = { centroX: centroNaturalDeLaFlecha(direction, cajaBurbuja.width) }
    const viewport = { width: window.innerWidth, height: window.innerHeight }

    let efectiva = direction
    let calculo = calcularPosicion(efectiva, disparador, cajaBurbuja, medidaFlecha, viewport)

    // No entra del lado pedido: se prueba el espejo, y sólo se usa si ése
    // sí entra. Si ninguno entra, se queda con el pedido.
    if (!calculo.cabe && ESPEJO[direction]) {
      const espejo = ESPEJO[direction]
      const alternativa = calcularPosicion(espejo, disparador, cajaBurbuja, medidaFlecha, viewport)
      if (alternativa.cabe) {
        efectiva = espejo
        calculo = alternativa
      }
    }

    setPosicion({
      direccion: efectiva,
      left: Math.round(calculo.left),
      top: Math.round(calculo.top),
      desplazamiento: Math.round(calculo.desplazamiento),
    })
  }, [direction])

  // Primera medición antes de pintar, para que la burbuja no aparezca un
  // cuadro en (0, 0) y después salte a su lugar.
  useLayoutEffect(() => {
    if (abierto) reposicionar()
  }, [abierto, label, reposicionar])

  // Mientras está abierta: seguir al disparador si la página scrollea o
  // cambia de tamaño, y cerrar con Escape. `capture` para enterarse del
  // scroll de cualquier contenedor, no sólo del de la ventana.
  useEffect(() => {
    if (!abierto) return undefined
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrar()
    }
    window.addEventListener('scroll', reposicionar, true)
    window.addEventListener('resize', reposicionar)
    window.addEventListener('keydown', alTeclear)
    return () => {
      window.removeEventListener('scroll', reposicionar, true)
      window.removeEventListener('resize', reposicionar)
      window.removeEventListener('keydown', alTeclear)
    }
  }, [abierto, reposicionar, cerrar])

  if (!label) return children

  // Se SUMA a la descripción que el hijo ya traiga, no la reemplaza: un
  // control puede tener su propia explicación (el motivo por el que una
  // columna no se puede ocultar) y el tooltip no tiene que borrarla.
  const disparador = isValidElement(children)
    ? cloneElement(children, {
        'aria-describedby':
          [children.props['aria-describedby'], abierto ? id : null].filter(Boolean).join(' ') ||
          undefined,
      })
    : children

  // Sólo el foco de teclado abre: el foco que deja un click no.
  const alEnfocar = (e) => {
    if (e.target.matches?.(':focus-visible')) abrir()
  }

  const dir = posicion?.direccion ?? direction

  return (
    <span
      ref={anclaRef}
      className={['tooltip-anchor', className].filter(Boolean).join(' ')}
      onPointerEnter={abrir}
      onPointerLeave={cerrar}
      onPointerDown={cerrar}
      onFocus={alEnfocar}
      onBlur={cerrar}
      {...rest}
    >
      {disparador}
      {abierto &&
        createPortal(
          <Tooltip
            ref={burbujaRef}
            id={id}
            data-theme={tema ?? undefined}
            direction={dir}
            className={['tooltip--floating', posicion && 'tooltip--placed'].filter(Boolean).join(' ')}
            style={{
              left: posicion?.left ?? 0,
              top: posicion?.top ?? 0,
              '--tooltip-arrow-shift': `${posicion?.desplazamiento ?? 0}px`,
            }}
          >
            {label}
          </Tooltip>,
          document.body,
        )}
    </span>
  )
}
