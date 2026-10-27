import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'

import ActionIcon from '../ActionIcon'
import Button from '../Button'
import Calendar from '../Calendar'
import Checkbox from '../Checkbox'
import CircularButton from '../CircularButton'
import ComboBox from '../ComboBox'
import DatePickerInput from '../DatePickerInput'
import Divider from '../Divider'
import Drawer from '../Drawer'
import Input from '../Input'
import Popover from '../Popover'
import Radiobutton from '../Radiobutton'
import Searchbar from '../Searchbar'
import TimePicker from '../TimePicker'
import TimePickerPanel from '../TimePickerPanel'
import TooltipTrigger from '../TooltipTrigger'
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, FilterIcon, SearchIcon } from '../icons'
import { erroresDeFiltros, filtroActivo, filtrosVigentes, mascaraFecha, normalizar } from './datos'

/* ===================================================================
   TABLE — patrón de filtrado (guía de Tables §11)

   No es un componente: es la regla que decide QUÉ componente usar según
   cuántos criterios hay.

       1 o 2 criterios ............ Inputs visibles
       3 o más .................... Chips, uno por criterio
       varios a la vez ............ Circular Button + Drawer
       texto en todas las columnas  Circular Button + Searchbar

   Se combinan: Chips + Searchbar + Drawer es válido.

   UN CRITERIO NO ES UN CAMPO. Un rango de fechas son dos campos —
   «desde» y «hasta»— pero una sola pregunta. En la tabla de referencia
   de Diseño (Rescates) hay tres campos visibles: Denominación, Fecha de
   alta desde y Fecha de alta hasta. Son DOS criterios, y por eso van
   como Inputs y no como Chips. Dos filtros `date` con `operator: 'from'`
   y `'to'` sobre la misma columna cuentan como uno.

   Todo lee y escribe en el estado único de la tabla. El Drawer edita un
   borrador que nace de ese estado cada vez que se abre: al abrirse
   muestra exactamente lo mismo que los Chips, y nada cambia hasta
   «Aplicar filtros».

   RANGO DE FECHAS EN UN SOLO SELECTOR. Un `dateRange` es un criterio y
   se elige con un solo calendario en modo rango: en el Chip, el panel ES
   el Calendar del kit («Seleccionar rango de fechas», Borrar · Cancelar
   · Aplicar); en el Drawer, un solo DatePickerInput con
   `selection="range"` («DD/MM/AAAA - DD/MM/AAAA»), no dos campos.

   HORA. Un filtro `time` se elige con la rueda del Time Picker (HH · MM
   · SS). En el Chip, el panel ES la rueda, sin pie: girar ya aplica y
   la ✕ del chip lo quita. En el Drawer, un Time Picker. El `placeholder`,
   si es una hora, es donde abre la rueda. Dos `time` con `operator:
   'from'` / `'to'` sobre la misma columna también se aceptan: son un
   criterio, con una rueda «Desde» y otra «Hasta» y Limpiar · Aplicar.
   =================================================================== */

/** {year, month, day} del Calendar → DD/MM/AAAA, como compara el filtro. */
const aTexto = ({ year, month, day }) =>
  `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`

/** El valor de un `dateRange` ({ from, to }) como lo lee el Calendar. */
const rangoParaCalendario = (v) => (v?.from || v?.to ? { from: v.from || v.to, to: v.to || v.from } : undefined)

/** Agrupa los filtros en criterios: un par desde/hasta es uno solo. */
export function agruparCriterios(defs) {
  const usados = new Set()
  const criterios = []
  for (const d of defs) {
    if (usados.has(d.id)) continue
    // Rangos desde / hasta: de fechas o de números (misma columna, mismo tipo).
    if ((d.type === 'date' || d.type === 'number' || d.type === 'time') && (d.operator === 'from' || d.operator === 'to')) {
      const par = defs.find(
        (x) =>
          x !== d &&
          x.type === d.type &&
          x.columnId === d.columnId &&
          (x.operator === 'from' || x.operator === 'to') &&
          x.operator !== d.operator,
      )
      if (par) {
        const desde = d.operator === 'from' ? d : par
        const hasta = d.operator === 'to' ? d : par
        usados.add(desde.id).add(hasta.id)
        criterios.push({
          id: `${desde.id}+${hasta.id}`,
          label: desde.groupLabel ?? desde.label.replace(/\s+desde$/i, ''),
          defs: [desde, hasta],
        })
        continue
      }
    }
    usados.add(d.id)
    criterios.push({ id: d.id, label: d.label, defs: [d] })
  }
  return criterios
}

/** La opción que corresponde a un valor guardado (por `value` o `label`). */
function opcionDe(def, valor) {
  return (def.options ?? [])
    .map((o) => (typeof o === 'string' ? { label: o, value: o } : { value: o.value ?? o.label, ...o }))
    .find((o) => normalizar(o.value) === normalizar(valor))
}

const opciones = (def) =>
  (def.options ?? []).map((o) =>
    typeof o === 'string' ? { label: o, value: o } : { ...o, value: o.value ?? o.label },
  )

/** Cómo se lee un valor aplicado, en el chip y en el Result Summary. */
function resumen(def, valor) {
  if (def.type === 'multiselect') {
    // Uno de los valores y el resto como contador, entre paréntesis como
    // el Chip `select` del kit: «5 % (+1)».
    const etiquetas = valor.map((v) => opcionDe(def, v)?.label ?? v)
    return etiquetas.length === 1 ? etiquetas[0] : `${etiquetas[0]} (+${etiquetas.length - 1})`
  }
  if (def.type === 'dateRange') {
    if (valor.from && valor.to && valor.from !== valor.to) return `${valor.from} – ${valor.to}`
    if (valor.from && !valor.to) return `desde ${valor.from}`
    return valor.to ?? valor.from
  }
  if (def.type === 'select') return opcionDe(def, valor)?.label ?? valor
  return String(valor)
}

/** Cuántos criterios tienen un filtro aplicado (un rango desde / hasta cuenta una vez). */
export function contarCriteriosActivos(defs, valores = {}) {
  return agruparCriterios(defs).filter((c) => resumenCriterio(c, valores) !== null).length
}

function resumenCriterio(criterio, valores) {
  const [a, b] = criterio.defs
  if (b) {
    const desde = filtroActivo(a, valores[a.id]) ? valores[a.id] : null
    const hasta = filtroActivo(b, valores[b.id]) ? valores[b.id] : null
    if (desde && hasta) return `${desde} – ${hasta}`
    if (desde) return `desde ${desde}`
    if (hasta) return `hasta ${hasta}`
    return null
  }
  return filtroActivo(a, valores[a.id]) ? resumen(a, valores[a.id]) : null
}

/* ===================================================================
   CAMPO — un filtro como campo visible (Inputs y Drawer)
   =================================================================== */

export function CampoFiltro({ def, valor, error, onChange }) {
  switch (def.type) {
    case 'select': {
      const elegida = opcionDe(def, valor)
      return (
        <Input
          label={def.label}
          placeholder={def.placeholder ?? 'Opciones'}
          value={elegida?.label ?? valor ?? ''}
          options={opciones(def).map((o) => ({ label: o.label, selected: elegida?.value === o.value }))}
          onChange={(v) => onChange(v)}
          onSelect={(etiqueta) => onChange(opciones(def).find((o) => o.label === etiqueta)?.value ?? etiqueta)}
          onClear={() => onChange(undefined)}
        />
      )
    }

    // Varias opciones: el Combo Box del kit. Con selección, el campo
    // muestra el Chip «Filtrado (n)» (docs/Combo Box.md §5.3) y la lista
    // scrollea a partir de 5 opciones.
    case 'multiselect': {
      const lista = Array.isArray(valor) ? valor : []
      const ops = opciones(def)
      return (
        <ComboBox
          label={def.label}
          placeholder={def.placeholder ?? 'Opciones'}
          options={ops.map((o) => o.label)}
          value={ops.filter((o) => lista.includes(o.value)).map((o) => o.label)}
          clearLabel={`Quitar el filtro ${def.label}`}
          onChange={(etiquetas) => {
            const elegidos = ops.filter((o) => etiquetas.includes(o.label)).map((o) => o.value)
            onChange(elegidos.length ? elegidos : undefined)
          }}
        />
      )
    }

    case 'date':
      return (
        <DatePickerInput
          label={def.label}
          placeholder={def.placeholder ?? 'DD/MM/AAAA'}
          value={valor ?? ''}
          error={error}
          min={def.min}
          max={def.max}
          onChange={(v) => onChange(mascaraFecha(v))}
        />
      )

    case 'dateRange': {
      // Un solo campo para el rango: «DD/MM/AAAA - DD/MM/AAAA».
      const rango = valor ?? {}
      const texto = rango.from ? `${rango.from}${rango.to ? ` - ${rango.to}` : ''}` : ''
      return (
        <DatePickerInput
          selection="range"
          label={def.label}
          placeholder={def.placeholder}
          value={texto}
          error={error}
          min={def.min}
          max={def.max}
          onChange={(v) => {
            const [from = '', to = ''] = v.split(' - ')
            onChange(from ? { from, to: to || undefined } : undefined)
          }}
        />
      )
    }

    case 'time':
      return (
        <TimePicker
          label={def.label}
          placeholder={def.placeholder}
          value={valor ?? ''}
          error={error}
          onChange={(v) => onChange(v || undefined)}
        />
      )

    case 'number':
      return (
        <Input
          label={def.label}
          mask="number"
          placeholder={def.placeholder}
          value={valor ?? ''}
          state={error ? 'error' : 'default'}
          feedback={error}
          inputProps={{ inputMode: 'decimal' }}
          onChange={(v) => onChange(v)}
          onClear={() => onChange(undefined)}
        />
      )

    default:
      return (
        <Input
          label={def.label}
          placeholder={def.placeholder}
          value={valor ?? ''}
          onChange={(v) => onChange(v)}
          onClear={() => onChange(undefined)}
        />
      )
  }
}

/* ===================================================================
   CHIP — un criterio como Chip (3 o más criterios)
   =================================================================== */

/** Lo que va adentro del panel de un chip. Edita un borrador: el filtro
 *  se aplica con «Aplicar» (o al elegir, en los de opción única), y
 *  «Limpiar» lo quita en el acto. */
function PanelDeChip({ criterio, valores, onAplicar, onCerrar }) {
  const [borrador, setBorrador] = useState(() =>
    Object.fromEntries(criterio.defs.map((d) => [d.id, valores[d.id]])),
  )
  const errores = erroresDeFiltros(criterio.defs, borrador)
  const hayErrores = Object.keys(errores).length > 0
  const [def] = criterio.defs

  const aplicar = (valoresNuevos = borrador) => {
    onAplicar(valoresNuevos)
    onCerrar()
  }

  // «Limpiar» QUITA el filtro de este criterio, sin esperar «Aplicar»:
  // antes sólo vaciaba el borrador y, si el panel se cerraba con Esc o
  // con un click afuera, el filtro seguía aplicado aunque los campos se
  // hubieran visto vacíos. El panel queda abierto para elegir otro valor.
  const limpiar = () => {
    const vacio = Object.fromEntries(criterio.defs.map((d) => [d.id, undefined]))
    setBorrador(vacio)
    onAplicar(vacio)
  }

  // Rango de fechas: el panel es el Calendar del kit en modo rango.
  if (criterio.defs.length === 1 && def.type === 'dateRange') {
    return (
      <Calendar
        selection="range"
        value={rangoParaCalendario(valores[def.id])}
        min={def.min}
        max={def.max}
        confirmLabel="Aplicar"
        aria-label={def.label}
        onClose={onCerrar}
        onClear={() => onAplicar({ [def.id]: undefined })}
        onSelect={({ from, to }) => onAplicar({ [def.id]: { from: aTexto(from), to: aTexto(to) } })}
      />
    )
  }

  // Una hora: el panel es la rueda; girar ya aplica.
  if (criterio.defs.length === 1 && def.type === 'time') {
    return (
      <TimePickerPanel
        label={def.label}
        value={valores[def.id] ?? def.placeholder}
        onChange={(v) => onAplicar({ [def.id]: v })}
      />
    )
  }

  // Rango de horas: una rueda por campo («Desde» / «Hasta»), Limpiar · Aplicar.
  if (criterio.defs.every((d) => d.type === 'time')) {
    const errorHora = criterio.defs.map((d) => errores[d.id]).find(Boolean)
    return (
      <>
        <div className="table__horas">
          {criterio.defs.map((d) => {
            const titulo = d.operator === 'from' ? 'Desde' : d.operator === 'to' ? 'Hasta' : d.label
            return (
              <div className="table__hora" key={d.id}>
                <span className="table__hora-label">{titulo}</span>
                <TimePickerPanel
                  label={d.label}
                  value={borrador[d.id] ?? d.placeholder}
                  onChange={(v) => setBorrador((b) => ({ ...b, [d.id]: v }))}
                />
              </div>
            )
          })}
        </div>
        {errorHora && (
          <p className="table__horas-error" role="alert">
            {errorHora}
          </p>
        )}
        <div className="popover__pie">
          <Button type="tertiary" size="small" onClick={limpiar}>
            Limpiar
          </Button>
          <Button type="primary" size="small" disabled={hayErrores} onClick={() => !hayErrores && aplicar()}>
            Aplicar
          </Button>
        </div>
      </>
    )
  }

  // Opción única: elegir ya es aplicar.
  if (criterio.defs.length === 1 && def.type === 'select') {
    return (
      <div className="popover__lista scrollbar" role="radiogroup" aria-label={def.label}>
        {opciones(def).map((o) => (
          <div className="listbox__option listbox__option--control" key={o.value}>
            <Radiobutton
              name={`filtro-${def.id}`}
              label={o.label}
              checked={normalizar(valores[def.id]) === normalizar(o.value)}
              onChange={() => aplicar({ [def.id]: o.value })}
            />
          </div>
        ))}
      </div>
    )
  }

  if (criterio.defs.length === 1 && def.type === 'multiselect') {
    const lista = Array.isArray(borrador[def.id]) ? borrador[def.id] : []
    return (
      <>
        <div className="popover__lista scrollbar" role="group" aria-label={def.label}>
          {opciones(def).map((o) => (
            <div className="listbox__option listbox__option--control" key={o.value}>
              <Checkbox
                label={o.label}
                checked={lista.includes(o.value)}
                onChange={() =>
                  setBorrador({
                    [def.id]: lista.includes(o.value) ? lista.filter((x) => x !== o.value) : [...lista, o.value],
                  })
                }
              />
            </div>
          ))}
        </div>
        <div className="popover__pie">
          <Button type="tertiary" size="small" onClick={limpiar}>
            Limpiar
          </Button>
          <Button type="primary" size="small" onClick={() => aplicar()}>
            Aplicar
          </Button>
        </div>
      </>
    )
  }

  // Texto, número y fechas: campos + Aplicar. Enter también aplica.
  return (
    <form
      className="table__chip-form"
      onSubmit={(e) => {
        e.preventDefault()
        if (!hayErrores) aplicar()
      }}
    >
      {criterio.defs.map((d) => (
        <CampoFiltro
          key={d.id}
          def={d}
          valor={borrador[d.id]}
          error={errores[d.id]}
          onChange={(v) => setBorrador((b) => ({ ...b, [d.id]: v }))}
        />
      ))}
      <div className="popover__pie">
        <Button type="tertiary" size="small" onClick={limpiar}>
          Limpiar
        </Button>
        <Button type="primary" size="small" disabled={hayErrores} onClick={() => !hayErrores && aplicar()}>
          Aplicar
        </Button>
      </div>
    </form>
  )
}

function ChipFiltro({ criterio, valores, onAplicar }) {
  const [abierto, setAbierto] = useState(false)
  const anclaRef = useRef(null)
  const panelId = useId()
  const texto = resumenCriterio(criterio, valores)
  const activo = texto !== null

  const quitar = () => onAplicar(Object.fromEntries(criterio.defs.map((d) => [d.id, undefined])))
  // El Calendar y la rueda de hora traen su superficie: el Popover sólo los posiciona.
  const superficiePropia = criterio.defs.length === 1 && ['dateRange', 'time'].includes(criterio.defs[0].type)
  // Las dos ruedas de un rango de horas no entran en los 360 del Popover.
  const conHoras = criterio.defs.length > 1 && criterio.defs.every((d) => d.type === 'time')

  // Con filtro aplicado, la ✕ va ADENTRO del chip: el contenedor
  // `.table__chip--activo` es la superficie (fondo active, radio, glow) y
  // lleva dos botones hermanos —abrir el panel y quitar—, porque un
  // botón anidado en otro es HTML inválido.
  return (
    <span className={['table__chip', activo && 'table__chip--activo'].filter(Boolean).join(' ')}>
      <span ref={anclaRef} className="table__chip-ancla">
        <button
          type="button"
          className={['chip', 'chip--text', activo && 'chip--activo'].filter(Boolean).join(' ')}
          aria-expanded={abierto}
          aria-haspopup="dialog"
          aria-controls={abierto ? panelId : undefined}
          onClick={() => setAbierto((a) => !a)}
        >
          <span className="chip__label">
            {activo ? (
              <>
                {criterio.label}: <strong>{texto}</strong>
              </>
            ) : (
              criterio.label
            )}
          </span>
          {/* El chevron del Filter Chip del kit: el chip abre un panel. */}
          <span className="chip__icon" aria-hidden="true">
            {abierto ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </span>
        </button>
      </span>
      {/* Raya entre el chevron y la ✕: separa «abrir» de «quitar». */}
      {activo && <Divider type="secondary" position="vertical" className="table__chip-divisor" aria-hidden="true" />}
      {activo && (
        <TooltipTrigger label={`Quitar el filtro ${criterio.label}`}>
          <ActionIcon
            type="base"
            size={16}
            icon={<CloseIcon />}
            label={`Quitar el filtro ${criterio.label}`}
            onClick={quitar}
          />
        </TooltipTrigger>
      )}
      <Popover
        id={panelId}
        anchorRef={anclaRef}
        open={abierto}
        onClose={() => setAbierto(false)}
        label={`Filtro ${criterio.label}`}
        className={superficiePropia ? 'popover--sin-superficie' : conHoras ? 'popover--ancho' : ''}
      >
        {!superficiePropia && <p className="popover__titulo">{criterio.label}</p>}
        <PanelDeChip
          criterio={criterio}
          valores={valores}
          onAplicar={onAplicar}
          onCerrar={() => {
            setAbierto(false)
            anclaRef.current?.querySelector('button')?.focus()
          }}
        />
      </Popover>
    </span>
  )
}

/* ===================================================================
   CHIPS CON DESBORDE — una sola línea; lo que no entra va en «+X»
   =================================================================== */

/**
 * Los chips van en UNA línea, nunca en dos: si no entran todos en el
 * ancho que queda (al lado del buscador y los botones), los que sobran
 * se agrupan en un chip «+X» que abre el Drawer con todos los criterios.
 *
 * Para saber cuántos entran se mide una copia invisible de los chips
 * (`.table__chips-medidor`, con el mismo texto, chevron y ✕) y se
 * recalcula cuando cambia el ancho (ResizeObserver: abrir el buscador,
 * achicar la ventana) o el texto de un chip (un filtro aplicado lo
 * alarga).
 */
function ChipsConDesborde({ criterios, valores, onAplicar, onVerTodos }) {
  const contRef = useRef(null)
  const medidorRef = useRef(null)
  const [visibles, setVisibles] = useState(criterios.length)
  const clave = criterios.map((c) => `${c.id}:${resumenCriterio(c, valores) ?? ''}`).join('|')

  useLayoutEffect(() => {
    const cont = contRef.current
    const medidor = medidorRef.current
    if (!cont || !medidor) return undefined
    const calcular = () => {
      const anchos = [...medidor.children].map((e) => e.getBoundingClientRect().width)
      const mas = anchos.pop() // el último es un «+99» de referencia
      const gap = parseFloat(getComputedStyle(cont).columnGap) || 0
      const disponible = cont.clientWidth
      const todos = anchos.reduce((s, a, i) => s + a + (i ? gap : 0), 0)
      if (todos <= disponible) {
        setVisibles(anchos.length)
        return
      }
      let usado = mas
      let n = 0
      while (n < anchos.length && usado + gap + anchos[n] <= disponible) {
        usado += gap + anchos[n]
        n += 1
      }
      setVisibles(n)
    }
    calcular()
    const observador = new ResizeObserver(calcular)
    observador.observe(cont)
    return () => observador.disconnect()
  }, [clave])

  const ocultos = criterios.slice(visibles)
  const nombresOcultos = ocultos.map((c) => c.label).join(', ')
  const algunoOcultoActivo = ocultos.some((c) => resumenCriterio(c, valores) !== null)

  return (
    <div className="table__chips" role="group" aria-label="Filtros" ref={contRef}>
      {criterios.slice(0, visibles).map((c) => (
        <ChipFiltro key={c.id} criterio={c} valores={valores} onAplicar={onAplicar} />
      ))}

      {ocultos.length > 0 && (
        <TooltipTrigger label={nombresOcultos}>
          <button
            type="button"
            className={['chip', 'chip--text', algunoOcultoActivo && 'chip--activo'].filter(Boolean).join(' ')}
            aria-label={`Ver ${ocultos.length} filtros más: ${nombresOcultos}`}
            aria-haspopup="dialog"
            onClick={onVerTodos}
          >
            <span className="chip__label">+{ocultos.length}</span>
          </button>
        </TooltipTrigger>
      )}

      {/* Copia invisible para medir: mismo contenido que cada chip. */}
      <div className="table__chips-medidor" ref={medidorRef} aria-hidden="true">
        {criterios.map((c) => {
          const texto = resumenCriterio(c, valores)
          return (
            <span className={['table__chip', texto !== null && 'table__chip--activo'].filter(Boolean).join(' ')} key={c.id}>
              <span className={['chip', 'chip--text', texto !== null && 'chip--activo'].filter(Boolean).join(' ')}>
                <span className="chip__label">
                  {texto !== null ? (
                    <>
                      {c.label}: <strong>{texto}</strong>
                    </>
                  ) : (
                    c.label
                  )}
                </span>
                <span className="chip__icon">
                  <ChevronDownIcon />
                </span>
              </span>
              {texto !== null && (
                <>
                  <span className="divider divider--secondary divider--vertical table__chip-divisor" />
                  <span className="table__chip-medida-quitar" />
                </>
              )}
            </span>
          )
        })}
        <span className="chip chip--text">
          <span className="chip__label">+99</span>
        </span>
      </div>
    </div>
  )
}

/* ===================================================================
   DRAWER — todos los criterios a la vez
   =================================================================== */

function DrawerDeFiltros({ defs, valores, onAplicar, onCerrar }) {
  const [borrador, setBorrador] = useState(() => ({ ...valores }))
  const errores = erroresDeFiltros(defs, borrador)
  const hayErrores = Object.keys(errores).length > 0

  return (
    <Drawer
      fixed
      title="Filtros"
      onClose={onCerrar}
      actions={
        <>
          <Button type="secondary" size="medium" onClick={() => setBorrador({})}>
            Limpiar
          </Button>
          <Button
            type="primary"
            size="medium"
            disabled={hayErrores}
            onClick={() => {
              onAplicar(borrador)
              onCerrar()
            }}
          >
            Aplicar filtros
          </Button>
        </>
      }
    >
      <div className="table__drawer-campos">
        {defs.map((d) => (
          <CampoFiltro
            key={d.id}
            def={d}
            valor={borrador[d.id]}
            error={errores[d.id]}
            onChange={(v) => setBorrador((b) => ({ ...b, [d.id]: v }))}
          />
        ))}
      </div>
    </Drawer>
  )
}

/* ===================================================================
   BÚSQUEDA TRANSVERSAL — Circular Button + Searchbar
   =================================================================== */

/** Escribe en el estado 300ms después de la última tecla (guía §11.2):
 *  sin esto, cada letra filtra —y en modo servidor, pide— de nuevo. */
function Busqueda({ valor, onBuscar, etiqueta = 'Buscar en la tabla' }) {
  const [abierta, setAbierta] = useState(Boolean(valor))
  const [texto, setTexto] = useState(valor ?? '')
  const botonRef = useRef(null)
  const campoRef = useRef(null)

  // Si el estado se vacía desde afuera (Limpiar filtros), el campo también.
  useEffect(() => {
    setTexto(valor ?? '')
  }, [valor])

  useEffect(() => {
    if (texto === (valor ?? '')) return undefined
    const t = setTimeout(() => onBuscar(texto), 300)
    return () => clearTimeout(t)
  }, [texto, valor, onBuscar])

  useEffect(() => {
    if (abierta) campoRef.current?.querySelector('input')?.focus()
  }, [abierta])

  return (
    <>
      {(abierta || texto) && (
        <div className="table__busqueda" ref={campoRef}>
          <Searchbar
            label={etiqueta}
            placeholder="Buscar"
            value={texto}
            onChange={setTexto}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                if (texto) {
                  setTexto('')
                  onBuscar('')
                } else {
                  setAbierta(false)
                  botonRef.current?.querySelector('button')?.focus()
                }
              }
            }}
          />
        </div>
      )}
      <span ref={botonRef} className="table__busqueda-boton">
        <TooltipTrigger label={abierta ? 'Cerrar la búsqueda' : 'Buscar'}>
          <CircularButton
            type="tertiary"
            size="medium"
            icon={<SearchIcon />}
            label={abierta ? 'Cerrar la búsqueda' : 'Buscar'}
            aria-expanded={abierta}
            onClick={() => {
              if (!abierta) {
                setAbierta(true)
                return
              }
              // «Cerrar la búsqueda» cierra Y limpia: antes, con texto, no
              // cerraba y la tabla seguía filtrada por un campo que el
              // usuario pidió sacar. Una búsqueda escondida que sigue
              // recortando filas no se ve; cerrar es renunciar a ella.
              if (texto || valor) {
                setTexto('')
                onBuscar('')
              }
              setAbierta(false)
            }}
          />
        </TooltipTrigger>
      </span>
    </>
  )
}

/* ===================================================================
   LA FILA DE FILTROS
   =================================================================== */

/** «1 aplicado» / «2 aplicados»: el lector de pantalla lee el número y
 *  la concordancia tiene que acompañarlo. */
const aplicados = (n) => `${n} ${n === 1 ? 'aplicado' : 'aplicados'}`

export default function TableFilters({
  defs = [],
  valores = {},
  errores = {},
  /** Un campo cambió: (id, valor). */
  onFiltro,
  /** Un Chip aplicó su criterio: { id: valor } sólo de ese criterio. */
  onFiltrosParciales,
  /** El Drawer aplicó todo: reemplaza el juego completo. */
  onFiltros,
  /** 'auto' (por cantidad de criterios) | 'inputs' | 'chips'. */
  pattern = 'auto',
  drawer = false,
  searchable = false,
  busqueda = '',
  onBuscar,
  /** Ancho chico: los campos se pliegan al Drawer (guía §18). */
  compacto = false,
  /** Slot del kit: filtros armados a mano por la pantalla. */
  slot = null,
  /** Acciones circulares globales del kit (`actions`). */
  acciones = null,
}) {
  const [drawerAbierto, setDrawerAbierto] = useState(false)
  const criterios = agruparCriterios(defs)
  const comoChips = pattern === 'chips' || (pattern === 'auto' && criterios.length >= 3)
  const conDrawer = defs.length > 0 && (drawer || compacto)
  // El badge cuenta lo que de verdad filtra: un campo con error no se aplica.
  const vigentes = filtrosVigentes(valores, errores)
  const cantidadActivos = criterios.filter((c) => resumenCriterio(c, vigentes) !== null).length

  const hayCampos = Boolean(slot) || (!compacto && defs.length > 0) || searchable
  const hayAcciones = searchable || conDrawer || Boolean(acciones)
  if (!hayCampos && !hayAcciones) return null

  return (
    <div className="table__filters">
      <div className="table__filters-fields">
        {slot}

        {!compacto && !comoChips &&
          defs.map((d) => (
            <div className="table__filtro" key={d.id}>
              <CampoFiltro
                def={d}
                valor={valores[d.id]}
                error={errores[d.id]}
                onChange={(v) => onFiltro(d.id, v)}
              />
            </div>
          ))}

        {!compacto && comoChips && (
          <ChipsConDesborde
            criterios={criterios}
            valores={valores}
            onAplicar={onFiltrosParciales}
            onVerTodos={() => setDrawerAbierto(true)}
          />
        )}
      </div>

      {hayAcciones && (
        <div className="table__filters-actions">
          {searchable && <Busqueda valor={busqueda} onBuscar={onBuscar} />}
          {conDrawer && (
            <TooltipTrigger label={cantidadActivos ? `Filtros (${aplicados(cantidadActivos)})` : 'Filtros'}>
              {/* Siempre tertiary: los filtros aplicados se cuentan en el
                  badge, no cambiando el color del botón. */}
              <CircularButton
                type="tertiary"
                size="medium"
                icon={<FilterIcon />}
                badge={cantidadActivos}
                label={cantidadActivos ? `Filtros, ${aplicados(cantidadActivos)}` : 'Filtros'}
                aria-haspopup="dialog"
                aria-expanded={drawerAbierto}
                onClick={() => setDrawerAbierto(true)}
              />
            </TooltipTrigger>
          )}
          {acciones}
        </div>
      )}

      {drawerAbierto && (
        <DrawerDeFiltros
          defs={defs}
          valores={valores}
          onAplicar={onFiltros}
          onCerrar={() => setDrawerAbierto(false)}
        />
      )}
    </div>
  )
}
