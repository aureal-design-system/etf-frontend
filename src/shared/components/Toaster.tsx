/**
 * Toaster — confirmaciones breves con el `Toast` del kit (doc 02 §6).
 * `role="status"`; los errores van inline, no en toast (doc 03 §8).
 *
 * El kit no define dónde se ubica el Toast en pantalla: lo pone quien lo
 * usa. Va fijo abajo a la derecha, por encima del chrome (mismo criterio
 * que Pool de Liquidez). Se descarta solo a los 6 s.
 *
 * `ambito`: cuando cambia (otro usuario, o nadie tras cerrar sesión) se
 * descartan los toasts que había: la confirmación de una acción de Caja no
 * puede quedar flotando sobre la pantalla del siguiente usuario.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Toast } from '../ui'

export interface DatosToast {
  estado?: 'positive' | 'negative' | 'warning' | 'informative' | string
  titulo: string
  texto?: string
}

interface ValorToast {
  mostrar: (toast: DatosToast) => void
}

const Contexto = createContext<ValorToast | null>(null)
const DURACION = 6000

export function ToastProvider({ children, ambito = null }: { children: ReactNode; ambito?: string | null }) {
  const [toasts, setToasts] = useState<(DatosToast & { id: number })[]>([])
  const id = useRef(0)

  const ambitoAnterior = useRef(ambito)
  useEffect(() => {
    if (ambitoAnterior.current === ambito) return
    ambitoAnterior.current = ambito
    setToasts([])
  }, [ambito])

  const cerrar = useCallback((n: number) => setToasts((ts) => ts.filter((t) => t.id !== n)), [])

  const mostrar = useCallback(
    ({ estado = 'positive', titulo, texto }: DatosToast) => {
      const n = ++id.current
      setToasts((ts) => [...ts.slice(-2), { id: n, estado, titulo, texto }])
      setTimeout(() => cerrar(n), DURACION)
    },
    [cerrar],
  )

  const valor = useMemo(() => ({ mostrar }), [mostrar])

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="etf-toasts" aria-live="polite">
        {toasts.map((t) => (
          <Toast key={t.id} state={t.estado} title={t.titulo} text={t.texto} showTime={false} onClose={() => cerrar(t.id)} />
        ))}
      </div>
    </Contexto.Provider>
  )
}

export function useToast(): ValorToast {
  return useContext(Contexto)
}
