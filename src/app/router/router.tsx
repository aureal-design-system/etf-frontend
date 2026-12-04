/**
 * Rutas y guards — doc 02 §4.
 *
 *   Sin sesión en ruta protegida → /login?redirect=<ruta>
 *   Sin permiso (o ETF / orden fuera de alcance) → /acceso-denegado
 *   Ruta inexistente → 404 con «Ir al panel»
 */
import { Navigate, createBrowserRouter } from 'react-router'
import RequireAuth from './RequireAuth'
import RequirePermission from './RequirePermission'
import Layout from '../../layouts/Layout'
import RaizApp from './RaizApp'
import ErrorRuta from './ErrorRuta'
import LoginPage from '../../features/auth/pages/LoginPage'
import SeleccionarRolPage from '../../features/auth/pages/SeleccionarRolPage'
import AccesoDenegadoPage from '../../features/auth/pages/AccesoDenegadoPage'
import NotFoundPage from './NotFoundPage'
import PanelPage from '../../features/panel/pages/PanelPage'
import PcfPage from '../../features/pcf/pages/PcfPage'
import PcfHistorialPage from '../../features/pcf/pages/PcfHistorialPage'
import GestionApsPage from '../../features/aps/pages/GestionApsPage'
import AutorizacionesPage from '../../features/aps/pages/AutorizacionesPage'
import OrdenesPage from '../../features/orders/pages/OrdenesPage'
import OrdenesHistorialPage from '../../features/orders/pages/OrdenesHistorialPage'
import OrdenDetallePage from '../../features/orders/pages/OrdenDetallePage'
import OrdenFormPage from '../../features/orders/pages/OrdenFormPage'
import LiquidacionPage from '../../features/liquidacion/pages/LiquidacionPage'
import OrdenT1Page from '../../features/liquidacion/pages/OrdenT1Page'
import NotificacionesPage from '../../features/notificaciones/pages/NotificacionesPage'

/**
 * Se crea al montar la app, no al importar el módulo: el router lee la URL
 * al crearse y `main.tsx` todavía tiene que quitarle los parámetros de
 * entrada (`?usuario=…&rol=…`). Creado antes, el router se quedaba con la
 * URL vieja y esos parámetros terminaban en el `redirect` del login.
 */
export const crearRouter = () => createBrowserRouter([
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
            element: <Layout />,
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
              { path: '/pcf/:etfId', element: <RequirePermission accion="pcf.ver" conEtf><PcfPage /></RequirePermission> },
              { path: '/pcf/:etfId/version/:pcfId', element: <RequirePermission accion="pcf.ver" conEtf><PcfPage /></RequirePermission> },
              { path: '/pcf/historial', element: <RequirePermission accion="pcf.historial"><PcfHistorialPage /></RequirePermission> },
              { path: '/pcf/:etfId/historial', element: <RequirePermission accion="pcf.historial" conEtf><PcfHistorialPage /></RequirePermission> },
              { path: '/ordenes', element: <RequirePermission accion="ordenes.ver"><OrdenesPage /></RequirePermission> },
              { path: '/ordenes/historial', element: <RequirePermission accion="ordenes.ver"><OrdenesHistorialPage /></RequirePermission> },
              { path: '/ordenes/nueva/:tipo', element: <RequirePermission accion="ordenes.cargar"><OrdenFormPage /></RequirePermission> },
              { path: '/ordenes/:id', element: <RequirePermission accion="ordenes.ver"><OrdenDetallePage /></RequirePermission> },
              { path: '/ordenes/:id/editar', element: <RequirePermission accion="ordenes.cargar"><OrdenFormPage edicion /></RequirePermission> },
              { path: '/liquidacion', element: <RequirePermission accion="liquidacion.ver"><LiquidacionPage /></RequirePermission> },
              { path: '/liquidacion/:id', element: <RequirePermission accion="liquidacion.ver"><OrdenT1Page /></RequirePermission> },
              { path: '/gestion-aps', element: <RequirePermission accion="aps.gestionar"><GestionApsPage /></RequirePermission> },
              { path: '/autorizaciones', element: <RequirePermission accion="aps.aprobar"><AutorizacionesPage /></RequirePermission> },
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
