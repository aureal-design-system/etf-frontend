import type { HttpClient } from '../../../core/http/apiClient'
import type { ApsRepository, Autorizacion, Candidato, Decision, VistaAutorizaciones } from './ApsRepository'

const etf = (id: string) => `/instruments/${encodeURIComponent(id)}`
const aut = (id: string) => `/authorizations/${encodeURIComponent(id)}`

export class HttpApsRepository implements ApsRepository {
  constructor(private readonly http: HttpClient) {}

  deEtf(etfId: string) {
    return this.http.get<Autorizacion[]>(`${etf(etfId)}/aps`)
  }

  candidatos(etfId: string, texto: string) {
    return this.http.get<Candidato[]>(`${etf(etfId)}/ap-candidates`, { q: texto })
  }

  solicitar(etfId: string, entidadId: string) {
    return this.http.post<Autorizacion>(`${etf(etfId)}/aps`, { entidadId })
  }

  async cancelarSolicitud(id: string) {
    await this.http.post<void>(`${aut(id)}/cancel`)
  }

  async revocar(id: string) {
    await this.http.post<void>(`${aut(id)}/revoke`)
  }

  async marcarRechazoVisto(id: string) {
    await this.http.post<void>(`${aut(id)}/seen`)
  }

  autorizaciones(vista: VistaAutorizaciones) {
    return this.http.get<Autorizacion[]>('/authorizations', { vista })
  }

  resolver(id: string, decision: Decision, motivo?: string) {
    return this.http.post<Autorizacion>(`${aut(id)}/resolve`, { decision, motivo })
  }

  async pendientesCaja() {
    const { pendientes } = await this.http.get<{ pendientes: number }>('/authorizations/pending-count')
    return pendientes
  }
}
