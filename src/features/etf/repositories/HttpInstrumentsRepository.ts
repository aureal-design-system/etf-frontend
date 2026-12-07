import type { HttpClient } from '../../../core/http/apiClient'
import type { Accion } from '../../../domain/access/permissions'
import type { EtfConPcfHoy } from '../../../domain/etf/types'
import { aEtfConPcfHoy, type EtfConPcfHoyDto } from '../../pcf/repositories/contrato'
import type { InstrumentsRepository } from './InstrumentsRepository'

export class HttpInstrumentsRepository implements InstrumentsRepository {
  constructor(private readonly http: HttpClient) {}

  async enAlcance(accion: Accion): Promise<EtfConPcfHoy[]> {
    const lista = await this.http.get<EtfConPcfHoyDto[]>('/instruments', { scope: accion })
    return lista.map(aEtfConPcfHoy)
  }
}
