import { useEffect, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Divider from './Divider'
import Link from './Link'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  DoubleChevronLeftIcon,
  DoubleChevronRightIcon,
  EditIcon,
} from './icons'
import { obtenerHoy } from './hoy'

/**
 * Calendar (date picker) — AUREAL 3.0
 * Spec: componentes/calendar-especificacion.md
 * Nodes: Calendar 2905:10414 · _DayNumber 2845:6732
 *
 * Date picker desplegable de 360px. No confundir con Calendar Panel, que
 * es el calendario de página completa. Reutiliza Link y Divider (§8.1).
 *
 * §8.2: los estados `active` (hoy) y `select*` (selección del usuario)
 * pueden coexistir. Se prioriza `select`, como recomienda el spec: la
 * selección es la intención del usuario y `active` es solo informativo.
 *
 * §5.2: los días de relleno antes del 1 se renderizan como celdas
 * vacías — este componente no muestra días de otro mes, a diferencia de
 * Calendar Panel.
 *
 * Auditoría pixel-perfect (docs/Calendar.md): ícono de editar corregido
 * a type="accent" (teal, era base/blanco); Divider con gap propio hacia
 * la navegación de mes (calendar__day-divider).
 *
 * ── Agregado para los filtros de la tabla ──
 *   · `confirmLabel` (opcional, «Ok» por defecto): el texto del link que
 *     confirma. El filtro de rango de fechas de la Table dice «Aplicar».
 *   · `onClear` (opcional): se llama al confirmar sin fecha elegida
 *     (después de «Borrar»), para que quien lo usa pueda quitar el valor.
 *     Sin el prop, confirmar vacío sólo cierra, como antes.
 */
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const WEEKDAYS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const pad = (n) => String(n).padStart(2, '0')
const fmt = ({ y, m, d }) => `${pad(d)}/${pad(m + 1)}/${y}`
/** Clave comparable/ordenable para una fecha {y, m, d}. */
const dateKey = ({ y, m, d }) => y * 10000 + m * 100 + d

/** Índice de la columna del día 1, con la semana arrancando en lunes. */
const firstColumn = (year, month) => (new Date(year, month, 1).getDay() + 6) % 7
const daysInMonth = (year, month) => new Date(year, month + 1, 0).getDate()

/** Una fecha en cualquiera de las formas que acepta el componente —Date,
 *  {year, month, day}, {y, m, d} o 'DD/MM/AAAA'— a {y, m, d}. */
function aFecha(v) {
  if (!v) return null
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : { y: v.getFullYear(), m: v.getMonth(), d: v.getDate() }
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (!m) return null
    const f = { y: Number(m[3]), m: Number(m[2]) - 1, d: Number(m[1]) }
    const real = new Date(f.y, f.m, f.d)
    return real.getFullYear() === f.y && real.getMonth() === f.m && real.getDate() === f.d ? f : null
  }
  if ('y' in v) return v
  if ('year' in v) return { y: v.year, m: v.month, d: v.day }
  return null
}

const mascara = (t) => {
  const d = String(t).replace(/\D/g, '').slice(0, 16)
  const una = (x) => [x.slice(0, 2), x.slice(2, 4), x.slice(4, 8)].filter(Boolean).join('/')
  return d.length > 8 ? `${una(d.slice(0, 8))} - ${una(d.slice(8))}` : una(d)
}

export default function Calendar({
  selection = 'single',
  /** Mes y año que se muestran al abrir. Sin ellos, los de hoy. */
  year: initialYear,
  month: initialMonth,
  /** El día de hoy: una fecha (Date, {year, month, day}). Un número suelto
   *  se toma como día del mes inicial (compatibilidad). Sin prop, hoy. */
  today: todayProp,
  /** Fecha elegida al abrir. En `range`: { from, to }. */
  value,
  /** Fechas válidas: lo que quede afuera se ve deshabilitado. */
  min,
  max,
  /** Texto del link que confirma. */
  confirmLabel = 'Ok',
  /** Confirmar sin fecha elegida (después de «Borrar»). */
  onClear,
  className = '',
  onClose,
  onSelect,
  ...rest
}) {
  // «Hoy» del kit: la fecha real o la que la app fijó con `configurarHoy`.
  const ahora = obtenerHoy()
  // Sin mes/año explícitos, abre en el de la fecha elegida o en el de hoy.
  const fValor = selection === 'range' ? aFecha(value?.from) : aFecha(value)
  const y0 = initialYear ?? fValor?.y ?? ahora.getFullYear()
  const m0 = initialMonth ?? fValor?.m ?? ahora.getMonth()
  const hoy =
    typeof todayProp === 'number'
      ? { y: y0, m: m0, d: todayProp }
      : (aFecha(todayProp) ?? { y: ahora.getFullYear(), m: ahora.getMonth(), d: ahora.getDate() })

  const [{ year, month }, setView] = useState({ year: y0, month: m0 })
  const [range, setRange] = useState(() => {
    if (!value) return []
    if (selection === 'range') return [aFecha(value.from), aFecha(value.to)].filter(Boolean)
    return [aFecha(value)].filter(Boolean)
  })
  // Selector de mes o de año abierto en lugar de la grilla, o null.
  const [selector, setSelector] = useState(null)
  // El campo editable que abre el ícono de lápiz.
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [textoInvalido, setTextoInvalido] = useState(false)
  const listaAniosRef = useRef(null)
  const campoRef = useRef(null)

  const fMin = aFecha(min)
  const fMax = aFecha(max)
  const fueraDeRango = (f) => (fMin && dateKey(f) < dateKey(fMin)) || (fMax && dateKey(f) > dateKey(fMax))

  const shift = (deltaMonths) => {
    const next = new Date(year, month + deltaMonths, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  // Las fechas elegidas se guardan como {y, m, d} completos, no como un
  // número de día suelto: si no, navegar de mes después de elegir un día
  // hace que ese mismo número de día aparezca "seleccionado" en el mes
  // nuevo, que no es la fecha que el usuario tocó.
  const pick = (day) => {
    const date = { y: year, m: month, d: day }
    if (fueraDeRango(date)) return
    if (selection === 'single') return setRange([date])
    // §8.5: un rango de un solo día usa `select` simple, no las variantes
    // de extremo. Con el rango ya completo, elegir otra fecha REINICIA la
    // selección (checklist): arranca un rango nuevo desde ahí.
    setRange((prev) =>
      prev.length === 1 && dateKey(date) > dateKey(prev[0]) ? [prev[0], date] : [date]
    )
  }

  const [from, to] = range
  const total = daysInMonth(year, month)
  const offset = firstColumn(year, month)

  const label =
    selection === 'range'
      ? `${from ? fmt(from) : '--/--/----'} - ${to ? fmt(to) : '--/--/----'}`
      : from
        ? fmt(from)
        : '--/--/----'

  const isSameDate = (date, day) => date && date.y === year && date.m === month && date.d === day

  const stateOf = (day) => {
    if (selection === 'range' && from && to) {
      if (isSameDate(from, day)) return 'range-left'
      if (isSameDate(to, day)) return 'range-right'
      const key = dateKey({ y: year, m: month, d: day })
      if (key > dateKey(from) && key < dateKey(to)) return 'range-middle'
    }
    if (isSameDate(from, day) && (selection === 'single' || !to)) return 'select'
    // Hoy es una fecha, no un número de día: antes el día 17 se marcaba
    // como «hoy» en todos los meses.
    if (isSameDate(hoy, day)) return 'today'
    return null
  }

  const confirm = () => {
    if (from) {
      onSelect?.(
        selection === 'range'
          ? { from: { year: from.y, month: from.m, day: from.d }, to: { year: (to ?? from).y, month: (to ?? from).m, day: (to ?? from).d } }
          : { year: from.y, month: from.m, day: from.d }
      )
    } else {
      onClear?.()
    }
    onClose?.()
  }

  /* — Edición manual (el ícono de lápiz) — antes no hacía nada. Abre el
     campo con la fecha (o el rango) en DD/MM/AAAA; Enter la aplica y
     lleva la grilla a ese mes, Escape cancela. */
  const empezarEdicion = () => {
    setTexto(selection === 'range' ? (from ? `${fmt(from)}${to ? ` - ${fmt(to)}` : ''}` : '') : from ? fmt(from) : '')
    setTextoInvalido(false)
    setEditando(true)
  }
  useEffect(() => {
    if (editando) campoRef.current?.focus()
  }, [editando])

  const aplicarTexto = () => {
    const partes = texto.split('-').map((t) => aFecha(t.trim()))
    const validas = selection === 'range' ? partes.length === 2 && partes.every(Boolean) && dateKey(partes[0]) <= dateKey(partes[1]) : partes.length === 1 && partes[0]
    if (!validas || partes.some((f) => f && fueraDeRango(f))) {
      setTextoInvalido(true)
      return
    }
    setRange(selection === 'range' && dateKey(partes[0]) === dateKey(partes[1]) ? [partes[0]] : partes)
    setView({ year: partes[0].y, month: partes[0].m })
    setEditando(false)
  }

  // Al abrir el selector de año, el año actual queda a la vista.
  useEffect(() => {
    if (selector !== 'anio') return
    listaAniosRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' })
  }, [selector])

  const anios = Array.from({ length: 41 }, (_, i) => year - 20 + i).filter(
    (a) => (!fMin || a >= fMin.y) && (!fMax || a <= fMax.y),
  )

  return (
    <div className={['calendar', className].filter(Boolean).join(' ')} {...rest}>
      <div className="calendar__day-header">
        <div className="calendar__row">
          <span className="calendar__label">
            {selection === 'range' ? 'Seleccionar rango de fechas' : 'Seleccionar fecha'}
          </span>
          <ActionIcon size={16} icon={<CloseIcon />} label="Cerrar" onClick={onClose} />
        </div>
        <div className="calendar__row">
          {editando ? (
            <input
              ref={campoRef}
              className="calendar__value calendar__value-input"
              value={texto}
              placeholder={selection === 'range' ? 'DD/MM/AAAA - DD/MM/AAAA' : 'DD/MM/AAAA'}
              inputMode="numeric"
              aria-label={selection === 'range' ? 'Rango de fechas' : 'Fecha'}
              aria-invalid={textoInvalido || undefined}
              onChange={(e) => {
                setTexto(mascara(e.target.value))
                setTextoInvalido(false)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') aplicarTexto()
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  setEditando(false)
                }
              }}
              onBlur={() => !textoInvalido && setEditando(false)}
            />
          ) : (
            <span className="calendar__value">{label}</span>
          )}
          <ActionIcon
            size={20}
            type="accent"
            icon={<EditIcon />}
            label="Escribir la fecha"
            aria-pressed={editando}
            onMouseDown={(e) => editando && e.preventDefault()}
            onClick={() => (editando ? aplicarTexto() : empezarEdicion())}
          />
        </div>
      </div>
      <Divider className="calendar__day-divider" />

      <div className="calendar__month">
        <span className="calendar__month-nav">
          <ActionIcon size={16} icon={<DoubleChevronLeftIcon />} label="Año anterior" onClick={() => shift(-12)} />
          <ActionIcon size={16} icon={<ChevronLeftIcon />} label="Mes anterior" onClick={() => shift(-1)} />
        </span>
        {/* §8.4: el label se genera dinámicamente según el locale. Mes y
            año son selectores INDEPENDIENTES (checklist): cada uno abre su
            lista en lugar de la grilla. Se ven igual que el texto de
            antes. */}
        <span className="calendar__month-label">
          <button
            type="button"
            className="calendar__month-trigger"
            aria-expanded={selector === 'mes'}
            aria-label={`Mes: ${MESES[month]}. Elegir otro mes`}
            onClick={() => setSelector((s) => (s === 'mes' ? null : 'mes'))}
          >
            {MESES[month]}
          </button>{' '}
          <button
            type="button"
            className="calendar__month-trigger"
            aria-expanded={selector === 'anio'}
            aria-label={`Año: ${year}. Elegir otro año`}
            onClick={() => setSelector((s) => (s === 'anio' ? null : 'anio'))}
          >
            {year}
          </button>
        </span>
        <span className="calendar__month-nav">
          <ActionIcon size={16} icon={<ChevronRightIcon />} label="Mes siguiente" onClick={() => shift(1)} />
          <ActionIcon size={16} icon={<DoubleChevronRightIcon />} label="Año siguiente" onClick={() => shift(12)} />
        </span>
      </div>

      {selector === 'mes' ? (
        <div className="calendar__picker calendar__picker--meses" role="listbox" aria-label="Mes">
          {MESES.map((nombre, i) => (
            <button
              type="button"
              role="option"
              key={nombre}
              className="calendar__picker-option"
              aria-selected={i === month}
              onClick={() => {
                setView({ year, month: i })
                setSelector(null)
              }}
            >
              {nombre.slice(0, 3)}
            </button>
          ))}
        </div>
      ) : selector === 'anio' ? (
        <div
          className="calendar__picker calendar__picker--anios scrollbar"
          role="listbox"
          aria-label="Año"
          ref={listaAniosRef}
        >
          {anios.map((a) => (
            <button
              type="button"
              role="option"
              key={a}
              className="calendar__picker-option"
              aria-selected={a === year}
              onClick={() => {
                setView({ year: a, month })
                setSelector(null)
              }}
            >
              {a}
            </button>
          ))}
        </div>
      ) : (
      <div className="calendar__grid" role="grid">
        {WEEKDAYS.map((d, i) => (
          <span className="calendar__weekday" key={`${d}-${i}`} title={WEEKDAYS_LARGOS[i]} aria-hidden="true">
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span className="calendar__day calendar__day--empty" key={`empty-${i}`} />
        ))}
        {Array.from({ length: total }, (_, i) => {
          const day = i + 1
          const state = stateOf(day)
          const fecha = { y: year, m: month, d: day }
          const deshabilitado = Boolean(fueraDeRango(fecha))
          return (
            <button
              type="button"
              key={day}
              className={['calendar__day', state && `calendar__day--${state}`]
                .filter(Boolean)
                .join(' ')}
              disabled={deshabilitado}
              aria-label={`${WEEKDAYS_LARGOS[(offset + i) % 7]} ${day} de ${MESES[month]} de ${year}${state === 'today' ? ', hoy' : ''}`}
              aria-current={state === 'today' ? 'date' : undefined}
              aria-pressed={Boolean(state?.startsWith('select') || state?.startsWith('range'))}
              onClick={() => pick(day)}
            >
              <span className="calendar__day-number">{day}</span>
            </button>
          )
        })}
      </div>
      )}

      {/* §7: los tres son instancias de Link accent small. Borrar limpia,
          Cancelar descarta y cierra, Ok confirma. */}
      <div className="calendar__options">
        <Link type="accent" size="small" as="button" onClick={() => setRange([])}>
          Borrar
        </Link>
        <span className="calendar__options-right">
          <Link type="accent" size="small" as="button" onClick={onClose}>
            Cancelar
          </Link>
          <Link type="accent" size="small" as="button" onClick={confirm}>
            {confirmLabel}
          </Link>
        </span>
      </div>
    </div>
  )
}
