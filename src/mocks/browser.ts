/**
 * MOCK: la API de la demo, servida por MSW en el navegador.
 *
 * Lo importa SÓLO `main.tsx`, con un import dinámico y sólo si
 * `VITE_USE_MOCKS=true`: con la API real, nada de `src/mocks/` entra al
 * bundle. Las pantallas no saben que hay mocks: piden a `/api` como en
 * producción y MSW responde.
 */
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)
