import { useCallback, useEffect, useRef, useState } from 'react'

/** ¿El usuario pidió menos movimiento? Entonces no se espera la salida. */
const reducido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * useSalida — deja correr la animación de SALIDA antes de desmontar.
 *
 * React desmonta en el acto: si el padre saca el componente del árbol
 * cuando se cierra, no hay salida que mostrar. Este hook intercepta el
 * cierre: marca `saliendo` (el CSS anima la salida con esa clase) y
 * recién después de `duracion` ms llama al `onClose` real, que es el que
 * hace que el padre lo desmonte.
 *
 *   const { saliendo, cerrar } = useSalida(onClose, 200)
 *   <div className={saliendo ? 'x x--saliendo' : 'x'}> … <button onClick={cerrar}>
 *
 * Con `prefers-reduced-motion` no espera: cierra en el acto.
 * Un segundo `cerrar` durante la salida se ignora.
 */
export default function useSalida(onClose, duracion) {
  const [saliendo, setSaliendo] = useState(false)
  const timer = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => () => clearTimeout(timer.current), [])

  const cerrar = useCallback(
    (...args) => {
      if (timer.current) return
      if (reducido() || !duracion) {
        onCloseRef.current?.(...args)
        return
      }
      setSaliendo(true)
      timer.current = setTimeout(() => {
        timer.current = null
        setSaliendo(false)
        onCloseRef.current?.(...args)
      }, duracion)
    },
    [duracion],
  )

  return { saliendo, cerrar }
}
