import ActionIcon from './ActionIcon'
import { ScheduleIcon } from './icons'

/**
 * TimePicker — AUREAL 3.0
 * Spec: componentes/filters-especificacion.md §2 (Figma 12808:5928, frame
 * "Filters" — Time Picker es el símbolo interno "Type=time picker",
 * nodo 15306:3882, verificado en vivo en docs/Time Picker.md)
 *
 * Campo de selección de hora, estructuralmente idéntico a Date Picker
 * Input pero con el ícono `schedule` en vez de `calendar_month`.
 *
 * ⚠️ §3.3: solo está documentado el estado default. Los estados
 * hover/active/disabled se asumen iguales a los de Date Picker Input por
 * similitud estructural, y **la vista desplegada de selección de hora no
 * fue provista** — por eso este componente no despliega nada: sería
 * inventar un panel que el design system todavía no definió.
 */
// Verificado en vivo (nodo 15306:3882, "Type=time picker" dentro del
// frame Filters): el placeholder real es "23:00:00" — HH:MM:SS, con
// segundos — no "HH:MM" como se asumía por similitud con Date Picker
// Input, que no tiene ese tercer segmento.
const formatearHora = (valor) => {
  const digitos = valor.replace(/\D/g, '').slice(0, 6)
  const partes = [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4, 6)]
  return partes.filter(Boolean).join(':')
}

export default function TimePicker({
  label = 'Seleccionar hora',
  value,
  onChange,
  disabled = false,
  className = '',
}) {
  return (
    <div
      className={['date-picker-input', disabled && 'date-picker-input--disabled', className]
        .filter(Boolean)
        .join(' ')}
    >
      {label && <span className="date-picker-input__label">{label}</span>}
      <div className="date-picker-input__field">
        <input
          className="date-picker-input__mask"
          placeholder="HH:MM:SS"
          inputMode="numeric"
          value={value}
          disabled={disabled}
          aria-label={label}
          onChange={(e) => onChange?.(formatearHora(e.target.value))}
        />
        <ActionIcon
          type="accent"
          size={20}
          icon={<ScheduleIcon />}
          label="Seleccionar hora"
          disabled={disabled}
        />
      </div>
    </div>
  )
}
