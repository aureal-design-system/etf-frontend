/**
 * Roles del producto (doc 01). El rol no es del usuario: es de la
 * relación usuario + ETF (ver `permissions.ts`).
 */
export type Rol = 'EMISOR' | 'AP' | 'CAJA'

export interface RolInfo {
  label: string
  largo?: string
  articulo: string
  icono: string
}

export const ROLES: Record<Rol, RolInfo> = {
  EMISOR: { label: 'Emisor', articulo: 'el Emisor', icono: 'domain' },
  AP: { label: 'AP', largo: 'Participante Autorizado', articulo: 'el AP', icono: 'badge' },
  CAJA: { label: 'Caja', largo: 'Caja de Valores', articulo: 'Caja', icono: 'account_balance' },
}
