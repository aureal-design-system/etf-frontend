/**
 * AuthLayout — pantallas sin sesión (login, selección de rol).
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», login (nodo 2050:6149).
 *
 * COMPOSICIÓN (copiada del diseño)
 *   ┌──────────────────────────────┬──────────────────┐
 *   │                              ┃      ETF         │
 *   │   imagen (≈ 64 % del ancho)  ┃   lema centrado  │
 *   │                              ┃   [contenido]    │
 *   │                              ┃                  │
 *   │                              ┃      BYMA        │
 *   └──────────────────────────────┴──────────────────┘
 *   La imagen ocupa todo el alto; el panel de acceso es blanco, con el
 *   borde izquierdo azul, y su contenido va centrado en una columna.
 *
 * Sin Header, Sidebar ni Footer: así está en el diseño y todavía no hay
 * secciones a las que navegar.
 *
 * SUPUESTOS
 *   - El panel de acceso va siempre en claro (`data-theme="light"` en el
 *     bloque): el diseño lo pide blanco y el logo de BYMA del pie sólo
 *     existe a color. La imagen no depende del tema: su espacio va
 *     siempre en oscuro (`data-theme="dark"` en el <figure>), así sus
 *     colores salen de los tokens de pantalla y no de primitivos fijos.
 *   - El lema adapta el de BYMA Fondos UP al producto.
 *
 * PENDIENTES ⚠️
 *   - La imagen todavía no existe: queda el espacio, con un placeholder.
 *     Al tenerla, reemplazar `.etf-acceso__imagen-vacia` por un `<img>`
 *     (`object-fit: cover`) y su epígrafe en `figcaption`.
 *   - El logo de ETF tampoco existe: va «ETF» en texto.
 */
import logoByma from '../assets/logos/logo-byma-full.svg'
import Icon from '../shared/components/Icon'

export default function AuthLayout({ children }) {
  return (
    <div className="etf-acceso">
      {/* Espacio reservado para la imagen del diseño (decorativa). */}
      <figure className="etf-acceso__imagen" data-theme="dark" aria-hidden="true">
        <div className="etf-acceso__imagen-vacia">
          <Icon name="image" size={48} />
          <span>Espacio para la imagen</span>
        </div>
      </figure>

      <div className="etf-acceso__panel" data-theme="light">
        <header className="etf-acceso__encabezado">
          <span className="etf-acceso__marca">ETF</span>
          <p className="etf-acceso__lema">Creación y destrucción de unidades de ETF, en un solo lugar</p>
        </header>

        <main className="etf-acceso__contenido" id="contenido">
          {children}
        </main>

        <footer className="etf-acceso__pie">
          <img className="etf-acceso__byma" src={logoByma} alt="BYMA, Bolsas y Mercados Argentinos" />
        </footer>
      </div>
    </div>
  )
}
