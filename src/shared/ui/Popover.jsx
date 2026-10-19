import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

/**
 * Popover — AUREAL 3.0
 *
 * Panel flotante anclado a un disparador: la caja de los desplegables
 * que no pueden colgar del elemento que los abre.
 *
 * ── POR QUÉ EXISTE ──────────────────────────────────────────────────
 *
 * Los desplegables del kit (Listbox, el panel del Input) son
 * `position: absolute` dentro de su disparador. Eso alcanza en un
 * formulario, pero NO dentro de una tabla: el área de la grilla lleva
 * `overflow-x: auto` para el scroll horizontal, y cualquier ancestro con
 * overflow distinto de `visible` recorta a sus descendientes absolutos.
 * El panel de configuración de columnas y el menú de acciones de fila
 * salían cortados contra el borde de la grilla. Es el mismo problema que
 * ya había resuelto `TooltipTrigger`, y se resuelve igual: portal sobre
 * `document.body` y `position: fixed` con coordenadas calculadas.
 *
 * ── EL TEMA ─────────────────────────────────────────────────────────
 *
 * Al salir del subárbol del disparador, el panel dejaría de heredar su
 * `data-theme` (la trampa que tuvo el tooltip). Se copia el del ancla al
 * abrir: de él salen el glow y el foco, que tienen que leerse sobre la
 * superficie donde está la tabla.
 *
 * El CONTENIDO va siempre con `data-theme="dark"`: la caja es la de los
 * desplegables del kit (`listbox/background/default`, blue-700), que en
 * Figma es azul en los dos modos. Un checkbox o un campo adentro tienen
 * que resolver sus tokens contra ese azul, no contra la página. Si
 * diseño define el desplegable claro, cambia ese atributo y el token.
 *
 * ── COMPORTAMIENTO ──────────────────────────────────────────────────
 *
 *   · Abre debajo del disparador. Si no entra completo, se queda abajo y
 *     achica su alto al espacio disponible (la lista de adentro scrollea).
 *     Sólo abre arriba si debajo quedan menos de 240px y arriba hay más
 *     lugar. Antes saltaba arriba apenas no entraba entero, y el panel de
 *     «Columnas» de una tabla en mitad de la página abría hacia arriba.
 *     Se corre hacia adentro para dejar 16px contra los bordes del viewport.
 *   · Sigue al disparador si la página o cualquier contenedor scrollea.
 *   · Click afuera o Escape lo cierran. Escape devuelve el foco al
 *     disparador; el foco entra al panel al abrirse y Tab circula
 *     adentro mientras está abierto.
 */

const MARGEN = 16
const SEPARACION = 8
/** Debajo de esto no vale la pena abrir abajo: título + buscador + 3 filas. */
const MIN_ABAJO = 240
const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** El elemento enfocable del ancla: el ancla misma o el primero adentro. */
function enfocableDe(nodo) {
  if (!nodo) return null
  return nodo.matches?.(ENFOCABLES) ? nodo : nodo.querySelector?.(ENFOCABLES)
}

export default function Popover({
  anchorRef,
  open,
  onClose,
  /** `start` alinea el borde izquierdo con el del disparador; `end`, el
   *  derecho — para los que se abren desde el extremo de la tabla. */
  align = 'start',
  label,
  role = 'dialog',
  /** Enfocar el primer control al abrir. `false` para menús que se
   *  abren con el mouse y no tienen que robar el foco. */
  autoFocus = true,
  className = '',
  children,
  ...rest
}) {
  const panelRef = useRef(null)
  const [posicion, setPosicion] = useState(null)
  const [tema, setTema] = useState(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const reposicionar = useCallback(() => {
    const ancla = anchorRef.current
    const panel = panelRef.current
    if (!ancla || !panel) return
    const r = ancla.getBoundingClientRect()
    const p = panel.getBoundingClientRect()
    const ancho = window.innerWidth
    const alto = window.innerHeight

    const idealX = align === 'end' ? r.right - p.width : r.left
    const left = Math.min(Math.max(idealX, MARGEN), Math.max(MARGEN, ancho - MARGEN - p.width))

    const abajo = alto - MARGEN - (r.bottom + SEPARACION)
    const encima = r.top - SEPARACION - MARGEN
    const arriba = abajo < MIN_ABAJO && encima > abajo
    const altoMax = Math.max(0, arriba ? encima : abajo)
    const top = arriba ? r.top - SEPARACION - Math.min(p.height, altoMax) : r.bottom + SEPARACION
    setPosicion({ left: Math.round(left), top: Math.round(top), arriba, altoMax: Math.round(altoMax) })
  }, [anchorRef, align])

  const cerrar = useCallback(
    (devolverFoco) => {
      onCloseRef.current?.()
      if (devolverFoco) enfocableDe(anchorRef.current)?.focus()
    },
    [anchorRef],
  )

  // Primera medición antes de pintar: sin esto el panel aparece un cuadro
  // en (0, 0) y salta a su lugar.
  useLayoutEffect(() => {
    if (!open) {
      setPosicion(null)
      return
    }
    setTema(anchorRef.current?.closest('[data-theme]')?.getAttribute('data-theme') ?? null)
    reposicionar()
  }, [open, reposicionar, anchorRef])

  useEffect(() => {
    if (!open) return undefined
    const panel = panelRef.current

    const observador = new ResizeObserver(reposicionar)
    if (panel) observador.observe(panel)

    // `pointerdown` en captura: se entera antes de que el click llegue a
    // otro control y lo dispare con el panel todavía abierto encima.
    const alTocarAfuera = (e) => {
      if (panel?.contains(e.target) || anchorRef.current?.contains(e.target)) return
      // Un tooltip o un panel anidado (el calendario de un campo de
      // fecha) viven en su propio portal: tocarlos no es tocar afuera.
      if (e.target.closest?.('.tooltip, .popover')) return
      cerrar(false)
    }

    const alTeclear = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        cerrar(true)
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const nodos = Array.from(panel.querySelectorAll(ENFOCABLES))
      if (nodos.length === 0) return
      const primero = nodos[0]
      const ultimo = nodos[nodos.length - 1]
      if (e.shiftKey && document.activeElement === primero) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primero.focus()
      }
    }

    window.addEventListener('scroll', reposicionar, true)
    window.addEventListener('resize', reposicionar)
    document.addEventListener('pointerdown', alTocarAfuera, true)
    panel?.addEventListener('keydown', alTeclear)
    return () => {
      observador.disconnect()
      window.removeEventListener('scroll', reposicionar, true)
      window.removeEventListener('resize', reposicionar)
      document.removeEventListener('pointerdown', alTocarAfuera, true)
      panel?.removeEventListener('keydown', alTeclear)
    }
  }, [open, reposicionar, cerrar, anchorRef])

  // El foco entra al panel al abrirse: el portal está al final del
  // documento, y con Tab desde el disparador no se llegaría nunca.
  useEffect(() => {
    if (!open || !autoFocus) return
    const id = requestAnimationFrame(() => {
      const panel = panelRef.current
      ;(panel?.querySelector(ENFOCABLES) ?? panel)?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(id)
  }, [open, autoFocus])

  if (!open) return null

  return createPortal(
    <div
      ref={panelRef}
      role={role}
      aria-label={label}
      tabIndex={-1}
      data-theme={tema ?? undefined}
      className={['popover', posicion?.arriba && 'popover--arriba', className].filter(Boolean).join(' ')}
      style={{
        left: posicion?.left ?? 0,
        top: posicion?.top ?? 0,
        visibility: posicion ? 'visible' : 'hidden',
        // El alto que entra del lado elegido; el CSS lo combina con el tope de 480px.
        '--popover-alto-max': posicion ? `${posicion.altoMax}px` : undefined,
      }}
      {...rest}
    >
      <div className="popover__contenido" data-theme="dark">
        {children}
      </div>
    </div>,
    document.body,
  )
}
