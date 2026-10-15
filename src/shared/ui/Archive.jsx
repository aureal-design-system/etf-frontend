import DropdownIcon from './DropdownIcon'
import { FileIcon } from './icons'

/**
 * Archive — AUREAL 3.0
 * Spec: componentes/archive-especificacion.md (Figma 6571:21160)
 *
 * Fila de archivo adjunto: ícono de tipo, nombre y menú de acciones.
 * Reutiliza Dropdown Icon y el sistema Listbox (§6.1).
 *
 * §6.3: el ícono debería cambiar según la extensión real del archivo,
 * pero el kit solo muestra uno genérico y no define el mapeo
 * extensión → ícono. Se acepta por prop para que lo resuelva quien lo
 * use, con el genérico por defecto.
 */
export default function Archive({
  name,
  icon = null,
  options = ['Ver', 'Descargar'],
  onSelect,
  className = '',
  ...rest
}) {
  return (
    <div className={['archive', className].filter(Boolean).join(' ')} {...rest}>
      <span className="archive__info">
        <span className="archive__icon" aria-hidden="true">
          {icon ?? <FileIcon />}
        </span>
        <span className="archive__name">{name}</span>
      </span>
      <DropdownIcon
        options={options}
        onSelect={onSelect}
        label={`Acciones sobre ${name}`}
      />
    </div>
  )
}
