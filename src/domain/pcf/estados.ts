/** Estados del PCF y de su distribución a BYMA (doc 03). */
import type { DefEstado } from '../catalogo'

export const ESTADOS_PCF = {
  VALIDO: { label: 'Válido', tono: 'success', icono: 'check_circle', habilitaOrdenes: true },
  RECHAZADO: { label: 'Rechazado', tono: 'danger', icono: 'cancel', habilitaOrdenes: false },
  REEMPLAZADO: { label: 'Reemplazado', tono: 'muted', icono: 'history', habilitaOrdenes: false },
  SIN_PCF: { label: 'Sin PCF publicado', tono: 'warning', icono: 'warning', habilitaOrdenes: false },
} satisfies Record<string, DefEstado & { habilitaOrdenes: boolean }>

/** Etapa de la jornada en la que se publicó el PCF (Analista Funcional, V2 del AP). */
export const ETAPAS_PCF = {
  INICIO_JORNADA: { label: 'Inicio jornada' },
  FIN_JORNADA: { label: 'Fin jornada' },
} satisfies Record<string, { label: string }>

/** HU-1.3: distribución a BYMA, mostrada aparte de la validación. */
export const ESTADOS_DISTRIBUCION = {
  DISTRIBUIDO: { label: 'Distribuido a BYMA', tono: 'success', icono: 'cloud_done' },
  PENDIENTE: { label: 'Distribución pendiente', tono: 'info', icono: 'cloud_sync' },
  ERROR: { label: 'Error de distribución', tono: 'danger', icono: 'cloud_off' },
} satisfies Record<string, DefEstado>

