import { useEffect } from 'react'

/** Aire entre el borde inferior del panel y el del contenedor. */
const MARGEN = 16

/** El ancestro más cercano que scrollea en vertical (Drawer, Modal…). */
function contenedorConScroll(el) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p)
    if (overflowY === 'auto' || overflowY === 'scroll') return p
  }
  return null
}

/**
 * Al abrir un panel flotante (desplegable, calendario) lo trae a la vista
 * si quedó cortado por debajo de su contenedor con scroll — o de la
 * ventana, si no hay contenedor. Sin esto, el desplegable del último
 * campo del Drawer de filtros se abría debajo del borde visible.
 *
 * Sólo scrollea lo justo y nunca más que el borde superior del panel, y
 * no toca contenedores con `overflow: hidden` (a diferencia de
 * `scrollIntoView`, que también los desplaza).
 */
export default function useEnVista(ref, abierto) {
  useEffect(() => {
    const panel = ref.current
    if (!abierto || !panel) return
    const caja = contenedorConScroll(panel)
    const limites = caja ? caja.getBoundingClientRect() : { top: 0, bottom: window.innerHeight }
    const r = panel.getBoundingClientRect()
    const sobra = Math.min(r.bottom + MARGEN - limites.bottom, r.top - limites.top)
    if (sobra > 0) (caja ?? window).scrollBy({ top: sobra })
  }, [ref, abierto])
}
