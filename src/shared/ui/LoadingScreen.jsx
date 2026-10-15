/**
 * LoadingScreen — AUREAL 3.0
 * Spec: componentes/loading-screen-especificacion.md (Figma 14182:6008)
 *
 * Pantalla de carga: comparte el patrón de layout de Error State y Empty
 * State pero es más simple — sin botones y sin variantes de tamaño.
 *
 * §4.4: no tiene acciones. Es un estado puramente informativo y
 * transitorio.
 *
 * §4.1: el loader real es una ilustración de 30 paths con múltiples
 * frames de animación. Hay que exportarlo como Lottie o SVG animado en
 * vez de reconstruirlo; se acepta por prop, con un stand-in del tamaño y
 * color correctos mientras tanto.
 *
 * §4.2: el texto del kit es "Lorem ipsum" — el mensaje real debe ser
 * contextual.
 */
export default function LoadingScreen({ animation, message, className = '', ...rest }) {
  return (
    <div
      className={['loading-screen', className].filter(Boolean).join(' ')}
      role="status"
      aria-live="polite"
      {...rest}
    >
      <div className="loading-screen__animation">
        {animation ?? <span className="loading-screen__spinner" aria-hidden="true" />}
      </div>
      {message && <p>{message}</p>}
    </div>
  )
}
