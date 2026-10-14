/**
 * Navegación SPA para los componentes del kit que reciben `href` +
 * `onClick` (Breadcrumb, Footer, Link): el link conserva su `href` real
 * (clic del medio, «abrir en pestaña nueva») y el clic normal navega sin
 * recargar.
 */
import { useNavigate } from 'react-router-dom'

export default function useIrA() {
  const navigate = useNavigate()
  return (ruta) => (e) => {
    if (e && (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1)) return
    e?.preventDefault()
    navigate(ruta)
  }
}
