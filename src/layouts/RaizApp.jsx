/**
 * Raíz de la app: proveedores que necesitan estar dentro del router
 * (navegación desde toasts y diálogos).
 */
import { Outlet, ScrollRestoration } from 'react-router-dom'
import { AuthProvider } from '../auth/AuthContext'
import { ToastProvider } from '../components/Toaster'

export default function RaizApp() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Outlet />
        {/* F06: «Volver a órdenes» conserva filtros (URL) y posición (scroll). */}
        <ScrollRestoration getKey={(ubicacion) => ubicacion.pathname + ubicacion.search} />
      </ToastProvider>
    </AuthProvider>
  )
}
