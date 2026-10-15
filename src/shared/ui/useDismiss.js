import { useEffect, useRef } from 'react'

/** Evento con el que un panel avisa que se abrió: los demás se cierran. */
const EVENTO = 'aureal:panel-abierto'

/**
 * Cierra un panel flotante al hacer click afuera o apretar Escape.
 *
 * Y garantiza que haya UNO SOLO abierto a la vez en toda la plataforma
 * (checklist de conformidad: el dropdown de Action Icon / Tertiary «solo
 * una instancia abierta a la vez»). El click afuera ya cerraba el
 * anterior al abrir otro con el mouse, pero abriendo desde el teclado
 * —Tab hasta otro botón y Enter— quedaban dos abiertos. Al abrirse, el
 * panel avisa con un evento y los demás se cierran.
 */
export default function useDismiss(ref, open, onDismiss) {
  const onDismissRef = useRef(onDismiss)
  onDismissRef.current = onDismiss

  useEffect(() => {
    if (!open) return
    const yo = {}
    window.dispatchEvent(new CustomEvent(EVENTO, { detail: yo }))

    const onOtroAbierto = (e) => {
      if (e.detail !== yo) onDismissRef.current()
    }
    const onDocClick = (e) => {
      if (!ref.current?.contains(e.target)) onDismissRef.current()
    }
    const onKey = (e) => e.key === 'Escape' && onDismissRef.current()

    window.addEventListener(EVENTO, onOtroAbierto)
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(EVENTO, onOtroAbierto)
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref, open])
}
