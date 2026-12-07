/**
 * MOCK: hora operativa del «servidor» (`GET /time`) — la simulada.
 * Se elimina al integrar (TODO-BACKEND: exponer la hora operativa).
 */
import { http } from 'msw'
import { api, ruta } from '../http/ruta'
import { relojSimulado } from '../http/reloj'

export const timeHandlers = [http.get(api('/time'), ruta(() => ({ ahora: relojSimulado.now().getTime() }), { ms: 0, publico: true }))]
