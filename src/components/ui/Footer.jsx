import Divider from './Divider'
import Link from './Link'
import { BankIcon } from './icons'
import logoPointClaro from '../../assets/logos/logo_point.svg'
import logoPointOscuro from '../../assets/logos/logo_point_light.svg'
import LogoTema from './LogoTema'

/**
 * Footer — AUREAL 3.0
 * Spec: componentes/footer-especificacion.md (Figma 14182:5955)
 *
 * Pie de página con grupos de links y bloque de copyright. Reutiliza
 * Logos, Link y Divider (§6.1).
 *
 * §4 y §6.2: el archivo fuente tiene dos Dividers apilados entre la
 * sección de links y la de copyright — dibujan una sola línea porque
 * ambos son height: 0, pero es redundante. Acá va uno solo.
 *
 * §4 y §6.3: el gap fijo de 1020px entre los dos textos de copyright se
 * rompe con texto más largo o pantalla angosta. Se usa space-between.
 *
 * §6.5: no hay versión mobile documentada. Los grupos hacen wrap para no
 * romperse, pero una versión mobile real hay que diseñarla.
 *
 * Verificado en vivo (nodo 5514:1738, _linkAccentFooter/_linkBaseFooter):
 * los 12 links del ejemplo real llevan un ícono líder (glifo de banco,
 * `account_balance`) antes del texto — ausente hasta esta pasada. Se usa
 * `BankIcon`, el más cercano del set de este proyecto.
 *
 * Estructura corregida: `Footer Links` no es una fila con wrap sino una
 * **grilla de 4 columnas de 455px** (posiciones fijas en x = 0, 455, 910,
 * 1365 dentro de los 1820px). La primera columna es el logo y las otras
 * tres son grupos de links — ver footer.css.
 *
 * Slot `logo`: el pie tenía la marca de BYMA POINT hardcodeada, sin
 * prop, así que cualquier plataforma que reutilizara el componente
 * mostraba en el pie una marca que no era la suya. Mismo criterio que el
 * `logo` del Header — el spec §6.1 dice que el bloque es una instancia
 * de `Logos`, un component set con una variante por plataforma, o sea
 * que el logo ES una variante y no un valor fijo. El default sigue
 * siendo POINT para no cambiar nada de lo que ya existe.
 *
 * Posicionamiento: el footer lleva `margin-block-start: auto` para
 * apoyarse abajo cuando el contenido de la pantalla no llena la ventana.
 * Para armar una pantalla completa hay una clase `.screen-shell`
 * (header + contenido + footer) que lo resuelve con grid, sin romper el
 * scroll interno de los componentes del medio.
 */
/**
 * Un link del pie puede ser un string (sólo el texto, como hasta ahora) o
 * un objeto `{ label, href, onClick, disabled }`.
 *
 * Antes sólo aceptaba strings y todos iban a `href="#"`: una plataforma
 * que quería navegar tenía que interceptar el click en el `<footer>` y
 * adivinar el destino leyendo el texto del link del DOM. Y un link sin
 * destino mandaba a la raíz. Ahora el destino viaja con el link, y uno
 * sin destino se declara `disabled` en vez de apuntar a ningún lado.
 *
 * Los strings siguen funcionando igual, para no romper a quien ya lo usa.
 *
 * Agregados (opcionales, retrocompatibles), pedidos por el frame "Home
 * BYMA POINT" (Figma `vY1RPJ43TeveHI887V9Zl7`, nodo 6094:18201):
 *   - `link.icon` — ícono líder propio del link (calendario, reloj…). Sin
 *     él se mantiene el `BankIcon` de siempre.
 *   - `group.rows` — máximo de links por columna. Con más links que
 *     `rows`, el grupo sigue en una segunda columna (el grupo "Contacto
 *     para ALYCs" del frame reparte 5 links en 4 + 1).
 */
function normalizarLink(link) {
  return typeof link === 'string' ? { label: link, href: '#' } : link
}

export default function Footer({
  groups = [],
  copyright,
  rights,
  logo = null,
  className = '',
  ...rest
}) {
  return (
    <footer className={['footer', className].filter(Boolean).join(' ')} {...rest}>
      <div className="footer__links">
        {/* `Logo and Links` es la primera de las 4 columnas de 455px, con
            el logo centrado verticalmente (y=68 sobre un alto de 186). */}
        <div className="footer__logo-cell">
          {logo ?? (
            <LogoTema className="footer__logo" claro={logoPointClaro} oscuro={logoPointOscuro} alt="BYMA POINT" />
          )}
        </div>

        {groups.map((group) => (
          <div
            className={[
              'footer__group',
              // §3.3: el highlight del tercer grupo puede ser intencional
              // o un descuido del archivo fuente. Se expone como prop en
              // vez de aplicarlo siempre.
              group.highlight && 'footer__group--highlight',
            ]
              .filter(Boolean)
              .join(' ')}
            key={group.title}
          >
            <span className="footer__group-title">{group.title}</span>
            <div
              className={['footer__group-links', group.rows && 'footer__group-links--columnas']
                .filter(Boolean)
                .join(' ')}
              style={group.rows ? { '--footer-group-rows': group.rows } : undefined}
            >
              {group.links.map(normalizarLink).map((link) => (
                <Link
                  key={link.label}
                  type={group.type ?? 'accent'}
                  size="small"
                  href={link.disabled ? undefined : link.href}
                  disabled={link.disabled}
                  onClick={link.onClick}
                  leadingIcon={link.icon ?? <BankIcon width={16} height={16} />}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Divider />

      <div className="footer__copyright">
        <span>{copyright}</span>
        <span>{rights}</span>
      </div>
    </footer>
  )
}
