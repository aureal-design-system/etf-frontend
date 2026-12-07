/**
 * InfoToggletip — ícono «i» que abre un Toggletip del kit.
 *
 * NO es un componente del kit: el kit trae la burbuja (`Toggletip`) pero
 * no su disparador. Pariente: `TooltipTrigger` (hover). El Toggletip se
 * abre con click (puede tener título y varias líneas), así que se compone:
 *   ActionIcon (el «i», con `aria-expanded`) + Toggletip en un portal.
 * El portal evita que lo recorte el `overflow` del Panel o de la Table
 * (mismo motivo que TooltipTrigger). Se cierra con click afuera, Escape
 * o al hacer scroll. Sólo tokens.
 *
 * Va arriba del «i», con la flecha al inicio (`BottomStart`). Si así no
 * entra en la ventana (un «i» cerca del borde derecho, o una pantalla
 * angosta), la flecha pasa al final (`BottomEnd`) y la burbuja crece
 * hacia la izquierda; si no entra arriba, va abajo (`Top*`). Donde entra,
 * queda exactamente igual que antes.
 */
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ActionIcon, Toggletip } from '../ui'
import Icon from './Icon'

/** La flecha `BottomStart` está a 16px del borde + la mitad de su ancho (6px). */
const CENTRO_FLECHA = 22
const SEPARACION = 10
/** Aire mínimo con el borde de la ventana (el margen de mobile, 16). */
const MARGEN = 16

type Lado = 'BottomStart' | 'BottomEnd' | 'TopStart' | 'TopEnd'

interface Props {
  titulo: string
  /** Nombre accesible del botón (por defecto, el título). */
  label?: string
  children: ReactNode
}

export default function InfoToggletip({ titulo, label, children }: Props) {
  const id = useId()
  const [abierto, setAbierto] = useState(false)
  const [pos, setPos] = useState<{ left: number; top: number; lado: Lado } | null>(null)
  const ancla = useRef<HTMLSpanElement>(null)
  const burbuja = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!abierto || !ancla.current || !burbuja.current) return
    const a = ancla.current.getBoundingClientRect()
    const b = burbuja.current.getBoundingClientRect()
    const centro = a.left + a.width / 2
    const alFinal = centro - CENTRO_FLECHA + b.width > window.innerWidth - MARGEN
    const abajo = a.top - b.height - SEPARACION < MARGEN
    const left = alFinal ? centro - (b.width - CENTRO_FLECHA) : centro - CENTRO_FLECHA
    setPos({
      left: Math.max(MARGEN, left),
      top: abajo ? a.bottom + SEPARACION : a.top - b.height - SEPARACION,
      lado: `${abajo ? 'Top' : 'Bottom'}${alFinal ? 'End' : 'Start'}`,
    })
  }, [abierto])

  useEffect(() => {
    if (!abierto) return undefined
    const cerrar = () => {
      setAbierto(false)
      setPos(null)
    }
    const afuera = (e: MouseEvent) => {
      const t = e.target as Node
      if (!ancla.current?.contains(t) && !burbuja.current?.contains(t)) cerrar()
    }
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && cerrar()
    document.addEventListener('mousedown', afuera)
    document.addEventListener('keydown', tecla)
    window.addEventListener('scroll', cerrar, true)
    return () => {
      document.removeEventListener('mousedown', afuera)
      document.removeEventListener('keydown', tecla)
      window.removeEventListener('scroll', cerrar, true)
    }
  }, [abierto])

  return (
    <span className="etf-info-toggletip" ref={ancla}>
      <ActionIcon
        type="base"
        size={20}
        icon={<Icon name="info" size={20} />}
        label={label ?? titulo}
        aria-expanded={abierto}
        aria-controls={abierto ? id : undefined}
        onClick={() => {
          setPos(null)
          setAbierto((a) => !a)
        }}
      />
      {abierto &&
        createPortal(
          // En portal deja de heredar el tema: copia el del ancla, como el Tooltip y el Popover del kit.
          <div ref={burbuja} id={id} className="etf-info-toggletip__burbuja" data-theme={ancla.current?.closest('[data-theme]')?.getAttribute('data-theme') ?? undefined} style={{ left: pos?.left ?? 0, top: pos?.top ?? 0, visibility: pos ? 'visible' : 'hidden' }}>
            <Toggletip title={titulo} direction={pos?.lado ?? 'BottomStart'}>
              {children}
            </Toggletip>
          </div>,
          document.body,
        )}
    </span>
  )
}
