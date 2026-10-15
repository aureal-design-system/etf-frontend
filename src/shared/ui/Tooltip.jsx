import { forwardRef } from 'react'

/**
 * Tooltip — AUREAL 3.0
 * Spec: componentes/tooltip-especificacion.md · docs/Tooltip.md
 * Figma: `Tooltip`, component set 898:1108 — 8 symbols de 102×26,
 *        una sola dimensión de variación (`Direction`).
 *
 * Etiqueta flotante de una línea. Sin variantes de tamaño: alto fijo de
 * 26px (4 + 18 de línea + 4) y ancho hug.
 *
 * ⚠️ `direction` describe **dónde se ancla la FLECHA**, no dónde va la
 * burbuja respecto del disparador: `TopStart` = flecha en el borde
 * superior, alineada al inicio — o sea que la burbuja aparece DEBAJO del
 * elemento. Es contraintuitivo y no se puede inferir del nombre; está
 * verificado símbolo por símbolo en docs/Tooltip.md §3.
 *
 * ── LA FLECHA ──────────────────────────────────────────────────────
 *
 * Es el vector exportado del propio archivo (`Arrow`, dentro de cada
 * symbol), guardado en `src/assets/tooltip/tooltip-arrow.svg` y con su
 * `path` inlineado acá. NO es un triángulo dibujado con bordes CSS,
 * que es lo que había antes: el vector real tiene la **punta
 * redondeada** —la curva `C5.6 7.46 6.4 7.46 6.8 6.93` del path— y con
 * bordes CSS esa curva no se puede reproducir. Es la diferencia visible
 * entre el componente y el diseño.
 *
 * Va inlineado y con `fill="currentColor"` en vez de como `<img>` para
 * que tome el token del fondo de la burbuja: el asset exportado trae el
 * color horneado (`#152D5C`) y no seguiría un cambio de tema. La
 * geometría es la del asset, sin redibujar.
 *
 * Sus proporciones son las de Figma: caja de 12×8 (o 8×12 en los
 * costados) con el trazo ocupando 7,333px — el `inset: 0 0 8.33% 0` del
 * archivo fuente. La base queda a ras del borde de la burbuja y la
 * punta sobresale 7,333px.
 *
 * ── EL GLOW ────────────────────────────────────────────────────────
 *
 * `Glow/Level 2` con los tres blur A LA MITAD (1/2/6 en vez de 2/4/12):
 * así lo genera Figma para este nodo, con `calc(blur / 2)`. Va como
 * `filter` y no `box-shadow` para que el halo siga el contorno de la
 * flecha, que sobresale de la caja de la burbuja — con `box-shadow` el
 * halo dibujaría el rectángulo y la flecha quedaría sin él.
 *
 * ── ACCESIBILIDAD ──────────────────────────────────────────────────
 *
 * Se renderiza con `role="tooltip"`. Quien lo use tiene que enlazarlo
 * con `aria-describedby` desde el disparador — para eso está
 * `TooltipTrigger`, que además lo posiciona y lo muestra en hover y en
 * foco. Figma no modela accesibilidad ni estados.
 */
const DIRECTIONS = [
  'TopStart',
  'TopCenter',
  'TopEnd',
  'End',
  'BottomEnd',
  'BottomCenter',
  'BottomStart',
  'Start',
]

/**
 * El vector `Arrow` exportado de Figma, tal cual.
 *
 * `viewBox` de 12×7,33333 y el `path` sin tocar: la curva del vértice
 * es lo que redondea la punta. `preserveAspectRatio="none"` está en el
 * asset original, pero acá el alto se fija en el CSS respetando la
 * proporción, así que no hace falta deformarlo.
 */
function TooltipArrow() {
  return (
    <svg
      className="tooltip__arrow-svg"
      viewBox="0 0 12 7.33333"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M5.2 6.93333C5.6 7.46667 6.4 7.46667 6.8 6.93333L12 0H0L5.2 6.93333Z"
        fill="currentColor"
      />
    </svg>
  )
}

/* `forwardRef` para que `TooltipTrigger` pueda medir la burbuja ya
   renderizada: su ancho depende del texto, así que la posición final no
   se puede calcular antes de pintarla. */
const Tooltip = forwardRef(function Tooltip(
  { children, direction = 'TopStart', id, className = '', ...rest },
  ref,
) {
  return (
    <span
      ref={ref}
      role="tooltip"
      id={id}
      className={['tooltip', `tooltip--${direction}`, className].filter(Boolean).join(' ')}
      {...rest}
    >
      <span className="tooltip__label">{children}</span>
      {/* La caja posiciona y la rota; el SVG de adentro es siempre el
          mismo. Misma construcción que el symbol de Figma, que también
          envuelve el vector en un contenedor de 12×8 u 8×12. */}
      <span className="tooltip__arrow" aria-hidden="true">
        <TooltipArrow />
      </span>
    </span>
  )
})

export default Tooltip
export { DIRECTIONS as TOOLTIP_DIRECTIONS }
