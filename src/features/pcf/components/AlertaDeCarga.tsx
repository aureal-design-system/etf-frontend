/**
 * Alertas del camino con error de las pantallas del Emisor («PCF del
 * día», «Historial de PCF», «Órdenes de los AP», «Historial de órdenes»). Un error de carga se avisa en la
 * página con un Alert del kit y su «Reintentar», nunca con un Toast: el
 * Toast se va solo y el problema sigue ahí.
 *
 *   inicial  no hay datos que mostrar → Alert error. La pantalla no inventa
 *            un estado («Pendiente», «sin PCF») que no conoce.
 *   recarga  ya había datos y falló la actualización (la de cada 30 s,
 *            «Actualizar», un cambio de la simulación) → Alert warning; se
 *            siguen viendo los últimos datos, rotulados como no actualizados.
 *   etfs     falló la lista de ETF del alcance → Alert warning: el selector
 *            «ETF activo» no está, y se dice por qué.
 *
 * Copy: motivo (el texto del error), impacto y próxima acción.
 * Para probarlas (mock): «Hora simulada › Simular error de carga». La
 * simulación vuelve a pedir todo al instante: con datos en pantalla aparece
 * la de recarga; recargando la página, la inicial. «Quitar error de carga»
 * y «Reintentar» las sacan.
 */
import { textoDeError, type EtfError } from '../../../core/http/errors'
import { Alert } from '../../../shared/ui'

type Tipo = 'inicial' | 'recarga' | 'etfs'

interface Props {
  tipo: Tipo
  /** Qué se estaba cargando: «el PCF de ARGBL», «el historial de PCF de ARGBL». */
  que: string
  error: Partial<EtfError> | null | undefined
  onReintentar: () => void
  /** Impacto de un error inicial («Sin estos datos no podemos mostrarte …»). */
  impacto?: string
  /** Qué puede estar desactualizado tras una recarga fallida (Órdenes lo cambia). */
  desactualizado?: string
}

export default function AlertaDeCarga({
  tipo,
  que,
  error,
  onReintentar,
  impacto = 'la valuación ni la composición',
  desactualizado = 'si llegó una versión nueva o cambió la validación, todavía no la ves',
}: Props) {
  if (!error) return null
  const motivo = textoDeError(error)
  const textos: Record<Tipo, { feedback: 'error' | 'warning'; titulo: string; texto: string }> = {
    inicial: {
      feedback: 'error',
      titulo: `No pudimos cargar ${que}.`,
      texto: `${motivo} Sin estos datos no podemos mostrarte ${impacto}. Probá de nuevo en unos segundos.`,
    },
    recarga: {
      feedback: 'warning',
      titulo: `No pudimos actualizar ${que}.`,
      texto: `${motivo} Te mostramos lo último que cargamos: ${desactualizado}. Probá de nuevo en unos segundos.`,
    },
    etfs: {
      feedback: 'warning',
      titulo: 'No pudimos cargar tu lista de ETF.',
      texto: `${motivo} Mientras tanto no podés cambiar de ETF activo; ${que} se muestra igual.`,
    },
  }
  const t = textos[tipo]
  return (
    <div className="layout-span-12">
      <Alert feedback={t.feedback} size="large" title={t.titulo} description={t.texto} closeIcon={false} actionLabel="Reintentar" onAction={onReintentar} />
    </div>
  )
}
