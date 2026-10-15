import type { HttpClient } from '../../../core/http/apiClient'
import type { Accion } from '../../../domain/access/permissions'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import type { InstrumentsRepository } from './InstrumentsRepository'

export class HttpInstrumentsRepository implements InstrumentsRepository {
  constructor(private readonly http: HttpClient) {}

  enAlcance(accion: Accion) {
    return this.http.get<EtfConPcfHoy[]>('/instruments', { scope: accion })
  }
}
