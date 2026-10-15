/**
 * Layout — el chrome invariante de todas las pantallas internas (doc 02 §5).
 *
 *   Header  → marca «ETF Mercado Primario» en texto · «Cambiar de rol»
 *             (ButtonDropdown, sólo multi-rol, S8) · hora simulada
 *             (CircularButton, sólo mock) · campana con no
 *             leídas (F09) · Profile Chip con el nombre y el ROL activo
 *             («Mariana Gómez · AP»); su menú suma la entidad, «Modo
 *             oscuro» (`ThemeToggle`) y «Cerrar sesión».
 *             `showHelp={false}`: no hay centro de ayuda propio.
 *             `showAvatar={false}`: el usuario opera por una entidad.
 *   SectionNav → el Sidebar del kit con el menú por rol (doc 01 §4).
 *   Sin Footer ni barra de jornada: pedido de diseño («sacá el footer de
 *   las pantallas y lo de abierta, miércoles, ventana abierta y hora
 *   simulada»). El estado de la ventana sigue en el subtítulo del Panel
 *   y en el formulario de orden, que es donde se decide con él.
 *
 * Además resuelve lo transversal: sesión vencida (modal que conserva la
 * ruta), sin conexión (banner persistente), confirmación de cambios sin
 * guardar antes de cambiar de rol o cerrar sesión, y el foco al título
 * de cada pantalla al navegar.
 *
 * Layout: `.screen-shell` del kit + `.layout-content` / `.layout-grid`
 * (Quick start §11.5). Mobile (< 1280) fuera del alcance del kit
 * (Quick start §11.10): ⚠️ doc 02 §5 pide drawer en mobile — pendiente.
 */
import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { env } from '../core/env'
import { ROLES, type Rol } from '../domain/access/roles'
import { useAuth } from '../features/auth/AuthProvider'
import NotificacionesPopover from '../features/notificaciones/components/NotificacionesPopover'
import { useMarcarLeida, useNotificaciones } from '../features/notificaciones/hooks/useNotificaciones'
import ClockControl from '../features/simulacion/ClockControl'
import ConfirmDialog from '../shared/components/ConfirmDialog'
import Icon from '../shared/components/Icon'
import { useToast } from '../shared/components/Toaster'
import { Alert, ButtonDropdown, Header, Modal } from '../shared/ui'
import SectionNav from './SectionNav'
import { useThemeToggle } from './ThemeToggle'

const MARCA = 'ETF Mercado Primario'

interface Confirmacion {
  titulo: string
  texto: string
  etiqueta: string
  accion: () => void
}

export default function Layout() {
  const { sesion, rol, roles, vencida, logout, cambiarRol, cambiosSinGuardar, marcarCambiosSinGuardar } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const toast = useToast()
  const tema = useThemeToggle()
  const [popover, setPopover] = useState(false)
  const [confirmar, setConfirmar] = useState<Confirmacion | null>(null)
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine)

  const notificaciones = useNotificaciones()
  const marcarLeida = useMarcarLeida()
  const lista = notificaciones.data ?? []
  const noLeidas = lista.filter((n) => !n.leida).length

  // Foco al título al cambiar de pantalla (lector de pantalla y teclado).
  useEffect(() => {
    const h1 = document.querySelector<HTMLElement>('main h1')
    if (h1 && document.activeElement === document.body) h1.focus({ preventScroll: true })
  }, [ubicacion.pathname])

  // Sin conexión (doc 02 §7): banner persistente, reintento al reconectar.
  useEffect(() => {
    const on = () => {
      setOffline(false)
      notificaciones.refetch()
    }
    const off = () => setOffline(true)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Si hay un formulario con cambios, pide confirmación antes de seguir (F00). */
  const conConfirmacion = useCallback(
    (accion: () => void, { titulo, etiqueta }: { titulo: string; etiqueta: string }) => {
      const aviso = cambiosSinGuardar()
      if (!aviso) return accion()
      setConfirmar({ titulo, texto: aviso, etiqueta, accion })
    },
    [cambiosSinGuardar],
  )

  const salir = () =>
    conConfirmacion(
      async () => {
        marcarCambiosSinGuardar(null)
        await logout()
        navigate('/login', { replace: true, state: { aviso: 'Cerraste sesión.' } })
      },
      { titulo: 'Tenés cambios sin guardar', etiqueta: 'Cerrar sesión' },
    )

  const pasarARol = (nuevo: Rol) =>
    conConfirmacion(
      () => {
        marcarCambiosSinGuardar(null)
        cambiarRol(nuevo)
        navigate('/panel')
        toast.mostrar({ estado: 'informative', titulo: `Ahora operás como ${ROLES[nuevo].label}.`, texto: 'El menú y los datos se ajustaron a tu nuevo rol.' })
      },
      { titulo: 'Tenés cambios sin guardar', etiqueta: 'Cambiar de rol' },
    )

  const otrosRoles = roles.filter((r) => r !== rol)
  // El Profile Chip muestra quién es y con qué rol opera (pedido de diseño).
  const perfil = `${sesion.user.displayName} · ${ROLES[rol]?.label}`

  return (
    <div className="screen-shell etf">
      <Header
        logo={<span className="etf__marca">{MARCA}</span>}
        showHelp={false}
        showAvatar={false}
        notifications={noLeidas}
        onNotifications={() => setPopover((p) => !p)}
        search={
          <>
            {otrosRoles.length > 0 && (
              <ButtonDropdown
                label="Cambiar de rol"
                size="small"
                options={otrosRoles.map((r) => `Operar como ${ROLES[r].label}`)}
                onSelect={(o: string) => pasarARol(otrosRoles.find((r) => o === `Operar como ${ROLES[r].label}`))}
              />
            )}
            {env.USE_MOCKS && <ClockControl />}
          </>
        }
        user={{ name: perfil, email: `${sesion.user.entityName} · ${sesion.user.email}`, onLogout: salir, ...tema }}
      />

      {popover && (
        <NotificacionesPopover notificaciones={lista} onCerrar={() => setPopover(false)} onLeer={(id: string) => marcarLeida.mutateAsync(id)} />
      )}

      <div className="screen-shell__content etf__body">
        <SectionNav />

        <main className="etf__main" id="contenido">
          <div className="layout-content">
            {offline && (
              <div className="etf__aviso-global">
                <Alert
                  feedback="warning"
                  size="large"
                  title="Sin conexión"
                  description="No hay conexión con el servidor. Lo que ves puede no estar actualizado; reintentamos solos al reconectar."
                  closeIcon={false}
                />
              </div>
            )}
            <div className="layout-grid">
              <Outlet />
            </div>
          </div>
        </main>
      </div>


      {confirmar && (
        <ConfirmDialog
          titulo={confirmar.titulo}
          tipo="warning"
          confirmar={confirmar.etiqueta}
          cancelar="Seguir editando"
          onConfirmar={() => {
            const accion = confirmar.accion
            setConfirmar(null)
            accion()
          }}
          onCerrar={() => setConfirmar(null)}
        >
          <p>{confirmar.texto}</p>
        </ConfirmDialog>
      )}

      {vencida && (
        <Modal
          size="S"
          type="warning"
          title="Tu sesión venció."
          primaryAction="Ingresar de nuevo"
          onPrimary={async () => {
            const volver = `${ubicacion.pathname}${ubicacion.search}`
            marcarCambiosSinGuardar(null)
            await logout()
            navigate(`/login?redirect=${encodeURIComponent(volver)}`, { replace: true })
          }}
          onClose={() => {}}
        >
          <p className="etf-dialogo__texto">
            <Icon name="lock_clock" size={20} /> Por seguridad, ingresá de nuevo. Vas a volver a esta misma pantalla.
          </p>
        </Modal>
      )}
    </div>
  )
}
