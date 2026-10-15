/**
 * Skeleton — AUREAL 3.0
 * Spec: Figma 10647:504 · docs/Skeleton.md
 *
 * El bloque que ocupa el lugar de un dato mientras llega. Su trabajo real
 * no es "mostrar que algo carga" —para eso está el Spinner— sino
 * **reservar el espacio exacto** que va a ocupar el contenido, para que la
 * pantalla no salte cuando responde el endpoint.
 *
 * De ahí la regla de uso: un Skeleton se dibuja con la forma de lo que
 * reemplaza, no como un rectángulo genérico. Por eso los componentes que
 * traen datos exponen una prop `loading` que arma su propio esqueleto con
 * su geometría real, en vez de dejar que cada pantalla improvise uno.
 *
 * Accesibilidad: el contenedor que carga lleva `aria-busy`, y el esqueleto
 * en sí es `aria-hidden` — no hay nada que leer en un bloque gris. Quien
 * usa lector de pantalla escucha el cambio cuando llega el contenido.
 */
export default function Skeleton({
  /** `text` toma el alto de la línea; `block` es una caja; `circle` un avatar. */
  variant = 'text',
  width,
  height,
  /** Con `lines > 1` devuelve ese número de líneas apiladas. */
  lines = 1,
  className = '',
  style,
  ...rest
}) {
  const clase = ['skeleton', `skeleton--${variant}`, className].filter(Boolean).join(' ')
  const estilo = { width, height, ...style }

  if (lines > 1) {
    return (
      <span className="skeleton-lines" aria-hidden="true" {...rest}>
        {Array.from({ length: lines }, (_, i) => (
          <span className={clase} key={i} style={i === 0 ? estilo : undefined} />
        ))}
      </span>
    )
  }

  return <span className={clase} style={estilo} aria-hidden="true" {...rest} />
}
