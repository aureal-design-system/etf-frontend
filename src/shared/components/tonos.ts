import type { DefEstado, Tono } from '../../domain/catalogo'

/** Tono → color del Tag del kit + ícono base (Material Symbols). */
export const TONOS: Record<Tono, { color: string; icono: string }> = {
  neutral: { color: 'blue', icono: 'radio_button_unchecked' },
  info: { color: 'light-blue', icono: 'schedule' },
  success: { color: 'green', icono: 'check_circle' },
  warning: { color: 'yellow', icono: 'warning' },
  attention: { color: 'orange', icono: 'event_repeat' },
  danger: { color: 'red', icono: 'error' },
  muted: { color: 'gray', icono: 'block' },
}

export const SEVERIDADES = {
  danger: { label: 'Crítica', icono: 'error', tono: 'danger' },
  warning: { label: 'Atención', icono: 'warning', tono: 'warning' },
  info: { label: 'Informativa', icono: 'info', tono: 'info' },
  success: { label: 'Resuelta', icono: 'check_circle', tono: 'success' },
} satisfies Record<string, DefEstado>

