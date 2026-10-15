/**
 * MOCK: controles de simulación del «servidor».
 *
 *  - Hora simulada: la jornada de los datos de prueba (mié 14/10/2026
 *    11:05) avanza en tiempo real desde ahí. Los atajos la llevan a cada
 *    fase del día. El front la recibe por `GET /time`, como la hora del
 *    servidor.
 *  - Latencia: cada respuesta tarda un poco, para ver los estados de carga.
 *  - Fallas forzadas: errores de carga y de acción (viven en `db`).
 *
 * Se elimina al integrar.
 */
import { delay } from 'msw'
import { db } from '../db'
import { EtfError } from '../../core/http/errors'

export { ATAJOS_RELOJ, INICIO_SIMULACION, relojSimulado } from './reloj'

/** MOCK: latencia de red, para ver los estados de carga. */
export const latencia = (ms = 350) => delay(ms)

/** MOCK: error forzado desde el control de simulación. */
export function quizasFallar(tipo: 'carga' | 'accion') {
  if (db.get().fallas[tipo]) {
    throw new EtfError({ message: 'El servicio no está disponible en este momento.', code: 'ETF_UNAVAILABLE', httpStatus: 503 })
  }
}
