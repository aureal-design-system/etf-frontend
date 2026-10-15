/**
 * Raíz de la app: proveedores que necesitan estar dentro del router
 * (navegación desde toasts y diálogos).
 */
import { Outlet, ScrollRestoration } from 'react-router'
import { AuthProvider } from '../../features/auth/AuthProvider'
import { ToastProvider } from '../../shared/components/Toaster'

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
