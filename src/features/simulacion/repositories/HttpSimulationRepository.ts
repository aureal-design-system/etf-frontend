import type { HttpClient } from '../../../core/http/apiClient'
import type { TokenSesion } from '../../auth/repositories/AuthRepository'
import type { EstadoSimulacion, SimulationRepository, UsuarioDePrueba } from './SimulationRepository'

export class HttpSimulationRepository implements SimulationRepository {
  constructor(private readonly http: HttpClient) {}

  estado() {
    return this.http.get<EstadoSimulacion>('/__sim/estado')
  }

  async moverReloj(cambio: Parameters<SimulationRepository['moverReloj']>[0]) {
    await this.http.post('/__sim/clock', cambio)
  }

  async reiniciar() {
    await this.http.post('/__sim/reset')
  }

  async fallas(cambio: { carga?: boolean; accion?: boolean }) {
    await this.http.post('/__sim/fallas', cambio)
  }

  async escenarioDeOrden(ordenId: string, escenario: string) {
    await this.http.post(`/__sim/orders/${encodeURIComponent(ordenId)}/escenario`, { escenario })
  }

  async escenarioPcf(escenario: string) {
    await this.http.post('/__sim/pcf/escenario', { escenario })
  }

  usuarios() {
    return this.http.get<{ password: string; usuarios: UsuarioDePrueba[] }>('/__sim/usuarios')
  }

  loginComo(username: string) {
    return this.http.post<TokenSesion>('/__sim/login-como', { username })
  }
}
