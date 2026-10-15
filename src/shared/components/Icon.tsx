/**
 * Icon — Material Symbols Outlined (doc 02 §1 y §6).
 *
 * NO es un componente del kit: los íconos del kit (`ui/icons.jsx`) son
 * placeholders SVG con pocos glifos, y la documentación funcional pide
 * Material Symbols. Este wrapper deja el glifo del tamaño del slot del
 * componente del kit donde se use (Sidebar 32, Button 20, Tag 16…):
 * sin `size` llena su contenedor; con `size` (px) tiene tamaño propio.
 *
 * Accesibilidad: decorativo (`aria-hidden`) salvo que se pase `label`,
 * cuando es el único contenido (doc 02 §6).
 */
import type { CSSProperties, HTMLAttributes } from 'react'

interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'style'> {
  /** Nombre del glifo de Material Symbols. */
  name: string
  size?: number
  filled?: boolean
  /** Texto para lector de pantalla; sin él, el ícono es decorativo. */
  label?: string
  className?: string
  style?: CSSProperties
}

export default function Icon({ name, size, filled = false, label, className = '', style, ...rest }: Props) {
  const propio = size ? { '--icon-size': `${size / 16}rem` } : null
  return (
    <span
      className={['ms-icon', size ? 'ms-icon--fijo' : 'ms-icon--llena', filled && 'ms-icon--relleno', className]
        .filter(Boolean)
        .join(' ')}
      style={{ ...propio, ...style }}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      {...rest}
    >
      <span className="ms-icon__glifo">{name}</span>
    </span>
  )
}
