/**
 * Spinner — AUREAL 3.0
 * Spec: componentes/spinner-especificacion.md · docs/Spinner.md
 * Figma: `Spinner`, nodo 10267:2095 (5 variantes de `size`)
 *
 * Indicador de carga: un anillo que gira sobre su propio eje. No tiene
 * sub-componentes ni slots — es una sola figura.
 *
 * Los 5 tamaños son fijos, sin prop de tamaño libre: XS 24, S 40, M 56,
 * L 72, XL 90px. Verificado en vivo y confirmado por píxel sobre el
 * render (el XL mide 90px exactos, con un anillo de ~7px).
 *
 * La animación NO es una convención inventada: `get_motion_context`
 * sobre el symbol `Size=XL` (10267:2094) devuelve `timelineDurationMs:
 * 1200` y origen de transformación en el centro. De ahí sale el
 * `1.2s linear infinite` del CSS — ver docs/Spinner.md §4.
 *
 * Decisión de implementación (Figma no la modela, ver §6): el anillo es
 * puramente visual, así que necesita anunciarse a lectores de pantalla.
 * Se usa `role="status"` con un texto accesible que por defecto dice
 * "Cargando" y se puede personalizar con `label`. Con `label={null}` el
 * Spinner queda decorativo (`aria-hidden`), para cuando ya hay otro
 * texto de carga cerca y anunciarlo dos veces sería ruido.
 */
export default function Spinner({ size = 'M', label = 'Cargando', className = '', ...rest }) {
  const decorativo = label === null

  return (
    <span
      className={['spinner', `spinner--${size}`, className].filter(Boolean).join(' ')}
      role={decorativo ? undefined : 'status'}
      aria-hidden={decorativo || undefined}
      {...rest}
    >
      <span className="spinner__shape" aria-hidden="true" />
      {!decorativo && <span className="visually-hidden">{label}</span>}
    </span>
  )
}
