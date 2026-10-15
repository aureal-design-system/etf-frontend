/**
 * DisabledReason — botón deshabilitado + motivo visible (README principio 2:
 * «nunca un botón deshabilitado mudo»). El motivo se asocia con
 * `aria-describedby` (doc 02 §6).
 *
 * NO es un componente del kit: compone `Button` + un texto con tokens.
 * Sin motivo, devuelve el `Button` tal cual.
 */
import { useId, type ReactNode } from 'react'
import { Button } from '../ui'
import Icon from './Icon'

export default function DisabledReason({ motivo, children, ...boton }: { motivo: string; children: ReactNode; [boton: string]: any }) {
  const id = useId()
  if (!motivo) return <Button {...boton}>{children}</Button>
  return (
    <span className="etf-motivo">
      <Button {...boton} disabled aria-describedby={id}>
        {children}
      </Button>
      <span className="etf-motivo__texto" id={id}>
        <Icon name="info" size={16} />
        {motivo}
      </span>
    </span>
  )
}
