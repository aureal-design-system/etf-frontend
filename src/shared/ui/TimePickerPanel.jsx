import { useLayoutEffect, useRef } from 'react'

/**
 * TimePickerPanel — AUREAL 3.0
 *
 * El desplegable del Time Picker: tres ruedas (horas · minutos ·
 * segundos) con la fila del medio resaltada como la elegida. Es al Time
 * Picker lo que el Calendar es al Date Picker Input.
 *
 * FUENTE
 *   Captura del diseño enviada por el usuario (19/10/2026, filtro «Hora
 *   de registro» del proyecto ETF). La librería AUREAL 3.0 de Figma tiene
 *   un componente «Time Picker» (componentKey 072a8453…), pero su nodo no
 *   está en el archivo del UI Kit que lee el MCP: medidas y colores salen
 *   de la captura y se traducen a tokens. Ver docs/Time Picker.md §Panel.
 *
 * ANATOMÍA (medido sobre la captura, 1920)
 *   Panel 280 de ancho · 5 filas visibles de 56 · 12 arriba y abajo ·
 *   tres columnas de 60 centradas · banda de la fila elegida a todo el
 *   ancho · borde 1, radio 12 y glow 2, como el Calendar.
 *   Colores: los del Calendar por modo (fondo, borde, banda = `select`,
 *   texto elegido = `selection/active`).
 *
 * COMPORTAMIENTO
 *   Cada rueda gira sin fin (después de 59 viene 00): la lista se repite
 *   tres veces y, al soltar, se vuelve a la copia del medio. Se elige
 *   girando (rueda del mouse, arrastre táctil), con click en una fila o
 *   con el teclado: cada rueda es un `spinbutton` (↑ ↓, Re Pág / Av Pág
 *   de a 5, Inicio / Fin).
 *
 *   `value` en HH:MM:SS (acepta HH:MM); `onChange` devuelve HH:MM:SS.
 */
const ALTO_FILA = 56
const dos = (n) => String(n).padStart(2, '0')

/** 'H:MM', 'HH:MM' o 'HH:MM:SS' → [h, m, s], o null si no es una hora. */
function partes(v) {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(v ?? '').trim())
  if (!m) return null
  const p = [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)]
  return p[0] > 23 || p[1] > 59 || p[2] > 59 ? null : p
}

function Rueda({ label, max, valor, onChange }) {
  const ref = useRef(null)
  const timer = useRef(null)
  const n = max + 1
  const filas = [0, 1, 2].flatMap((copia) => Array.from({ length: n }, (_, i) => ({ i, key: copia * n + i })))

  const irA = (indice, suave) =>
    ref.current?.scrollTo({ top: indice * ALTO_FILA, behavior: suave ? 'smooth' : 'auto' })

  // Al abrir y cuando el valor cambia desde afuera: la copia del medio.
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const indice = Math.round(el.scrollTop / ALTO_FILA)
    if (indice % n !== valor || indice < n || indice >= 2 * n) irA(n + valor, false)
  }, [valor, n])

  useLayoutEffect(() => () => clearTimeout(timer.current), [])

  // Al soltar: la fila centrada es el valor, y se vuelve a la copia del medio.
  const alGirar = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      const el = ref.current
      if (!el) return
      const indice = Math.round(el.scrollTop / ALTO_FILA)
      const v = ((indice % n) + n) % n
      if (indice < n || indice >= 2 * n) irA(n + v, false)
      if (v !== valor) onChange(v)
    }, 120)
  }

  const teclas = {
    ArrowUp: -1,
    ArrowDown: 1,
    PageUp: -5,
    PageDown: 5,
  }

  return (
    <div
      ref={ref}
      className="time-picker-panel__rueda"
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={valor}
      aria-valuetext={dos(valor)}
      onScroll={alGirar}
      onKeyDown={(e) => {
        let v = null
        if (e.key in teclas) v = (valor + teclas[e.key] + n) % n
        else if (e.key === 'Home') v = 0
        else if (e.key === 'End') v = max
        if (v === null) return
        e.preventDefault()
        onChange(v)
      }}
    >
      {filas.map(({ i, key }) => (
        <div
          key={key}
          className={['time-picker-panel__fila', i === valor && 'time-picker-panel__fila--select']
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
          onClick={() => irA(key, true)}
        >
          {dos(i)}
        </div>
      ))}
    </div>
  )
}

export default function TimePickerPanel({ value, onChange, label = 'Hora', className = '', ...rest }) {
  const [h, m, s] = partes(value) ?? [0, 0, 0]
  const cambiar = (posicion, v) => {
    const nuevo = [h, m, s]
    nuevo[posicion] = v
    onChange?.(nuevo.map(dos).join(':'))
  }

  return (
    <div className={['time-picker-panel', className].filter(Boolean).join(' ')} role="group" aria-label={label} {...rest}>
      <span className="time-picker-panel__banda" aria-hidden="true" />
      <Rueda label="Horas" max={23} valor={h} onChange={(v) => cambiar(0, v)} />
      <Rueda label="Minutos" max={59} valor={m} onChange={(v) => cambiar(1, v)} />
      <Rueda label="Segundos" max={59} valor={s} onChange={(v) => cambiar(2, v)} />
    </div>
  )
}
