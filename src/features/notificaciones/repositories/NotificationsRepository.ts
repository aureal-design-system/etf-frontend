export type Severidad = 'danger' | 'warning' | 'info' | 'success'

export interface Notificacion {
  id: string
  tipo: string
  severidad: Severidad
  titulo: string
  texto: string
  at: string
  destino: string | null
  leida: boolean
  [extra: string]: any
}

export interface NotificationsRepository {
  listar(): Promise<Notificacion[]>
  marcarLeida(id: string): Promise<void>
  marcarTodasLeidas(ids: string[]): Promise<void>
}
