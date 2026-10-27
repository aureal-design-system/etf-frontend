import { useCallback, useId, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Flag from './Flag'
import Listbox from './Listbox'
import useDismiss from './useDismiss'
import useEnVista from './useEnVista'
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, CopyIcon } from './icons'

/**
 * Input — AUREAL 3.0
 * Spec: docs/Input.md (Figma `Input`, component set 9812:3134)
 *
 * El componente base de formulario del que derivan ComboBox, Dropdown,
 * Date Picker Input, Time Picker, Searchbar y Filter Chip.
 *
 * §11.1 recomienda implementar esos derivados como configuraciones de
 * este único Input. El CSS ya está unificado —todos usan las clases
 * `.input__*` de input.css— pero las APIs siguen separadas porque cada
 * derivado tiene su propio spec con comportamiento propio: paneles
 * distintos, máscaras distintas, lógica de selección distinta. Meterlos
 * a todos en una sola prop `type` haría un componente con seis
 * comportamientos y una API enorme. Es una decisión de arquitectura
 * pendiente, no un olvido.
 *
 * §11.2 y §11.3: las inconsistencias de token que el spec pide corregir
 * están corregidas — el feedback en hover usa `description/default`, y
 * el ícono derecho en success y error usa el estado normal, no
 * `disabled` (que no tiene sentido en un campo validado e interactivo).
 *
 * ── Corregido en esta pasada (auditoría en vivo de 9812:3134) ──
 *
 * 1. **RightIcons son DOS íconos, no uno.** `get_metadata` sobre
 *    `Type=basic, State=default` (9812:3146) devuelve un `RightIcons` de
 *    56px con tres hijos: `Action Icon 20px` en x=0, una `Line` de 24px
 *    en x=28 y un `right icon` de 20px en x=36. `get_design_context`
 *    confirma los dos assets: `10423:2024` (close, limpiar el campo) y
 *    `10423:2028` (chevron, desplegar). Verificado por píxel sobre el
 *    render a 1:1: la X teal en x=303..306, el divisor blanco en x=323 y
 *    el chevron en x=336..345. La implementación previa renderizaba un
 *    solo ícono y sin divisor, así que no se podía limpiar el campo.
 *
 * 2. **El divisor va en `basic`, no solo en `chip`/`readOnly`.** Está en
 *    el mismo nodo `RightIcons` de todos los símbolos de una línea.
 *
 * 3. **El chevron no desplegaba nada.** Ahora abre un panel `Listbox`
 *    cuando se le pasan `options`, con los tipos del component set
 *    `_dropdown` (9812:3229): `basic`, `checkbox`, `radio button`,
 *    `icon` (con header) y `notification`. En `active` el chevron apunta
 *    hacia arriba, como en el símbolo `Type=basic, State=active`.
 *
 * 4. **Inputs de escritura pura sin íconos.** `showClear`/`showToggle`
 *    permiten apagarlos: un campo de texto libre no debe mostrar un
 *    chevron, que se lee como desplegable. Sin `options` el chevron no
 *    se renderiza salvo pedido explícito con `showToggle`.
 *
 * **Chip con opciones** (`type="chip"` + `options`): el campo muestra los
 * valores elegidos como Chips (`chip` acepta varios) y tocarlos abre el
 * panel, igual que el chevron — un multiselect con chips.
 *
 * Props de panel: `options` (mismo contrato que `Listbox`), `dropdownType`
 * (`basic` | `checkbox` | `radiobutton` | `icon` | `notification` | `flag`),
 * `dropdownHeader` (el "Header del dropdown" del símbolo `Type=icon`) y
 * `onSelect`.
 *
 * **Selector** (`options` + `inputProps.readOnly`): el campo no se
 * escribe, se elige. Tocar el campo (o Enter / Espacio / flecha abajo)
 * abre el panel, igual que el chevron — un select con label, como el
 * «ETF activo» de las pantallas de ETF.
 *
 * **Campo escribible con opciones** (`options` sin `readOnly`, p. ej. el
 * filtro `select` de la Table): tocar el campo o la flecha abajo también
 * abren el panel. Antes sólo lo abría el chevron y el campo parecía un
 * select que no respondía. Acá el click sólo ABRE (no alterna): un
 * segundo click es para ubicar el cursor y escribir, no para cerrar.
 * Enter y Espacio siguen escribiendo; Escape o un click afuera cierran.
 *
 * `inputProps` llega tal cual al control nativo (`<input>` o
 * `<textarea>`): `type="password"`, `name`, `autoComplete`, `inputMode`,
 * `onBlur`, `onKeyDown`, `readOnly`, `aria-*`… El resto de las props
 * sigue yendo a la caja, como antes. El feedback queda asociado al
 * control por `aria-describedby`, y `state="error"` marca `aria-invalid`.
 */
const MASKS = {
  text: 'Texto',
  number: '0000',
  date: '00/00/0000',
  time: '00:00:00',
}

/** Mapea el `Type` del component set `_dropdown` al `type` de fila del Listbox. */
const TIPO_DE_FILA = {
  basic: 'default',
  checkbox: 'checkbox',
  radiobutton: 'radiobutton',
  icon: 'icon',
  notification: 'notification',
  flag: 'flag',
}

export default function Input({
  type = 'basic',
  state = 'default',
  label,
  mask = 'text',
  placeholder,
  value,
  onChange,
  feedback,
  leadingIcon = null,
  trailingIcon,
  onTrailing,
  chip = null,
  // — Panel desplegable —
  options = null,
  dropdownType = 'basic',
  dropdownHeader,
  onSelect,
  // — Íconos derechos —
  showClear,
  showToggle,
  /** `readOnly`: el Action Icon de copiar (default `true`, como el símbolo).
   *  `false` cuando el valor es contexto que no se copia. */
  showCopy = true,
  onClear,
  /** Props del control nativo (ver docblock). */
  inputProps = {},
  className = '',
  ...rest
}) {
  const [abierto, setAbierto] = useState(false)
  const contenedor = useRef(null)
  const inputId = useId()
  const feedbackId = `${inputId}-feedback`
  useDismiss(contenedor, abierto, useCallback(() => setAbierto(false), []))
  const panel = useRef(null)
  useEnVista(panel, abierto)

  const disabled = state === 'disabled'
  const readOnly = type === 'readOnly'
  const loading = type === 'loading'
  const textarea = type === 'textArea'
  const esChip = type === 'chip'

  const tieneOpciones = Array.isArray(options) && options.length > 0
  const esSelector = tieneOpciones && Boolean(inputProps.readOnly)

  /* Selector de moneda: la bandera de la opción elegida va a la
     izquierda del valor, en el lugar del ícono líder. Sin opción
     elegida, el campo queda con el ícono que se le haya pasado. */
  const monedaElegida =
    dropdownType === 'flag' && tieneOpciones
      ? options.find((o) => typeof o === 'object' && o.currency && o.label === value)?.currency
      : null
  const iconoLider = monedaElegida ? <Flag currency={monedaElegida} size={20} /> : leadingIcon

  // El chevron sólo aparece si el campo despliega algo. Un input de
  // escritura pura no lo lleva: se lee como desplegable y no lo es.
  const verToggle = showToggle ?? (tieneOpciones && !textarea && !readOnly && !loading)
  // La X limpia el campo. Aparece cuando hay algo que limpiar.
  const hayValor = esChip ? Boolean(chip) : Boolean(value)
  const verClear = showClear ?? (hayValor && !disabled && !readOnly && !loading && !textarea)
  const verCopiar = readOnly && showCopy

  const classes = [
    'input',
    state !== 'default' && `input--${state.toLowerCase()}`,
    type !== 'basic' && `input--${type.toLowerCase()}`,
    abierto && 'input--open',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const alternar = () => {
    if (disabled) return
    if (tieneOpciones) setAbierto((o) => !o)
    onTrailing?.()
  }

  const abrir = () => {
    if (!disabled && tieneOpciones && !abierto) setAbierto(true)
  }
  const escribibleConOpciones = tieneOpciones && !esSelector && !readOnly && !loading && !disabled

  const limpiar = () => {
    if (disabled) return
    onClear ? onClear() : onChange?.('')
  }

  const elegir = (opcion) => {
    onSelect?.(opcion)
    // Los controles múltiples (checkbox) no cierran el panel: se sigue
    // eligiendo. Los de selección única sí.
    if (dropdownType !== 'checkbox') setAbierto(false)
  }

  return (
    <div className={classes} ref={contenedor} {...rest}>
      {label && (
        <label className="input__label" htmlFor={inputId}>
          {label}
        </label>
      )}

      <div className={['input__field', textarea && 'input__field--textarea'].filter(Boolean).join(' ')}>
        {/* §6: textArea no lleva ícono izquierdo ni RightIcons. */}
        {!textarea && iconoLider && (
          <span className="input__icon input__icon--leading">{iconoLider}</span>
        )}

        {/* §9: en type=chip el Chip reemplaza el texto del campo. */}
        {esChip && chip ? (
          <span className="input__chip" onClick={tieneOpciones ? alternar : undefined}>
            {chip}
          </span>
        ) : textarea ? (
          <textarea
            id={inputId}
            className="input__mask scrollbar"
            placeholder={placeholder ?? MASKS[mask]}
            value={value}
            disabled={disabled}
            aria-invalid={state === 'error' || undefined}
            aria-describedby={feedback ? feedbackId : undefined}
            onChange={(e) => onChange?.(e.target.value)}
            {...inputProps}
          />
        ) : (
          <input
            id={inputId}
            className="input__mask"
            placeholder={placeholder ?? MASKS[mask]}
            value={value}
            disabled={disabled}
            readOnly={readOnly}
            aria-expanded={tieneOpciones ? abierto : undefined}
            aria-haspopup={tieneOpciones ? 'listbox' : undefined}
            aria-invalid={state === 'error' || undefined}
            aria-describedby={feedback ? feedbackId : undefined}
            onChange={(e) => onChange?.(e.target.value)}
            onClick={esSelector ? alternar : escribibleConOpciones ? abrir : undefined}
            onKeyDown={
              esSelector
                ? (e) => {
                    if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
                      e.preventDefault()
                      alternar()
                    }
                  }
                : escribibleConOpciones
                  ? (e) => {
                      if (e.key === 'ArrowDown' && !abierto) {
                        e.preventDefault()
                        abrir()
                      }
                    }
                  : undefined
            }
            {...inputProps}
          />
        )}

        {/* RightIcons — 56px: Action Icon + Line 24px + right icon.
            Verificado nodo por nodo sobre 14293:1170. */}
        {(verClear || verToggle || verCopiar || loading) && (
          <span className="input__right">
            {verClear && (
              <ActionIcon
                type="accent"
                size={20}
                icon={<CloseIcon />}
                label="Limpiar el campo"
                disabled={disabled}
                onClick={limpiar}
              />
            )}

            {/* El Divider vertical de 24px separa los dos íconos. En
                Figma está en todos los símbolos de una línea, no sólo en
                chip/readOnly. */}
            {verClear && (verToggle || verCopiar || loading) && (
              <span className="input__separator" />
            )}

            {loading && <span className="input__spinner" aria-label="Cargando" role="status" />}

            {verCopiar && (
              <ActionIcon
                type="accent"
                size={20}
                icon={<CopyIcon />}
                label="Copiar"
                onClick={onTrailing}
              />
            )}

            {verToggle && !readOnly && !loading && (
              <ActionIcon
                type="accent"
                size={20}
                icon={trailingIcon ?? (abierto ? <ChevronUpIcon /> : <ChevronDownIcon />)}
                label={abierto ? 'Cerrar opciones' : 'Desplegar opciones'}
                disabled={disabled}
                aria-expanded={tieneOpciones ? abierto : undefined}
                onClick={alternar}
              />
            )}
          </span>
        )}
      </div>

      {/* Panel desplegable — component set `_dropdown` (9812:3229).
          El Listbox del kit ya resuelve las filas de los 5 tipos; acá
          sólo se le da la caja flotante y la posición. */}
      {abierto && tieneOpciones && (
        <div className="input__dropdown" ref={panel}>
          <Listbox
            embedded
            header={dropdownHeader}
            options={options.map((raw) => {
              const o = typeof raw === 'string' ? { label: raw } : raw
              const tipo = o.type ?? TIPO_DE_FILA[dropdownType] ?? 'default'
              // En el selector de moneda, la opción elegida queda marcada
              // (fondo active + `aria-selected`) al volver a abrir.
              const elegida = tipo === 'flag' && o.selected === undefined && value ? o.label === value : o.selected
              return { ...o, type: tipo, selected: elegida }
            })}
            onSelect={elegir}
          />
        </div>
      )}

      {feedback && (
        <span className="input__feedback" id={feedbackId}>
          {feedback}
        </span>
      )}
    </div>
  )
}
