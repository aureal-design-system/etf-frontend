/**
 * StatusBadge — estado con tono + ícono + texto (doc 02 §6, doc 03 §1).
 * Compone el `Tag` del kit: el color nunca es el único indicador.
 *
 * `catalogo` es uno de los mapas de `domain/statusCatalog.js`; `detalle`
 * agrega el dato variable («día 2 de 5», «16/10»).
 */
import { Tag } from './ui'
import Icon from './Icon'
import { TONOS } from '../domain/statusCatalog'

export default function StatusBadge({ catalogo, estado, detalle, corto = true, className }) {
  const def = catalogo[estado]
  if (!def) return null
  const tono = TONOS[def.tono]
  const texto = (corto && def.corto) || def.label
  return (
    <Tag color={tono.color} icon={<Icon name={def.icono ?? tono.icono} />} className={className} title={def.label}>
      {detalle ? `${texto} · ${detalle}` : texto}
    </Tag>
  )
}
