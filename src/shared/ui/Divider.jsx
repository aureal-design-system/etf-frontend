/**
 * Divider — AUREAL 3.0
 * Spec: componentes/divider-especificacion.md (Figma 1134:7329)
 *
 * Separador de rol puramente estructural. Este spec es la fuente de
 * verdad definitiva de sus 3 variantes de color: antes se usaba como
 * componente hijo sin detalle de color en Accordion, Calendar, Profile
 * Chip y Access Panel.
 *
 * §5.2: las 6 combinaciones (3 tipos × 2 posiciones) van en un solo
 * componente con props, no en 6 componentes separados.
 *
 * §5.3: las referencias previas usan `primary` implícitamente, salvo
 * Access Panel que especifica `secondary`.
 *
 * Va como <hr> con role="presentation" cuando es decorativo dentro de
 * otro componente: separa visualmente sin anunciarse como separador
 * semántico donde no aporta.
 */
export default function Divider({
  type = 'primary',
  position = 'horizontal',
  className = '',
  ...rest
}) {
  return (
    <hr
      className={['divider', `divider--${type}`, `divider--${position}`, className]
        .filter(Boolean)
        .join(' ')}
      {...(position === 'vertical' ? { 'aria-orientation': 'vertical' } : null)}
      {...rest}
    />
  )
}
