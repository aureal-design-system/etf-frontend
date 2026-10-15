import { useRef, useState } from 'react'

import ActionIcon from '../ActionIcon'
import CircularButton from '../CircularButton'
import Listbox from '../Listbox'
import Popover from '../Popover'
import TooltipTrigger from '../TooltipTrigger'
import { MoreVertIcon } from '../icons'

/** A partir de la cuarta, las acciones van al menú «⋯». */
const MAXIMO_VISIBLES = 3

/**
 * RowActions — las acciones de una fila.
 *
 * Cada una es un `ActionIcon` de 20px con su tooltip: sin texto visible,
 * el tooltip es el único nombre que tienen. El type por defecto es
 * `accent` (teal): dentro de una fila de texto, un ícono del color del
 * texto se confunde con el dato.
 *
 * Las secundarias se agrupan en un menú «⋯» (guía §26: priorizar las
 * principales y agrupar las secundarias). Va al menú lo que la acción
 * declara `secondary: true`, y todo lo que pase de tres.
 *
 * ⚠️ La función `rowActions` tiene que devolver SIEMPRE las mismas
 * acciones, en el mismo orden, para todas las filas: lo que cambia entre
 * filas es `disabled`. Una columna donde cada fila trae un juego
 * distinto de íconos obliga a releer cada renglón.
 *
 * El nombre accesible lleva la fila: diez botones «Editar» seguidos no
 * le dicen a un lector de pantalla CUÁL edita. El tooltip, en cambio,
 * dice sólo «Editar» — el contexto visual ya lo da la fila.
 */
export default function RowActions({ acciones = [], fila, etiquetaFila, compacto = false }) {
  // En la forma compacta TODAS van al menú: la columna de acciones es fija
  // a la derecha, y con cuatro íconos se comía la mitad de una pantalla
  // de 375px — quedaban 70px para los datos.
  const principales = compacto ? [] : acciones.filter((a, i) => !a.secondary && i < MAXIMO_VISIBLES)
  const resto = acciones.filter((a) => !principales.includes(a))

  return (
    <div className="table__row-actions">
      {principales.map((accion) => (
        <TooltipTrigger key={accion.label} label={accion.label}>
          <ActionIcon
            type={accion.type || 'accent'}
            size={20}
            icon={accion.icon}
            label={etiquetaFila ? `${accion.label} (${etiquetaFila})` : accion.label}
            disabled={accion.disabled}
            onClick={() => accion.onClick?.(fila)}
          />
        </TooltipTrigger>
      ))}
      {resto.length > 0 && (
        <MenuDeAcciones
          acciones={resto}
          fila={fila}
          etiqueta={etiquetaFila ? `Más acciones (${etiquetaFila})` : 'Más acciones'}
        />
      )}
    </div>
  )
}

/**
 * El menú «⋯» de las acciones que no entran a la vista: las secundarias
 * de una fila, o las de la barra de la tabla cuando son más de dos.
 * Va en un Popover porque la celda está dentro del área con scroll
 * horizontal, que recortaba el panel colgado de la celda.
 */
export function MenuDeAcciones({ acciones, fila, etiqueta = 'Más acciones', disparador = 'icono' }) {
  const [abierto, setAbierto] = useState(false)
  const anclaRef = useRef(null)

  const props = {
    icon: <MoreVertIcon />,
    label: etiqueta,
    'aria-haspopup': 'listbox',
    'aria-expanded': abierto,
    onClick: () => setAbierto((a) => !a),
  }

  return (
    <>
      <span ref={anclaRef} className="table__mas-ancla">
        <TooltipTrigger label="Más acciones">
          {disparador === 'circular' ? (
            <CircularButton type="tertiary" size="medium" {...props} />
          ) : (
            <ActionIcon type="accent" size={20} {...props} />
          )}
        </TooltipTrigger>
      </span>
      <Popover anchorRef={anclaRef} open={abierto} onClose={() => setAbierto(false)} align="end" label={etiqueta}>
        <Listbox
          embedded
          options={acciones.map((a) => ({ label: a.label, icon: a.icon, disabled: a.disabled }))}
          onSelect={(label) => {
            setAbierto(false)
            acciones.find((a) => a.label === label)?.onClick?.(fila)
          }}
        />
      </Popover>
    </>
  )
}
