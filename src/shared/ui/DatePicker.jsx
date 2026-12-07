import { useState } from 'react'
import ActionIcon from './ActionIcon'
import Divider from './Divider'
import Link from './Link'
import { ChevronLeftIcon, ChevronRightIcon } from './icons'

/**
 * DatePicker (compacto) — AUREAL 3.0
 * Spec: componentes/date-picker-compacto-especificacion.md (Figma 13643:346)
 *
 * Selector de 256×280px que navega entre día, mes y año dentro del mismo
 * panel, sin footer de acciones. No confundir con Calendar (360px, con
 * header de fecha seleccionada y footer de Borrar/Cancelar/Ok).
 *
 * Reutiliza Action Icon 20px, Link y Divider para el header (§8.1).
 *
 * §8.3: la transición entre vistas es lógica de estado — Figma captura
 * las 3 vistas como componentes estáticos independientes. Acá el mes y
 * el año del header son Links que llevan a su vista, y elegir un valor
 * vuelve a days.
 *
 * §8.2: `_month` y `_year` no tienen estado de seleccionado documentado.
 * El spec dice que es una omisión razonable de completar siguiendo el
 * patrón de `_day.present`, así que se completó.
 */
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const firstColumn = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()

export default function DatePicker({
  view: initialView = 'days',
  year: initialYear = 2026,
  month: initialMonth = 2,
  selected = null,
  onSelect,
  navigation = true,
  className = '',
  ...rest
}) {
  const [view, setView] = useState(initialView)
  const [{ year, month }, setPos] = useState({ year: initialYear, month: initialMonth })
  // `pick` guarda la fecha completa, no solo el número de día: si no,
  // después de elegir un día y navegar a otro mes, ese mismo número
  // quedaba marcado como seleccionado en el mes nuevo (no es la fecha
  // que se eligió).
  const [pick, setPick] = useState(
    selected != null ? { year: initialYear, month: initialMonth, day: selected } : null
  )
  const pickedDayInView = pick && pick.year === year && pick.month === month ? pick.day : null

  const shift = (delta) => {
    if (view === 'years') return setPos((p) => ({ ...p, year: p.year + delta * 12 }))
    if (view === 'months') return setPos((p) => ({ ...p, year: p.year + delta }))
    const next = new Date(year, month + delta, 1)
    setPos({ year: next.getFullYear(), month: next.getMonth() })
  }

  // §6: la vista de años muestra un rango de 12.
  const yearStart = year - (year % 12)

  return (
    <div
      className={['date-picker', `date-picker--${view}`, className].filter(Boolean).join(' ')}
      {...rest}
    >
      <div className="date-picker__header">
        <div className="date-picker__nav">
          <ActionIcon
            type="accent"
            size={20}
            icon={<ChevronLeftIcon />}
            label="Anterior"
            disabled={!navigation}
            onClick={() => shift(-1)}
          />
          {/* §3.2: qué parte es clickeable depende de la vista.
              days → mes y año · months → año · years → nada. */}
          <span className="date-picker__label">
            {view === 'days' && (
              <>
                <Link type="accent" size="medium" as="button" onClick={() => setView('months')}>
                  {MESES[month]}
                </Link>
                <Link type="accent" size="medium" as="button" onClick={() => setView('years')}>
                  {year}
                </Link>
              </>
            )}
            {view === 'months' && (
              <Link type="accent" size="medium" as="button" onClick={() => setView('years')}>
                {year}
              </Link>
            )}
            {view === 'years' && `${yearStart} – ${yearStart + 11}`}
          </span>
          <ActionIcon
            type="accent"
            size={20}
            icon={<ChevronRightIcon />}
            label="Siguiente"
            disabled={!navigation}
            onClick={() => shift(1)}
          />
        </div>
        {/* El spec del Date Picker compacto especifica Divider type=secondary. */}
        <Divider type="secondary" />
      </div>

      {view === 'days' && (
        <>
          <div className="date-picker__weekdays">
            {WEEKDAYS.map((d, i) => (
              <span className="date-picker__weekday" key={`${d}-${i}`} aria-hidden="true">
                {d}
              </span>
            ))}
          </div>
          <div className="date-picker__days" role="grid">
            <Days
              year={year}
              month={month}
              pick={pickedDayInView}
              onPick={(d) => {
                const next = { year, month, day: d }
                setPick(next)
                onSelect?.(next)
              }}
            />
          </div>
        </>
      )}

      {view === 'months' && (
        <div className="date-picker__grid">
          {MESES.map((nombre, i) => (
            <button
              type="button"
              key={nombre}
              className={[
                'date-picker__cell',
                i === month && 'date-picker__cell--selected',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                setPos((p) => ({ ...p, month: i }))
                setView('days')
              }}
            >
              {nombre.slice(0, 3)}
            </button>
          ))}
        </div>
      )}

      {view === 'years' && (
        <div className="date-picker__grid">
          {Array.from({ length: 12 }, (_, i) => yearStart + i).map((y) => (
            <button
              type="button"
              key={y}
              className={[
                'date-picker__cell',
                y === year && 'date-picker__cell--selected',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                setPos((p) => ({ ...p, year: y }))
                setView('months')
              }}
            >
              {y}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * §4.1: los días de meses adyacentes se muestran en estado `old`, con el
 * color secundario — a diferencia de Calendar, que los deja vacíos.
 */
function Days({ year, month, pick, onPick }) {
  const offset = firstColumn(year, month)
  const total = daysInMonth(year, month)
  const prev = daysInMonth(year, month - 1)
  const trailing = (7 - ((offset + total) % 7)) % 7

  return (
    <>
      {Array.from({ length: offset }, (_, i) => (
        <span className="date-picker__cell date-picker__cell--old" key={`p-${i}`}>
          {prev - offset + i + 1}
        </span>
      ))}
      {Array.from({ length: total }, (_, i) => {
        const day = i + 1
        return (
          <button
            type="button"
            key={day}
            className={[
              'date-picker__cell',
              day === pick && 'date-picker__cell--selected',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-pressed={day === pick}
            onClick={() => onPick(day)}
          >
            {day}
          </button>
        )
      })}
      {Array.from({ length: trailing }, (_, i) => (
        <span className="date-picker__cell date-picker__cell--old" key={`n-${i}`}>
          {i + 1}
        </span>
      ))}
    </>
  )
}
