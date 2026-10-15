/**
 * Contenedor de dependencias: una instancia de cada repositorio.
 *
 * Las pantallas y los hooks nunca crean repositorios ni llaman a `fetch`:
 * piden el repositorio con `useDependencies()`. Para integrar con el
 * backend real alcanza con que las implementaciones HTTP sigan el
 * contrato; para un test, se arma un contenedor con dobles.
 */
import { apiClient, type HttpClient } from '../../core/http/apiClient'
import { HttpApsRepository } from '../../features/aps/repositories/HttpApsRepository'
import { HttpAuthRepository } from '../../features/auth/repositories/HttpAuthRepository'
import { HttpScheduleRepository } from '../../features/cronograma/repositories/HttpScheduleRepository'
import { HttpInstrumentsRepository } from '../../features/etf/repositories/HttpInstrumentsRepository'
import { HttpSettlementRepository } from '../../features/liquidacion/repositories/HttpSettlementRepository'
import { HttpNotificationsRepository } from '../../features/notificaciones/repositories/HttpNotificationsRepository'
import { HttpOrdersRepository } from '../../features/orders/repositories/HttpOrdersRepository'
import { HttpDashboardRepository } from '../../features/panel/repositories/HttpDashboardRepository'
import { HttpPcfRepository } from '../../features/pcf/repositories/HttpPcfRepository'
import { HttpSimulationRepository } from '../../features/simulacion/repositories/HttpSimulationRepository'

export function createDependencies(http: HttpClient = apiClient) {
  return {
    auth: new HttpAuthRepository(http),
    instruments: new HttpInstrumentsRepository(http),
    dashboard: new HttpDashboardRepository(http),
    orders: new HttpOrdersRepository(http),
    pcf: new HttpPcfRepository(http),
    aps: new HttpApsRepository(http),
    settlement: new HttpSettlementRepository(http),
    schedule: new HttpScheduleRepository(http),
    notifications: new HttpNotificationsRepository(http),
    /** MOCK: sólo responde con `VITE_USE_MOCKS=true`. */
    simulation: new HttpSimulationRepository(http),
  }
}

export type Dependencies = ReturnType<typeof createDependencies>
