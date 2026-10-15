/**
 * MOCK: cronograma T0 → T1 y cuentas intervinientes (F08).
 * Se elimina al integrar (TODO-BACKEND: horarios configurables).
 */
import { http } from 'msw'
import { CRONOGRAMA, CUENTAS } from '../data/schedule'
import { api, ruta } from '../http/ruta'

export const scheduleHandlers = [http.get(api('/schedule'), ruta(() => ({ ventanas: CRONOGRAMA, cuentas: CUENTAS }), { ms: 150 }))]
