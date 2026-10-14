/**
 * Popover de notificaciones (F09 §2): las últimas 10, las que requieren
 * acción primero. Es el `NotificationModal` del kit, anclado bajo la
 * campana del Header.
 *
 * Tocar una notificación la marca leída y navega al destino. El ícono
 * `open_in_new` del modal lleva a «Ver todas» (/notificaciones). Escape
 * y el click afuera cierran; el foco vuelve a la campana.
 *
 * ⚠️ SUPUESTO [kit]: «Marcar todas como leídas» no existe en el
 * NotificationModal; vive en la página /notificaciones.
 */
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { NotificationModal } from '../components/ui'
import Icon from '../components/Icon'
import { SEVERIDADES } from '../domain/statusCatalog'
import { fmtHace } from '../domain/format'
import { clock } from '../services/clock'

const enfocarCampana = () => document.querySelector('.header__notifications button')?.focus()

export default function NotificacionesPopover({ notificaciones, onLeer, onCerrar }) {
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    ref.current?.querySelector('button')?.focus()
    const fuera = (e) => {
      if (ref.current?.contains(e.target) || e.target.closest?.('.header__notifications')) return
      onCerrar()
    }
    const tecla = (e) => {
      if (e.key === 'Escape') {
        onCerrar()
        enfocarCampana()
      }
    }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('mousedown', fuera)
      document.removeEventListener('keydown', tecla)
    }
  }, [onCerrar])

  const ahora = clock.now()
  const ultimas = [...notificaciones].sort((a, b) => Number(b.requiereAccion) - Number(a.requiereAccion)).slice(0, 10)

  return (
    <div className="etf-notificaciones-popover" ref={ref}>
      <NotificationModal
        items={ultimas.map((n) => ({
          ...n,
          title: n.titulo,
          time: fmtHace(n.at, ahora),
          unread: !n.leida,
          icon: <Icon name={SEVERIDADES[n.severidad].icono} filled={n.severidad === 'danger'} />,
        }))}
        unreadCount={notificaciones.filter((n) => !n.leida).length}
        onOpenPanel={() => {
          onCerrar()
          navigate('/notificaciones')
        }}
        onClose={() => {
          onCerrar()
          enfocarCampana()
        }}
        onSelect={(n) => {
          onLeer(n.id)
          onCerrar()
          navigate(n.destino)
        }}
      />
    </div>
  )
}
