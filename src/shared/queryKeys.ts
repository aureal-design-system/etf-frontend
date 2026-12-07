/**
 * Claves de caché genéricas (TanStack Query).
 *
 * Cada feature arma las suyas con `createQueryKeys('recurso')`: todas
 * empiezan con el recurso, así se puede invalidar un recurso entero
 * (`keys.all`) sin conocer sus variantes.
 *
 * El rol activo y el usuario NO van en la clave: al cambiar de rol o de
 * usuario se vacía la caché (ver `AuthProvider`).
 */
export function createQueryKeys<R extends string>(recurso: R) {
  return {
    all: [recurso] as const,
    list: (filtros: Record<string, unknown> = {}) => [recurso, 'list', filtros] as const,
    detail: (id: string | null | undefined) => [recurso, 'detail', id] as const,
    custom: (...partes: unknown[]) => [recurso, ...partes] as const,
  }
}
