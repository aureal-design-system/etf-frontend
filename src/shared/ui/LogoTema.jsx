/**
 * LogoTema — un logo de plataforma que cambia con el modo.
 *
 * Los logos del kit vienen en dos versiones (`src/assets/logos/`):
 *
 *   logo_point.svg ........... a color, para fondo CLARO
 *   logo_point_light.svg ..... en blanco, para fondo OSCURO
 *
 * (el sufijo `_light` nombra el color del logo, no el del fondo).
 *
 * Header, Footer y Message usaban siempre la blanca, y en modo claro el
 * logo desaparecía sobre el fondo blanco.
 *
 * Se renderizan las dos y el CSS muestra una sola según el tema más
 * cercano (`--logo-sobre-claro` / `--logo-sobre-oscuro`, declarados por
 * modo en style.css). Por CSS y no con JS a propósito: así sigue al
 * `data-theme` del bloque donde está —un ejemplo en claro dentro de una
 * página oscura muestra el logo de color— y no sólo al tema global.
 */
export default function LogoTema({ claro, oscuro, alt, className = '', ...rest }) {
  if (!claro || !oscuro) {
    const src = claro || oscuro
    return src ? <img className={className} src={src} alt={alt} {...rest} /> : null
  }
  return (
    <>
      <img className={['logo-tema logo-tema--claro', className].filter(Boolean).join(' ')} src={claro} alt={alt} {...rest} />
      <img
        className={['logo-tema logo-tema--oscuro', className].filter(Boolean).join(' ')}
        src={oscuro}
        alt={alt}
        {...rest}
      />
    </>
  )
}
