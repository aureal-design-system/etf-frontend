import type { HttpClient } from '../../../core/http/apiClient'
import type { Notificacion, NotificationsRepository } from './NotificationsRepository'

export class HttpNotificationsRepository implements NotificationsRepository {
  constructor(private readonly http: HttpClient) {}

  listar() {
    return this.http.get<Notificacion[]>('/notifications')
  }

  async marcarLeida(id: string) {
    await this.http.post<void>(`/notifications/${encodeURIComponent(id)}/read`)
  }

  async marcarTodasLeidas(ids: string[]) {
    await this.http.post<void>('/notifications/read', { ids })
  }
}
