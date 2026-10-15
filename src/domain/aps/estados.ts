/** Estados de una autorización de AP (supuesto S7, doc 03). */
import type { DefEstado } from '../catalogo'

export const ESTADOS_AUTORIZACION = {
  PENDIENTE_CAJA: { label: 'Pendiente de Caja', tono: 'info', icono: 'schedule' },
  ACTIVA: { label: 'Activa', tono: 'success', icono: 'check_circle' },
  RECHAZADA: { label: 'Rechazada por Caja', tono: 'danger', icono: 'cancel' },
  CANCELADA: { label: 'Solicitud cancelada', tono: 'muted', icono: 'block' },
  REVOCADA: { label: 'Revocada', tono: 'muted', icono: 'person_remove' },
} satisfies Record<string, DefEstado>

