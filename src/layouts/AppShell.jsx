/**
 * AppShell — el chrome invariante de todas las pantallas internas (doc 02 §5).
 *
 *   Header  → marca «ETF Mercado Primario» en texto · «Cambiar de rol»
 *             (ButtonDropdown, sólo multi-rol, S8) · campana con no
 *             leídas (F09) · Profile Chip con el nombre y el ROL activo
 *             («Mariana Gómez · AP»); su menú suma la entidad, «Modo
 *             oscuro» y «Cerrar sesión».
 *             `showHelp={false}`: no hay centro de ayuda propio.
 *             `showAvatar={false}`: el usuario opera por una entidad.
 *   Sidebar → menú por rol (doc 01 §4); los ítems que el rol no tiene no
 *             se renderizan. Al pie, la jornada (fecha, hora, estado de
 *             la ventana) y la versión del package.json.
 *   Simulación (sólo mock) → FloatingButton abajo a la derecha.
 *   Footer  → 3 grupos derivados de las pantallas (supuesto).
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
import { Alert, ButtonDropdown, Footer, Header, Modal, Sidebar } from '../components/ui'
import Icon from '../components/Icon'
import ConfirmDialog from '../components/ConfirmDialog'
import useCarga from '../components/useCarga'
import useIrA from '../components/useIrA'
import { useToast } from '../components/Toaster'
import { useAuth } from '../auth/AuthContext'
import { MENU, seccionDeRuta } from '../config/navigation'
import { env } from '../config/env'
import { ROLES } from '../domain/statusCatalog'
import { etfApi } from '../services/etfApi'
import Jornada from './Jornada'
import ClockControl from './ClockControl'
import NotificacionesPopover from './NotificacionesPopover'

const MARCA = 'ETF Mercado Primario'

export default function AppShell() {
  const { sesion, rol, roles, can, vencida, logout, cambiarRol, cambiosSinGuardar, marcarCambiosSinGuardar } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const irA = useIrA()
  const toast = useToast()
  const [popover, setPopover] = useState(false)
  const [confirmar, setConfirmar] = useState(null) // { titulo, texto, accion, etiqueta }
  const [offline, setOffline] = useState(typeof navigator !== 'undefined' && !navigator.onLine)

  const notificaciones = useCarga(() => etfApi.getNotificaciones(), [rol], { vivo: true, cadaMs: 60000 })
  const lista = notificaciones.datos ?? []
  const noLeidas = lista.filter((n) => !n.leida).length

  // Foco al título al cambiar de pantalla (lector de pantalla y teclado).
  useEffect(() => {
    const h1 = document.querySelector('main h1')
    if (h1 && document.activeElement === document.body) h1.focus({ preventScroll: true })
  }, [ubicacion.pathname])

  // Sin conexión (doc 02 §7): banner persistente, reintento al reconectar.
  useEffect(() => {
    const on = () => {
      setOffline(false)
      notificaciones.recargar()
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
    (accion, { titulo, etiqueta }) => {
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

  const pasarARol = (nuevo) =>
    conConfirmacion(
      () => {
        marcarCambiosSinGuardar(null)
        cambiarRol(nuevo)
        navigate('/panel')
        toast.mostrar({ estado: 'informative', titulo: `Ahora operás como ${ROLES[nuevo].label}.`, texto: 'El menú y los datos se ajustaron a tu nuevo rol.' })
      },
      { titulo: 'Tenés cambios sin guardar', etiqueta: 'Cambiar de rol' },
    )

  const pendientesCaja = rol === 'CAJA' ? etfApi.contarPendientesCaja() : 0
  const items = MENU.filter((m) => can(m.accion)).map((m) => ({
    ...m,
    label: m.id === 'autorizaciones' && pendientesCaja ? `${m.label} (${pendientesCaja})` : m.label,
    icon: <Icon name={m.icono} />,
  }))
  const seccion = seccionDeRuta(ubicacion.pathname)
  const activo = items.find((i) => i.id === seccion)?.label

  const footer = [
    {
      title: 'Operar',
      links: [
        { label: 'Panel', ruta: '/panel' },
        can('pcf.ver') && { label: 'PCF del día', ruta: '/pcf' },
        can('ordenes.ver') && { label: 'Órdenes', ruta: '/ordenes' },
        can('ordenes.cargar') && { label: 'Nueva orden de creación', ruta: '/ordenes/nueva/creacion' },
        can('ordenes.cargar') && { label: 'Nueva orden de destrucción', ruta: '/ordenes/nueva/destruccion' },
      ],
    },
    {
      title: 'Seguimiento',
      links: [
        can('liquidacion.ver') && { label: 'Monitor de liquidación', ruta: '/liquidacion' },
        { label: 'Notificaciones', ruta: '/notificaciones' },
        can('aps.gestionar') && { label: 'Gestión de APs', ruta: '/gestion-aps' },
        can('aps.aprobar') && { label: 'Autorizaciones de AP', ruta: '/autorizaciones' },
      ],
    },
    {
      title: 'Referencia',
      links: [
        { label: 'Cronograma T0 → T1', ruta: '/cronograma' },
        { label: 'Cuentas intervinientes', ruta: '/cronograma#cuentas' },
      ],
    },
  ].map((g) => ({
    ...g,
    links: g.links.filter(Boolean).map((l) => ({ label: l.label, href: l.ruta, onClick: irA(l.ruta), icon: <Icon name="chevron_right" size={16} /> })),
  }))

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
          otrosRoles.length > 0 && (
            <ButtonDropdown
              label="Cambiar de rol"
              size="small"
              options={otrosRoles.map((r) => `Operar como ${ROLES[r].label}`)}
              onSelect={(o) => pasarARol(otrosRoles.find((r) => o === `Operar como ${ROLES[r].label}`))}
            />
          )
        }
        user={{ name: perfil, email: `${sesion.user.entityName} · ${sesion.user.email}`, onLogout: salir }}
      />

      {popover && (
        <NotificacionesPopover
          notificaciones={lista}
          onCerrar={() => setPopover(false)}
          onLeer={(id) => etfApi.marcarLeida(id).then(() => notificaciones.recargar())}
        />
      )}

      <div className="screen-shell__content etf__body">
        <div className="etf__rail">
          <Sidebar
            items={items}
            active={activo}
            systemTag={<Jornada />}
            showVersion={false}
            onSelect={(item) => navigate(item.ruta)}
          />
        </div>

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

      <Footer logo={<span className="etf__marca etf__marca--footer">{MARCA}</span>} groups={footer} copyright="© 2026 Bolsas y Mercados Argentinos S.A." rights="Todos los derechos reservados." />

      {env.USE_MOCKS && <ClockControl />}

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
