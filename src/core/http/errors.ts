/**
 * Error estándar del backend — doc 02 §3.3: `{ message, status, code }`.
 * El cliente HTTP normaliza cualquier error (red, 5xx, 401, 403) a esta
 * forma, y el mock (MSW) responde con el mismo contrato para poder ver
 * los estados de error en la demo.
 *
 * TODO-BACKEND: alinear los códigos con el catálogo `EtfErrorCodes`.
 */
export type CodigoError =
  | 'ETF_NETWORK'
  | 'ETF_UNAVAILABLE'
  | 'ETF_UNAUTHORIZED'
  | 'ETF_FORBIDDEN'
  | 'ETF_NOT_FOUND'
  | 'ETF_CONFLICT'
  | 'ETF_ORDER_BINDING'
  | 'ETF_UNKNOWN'
  | (string & {})

/** El cuerpo de error que devuelve la API. */
export interface ErrorApi {
  message: string
  status?: string
  code?: CodigoError
  detalle?: unknown
}

interface DatosError {
  message?: string
  status?: string
  code?: CodigoError
  httpStatus?: number
  detalle?: any
}

export class EtfError extends Error {
  status: string
  code: CodigoError
  httpStatus?: number
  detalle?: any
  /** Id de referencia para soporte (ETF_UNKNOWN). */
  referencia: string

  constructor({ message, status = 'ERROR', code = 'ETF_UNKNOWN', httpStatus, detalle }: DatosError = {}) {
    super(message)
    this.name = 'EtfError'
    this.status = status
    this.code = code
    this.httpStatus = httpStatus
    this.detalle = detalle
    this.referencia = `REF-${Date.now().toString(36).toUpperCase()}`
  }
}

/** Doc 03 §7 «Errores de sistema»: texto en pantalla + acción ofrecida, por `code`. */
export const MENSAJES_ERROR: Record<string, { texto: string; accion: string }> = {
  ETF_NETWORK: { texto: 'No hay conexión con el servidor. Revisá tu conexión.', accion: 'Reintentar' },
  ETF_UNAVAILABLE: { texto: 'El servicio no está disponible en este momento.', accion: 'Reintentar' },
  ETF_UNAUTHORIZED: { texto: 'Tu sesión venció.', accion: 'Ingresar de nuevo' },
  ETF_FORBIDDEN: { texto: 'No tenés permiso para ver esto con tu rol actual.', accion: 'Volver al panel' },
  ETF_NOT_FOUND: { texto: 'No encontramos lo que buscás.', accion: 'Volver' },
  ETF_CONFLICT: { texto: 'Otra persona o el sistema cambió este dato. Actualizá para ver la versión actual.', accion: 'Actualizar' },
  ETF_ORDER_BINDING: { texto: 'La orden ya es vinculante y no se puede modificar.', accion: 'Ver detalle' },
  ETF_UNKNOWN: { texto: 'Ocurrió un error inesperado.', accion: 'Reintentar' },
}

/** El texto propio del front para un error: el de la regla si lo trae, si no el del catálogo. */
export function textoDeError(error: Partial<EtfError> | null | undefined): string {
  if (!error) return ''
  if (error.code && error.message && !['ETF_NETWORK', 'ETF_UNAVAILABLE', 'ETF_UNKNOWN'].includes(error.code)) {
    return error.message
  }
  const base = MENSAJES_ERROR[error.code ?? 'ETF_UNKNOWN'] ?? MENSAJES_ERROR.ETF_UNKNOWN
  return error.code === 'ETF_UNKNOWN' || !error.code ? `${base.texto} Referencia: ${error.referencia ?? '—'}.` : base.texto
}
