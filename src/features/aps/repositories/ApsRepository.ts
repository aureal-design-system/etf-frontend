/** Autorización de un AP en un ETF (F03, S7). */
export interface Autorizacion {
  id: string
  etfId: string
  entidadId: string
  entidad: string
  emisorId: string
  emisor: string
  estado: 'PENDIENTE_CAJA' | 'ACTIVA' | 'RECHAZADA' | 'CANCELADA' | 'REVOCADA'
  solicitadaAt: string
  solicitadaPor: string
  resueltaAt: string | null
  resueltaPor: string | null
  motivo: string | null
  tambienOperaEn: string[]
  /** Órdenes de hoy del AP en el ETF (para avisar antes de revocar). */
  ordenesHoy?: number
  vistaPorEmisor?: boolean
}

/** Entidad que el Emisor puede proponer como AP, con su situación (HU-0.2). */
export interface Candidato {
  id: string
  nombre: string
  codigo: string
  tipo: string
  bloqueo: string | null
  otrosEtfs: number
}

export type VistaAutorizaciones = 'PENDIENTES' | 'RESUELTAS'
export type Decision = 'APROBAR' | 'RECHAZAR'

export interface ApsRepository {
  deEtf(etfId: string): Promise<Autorizacion[]>
  candidatos(etfId: string, texto: string): Promise<Candidato[]>
  solicitar(etfId: string, entidadId: string): Promise<Autorizacion>
  cancelarSolicitud(id: string): Promise<void>
  revocar(id: string): Promise<void>
  marcarRechazoVisto(id: string): Promise<void>
  autorizaciones(vista: VistaAutorizaciones): Promise<Autorizacion[]>
  resolver(id: string, decision: Decision, motivo?: string): Promise<Autorizacion>
  /** Contador de pendientes de Caja para el menú (doc 01 §4). */
  pendientesCaja(): Promise<number>
}
