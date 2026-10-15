/**
 * Ilustracion — AUREAL 3.0
 *
 * Inserta en línea una de las ilustraciones del sistema y la deja seguir
 * al tema.
 *
 * Los SVG de `src/assets/error state/` y `src/assets/empty state/` están
 * dibujados con cuatro colores horneados, que son exactamente el grupo
 * `image` de la tabla de variables: #061533 (background), #afb2b8
 * (primary), #7b808c (secondary) y #00b6b8 (accent). Acá se cambian esos
 * cuatro hex por las variables correspondientes, así la misma ilustración
 * sirve en los dos modos.
 *
 * Por qué inline y no `<img src="…svg">`: un `<img>` carga el SVG como
 * documento aparte, con su propio árbol de estilos, y ahí los custom
 * properties de la página no llegan. La única forma de que un SVG externo
 * reaccione al tema sería mantener dos copias de cada archivo —doce en
 * total— y elegirlas por JS; insertarlo en línea evita esa duplicación.
 *
 * El `dangerouslySetInnerHTML` es sobre assets propios del bundle, no
 * sobre entrada de usuario.
 */

/** hex horneado en los SVG → token del grupo `image`. */
const PALETA = {
  '#061533': 'var(--image-background)',
  '#AFB2B8': 'var(--image-primary)',
  '#7B808C': 'var(--image-secondary)',
  '#00B6B8': 'var(--image-accent)',
}

const cache = new Map()

/** Cambia los cuatro colores por sus variables. Memoizado: cada SVG se
 *  procesa una sola vez aunque se monte muchas veces. */
export function tematizar(svg) {
  if (cache.has(svg)) return cache.get(svg)
  const salida = svg.replace(
    /#[0-9A-Fa-f]{6}/g,
    (hex) => PALETA[hex.toUpperCase()] ?? hex,
  )
  cache.set(svg, salida)
  return salida
}

export default function Ilustracion({ svg, className = '', ...rest }) {
  if (!svg) return null
  return (
    <span
      className={['ilustracion', className].filter(Boolean).join(' ')}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: tematizar(svg) }}
      {...rest}
    />
  )
}
