import Link from './Link'

/**
 * Toggletip — AUREAL 3.0
 * Spec: componentes/toggletip-especificacion.md · docs/Toggletip.md
 * Figma: `Toggletip`, nodo 9572:698 (8 symbols de 200×120)
 *
 * Burbuja informativa con título, cuerpo y un link de acción. A
 * diferencia de `Tooltip` —que es una etiqueta de una línea que aparece
 * al pasar el mouse— el Toggletip se abre con un click y puede contener
 * varias líneas más una acción.
 *
 * Comparte los tokens de color con Tooltip (`tooltip/background` y
 * `tooltip/typography`), pero es un component set distinto.
 *
 * `Dirección` sigue la misma convención que Tooltip: describe DÓNDE SE
 * ANCLA LA FLECHA, no dónde va la burbuja.
 *
 * `Title` y `Link` son props booleanas de Figma (default `true` las
 * dos), no variantes con estilo propio. Acá son `title` y `linkLabel`:
 * si no se pasan, esa parte no se renderiza.
 *
 * El Link embebido usa exactamente `type="accent"`, `size="extra small"`,
 * `underline={false}`, sin íconos — confirmado en vivo sobre la
 * instancia real (ver docs/Toggletip.md §1). En este proyecto ese tamaño
 * se llama `xs` (ver link.css), así que se pasa `size="xs"`.
 */
export default function Toggletip({
  title,
  children,
  linkLabel,
  onLinkClick,
  direction = 'TopStart',
  className = '',
  ...rest
}) {
  return (
    <div
      role="status"
      className={['toggletip', `toggletip--${direction}`, className].filter(Boolean).join(' ')}
      {...rest}
    >
      <div className="toggletip__content">
        {title && <span className="toggletip__title">{title}</span>}
        {children && <span className="toggletip__body">{children}</span>}
      </div>

      {linkLabel && (
        <div className="toggletip__link">
          <Link type="accent" size="xs" as="button" onClick={onLinkClick}>
            {linkLabel}
          </Link>
        </div>
      )}

      <span className="toggletip__arrow" aria-hidden="true" />
    </div>
  )
}
