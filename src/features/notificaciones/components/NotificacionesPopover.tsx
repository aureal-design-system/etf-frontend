/**
 * Popover de notificaciones (F09 §2): las últimas 10, las que requieren
 * acción primero. Es el `NotificationModal` del kit, anclado bajo la
 * campana del Header.
 *
 * Tocar una notificación la marca leída y navega al destino; si no tiene
 * (`destino: null`), sólo la marca leída y el popover queda abierto. El ícono
 * `open_in_new` del modal lleva a «Ver todas» (/notificaciones). Escape
 * y el click afuera cierran; el foco vuelve a la campana.
 *
 * ⚠️ SUPUESTO [kit]: «Marcar todas como leídas» no existe en el
 * NotificationModal; vive en la página /notificaciones.
 */
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { NotificationModal } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import { SEVERIDADES } from '../../../shared/components/tonos'
import { fmtHace } from '../../../shared/format/format'
import { clock } from '../../../core/clock'

const enfocarCampana = () => document.querySelector<HTMLElement>('.header__notifications button')?.focus()

export default function NotificacionesPopover({ notificaciones, onLeer, onCerrar }) {
  const ref = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('button')?.focus()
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
          if (!n.leida) onLeer(n.id)
          if (!n.destino) return
          onCerrar()
          navigate(n.destino)
        }}
      />
    </div>
  )
}
