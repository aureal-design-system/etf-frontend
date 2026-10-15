import type { HttpClient } from '../../../core/http/apiClient'
import type { Cronograma, ScheduleRepository } from './ScheduleRepository'

export class HttpScheduleRepository implements ScheduleRepository {
  constructor(private readonly http: HttpClient) {}

  obtener() {
    return this.http.get<Cronograma>('/schedule')
  }
}
