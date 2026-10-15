/**
 * NumberStepper — cantidad entera con botones −/+ (F04 §4, doc 02 §6).
 *
 * NO es un componente del kit. Compone `Input` (máscara numérica,
 * `inputMode="numeric"`) y dos `CircularButton` con nombre accesible.
 * Pariente más cercano: `Input` con `mask="number"`. No alcanza solo
 * porque el requerimiento pide «campo numérico entero con botones −/+».
 * Candidata a entrar al kit: que lo decida diseño.
 */
import { CircularButton, Input } from '../ui'
import Icon from './Icon'

interface Props {
  label: string
  value: string | number
  onChange: (valor: string) => void
  onBlur?: () => void
  min?: number
  max?: number
  error?: string | null
  ayuda?: string | null
  disabled?: boolean
  unidad?: string
}

export default function NumberStepper({ label, value, onChange, onBlur, min = 1, max = 9999, error, ayuda, disabled = false, unidad = 'UMC' }: Props) {
  const n = Number(value) || 0
  const cambiar = (delta) => onChange(String(Math.min(max, Math.max(min, n + delta))))
  return (
    <div className="etf-stepper-numero">
      <div className="etf-stepper-numero__fila">
        <CircularButton type="tertiary" size="medium" icon={<Icon name="remove" />} label={`Restar 1 ${unidad}`} disabled={disabled || n <= min} onClick={() => cambiar(-1)} />
        <Input
          label={label}
          mask="number"
          value={value}
          onChange={(t) => onChange(t.replace(/[^\d]/g, '').slice(0, 4))}
          state={disabled ? 'disabled' : error ? 'error' : 'default'}
          feedback={error ?? ayuda}
          showClear={false}
          placeholder="0"
          inputProps={{ inputMode: 'numeric', onBlur, 'aria-required': true }}
        />
        <CircularButton type="tertiary" size="medium" icon={<Icon name="add" />} label={`Sumar 1 ${unidad}`} disabled={disabled || n >= max} onClick={() => cambiar(1)} />
      </div>
    </div>
  )
}
