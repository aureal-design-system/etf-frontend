/**
 * Raíz de la app: proveedores que necesitan estar dentro del router
 * (navegación desde toasts y diálogos).
 */
import type { ReactNode } from 'react'
import { Outlet, ScrollRestoration } from 'react-router'
import { AuthProvider, useAuth } from '../../features/auth/AuthProvider'
import { ToastProvider } from '../../shared/components/Toaster'

/** Los toasts son de la sesión: al cerrarla o cambiar de usuario se descartan. */
function ToastsDeLaSesion({ children }: { children: ReactNode }) {
  const { sesion } = useAuth()
  return <ToastProvider ambito={sesion?.user.id ?? null}>{children}</ToastProvider>
}

export default function RaizApp() {
  return (
    <AuthProvider>
      <ToastsDeLaSesion>
        <Outlet />
        {/* F06: «Volver a órdenes» conserva filtros (URL) y posición (scroll). */}
        <ScrollRestoration getKey={(ubicacion) => ubicacion.pathname + ubicacion.search} />
      </ToastsDeLaSesion>
    </AuthProvider>
  )
}
