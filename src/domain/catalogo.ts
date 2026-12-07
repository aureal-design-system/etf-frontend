/**
 * Forma común de los catálogos de estados — doc 03.
 * Cada estado tiene tono + ícono + texto: el color nunca es el único
 * indicador (WCAG 1.4.1). El tono es semántico; el color lo decide la UI.
 *
 * TODO-BACKEND: los códigos son del front; alinear con los valores reales.
 * Donde el DDL v0 ya los define (PCF), se usan esos.
 */
export type Tono = 'neutral' | 'info' | 'success' | 'warning' | 'attention' | 'danger' | 'muted'

export interface DefEstado {
  label: string
  /** Etiqueta del badge cuando la completa no entra en un Tag. */
  corto?: string
  tono: Tono
  icono?: string
}
