import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react'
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
 *   · `selection="range"` (sólo con type="calendar"): un solo campo para
 *     un rango, «DD/MM/AAAA - DD/MM/AAAA», que abre el Calendar en modo
 *     rango («Seleccionar rango de fechas»). El valor es ese texto. Lo
 *     usa el filtro `dateRange` de la Table en el Drawer: un rango es un
 *     criterio, un campo, no dos selectores de fecha.
 */
const unaFecha = (digitos) => [digitos.slice(0, 2), digitos.slice(2, 4), digitos.slice(4, 8)].filter(Boolean).join('/')

const formatearMascara = (valor, rango = false) => {
  const digitos = valor.replace(/\D/g, '').slice(0, rango ? 16 : 8)
  if (rango && digitos.length > 8) return `${unaFecha(digitos.slice(0, 8))} - ${unaFecha(digitos.slice(8))}`
  return unaFecha(digitos)
}

/** Aire mínimo entre el panel y los bordes de la ventana, como el Popover. */
const MARGEN = 16

/**
 * El panel abre debajo del campo, alineado a su borde izquierdo. Si así
 * se sale de la ventana por la derecha —un campo en la punta derecha de
 * la página, como «Fecha de liquidación» del Monitor de T1, cortaba la
 * columna del domingo y el «Cancelar»—, se alinea al borde DERECHO del
 * campo; y si tampoco entra, se corre lo justo para dejar 16px contra el
 * borde, como el Popover. El caso normal (entra) no se toca.
 *
 * Se mide antes de pintar (useLayoutEffect) para que no se vea el salto,
 * y se recalcula si la ventana cambia de ancho con el panel abierto.
 */
function useDentroDeLaVentana(panelRef, campoRef, abierto) {
  useLayoutEffect(() => {
    const panel = panelRef.current
    const campo = campoRef.current
    if (!abierto || !panel || !campo) return undefined
    const acomodar = () => {
      panel.style.insetInlineStart = ''
      const c = campo.getBoundingClientRect()
      const ancho = panel.getBoundingClientRect().width
      const limite = window.innerWidth - MARGEN
      if (c.left + ancho <= limite) return
      // Alineado a la derecha del campo, sin pasarse del margen izquierdo.
      const x = Math.max(Math.min(c.width - ancho, limite - ancho - c.left), MARGEN - c.left)
      panel.style.insetInlineStart = `${x}px`
    }
    acomodar()
    window.addEventListener('resize', acomodar)
    return () => window.removeEventListener('resize', acomodar)
  }, [panelRef, campoRef, abierto])
}

const dd = ({ year, month, day }) => `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`

/** «DD/MM/AAAA - DD/MM/AAAA» → { from, to } para el Calendar en modo rango. */
const partesDeRango = (texto) => {
  const [from, to] = String(texto ?? '').split(' - ')
  return from ? { from, to: to || from } : undefined
}

export default function DatePickerInput({
  type = 'calendar',
  selection = 'single',
  label = 'Seleccionar una fecha',
  feedback,
  error,
  value,
  onChange,
  placeholder,
  disabled = false,
  min,
  max,
  className = '',
}) {
  const rango = selection === 'range' && type === 'calendar'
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
  useDentroDeLaVentana(panel, ref, open && !disabled)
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
          placeholder={placeholder ?? (rango ? 'DD/MM/AAAA - DD/MM/AAAA' : 'DD/MM/AAAA')}
          inputMode="numeric"
          value={valor}
          disabled={disabled}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? idError : undefined}
          onChange={(e) => setValor(formatearMascara(e.target.value, rango))}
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
          {rango ? (
            <Calendar
              selection="range"
              value={partesDeRango(valor)}
              min={min}
              max={max}
              onClose={() => setOpen(false)}
              onClear={() => setValor('')}
              onSelect={({ from, to }) => setValor(`${dd(from)} - ${dd(to)}`)}
            />
          ) : type === 'calendar' ? (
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
