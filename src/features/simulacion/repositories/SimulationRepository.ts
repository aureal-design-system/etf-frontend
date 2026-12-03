import type { TokenSesion } from '../../auth/repositories/AuthRepository'

/**
 * MOCK: controles de simulación del API mock (`/__sim/*`). No existen en
 * el backend: el feature sólo se monta con `VITE_USE_MOCKS=true`.
 */
export interface EstadoSimulacion {
  fallas: { carga: boolean; accion: boolean }
  atajos: { id: string; label: string; valor: string }[]
  escenarios: Record<string, { id: string; label: string }[]>
  /** Estados posibles del PCF de hoy de ARGBL y el elegido. */
  escenariosPcf: { id: string; label: string }[]
  escenarioPcf: string
  /** Si ya se eligió un horario o un evento: hasta entonces, sin alertas de estado. */
  avisos: boolean
}

export interface UsuarioDePrueba {
  username: string
  displayName: string
  resumen: string
  prueba: string
}

export interface SimulationRepository {
  estado(): Promise<EstadoSimulacion>
  moverReloj(cambio: { accion: 'set'; valor: string } | { accion: 'avanzar'; minutos: number } | { accion: 'reiniciar' }): Promise<void>
  reiniciar(): Promise<void>
  fallas(cambio: { carga?: boolean; accion?: boolean }): Promise<void>
  escenarioDeOrden(ordenId: string, escenario: string): Promise<void>
  escenarioPcf(escenario: string): Promise<void>
  usuarios(): Promise<{ password: string; usuarios: UsuarioDePrueba[] }>
  /** Entra con un usuario de prueba sin contraseña (documentación del design system). */
  loginComo(username: string): Promise<TokenSesion>
}
