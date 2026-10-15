import Divider from './Divider'
import { LogoutIcon, ModeIcon } from './icons'
import { useTema } from './tema'

/**
 * ProfileMenu (DropdownProfileContent) — AUREAL 3.0
 * Spec: componentes/dropdown-profile-content-especificacion.md (16606:9817)
 *
 * El panel que abre Profile Chip. Este spec reemplaza y completa la
 * mención parcial de chip-sistema-especificacion.md §3.2.
 *
 * Tres secciones separadas por Divider: datos del usuario, preferencias
 * de plataforma (el toggle de tema con Switch) y acciones de cuenta.
 *
 * §5: las filas miden 40px, un tercer tamaño que el spec general del
 * Listbox no cubre (ahí son 36px o 48px). El spec pide actualizar ese
 * documento si la variante se usa en más de un lugar.
 *
 * §7.2: el Switch solo tiene documentados sus tokens y medidas básicas.
 *
 * Verificado en vivo (`Property 1=Default`, nodo 5461:13694 — único
 * símbolo del frame): 3 correcciones.
 * 1. `OpsPlatform` (la fila del toggle de tema) y el Divider que la
 *    acompaña están `hidden` en el propio archivo fuente — el default
 *    real de Figma NO muestra el selector de modo oscuro/claro, solo
 *    OpsUser + Divider + OpsSystem (mismo patrón que `showButtons` en
 *    Access Panel). Se agrega `showThemeToggle` (default `false`).
 * 2. Sin padding ni gap propios en el contenedor raíz: OpsUser (63px) +
 *    el frame del Divider (8px) + OpsSystem (80px) suman exacto 151px,
 *    los 256×151px del símbolo sin huecos extra — antes el contenedor
 *    tenía padding+gap de 8px agregando 16px de más por eje.
 * 3. Las 2 filas de `OpsSystem` (mode/logout) están pegadas, gap real 0,
 *    no 4px.
 *
 * ── EL CAMBIO DE TEMA ───────────────────────────────────────────────
 *
 * El switch «Modo oscuro» cambia el tema de TODA la plataforma: escribe
 * en el tema global (`tema.js`), que pone `data-theme` en `<html>`, y de
 * ahí lo toman todos los componentes. Es el mismo estado que el
 * ThemeToggle «Oscuro | Claro»: prender uno mueve al otro.
 *
 * Sin props alcanza: `<ProfileMenu name email />` ya maneja el tema.
 * `darkMode` + `onToggleTheme` siguen existiendo para la pantalla que
 * quiera controlarlo ella (por ejemplo, para guardarlo en el perfil del
 * usuario en el backend).
 *
 * Tres cosas que estaban mal y se corrigieron:
 *
 *   · La etiqueta nombraba la ACCIÓN y no el estado: en oscuro decía
 *     «Modo claro» con el switch apagado, que se lee como «el modo claro
 *     está apagado» — o sea, al revés. Ahora dice siempre «Modo oscuro»
 *     y el switch está prendido cuando el oscuro está activo, que es lo
 *     que anuncia `menuitemcheckbox` + `aria-checked`.
 *   · El switch nunca se veía prendido: el CSS esperaba `aria-checked`
 *     en el span del switch, y lo tiene el botón de la fila.
 *   · La fila venía oculta por default (así está en el símbolo de
 *     Figma). Como el menú es ahora el control del tema de las
 *     plataformas, `showThemeToggle` pasa a `true` por default.
 */
export default function ProfileMenu({
  name,
  email,
  /** Controlado: si se pasa, manda sobre el tema global. */
  darkMode,
  onToggleTheme,
  onLogout,
  showThemeToggle = true,
  floating = true,
  className = '',
  ...rest
}) {
  const global = useTema()
  const oscuro = darkMode ?? global.oscuro
  const alternar = onToggleTheme ?? global.alternarTema

  return (
    <div
      className={['profile-menu', !floating && 'profile-menu--static', className]
        .filter(Boolean)
        .join(' ')}
      role="menu"
      {...rest}
    >
      <div className="profile-menu__user">
        <span className="profile-menu__name">{name}</span>
        <span className="profile-menu__email">{email}</span>
      </div>

      {showThemeToggle && (
        <>
          <div className="profile-menu__divider-wrap">
            <Divider />
          </div>

          <div className="profile-menu__section">
            <button
              type="button"
              role="menuitemcheckbox"
              aria-checked={oscuro}
              className="profile-menu__option profile-menu__option--tema"
              onClick={() => alternar()}
            >
              <span className="profile-menu__option-left">
                <span className="profile-menu__option-icon" aria-hidden="true">
                  <ModeIcon />
                </span>
                Modo oscuro
              </span>
              <span className="profile-menu__switch" aria-hidden="true">
                <span className="profile-menu__switch-handle" />
              </span>
            </button>
          </div>
        </>
      )}

      <div className="profile-menu__divider-wrap">
        <Divider />
      </div>

      <div className="profile-menu__section profile-menu__section--system">
        <button type="button" role="menuitem" className="profile-menu__option" onClick={onLogout}>
          <span className="profile-menu__option-left">
            <span className="profile-menu__option-icon" aria-hidden="true">
              <LogoutIcon />
            </span>
            Cerrar sesión
          </span>
        </button>
      </div>
    </div>
  )
}
