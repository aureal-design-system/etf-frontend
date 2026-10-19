import { useCallback, useId, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Calendar from './Calendar'
import DatePicker from './DatePicker'
import useDismiss from './useDismiss'
import useEnVista from './useEnVista'
import { CalendarIcon } from './icons'

/**
 * DatePickerInput — AUREAL 3.0
 * Spec: componentes/date-picker-input-especificacion.md (Figma 15308:7179)
 *
 * El campo trigger que despliega uno de dos paneles posibles:
 *   type="calendar" → el Calendar completo (360px, con footer de acciones)
 *   type="picker"   → el Date Picker compacto (256px, sin footer)
 *
 * Los dos comparten el mismo campo con máscara de fecha; lo único que
 * cambia es el panel. Se reutilizan los dos componentes ya
 * documentados, sin reimplementarlos (§6.1).
 *
 * §6.3: el posicionamiento del panel y el cierre al hacer click afuera
 * son de la implementación — Figma solo captura el estado abierto.
 *
 * §2.3 y §6.4: la máscara (_Mask type=date) no está documentada en
 * profundidad. Acá el campo formatea a DD/MM/AAAA mientras se tipea; un
 * parseo serio de fechas necesita date-fns o dayjs, como pide el spec.
 *
 * ── Agregado para los filtros de la tabla ──
 *
 *   · `value` + `onChange` lo vuelven controlado. Sin `value` sigue
 *     guardando el valor adentro, como antes.
 *   · `error` muestra un mensaje de validación en CUALQUIER variante. El
 *     feedback del spec (§3.2) sigue siendo sólo de `picker`; el error no
 *     es decoración sino lo que explica por qué un rango no se aplicó
 *     («desde» posterior a «hasta»), y un lector de pantalla lo recibe
 *     por `aria-describedby` + `aria-invalid`.
 *   · El campo no mostraba foco: la máscara apaga su outline y el
 *     contenedor no lo reponía. Ahora lo hace con `:focus-within`.
 *   · `min` / `max` (opcionales, DD/MM/AAAA o Date) acotan las fechas
 *     elegibles: el Calendar del kit ya los soporta y deshabilita los días
 *     de afuera; acá sólo se le pasan. Lo pide el historial de PCF del
 *     proyecto ETF (hasta 7 días hábiles). Sin los props, nada cambia.
 */
const formatearMascara = (valor) => {
  const digitos = valor.replace(/\D/g, '').slice(0, 8)
  const partes = [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4, 8)]
  return partes.filter(Boolean).join('/')
}

export default function DatePickerInput({
  type = 'calendar',
  label = 'Seleccionar una fecha',
  feedback,
  error,
  value,
  onChange,
  placeholder = 'DD/MM/AAAA',
  disabled = false,
  min,
  max,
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
          onChange={(e) => setValor(formatearMascara(e.target.value))}
        />
        <ActionIcon
          type="accent"
          size={20}
          icon={<CalendarIcon />}
          label="Abrir el calendario"
          disabled={disabled}
          onClick={() => setOpen((o) => !o)}
        />
      </div>

      {/* §3.2: el feedback condicional solo existe en la variante picker.
          El error de validación, en cualquiera — y le gana al feedback. */}
      {error ? (
        <span className="date-picker-input__feedback date-picker-input__feedback--error" id={idError}>
          {error}
        </span>
      ) : (
        type === 'picker' &&
        feedback && <span className="date-picker-input__feedback">{feedback}</span>
      )}

      {open && !disabled && (
        <div className="date-picker-input__panel" ref={panel}>
          {type === 'calendar' ? (
            <Calendar
              selection="single"
              /* Reabrir muestra la fecha ya elegida y su mes. */
              value={valor || undefined}
              min={min}
              max={max}
              onClose={() => setOpen(false)}
              onSelect={({ year, month, day }) => {
                setValor(
                  `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`
                )
              }}
            />
          ) : (
            <DatePicker
              onSelect={({ year, month, day }) => {
                setValor(
                  `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`
                )
                setOpen(false)
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}
