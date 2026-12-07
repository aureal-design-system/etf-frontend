import { useCallback, useRef, useState } from 'react'
import TooltipTrigger from './TooltipTrigger'

/**
 * Texto que se corta con «…» y muestra el resto en un Tooltip del kit al
 * pasar el mouse (o al llegar con Tab).
 *
 * Por defecto corta a **una línea** (`lineas={1}`). Con `lineas={N}`
 * corta a N renglones con `line-clamp`: es lo que usan las Cards S / M / L
 * para el título (2) y el texto del slot (4).
 *
 * El tooltip **sólo se monta si el texto está realmente cortado**. Se
 * mide comparando `scrollWidth` con `clientWidth` en una línea, y
 * `scrollHeight` con `clientHeight` en varias.
 *
 * La medición va en un **ref callback**, no en un `useEffect`. Con el
 * efecto, `el` quedaba capturado en el closure: cuando React recreaba el
 * span —al re-renderizar el panel que lo contiene— la referencia seguía
 * apuntando al nodo viejo, ya desprendido, y el nuevo no se medía nunca.
 * El callback corre cada vez que el nodo se monta, así que siempre mide
 * el que está en pantalla.
 *
 * Tres disparadores, porque el tamaño definitivo puede llegar tarde:
 *   · un `requestAnimationFrame`, para que el navegador haya hecho el
 *     layout (en el momento del montaje la lista puede no haber mostrado
 *     todavía su scrollbar, y ahí las dos medidas dan iguales);
 *   · `document.fonts.ready`, porque al cambiar la tipografía el texto
 *     pasa a desbordar sin que la caja cambie de tamaño;
 *   · un `ResizeObserver`, para cuando se angosta el contenedor.
 *
 * Por qué existe: el kit tiene la regla contraria —el texto nunca se
 * recorta, envuelve y el contenedor crece— y en estos lugares eso rompía
 * la grilla: una fila de dos renglones empujaba a las demás, o una card
 * con una descripción larga desparejaba el alto de toda su fila. Sólo se
 * usa en las excepciones del kit (Quick start/Quick Start.md §12.2).
 */
export default function TextoRecortado({
  children,
  className = '',
  /** Cantidad de renglones antes de cortar. 1 = una línea con «…». */
  lineas = 1,
  /** Elemento que se renderiza: `span` por defecto; `p` cuando el texto
   *  es un párrafo (el slot de una Card armado con `<p>`). */
  as: Elemento = 'span',
  /** Dónde sale la burbuja. Arriba por defecto: las filas suelen estar
   *  en una lista y abajo taparía la siguiente.
   *
   *  OJO con el nombre: en este kit la dirección nombra dónde queda la
   *  FLECHA, no la burbuja. `BottomCenter` = flecha abajo = burbuja
   *  arriba. Con `TopCenter` la burbuja caía debajo del título y tapaba
   *  la fila siguiente. */
  direction = 'BottomCenter',
  style,
  ...rest
}) {
  const [recortado, setRecortado] = useState(false)
  const nodoRef = useRef(null)
  const observadorRef = useRef(null)
  const multilinea = lineas > 1

  const medir = useCallback(() => {
    const el = nodoRef.current
    if (!el) return
    setRecortado(
      multilinea ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1,
    )
  }, [multilinea])

  const recibirNodo = useCallback(
    (el) => {
      observadorRef.current?.disconnect()
      nodoRef.current = el
      if (!el) return
      requestAnimationFrame(medir)
      document.fonts?.ready.then(medir)
      observadorRef.current = new ResizeObserver(medir)
      observadorRef.current.observe(el)
    },
    [medir],
  )

  const nodo = (
    <Elemento
      ref={recibirNodo}
      className={['texto-recortado', multilinea && 'texto-recortado--lineas', className]
        .filter(Boolean)
        .join(' ')}
      style={multilinea ? { ...style, '--texto-recortado-lineas': lineas } : style}
      {...rest}
    >
      {children}
    </Elemento>
  )

  if (!recortado || typeof children !== 'string') return nodo

  return (
    <TooltipTrigger label={children} direction={direction} className="texto-recortado__ancla">
      {nodo}
    </TooltipTrigger>
  )
}
