import { useState } from 'react'
import ActionIcon from './ActionIcon'
import CircularButton from './CircularButton'
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from './icons'
import { obtenerHoy } from './hoy'

/**
 * CalendarPanel — AUREAL 3.0
 * Spec: componentes/calendar-panel-especificacion.md (Figma 13904:5080)
 *
 * Calendario de página completa con 3 vistas: collapsed, expanded y
 * list. No confundir con Calendar, el date picker de 360px.
 * Reutiliza Circular Button, Action Icon y Collapsible (§8.1).
 *
 * §8.3: la cantidad de filas de semana se calcula del mes real, no es
 * una elección del usuario — de ahí que no haya prop `weeks`.
 *
 * §8.5: los valores fraccionarios del archivo fuente (244.857px de
 * celda, 23.72px de ícono) son artefactos de exportación: el grid se
 * reparte con `1fr` y los íconos van a 24px.
 */
const WEEKDAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]

const firstColumn = (y, m) => (new Date(y, m, 1).getDay() + 6) % 7
const daysInMonth = (y, m) => new Date(y, m + 1, 0).getDate()

/** {y, m, d} desde Date, {year, month, day} o {y, m, d}. */
function aFecha(v) {
  if (!v) return null
  if (v instanceof Date) return { y: v.getFullYear(), m: v.getMonth(), d: v.getDate() }
  if (typeof v === 'object' && 'y' in v) return v
  if (typeof v === 'object' && 'year' in v) return { y: v.year, m: v.month, d: v.day }
  return null
}

/**
 * Comportamiento del checklist de conformidad v1.0:
 *
 *   · El botón circular ALTERNA la vista calendario ↔ lista. Antes le
 *     avisaba a `onTypeChange` el tipo ACTUAL (no el siguiente) y, sin
 *     ese callback, no hacía nada. Ahora la vista es interna salvo que
 *     se controle con `type` + `onTypeChange` (que recibe la siguiente).
 *   · Los días se pueden elegir: el elegido queda destacado y llega a
 *     `onSelect` ({ year, month, day }) — de ahí se sincroniza un
 *     Drawer o un Date Picker con el detalle de la fecha.
 *   · `today` y `selected` son FECHAS. Un número suelto se toma como día
 *     del mes inicial (compatibilidad); antes el día 21 se marcaba como
 *     «hoy» en todos los meses.
 *   · Propiedades de Figma: `showHeader` (Show Calendar Header), `weeks`
 *     (cuántas semanas se ven), `references` + `showReferences`.
 */
export default function CalendarPanel({
  type: typeProp,
  defaultType = 'expanded',
  year: initialYear,
  month: initialMonth,
  today: todayProp,
  selected: selectedProp,
  onSelect,
  dayContent,
  rows = [],
  onTypeChange,
  showHeader = true,
  /** Semanas visibles. Sin valor, el mes completo. */
  weeks,
  references,
  showReferences = Boolean(references),
  className = '',
  ...rest
}) {
  // «Hoy» del kit: la fecha real o la que la app fijó con `configurarHoy`.
  const ahora = obtenerHoy()
  const y0 = initialYear ?? ahora.getFullYear()
  const m0 = initialMonth ?? ahora.getMonth()
  const comoFecha = (v) => (typeof v === 'number' ? { y: y0, m: m0, d: v } : aFecha(v))

  const [{ year, month }, setView] = useState({ year: y0, month: m0 })
  const [tipoInterno, setTipoInterno] = useState(typeProp ?? defaultType)
  const type = typeProp ?? tipoInterno
  // La vista de calendario a la que vuelve la lista.
  const [vistaCalendario, setVistaCalendario] = useState(
    (typeProp ?? defaultType) === 'list' ? 'expanded' : (typeProp ?? defaultType),
  )
  const [elegidoInterno, setElegidoInterno] = useState(() => comoFecha(selectedProp))
  // Controlado sólo con `selected` + `onSelect`; si no, `selected` es
  // el valor inicial y el panel recuerda lo que se elige.
  const elegido = selectedProp !== undefined && onSelect ? comoFecha(selectedProp) : elegidoInterno
  const hoy = comoFecha(todayProp) ?? { y: ahora.getFullYear(), m: ahora.getMonth(), d: ahora.getDate() }

  const shift = (delta) => {
    const next = new Date(year, month + delta, 1)
    setView({ year: next.getFullYear(), month: next.getMonth() })
  }

  const alternarVista = () => {
    const siguiente = type === 'list' ? vistaCalendario : 'list'
    if (type !== 'list') setVistaCalendario(type)
    if (typeProp === undefined) setTipoInterno(siguiente)
    onTypeChange?.(siguiente)
  }

  const elegir = (day) => {
    const f = { y: year, m: month, d: day }
    setElegidoInterno(f)
    onSelect?.({ year: f.y, month: f.m, day: f.d })
  }

  const es = (f, day) => f && f.y === year && f.m === month && f.d === day

  const offset = firstColumn(year, month)
  const total = daysInMonth(year, month)
  const prevMonthDays = daysInMonth(year, month - 1)
  // Se completa la última fila con días del mes siguiente para no dejar
  // huecos en el grid.
  const trailing = (7 - ((offset + total) % 7)) % 7

  // Todas las celdas en orden, para poder recortar a `weeks` semanas.
  const celdas = [
    ...Array.from({ length: offset }, (_, i) => ({ key: `prev-${i}`, day: prevMonthDays - offset + i + 1, anotherMonth: true })),
    ...Array.from({ length: total }, (_, i) => ({ key: i + 1, day: i + 1 })),
    ...Array.from({ length: trailing }, (_, i) => ({ key: `next-${i}`, day: i + 1, anotherMonth: true })),
  ]
  let visibles = celdas
  if (weeks) {
    // Arranca en la semana del día elegido (o de hoy, si es este mes).
    const ancla = elegido?.y === year && elegido?.m === month ? elegido.d : hoy.y === year && hoy.m === month ? hoy.d : 1
    const semana = Math.floor((offset + ancla - 1) / 7)
    const totalSemanas = celdas.length / 7
    const desde = Math.max(0, Math.min(semana, totalSemanas - weeks))
    visibles = celdas.slice(desde * 7, (desde + weeks) * 7)
  }

  return (
    <div
      className={['calendar-panel', `calendar-panel--${type}`, className].filter(Boolean).join(' ')}
      {...rest}
    >
      {showHeader && (
      <div className="calendar-panel__selector">
        <div className="calendar-panel__nav">
          <ActionIcon size={20} type="accent" icon={<ChevronLeftIcon />} label="Mes anterior" onClick={() => shift(-1)} />
          <span className="calendar-panel__month" aria-live="polite">
            {MESES[month]} {year}
          </span>
          <ActionIcon size={20} type="accent" icon={<ChevronRightIcon />} label="Mes siguiente" onClick={() => shift(1)} />
        </div>
        {/* §3: el botón circular tertiary/small alterna la vista. */}
        <CircularButton
          type="tertiary"
          size="small"
          icon={<CalendarIcon />}
          label={type === 'list' ? 'Ver como calendario' : 'Ver como lista'}
          onClick={alternarVista}
        />
      </div>
      )}

      {type === 'list' ? (
        <div className="calendar-panel__list scrollbar">
          {rows.map((row, i) =>
            row.type === 'header' || row.type === 'today' ? (
              <div className="calendar-panel__row-header" key={i}>
                {row.type === 'today' ? (
                  <span className="calendar-panel__row-today-label">{row.label}</span>
                ) : (
                  row.label
                )}
              </div>
            ) : (
              <div className="calendar-panel__row" key={i}>
                {row.cells.map((cell, j) => (
                  <span className="calendar-panel__cell" key={j}>
                    {cell}
                  </span>
                ))}
              </div>
            )
          )}
        </div>
      ) : (
        <div className="calendar-panel__grid" role="grid">
          {WEEKDAYS.map((d) => (
            <span className="calendar-panel__weekday" key={d}>
              {d}
            </span>
          ))}

          {/* §4.1: los días de otro mes se muestran atenuados al 25%. */}
          {visibles.map((c) =>
            c.anotherMonth ? (
              <Day key={c.key} day={c.day} anotherMonth />
            ) : (
              <Day
                key={c.key}
                day={c.day}
                today={es(hoy, c.day)}
                selected={es(elegido, c.day)}
                content={dayContent?.(c.day)}
                onClick={() => elegir(c.day)}
                label={`${c.day} de ${MESES[month]} de ${year}`}
              />
            ),
          )}
        </div>
      )}

      {showReferences && references && <p className="calendar-panel__references">{references}</p>}
    </div>
  )
}

function Day({ day, today = false, selected = false, anotherMonth = false, content, onClick, label }) {
  const classes = [
    'calendar-panel__day',
    anotherMonth && 'calendar-panel__day--another-month',
    today && 'calendar-panel__day--today',
    selected && 'calendar-panel__day--selected',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={classes}
      disabled={anotherMonth}
      aria-current={today ? 'date' : undefined}
      aria-pressed={anotherMonth ? undefined : selected}
      aria-label={label}
      onClick={onClick}
    >
      <span className="calendar-panel__day-number">{day}</span>
      {/* §4: "Content" en Figma es su propio wrapper con gap 2px entre el
          slot y "X más" — gap distinto del gap 4px que separa el número
          del bloque completo (ver .calendar-panel__day). */}
      <span className="calendar-panel__day-body">
        {content?.body && <span className="calendar-panel__day-content">{content.body}</span>}
        {content?.more ? (
          <span className="calendar-panel__day-more">{content.more} más</span>
        ) : null}
      </span>
    </button>
  )
}
