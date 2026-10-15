import TextSwitch from './TextSwitch'
import { useTema } from './tema'

/* El orden es fijo en todo el sistema: oscuro a la IZQUIERDA, claro a la
   derecha. */
const OPCIONES = ['Oscuro', 'Claro']

/**
 * ThemeToggle — AUREAL 3.0
 * El selector «Oscuro | Claro» del tema de la plataforma.
 *
 * Lee y escribe el MISMO tema global que el switch «Modo oscuro» del
 * Profile Menu (`tema.js`): prender uno mueve al otro, y los dos mueven
 * a todos los componentes.
 *
 * Dos opciones visibles con una píldora sobre la activa, y no un botón
 * que muestre el tema contrario: con «☀ Claro» estando en oscuro no se
 * sabía si la etiqueta decía el estado o la acción.
 */
export default function ThemeToggle({ className = '', label = 'Tema de la plataforma', ...rest }) {
  const { tema, cambiarTema } = useTema()
  return (
    <TextSwitch
      className={className}
      options={OPCIONES}
      value={tema === 'light' ? OPCIONES[1] : OPCIONES[0]}
      onChange={(opcion) => cambiarTema(opcion === OPCIONES[1] ? 'light' : 'dark')}
      label={label}
      {...rest}
    />
  )
}
