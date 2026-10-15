/**
 * Jornada — doc 02 §5: «siempre visible: fecha operativa, hora, estado de
 * la ventana. Es la referencia temporal de todo el producto».
 *
 * Va al pie del Sidebar, en el slot `systemTag` del kit (en lugar de la
 * versión, que pasa a la última línea del bloque). Pedido: «sacá la barra
 * de jornada de arriba; ponela en otro lado». Así sigue visible en todas
 * las pantallas sin ocupar una franja bajo el Header.
 *
 *   [Abierta]              ← Tag del estado de la ventana
 *   mié 14/10 · 11:08      ← fecha y hora operativas
 *   Ventana abierta hasta las 18:00.   ← detalle (envuelve en el riel)
 *   [Ciclo T1 en curso]    ← sólo durante el ciclo de liquidación
 *   Hora simulada          ← sólo en mock
 *   Versión 0.1.0
 *
 * NO es un componente del kit: compone `Tag` e `Icon`. Sólo tokens.
 * `role="status"`: el cambio de estado de la ventana se anuncia; la hora
 * no (`aria-live="off"`), para no anunciar cada minuto.
 *
 * SUPUESTOS
 *   - Los Tags usan el texto corto del estado («Abierta», «Vinculantes»):
 *     el riel mide 152px y «Ventana abierta» no entraba. El detalle de
 *     abajo lo completa.
 */
import { Tag } from '../components/ui'
import Icon from '../components/Icon'
import { useAhora } from '../services/clock'
import { cicloDe, textoCiclo, textoVentana, ventanaDe } from '../domain/orderRules'
import { fmtDiaCorto, fmtHora, isoFecha } from '../domain/format'
import { env } from '../config/env'

const TAG_VENTANA = {
  NO_HABIL: { color: 'gray', icono: 'event_busy', texto: 'No hábil' },
  PRE_APERTURA: { color: 'light-blue', icono: 'schedule', texto: 'Pre-apertura' },
  ABIERTA: { color: 'green', icono: 'lock_open', texto: 'Abierta' },
  VINCULANTE: { color: 'yellow', icono: 'lock_clock', texto: 'Vinculantes' },
}

export default function Jornada() {
  const ahora = useAhora(1000)
  const v = ventanaDe(ahora)
  const c = cicloDe(ahora)
  const tag = v.fase === 'ABIERTA' && v.porCerrar ? { ...TAG_VENTANA.ABIERTA, color: 'yellow', texto: 'Por cerrar' } : TAG_VENTANA[v.fase]
  const texto = textoVentana(v)

  return (
    <span className="etf-jornada" role="status" aria-label="Estado de la jornada">
      <Tag color={tag.color} icon={<Icon name={tag.icono} />}>
        {tag.texto}
      </Tag>
      <span className="etf-jornada__dato">
        {fmtDiaCorto(isoFecha(ahora))} ·{' '}
        <span className="etf-jornada__hora" aria-live="off">
          {fmtHora(ahora)}
        </span>
      </span>
      {texto && <span className="etf-jornada__texto">{texto}</span>}
      {textoCiclo(c) && (
        <Tag color="light-blue" icon={<Icon name="currency_exchange" />}>
          {c.fase === 'EN_CURSO' ? 'Ciclo T1' : 'Post-ciclo'}
        </Tag>
      )}
      {env.USE_MOCKS && (
        <span className="etf-jornada__simulada">
          <Icon name="science" size={16} /> Hora simulada
        </span>
      )}
      <span className="etf-jornada__version">Versión {env.VERSION}</span>
    </span>
  )
}
