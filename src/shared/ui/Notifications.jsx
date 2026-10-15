import { useState } from 'react'
import ActionIcon from './ActionIcon'
import Button from './Button'
import Chip from './Chip'
import DatePickerInput from './DatePickerInput'
import Divider from './Divider'
import DualPanel from './DualPanel'
import Listbox from './Listbox'
import Searchbar from './Searchbar'
import TimePicker from './TimePicker'
import EmptyState from './EmptyState'
import { CloseIcon, OpenInNewIcon } from './icons'

/**
 * Sistema de Notificaciones — AUREAL 3.0
 * Spec: componentes/notifications-especificacion.md
 * Nodes: NotificationModal 5431:16912 · NotificationPanel 11513:9823
 *
 * Dos piezas conectadas: el popover que abre el Circular Button de
 * notificaciones del Header, y la página completa a la que lleva su
 * botón `open_in_new` (§1).
 *
 * Reutiliza Chip, Empty State, el Listbox tipo notification, Scrollbar,
 * Button, Link, Divider, Action Icon y Filters (§6.1) — ninguno se
 * reimplementa acá.
 *
 * Verificado en vivo (State=default 5431:16686, Type=default 11513:9824,
 * _RowNotificationPanel real 13192:1853): estructura, textos y la
 * equivalencia con _Row de Dual Panel (§6.2) se confirman sin cambios de
 * markup. Único ajuste fue de CSS (padding del popover, ver
 * notifications.css).
 */
export function NotificationModal({
  items = [],
  unreadCount,
  onOpenPanel,
  onClose,
  /** Click en una notificación: recibe el ítem completo (para marcarlo
   *  leído y navegar a su destino). Sin esto las filas no hacen nada. */
  onSelect,
  className = '',
  ...rest
}) {
  // §6.5: los dos chips son un filtro rápido de dos estados.
  const [tab, setTab] = useState('todas')
  const noLeidas = items.filter((i) => i.unread)
  const visibles = tab === 'no-leidas' ? noLeidas : items
  // El contador del chip sale de los propios datos salvo que se lo
  // pasen explícito, así no puede quedar desincronizado de la lista.
  const sinLeer = unreadCount ?? noLeidas.length

  return (
    <div className={['notification-modal', className].filter(Boolean).join(' ')} {...rest}>
      <div className="notification-modal__header">
        <h3 className="notification-modal__title">Notificaciones</h3>
        <div className="notification-modal__icons">
          <ActionIcon
            size={16}
            icon={<OpenInNewIcon />}
            label="Abrir el panel completo"
            onClick={onOpenPanel}
          />
          <ActionIcon size={16} icon={<CloseIcon />} label="Cerrar" onClick={onClose} />
        </div>
      </div>
      <Divider />

      <div className="notification-modal__tabs">
        <Chip type="text" label="Ver todas" selected={tab === 'todas'} onClick={() => setTab('todas')} />
        {/* Corregido — el segundo chip es `type="text"` igual que el
            primero, no `select`. La instancia real (5431:16007) trae sus
            dos slots de ícono con `hidden: true` y un único Label de
            89px que ya incluye el contador entre paréntesis: "No leídas
            (2)". Con `type="select"` se dibujaba el chevron y el count
            como pieza aparte, que no existe en Figma. */}
        <Chip
          type="text"
          label={`No leídas (${sinLeer})`}
          selected={tab === 'no-leidas'}
          onClick={() => setTab('no-leidas')}
        />
      </div>

      {/* §2.3: sin notificaciones se usa Empty State XS con la
          ilustración `no notification`. */}
      {visibles.length === 0 ? (
        <EmptyState
          size="XS"
          illustrationType="no notification"
          title="No tenés notificaciones"
          description="Cuando llegue algo nuevo lo vas a ver acá."
        />
      ) : (
        <div className="notification-modal__list scrollbar">
          {/* `embedded`: la lista vive dentro del modal, que ya aporta
              caja y glow. En Figma el List box de este símbolo es una
              lista pelada de 346×240 sin sombra propia — el Glow/Level 1
              pertenece al modal. */}
          {/* `scroll={false}`: el que scrollea es `.notification-modal__list`,
              no la lista. El Listbox enciende su propio scroll solo con
              más de 5 opciones —lo necesita cuando cuelga de un campo—, y
              adentro de este contenedor, que ya scrollea, quedaban DOS
              barras una al lado de la otra. En Figma la barra es parte de
              la anatomía del modal (5431:16015), así que la del modal es
              la que se queda. */}
          <Listbox
            width="compact"
            embedded
            scroll={false}
            className="notification-modal__listbox"
            options={visibles.map((n) => ({
              label: n.title,
              type: 'notification',
              time: n.time,
              unread: n.unread,
              /* La fila lleva ícono de 20px en Figma; si el consumidor no
                 pasa uno, Listbox cae al PersonIcon por defecto. */
              icon: n.icon,
              onDismiss: n.onDismiss,
            }))}
            onSelect={onSelect ? (label) => {
              const item = visibles.find((n) => n.title === label)
              if (item) onSelect(item)
            } : undefined}
          />
        </div>
      )}
    </div>
  )
}

/**
 * NotificationPanel — la página completa. §3: reutiliza el patrón de
 * Dual Panel, y §6.2 pide que _RowNotificationPanel sea el mismo
 * componente que _Row —la única diferencia es el namespace del token, no
 * su valor— así que se usa DualPanel directamente en vez de duplicarlo.
 *
 * §3.2: en `empty` el panel derecho se reemplaza por Empty State L con
 * la ilustración `no messages`.
 */
export function NotificationPanel({
  items = [],
  onAction,
  actionLabel = 'Cargar novedad',
  className = '',
  ...rest
}) {
  return (
    <div className={['notification-panel', className].filter(Boolean).join(' ')} {...rest}>
      {/* `_Header` (1632×40): "Novedades" + slot de Button. El Button
          real mide 175×40 → size="medium". */}
      <div className="notification-panel__header">
        <h3 className="notification-panel__title">Novedades</h3>
        <Button type="primary" size="medium" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>

      {/* §4: `Filter Container` — 3 Filters de 248,33px en 777px, o sea
          tres columnas iguales sobre el ancho de la lista (no del panel
          entero). Usa 3 de los 5 campos de Filters. */}
      <div className="notification-panel__filters">
        <Searchbar label="Buscar" />
        <DatePickerInput type="picker" label="Seleccionar una fecha" />
        <TimePicker label="Seleccionar hora" />
      </div>

      {/* Corregido — `Type=empty` NO vacía el panel entero.
          `get_metadata` sobre 11513:9821 muestra que el symbol `empty`
          conserva los 13 `_RowNotificationPanel` de la lista intactos y
          solo reemplaza el slot `Content` de la derecha por una
          instancia de `Empty State` (x=812, 812×715). "Empty" acá
          significa "todavía no elegiste una notificación", no "no hay
          notificaciones".

          Antes el componente reemplazaba TODO el DualPanel por el
          EmptyState cuando `items` venía vacío, con lo que desaparecían
          la lista y su separador. */}
      <DualPanel
        title=""
        items={items}
        selectFirst={false}
        className="notification-panel__dual"
        renderDetail={(item) => (
          <>
            <div className="dual-panel__detail-header">
              <h4 className="dual-panel__detail-title">{item.title}</h4>
            </div>
            {/* El `_Header` del slot Content tiene Title (27px) y
                Subtitle (24px) — el subtítulo no estaba implementado. */}
            {item.subtitle && (
              <p className="notification-panel__detail-subtitle">{item.subtitle}</p>
            )}
            <p className="dual-panel__detail-body">{item.body}</p>
          </>
        )}
        renderEmptyDetail={() => (
          <EmptyState
            size="L"
            illustrationType="no messages"
            title="Todavía no seleccionaste una notificación"
            description="Elegí una de la lista para ver su contenido."
          />
        )}
      />
    </div>
  )
}
