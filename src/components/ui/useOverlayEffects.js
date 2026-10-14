import { useEffect, useRef } from 'react'

/** Overlays montados, del más viejo al más nuevo. Con un Modal abierto
 *  sobre un Drawer, Escape y Tab los atiende sólo el de arriba: antes
 *  Escape cerraba los dos a la vez. */
const PILA = []

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Comportamiento estándar de overlay (Modal, Drawer flotante): cierra con
 * Escape, bloquea el scroll del body mientras está montado, atrapa el foco
 * (Tab / Shift+Tab) dentro del panel y devuelve el foco al disparador al
 * desmontar. `enabled` deja el hook inerte cuando el panel no es flotante
 * (por ejemplo Modal con `floating={false}` o Drawer sin `fixed`).
 */
export default function useOverlayEffects(ref, onClose, enabled = true) {
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!enabled) return undefined

    const previouslyFocused = document.activeElement
    const yo = {}
    PILA.push(yo)

    const getFocusable = () =>
      ref.current ? Array.from(ref.current.querySelectorAll(FOCUSABLE_SELECTOR)) : []

    const focusable = getFocusable()
    ;(focusable[0] ?? ref.current)?.focus()

    const onKeyDown = (e) => {
      if (PILA[PILA.length - 1] !== yo) return
      if (e.key === 'Escape') {
        onCloseRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      const nodes = getFocusable()
      if (nodes.length === 0) {
        e.preventDefault()
        ref.current?.focus()
        return
      }
      const first = nodes[0]
      const last = nodes[nodes.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)

    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      PILA.splice(PILA.indexOf(yo), 1)
      document.body.style.overflow = prevOverflow
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus()
    }
  }, [ref, enabled])
}
