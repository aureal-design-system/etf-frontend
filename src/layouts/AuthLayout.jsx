/**
 * AuthLayout — pantallas sin sesión (login, selección de rol).
 *
 * Header del kit sólo con la marca: sin Sidebar ni Footer porque todavía
 * no hay secciones a las que navegar ⚠️ SUPUESTO [no viene del pedido].
 * El Profile Chip y la campana no van: no hay usuario. El tema sigue al
 * guardado (el switch está en el menú de perfil, después de ingresar).
 */
import { Header } from '../components/ui'

export default function AuthLayout({ children }) {
  return (
    <div className="screen-shell etf etf--auth">
      <Header logo={<span className="etf__marca">ETF Mercado Primario</span>} showHelp={false} showAvatar={false} />
      <main className="layout-content etf-auth" id="contenido">
        {children}
      </main>
    </div>
  )
}
