/**
 * Rutas y guards — doc 02 §4.
 *
 *   Sin sesión en ruta protegida → /login?redirect=<ruta>
 *   Sin permiso (o ETF / orden fuera de alcance) → /acceso-denegado
 *   Ruta inexistente → 404 con «Ir al panel»
 */
import { Navigate, createBrowserRouter } from 'react-router-dom'
import RequireAuth from './auth/RequireAuth'
import RequirePermission from './auth/RequirePermission'
import AppShell from './layouts/AppShell'
import RaizApp from './layouts/RaizApp'
import ErrorRuta from './layouts/ErrorRuta'
import LoginPage from './pages/auth/LoginPage'
import SeleccionarRolPage from './pages/auth/SeleccionarRolPage'
import AccesoDenegadoPage from './pages/auth/AccesoDenegadoPage'
import NotFoundPage from './pages/auth/NotFoundPage'
import PanelPage from './pages/panel/PanelPage'
import PcfPage from './pages/pcf/PcfPage'
import PcfHistorialPage from './pages/pcf/PcfHistorialPage'
import PcfCargarPage from './pages/pcf/PcfCargarPage'
import GestionApsPage from './pages/aps/GestionApsPage'
import AutorizacionesPage from './pages/aps/AutorizacionesPage'
import OrdenesPage from './pages/ordenes/OrdenesPage'
import OrdenDetallePage from './pages/ordenes/OrdenDetallePage'
import OrdenFormPage from './pages/ordenes/OrdenFormPage'
import LiquidacionPage from './pages/liquidacion/LiquidacionPage'
import CronogramaPage from './pages/cronograma/CronogramaPage'
import NotificacionesPage from './pages/notificaciones/NotificacionesPage'

export const router = createBrowserRouter([
  {
    element: <RaizApp />,
    errorElement: <ErrorRuta />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/seleccionar-rol', element: <SeleccionarRolPage /> },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppShell />,
            children: [
              {
                // Un error de una pantalla se muestra dentro del shell: el
                // menú y la barra siguen funcionando (doc 03 §8).
                errorElement: <ErrorRuta enShell />,
                children: [
              { path: '/', element: <Navigate to="/panel" replace /> },
              { path: '/panel', element: <PanelPage /> },
              {
                element: <RequirePermission accion="pcf.ver" />,
                children: [{ path: '/pcf', element: <PcfPage /> }],
              },
              { path: '/pcf/cargar', element: <RequirePermission accion="pcf.cargar"><PcfCargarPage /></RequirePermission> },
              { path: '/pcf/:etfId', element: <RequirePermission accion="pcf.ver" conEtf><PcfPage /></RequirePermission> },
              { path: '/pcf/:etfId/version/:pcfId', element: <RequirePermission accion="pcf.ver" conEtf><PcfPage /></RequirePermission> },
              { path: '/pcf/:etfId/historial', element: <RequirePermission accion="pcf.historial" conEtf><PcfHistorialPage /></RequirePermission> },
              { path: '/ordenes', element: <RequirePermission accion="ordenes.ver"><OrdenesPage /></RequirePermission> },
              { path: '/ordenes/nueva/:tipo', element: <RequirePermission accion="ordenes.cargar"><OrdenFormPage /></RequirePermission> },
              { path: '/ordenes/:id', element: <RequirePermission accion="ordenes.ver"><OrdenDetallePage /></RequirePermission> },
              { path: '/ordenes/:id/editar', element: <RequirePermission accion="ordenes.cargar"><OrdenFormPage edicion /></RequirePermission> },
              { path: '/liquidacion', element: <RequirePermission accion="liquidacion.ver"><LiquidacionPage /></RequirePermission> },
              { path: '/gestion-aps', element: <RequirePermission accion="aps.gestionar"><GestionApsPage /></RequirePermission> },
              { path: '/autorizaciones', element: <RequirePermission accion="aps.aprobar"><AutorizacionesPage /></RequirePermission> },
              { path: '/cronograma', element: <CronogramaPage /> },
              { path: '/notificaciones', element: <NotificacionesPage /> },
              { path: '/acceso-denegado', element: <AccesoDenegadoPage /> },
              { path: '*', element: <NotFoundPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
])
