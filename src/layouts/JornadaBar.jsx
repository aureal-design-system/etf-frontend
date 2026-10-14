/**
 * Barra de jornada — doc 02 §5: «siempre visible: fecha operativa, hora,
 * estado de la ventana. Es la referencia temporal de todo el producto».
 *
 * NO es un componente del kit. Requerimiento: README principio 4 «El
 * tiempo es protagonista… la barra superior siempre muestra la hora
 * operativa y el estado de la ventana del día».
 * Pariente más cercano: `Message` (aclaración permanente con ícono). No
 * se usó porque tiene que llevar varios estados a la vez (ventana, ciclo,
 * hora simulada) y el control de simulación; `Message` es un único texto
 * con un link. Compone `Tag`, `CircularButton` e `Icon`.
 * No es parte del Header (que no se toca): es una franja de la pantalla,
 * sticky bajo el Header. Superficie: blue-800 (contenedor). Sólo tokens.
 *
 * `role="status"` con `aria-live="off"` en la hora: la cuenta regresiva
 * no se anuncia cada segundo (doc 02 §6, TimeWindowBanner).
 */
import { Tag } from '../components/ui'
import Icon from '../components/Icon'
import { useAhora } from '../services/clock'
import { cicloDe, textoCiclo, textoVentana, ventanaDe } from '../domain/orderRules'
import { fmtDiaCorto, fmtHora, isoFecha } from '../domain/format'
import ClockControl from './ClockControl'
import { env } from '../config/env'

const TAG_VENTANA = {
  NO_HABIL: { color: 'gray', icono: 'event_busy', texto: 'Día no hábil' },
  PRE_APERTURA: { color: 'light-blue', icono: 'schedule', texto: 'Pre-apertura' },
  ABIERTA: { color: 'green', icono: 'lock_open', texto: 'Ventana abierta' },
  VINCULANTE: { color: 'yellow', icono: 'lock_clock', texto: 'Órdenes vinculantes' },
}

export default function JornadaBar() {
  const ahora = useAhora(1000)
  const v = ventanaDe(ahora)
  const c = cicloDe(ahora)
  const tag = v.fase === 'ABIERTA' && v.porCerrar ? { ...TAG_VENTANA.ABIERTA, color: 'yellow', texto: 'Por cerrar' } : TAG_VENTANA[v.fase]
  const fecha = isoFecha(ahora)
  const ciclo = textoCiclo(c)

  return (
    <div className="etf-jornada" role="region" aria-label="Estado de la jornada">
      <div className="etf-jornada__dato">
        <Icon name="calendar_today" size={20} />
        <span>{fmtDiaCorto(fecha)}</span>
        <span className="etf-jornada__hora" aria-live="off">
          {fmtHora(ahora)}
        </span>
      </div>

      <div className="etf-jornada__estado" role="status">
        <Tag color={tag.color} icon={<Icon name={tag.icono} />}>
          {tag.texto}
        </Tag>
        <span className="etf-jornada__texto">{textoVentana(v)}</span>
        {ciclo && (
          <Tag color="light-blue" icon={<Icon name="currency_exchange" />}>
            {c.fase === 'EN_CURSO' ? 'Ciclo T1 en curso' : 'Post-ciclo'}
          </Tag>
        )}
      </div>

      {env.USE_MOCKS && (
        <div className="etf-jornada__simulacion">
          <Tag color="purple" icon={<Icon name="science" />}>
            Hora simulada
          </Tag>
          <ClockControl />
        </div>
      )}
    </div>
  )
}
