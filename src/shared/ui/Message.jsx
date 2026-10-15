import Link from './Link'
import { InfoIcon } from './icons'
import logoEommClaro from '../../assets/logos/logo_eomm.svg'
import logoEommOscuro from '../../assets/logos/logo_eomm_light.svg'
import LogoTema from './LogoTema'

/**
 * Message — AUREAL 3.0
 * Spec: componentes/message-especificacion.md (Figma 8295:6381)
 *
 * Franja de aviso minimalista, sin fondo ni borde ni botón de cierre.
 * Para banners informativos discretos dentro de una página —arriba de
 * una tabla, por ejemplo— no para alertas destacadas.
 *
 * §4.4: si el mensaje necesita poder cerrarse, el caso de uso
 * probablemente pide Alert, que sí lo tiene.
 *
 * §4.2: no hay variantes de severidad documentadas. El ícono usa el
 * mismo cyan que Alert informative, o sea que Message es informativo por
 * defecto. Para error o advertencia hay que confirmar con diseño si se
 * crea una variante o si corresponde usar Alert.
 *
 * docs/Message.md: verificado en vivo (nodos 8295:6380 icon, 8295:6379
 * image) — el spec previo decía "sin fondo, sin borde"; el archivo real
 * SÍ tiene un borde de 1px `message/border` (cyan-500) en las 4 caras,
 * con radio SOLO en las esquinas derechas (0 en las izquierdas) — un
 * patrón de "riel", no una caja simétrica. El texto trunca a 1 línea con
 * ellipsis, no hace wrap.
 *
 * §2.2: `Logos` (Platform=EOMM+), 143×40px, ya exportado como asset
 * (src/assets/logos/logo_eomm_light.svg) — reemplaza el placeholder con
 * el nombre de la plataforma como texto.
 */
export default function Message({
  type = 'icon',
  icon = null,
  /** Sin `logo`, el de EOMM+ en su versión para el tema. */
  logo,
  logoLabel = 'EOMM+',
  children,
  linkLabel,
  onLink,
  className = '',
  ...rest
}) {
  return (
    <div
      className={['message', `message--${type}`, className].filter(Boolean).join(' ')}
      role="status"
      {...rest}
    >
      {type === 'image' && logo ? (
        <img className="message__logo" src={logo} alt={logoLabel} />
      ) : type === 'image' ? (
        <LogoTema className="message__logo" claro={logoEommClaro} oscuro={logoEommOscuro} alt={logoLabel} />
      ) : (
        <span className="message__icon" aria-hidden="true">
          {icon ?? <InfoIcon />}
        </span>
      )}

      <span className="message__text">
        <span className="message__text-content">{children}</span>
        {linkLabel && (
          <Link type="accent" size="medium" as="button" onClick={onLink}>
            {linkLabel}
          </Link>
        )}
      </span>
    </div>
  )
}
