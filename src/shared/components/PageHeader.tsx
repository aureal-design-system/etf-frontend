/**
 * PageHeader — breadcrumb, título, subtítulo, estados y acciones (doc 02 §5 y §6).
 *
 * NO es un componente del kit. Requerimiento: «Breadcrumb en todas las
 * pantallas internas» y «un único <h1> por pantalla» (doc 02).
 * Pariente más cercano: `Panel` (título + subtítulo + acciones). No se
 * usó porque el encabezado de página va sobre el fondo de la pantalla,
 * no sobre una superficie: el único tono elevado es el de las secciones
 * (mismo criterio que Normativas). Reutiliza `Breadcrumb` del kit.
 * Sólo tokens.
 */
import { useEffect } from 'react'
import { Breadcrumb } from '../ui'
import useIrA from '../hooks/useIrA'

import type { ReactNode } from 'react'

export interface Miga {
  label: string
  ruta?: string
}

interface Props {
  migas?: Miga[]
  titulo: ReactNode
  subtitulo?: ReactNode
  estados?: ReactNode
  acciones?: ReactNode
  /** Título de la pestaña, si el `titulo` no es texto. */
  tituloDocumento?: string
  /** Aviso entre las migas y el título (p. ej. un `Message` del kit). */
  aviso?: ReactNode
}

export default function PageHeader({ migas = [], titulo, subtitulo, estados = null, acciones = null, tituloDocumento, aviso = null }: Props) {
  const irA = useIrA()

  // WCAG 2.4.2: el título del documento se actualiza por ruta (doc 02 §9).
  useEffect(() => {
    document.title = `${tituloDocumento ?? titulo} · ETF Mercado Primario`
  }, [titulo, tituloDocumento])

  const items = migas.map((m) => (m.ruta ? { label: m.label, href: m.ruta, onClick: irA(m.ruta) } : { label: m.label }))

  return (
    <header className="etf-page-header layout-span-12">
      {items.length > 1 && <Breadcrumb items={items} />}
      {aviso}
      <div className="etf-page-header__fila">
        <div className="etf-page-header__textos">
          <h1 className="etf-page-header__titulo" tabIndex={-1}>
            {titulo}
          </h1>
          {subtitulo && <p className="etf-page-header__subtitulo">{subtitulo}</p>}
          {estados && <div className="etf-page-header__estados">{estados}</div>}
        </div>
        {acciones && <div className="etf-page-header__acciones">{acciones}</div>}
      </div>
    </header>
  )
}
