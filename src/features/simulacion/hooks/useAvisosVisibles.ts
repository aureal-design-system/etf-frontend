/**
 * ¿Se muestran las alertas de estado de las pantallas?
 *
 * MOCK (pedido del usuario): en la demo, todas las pantallas arrancan sin
 * alertas; aparecen cuando se elige un horario o un evento en «Hora
 * simulada» (atajos, avanzar la hora, estado del PCF de ARGBL), y se van
 * con «Reiniciar simulación». Con backend real (sin mocks) se ven siempre.
 *
 * Alcanza a los avisos de estado de cada pantalla (notificaciones
 * críticas, franja del PCF, estado de la orden, monitor de liquidación…).
 * No a los errores (carga fallida, sin conexión) ni a las validaciones de
 * un formulario o de una modal: esos responden a lo que hace el usuario.
 */
import { env } from '../../../core/env'
import { useEstadoSimulacion } from './useSimulacion'

export function useAvisosVisibles(): boolean {
  const estado = useEstadoSimulacion({ enabled: env.USE_MOCKS })
  if (!env.USE_MOCKS) return true
  return estado.data?.avisos === true
}
