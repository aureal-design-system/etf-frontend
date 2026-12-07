import { useCallback, useId, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import TimePickerPanel from './TimePickerPanel'
import useDismiss from './useDismiss'
import useEnVista from './useEnVista'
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
 * similitud estructural.
 *
 * ── Panel de selección — 2026-10-19 ──
 *   La vista desplegada no estaba provista y por eso el ícono no abría
 *   nada. Llegó el diseño (captura del filtro «Hora de registro» del
 *   proyecto ETF): tres ruedas HH · MM · SS. El ícono ahora despliega
 *   TimePickerPanel, como el Date Picker Input despliega el Calendar; se
 *   cierra con click afuera o Escape (no tiene pie: girar ya elige).
 *   Agregados, todos opcionales: `error` (validación, como en Date Picker
 *   Input), `placeholder` (por defecto «HH:MM:SS»; si es una hora, la
 *   rueda abre ahí) y el valor controlado (`value` + `onChange`).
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
  placeholder = 'HH:MM:SS',
  error,
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const [interno, setInterno] = useState('')
  const controlado = value !== undefined
  const valor = controlado ? value : interno
  const setValor = (v) => {
    if (!controlado) setInterno(v)
    onChange?.(v)
  }
  const ref = useRef(null)
  const idError = useId()
  useDismiss(ref, open, useCallback(() => setOpen(false), []))
  const panel = useRef(null)
  useEnVista(panel, open)

  return (
    <div
      className={[
        'date-picker-input',
        disabled && 'date-picker-input--disabled',
        error && 'date-picker-input--error',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      ref={ref}
    >
      {label && <span className="date-picker-input__label">{label}</span>}
      <div className="date-picker-input__field">
        <input
          className="date-picker-input__mask"
          placeholder={placeholder}
          inputMode="numeric"
          value={valor}
          disabled={disabled}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          onChange={(e) => setValor(formatearHora(e.target.value))}
        />
        <ActionIcon
          type="accent"
          size={20}
          icon={<ScheduleIcon />}
          label="Seleccionar hora"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
        />
      </div>

      {error && (
        <span className="date-picker-input__feedback date-picker-input__feedback--error" id={idError}>
          {error}
        </span>
      )}

      {open && !disabled && (
        <div className="time-picker__panel" ref={panel}>
          <TimePickerPanel label={label} value={valor || placeholder} onChange={setValor} />
        </div>
      )}
    </div>
  )
}
