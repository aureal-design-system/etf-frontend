/**
 * Badge — AUREAL 3.0
 * Spec: componentes/badge-especificacion.md (Figma node 958:6507)
 *
 * Tipos y tamaños documentados (spec §1):
 *   text    → m, s
 *   number  → m (círculo rígido 24×24), s (píldora flexible)
 *   overflow ("99+") → solo m, píldora fija 30×24, contenido hardcodeado
 *   system  → m, s, xs (punto de color, sin texto)
 *
 * `system` acepta los 6 estados de `badge/background` en los 3 tamaños:
 * los defaults por tamaño del kit son ejemplos, no una restricción.
 *
 * ⚠️ Corregido: la prop sólo aceptaba `teal` y `disabled`, pero la tabla
 * de variables tipa seis fondos — los otros cuatro son los de feedback.
 * Los tokens estaban declarados y ninguna regla los consumía: el punto de
 * un Badge de error no se podía pintar de rojo.
 */
/** Los 6 valores de `badge/background`. */
export const BADGE_STATES = ['teal', 'disabled', 'success', 'error', 'warning', 'informative']
export default function Badge({
  type = 'text',
  size = 'm',
  state = 'teal',
  label,
  /** Nombre para el lector de pantalla: «3 notificaciones sin leer».
   *  Sin él, un `system` (punto sin texto) es decorativo y un `number`
   *  se lee como el número solo. */
  ariaLabel,
  className = '',
  children,
  ...rest
}) {
  if (import.meta.env.DEV) {
    if (type === 'overflow' && size !== 'm') {
      console.warn('[AUREAL/Badge] type="overflow" (99+) solo existe en size="m" (spec §1).')
    }
    if (type !== 'system' && size === 'xs') {
      console.warn('[AUREAL/Badge] size="xs" solo existe en type="system" (spec §3.4).')
    }
  }

  /* El badge NO es interactivo (checklist): no recibe foco ni click
     propio; el hover y el active son del elemento al que acompaña.
     Tampoco anima su aparición —salvo adentro de Access Panel, que lo
     hace aparecer junto con su ítem—. */

  if (type === 'system') {
    return (
      <span
        className={['badge', 'badge--system', `badge--system-${size}`, `badge--state-${state}`, className]
          .filter(Boolean)
          .join(' ')}
        {...(ariaLabel ? { role: 'img', 'aria-label': ariaLabel } : { 'aria-hidden': true })}
        {...rest}
      />
    )
  }

  const valor = children ?? label

  /* Contador: vacío (sin valor, o 0) no se muestra; de 100 en adelante
     pasa solo a la variante 99+. Antes había que elegir `overflow` a
     mano, y un contador de 150 se dibujaba «150» en un círculo de 24px. */
  if (type === 'number') {
    const n = Number(valor)
    if (valor === null || valor === undefined || valor === '' || n === 0) return null
    if (Number.isFinite(n) && n > 99) {
      // En m es la variante `overflow` de Figma (píldora fija de 30×24);
      // en s, la misma píldora flexible del número con «99+» adentro.
      return (
        <span
          className={['badge', size === 'm' ? 'badge--overflow-m' : 'badge--number-s', className]
            .filter(Boolean)
            .join(' ')}
          aria-label={ariaLabel ?? 'Más de 99'}
          {...rest}
        >
          99+
        </span>
      )
    }
  }

  const modifier = type === 'overflow' ? 'overflow-m' : `${type}-${size}`
  // Spec §4: el contenido de la variante 99+ está hardcodeado, no es una prop.
  const content = type === 'overflow' ? '99+' : valor
  if (type === 'text' && (content === null || content === undefined || content === '')) return null

  return (
    <span
      className={['badge', `badge--${modifier}`, className].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      {...rest}
    >
      {content}
    </span>
  )
}
