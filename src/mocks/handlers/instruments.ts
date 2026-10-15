/**
 * MOCK: instrumentos (ETFs) en el alcance del usuario para una acción, con
 * el estado de su PCF de hoy (`GET /instruments?scope=pcf.ver`).
 * Se elimina al integrar.
 */
import { http } from 'msw'
import { env } from '../../core/env'
import { scopeEtfs, type Accion } from '../../domain/access/permissions'
import { etf } from '../data/instruments'
import { resumenEtf } from '../db'
import { api, ruta } from '../http/ruta'
import { quizasFallar } from '../http/simulation'

export const instrumentsHandlers = [
  http.get(
    api('/instruments'),
    ruta(
      ({ session, query }) => {
        quizasFallar('carga')
        const accion = (query.get('scope') ?? 'pcf.ver') as Accion
        return scopeEtfs(session, accion, { cargaPcfHabilitada: env.FEATURE_PCF_UPLOAD }).map((id) => resumenEtf(session, etf(id)))
      },
      { ms: 200 },
    ),
  ),
]
