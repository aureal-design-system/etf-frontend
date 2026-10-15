import { useCallback, useEffect, useRef, useState } from 'react'

/** Cuánto hay que mover el puntero para que el apretón sea un arrastre y
 *  no un click: menos que esto, la columna ordena. */
const UMBRAL = 6
/** Franja de los bordes del área de scroll donde el arrastre la desplaza. */
const BORDE_AUTOSCROLL = 48

/**
 * Reorganizar columnas arrastrando el encabezado (guía §10, flujo 3).
 *
 *   1. Se aprieta un encabezado. Si el puntero se mueve más de 6px, es
 *      un arrastre; si no, es un click y la columna ordena.
 *   2. Aparece una copia flotante del encabezado que sigue al puntero y
 *      una línea que marca dónde va a quedar ANTES de soltar.
 *   3. Cerca de los bordes, el área de scroll se desplaza sola: si no,
 *      no habría forma de llevar una columna a una posición fuera de
 *      vista.
 *   4. Al soltar se escribe el orden en el estado. Escape cancela.
 *
 * Sólo mouse y lápiz. En pantallas táctiles el mismo gesto es el scroll
 * horizontal de la grilla, y no hay forma limpia de distinguirlos sin
 * romper uno de los dos: en touch se reordena desde el panel de
 * columnas, cuyas asas sí son de arrastre.
 */
export default function useArrastreColumnas({ scrollRef, onSoltar }) {
  const [arrastre, setArrastre] = useState(null)
  // Copia del último estado del arrastre, para leerlo al soltar sin
  // meter efectos dentro de un `setState` (que en StrictMode corre dos
  // veces y movería la columna dos lugares).
  const arrastreRef = useRef(null)
  const inicioRef = useRef(null)
  const suprimirClickRef = useRef(false)
  const onSoltarRef = useRef(onSoltar)
  onSoltarRef.current = onSoltar

  const limpiar = useRef(() => {})

  /** Dónde caería la columna con el puntero en `x`. */
  const calcularDestino = useCallback(
    (x, id) => {
      const area = scrollRef.current
      if (!area) return null
      const ths = Array.from(area.querySelectorAll('th.table__th--movible'))
      const caja = area.getBoundingClientRect()
      let antesDe = null
      let borde = null
      for (const th of ths) {
        const r = th.getBoundingClientRect()
        if (x < r.left + r.width / 2) {
          antesDe = th.getAttribute('data-columna')
          borde = r.left
          break
        }
      }
      if (borde === null && ths.length) borde = ths[ths.length - 1].getBoundingClientRect().right
      return {
        antesDe,
        // La línea se posiciona dentro del área de scroll, en coordenadas
        // de su contenido: así se mueve con el scroll.
        indicadorX: (borde ?? caja.left) - caja.left + area.scrollLeft,
        alto: area.querySelector('table')?.offsetHeight ?? area.scrollHeight,
        quieto: antesDe === id,
      }
    },
    [scrollRef],
  )

  const terminar = useCallback((confirmar) => {
    const inicio = inicioRef.current
    const actual = arrastreRef.current
    limpiar.current()
    inicioRef.current = null
    arrastreRef.current = null
    setArrastre(null)
    if (!inicio?.arrastrando) return
    // El click que sigue al soltar no tiene que ordenar la columna.
    suprimirClickRef.current = true
    setTimeout(() => {
      suprimirClickRef.current = false
    }, 0)
    if (confirmar && actual && !actual.quieto) onSoltarRef.current?.(inicio.id, actual.antesDe)
  }, [])

  const alApretar = useCallback(
    (e, id) => {
      if (e.button !== 0 || e.pointerType === 'touch') return
      const th = e.currentTarget
      inicioRef.current = {
        id,
        x: e.clientX,
        y: e.clientY,
        arrastrando: false,
        etiqueta: th.querySelector('.table__th-label')?.textContent ?? '',
        ancho: th.offsetWidth,
      }

      const alMover = (ev) => {
        const inicio = inicioRef.current
        if (!inicio) return
        if (!inicio.arrastrando) {
          if (Math.hypot(ev.clientX - inicio.x, ev.clientY - inicio.y) < UMBRAL) return
          inicio.arrastrando = true
          document.body.classList.add('table-arrastrando')
        }
        ev.preventDefault()

        const area = scrollRef.current
        if (area) {
          const r = area.getBoundingClientRect()
          if (ev.clientX < r.left + BORDE_AUTOSCROLL) area.scrollLeft -= 16
          else if (ev.clientX > r.right - BORDE_AUTOSCROLL) area.scrollLeft += 16
        }

        const nuevo = {
          id: inicio.id,
          x: ev.clientX,
          y: ev.clientY,
          etiqueta: inicio.etiqueta,
          ancho: inicio.ancho,
          ...calcularDestino(ev.clientX, inicio.id),
        }
        arrastreRef.current = nuevo
        setArrastre(nuevo)
      }
      const alSoltar = () => terminar(true)
      const alTeclear = (ev) => {
        if (ev.key === 'Escape' && inicioRef.current?.arrastrando) {
          ev.preventDefault()
          terminar(false)
        }
      }

      window.addEventListener('pointermove', alMover)
      window.addEventListener('pointerup', alSoltar)
      window.addEventListener('pointercancel', alSoltar)
      window.addEventListener('keydown', alTeclear)
      limpiar.current = () => {
        window.removeEventListener('pointermove', alMover)
        window.removeEventListener('pointerup', alSoltar)
        window.removeEventListener('pointercancel', alSoltar)
        window.removeEventListener('keydown', alTeclear)
        document.body.classList.remove('table-arrastrando')
      }
    },
    [calcularDestino, scrollRef, terminar],
  )

  useEffect(() => () => limpiar.current(), [])

  return {
    arrastre,
    alApretar,
    /** ¿Hay que ignorar este click? (llega justo después de soltar) */
    suprimirClick: () => suprimirClickRef.current,
  }
}
