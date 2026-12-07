/**
 * MOCK: contrato de error de la API (doc 02 §3.3).
 *
 * Los handlers lanzan `EtfError` (la misma clase que usa el front) y
 * `responder` la convierte en la respuesta HTTP que va a dar el backend:
 * `{ message, status, code, detalle }` con su status HTTP.
 */
import { HttpResponse } from 'msw'
import { EtfError, type ErrorApi } from '../../core/http/errors'

export const prohibido = (msg = 'No tenés permiso para ver esto con tu rol actual.') =>
  new EtfError({ message: msg, code: 'ETF_FORBIDDEN', httpStatus: 403 })

export const noEncontrado = (msg: string) => new EtfError({ message: msg, code: 'ETF_NOT_FOUND', httpStatus: 404 })

export const noAutenticado = (msg = 'Tu sesión venció.') => new EtfError({ message: msg, code: 'ETF_UNAUTHORIZED', httpStatus: 401 })

export const conflicto = (msg: string, detalle?: unknown) => new EtfError({ message: msg, code: 'ETF_CONFLICT', httpStatus: 409, detalle })

/** Error de regla de negocio: 422 con su código propio (ETF_OUT_OF_WINDOW, ETF_INVALID_UMC…). */
export const reglaDeNegocio = (code: string, msg: string, httpStatus = 422, detalle?: unknown) =>
  new EtfError({ message: msg, code, httpStatus, detalle })

export function respuestaDeError(error: unknown): Response {
  if (error instanceof EtfError) {
    const cuerpo: ErrorApi = { message: error.message, status: error.status, code: error.code, detalle: error.detalle }
    return HttpResponse.json(cuerpo, { status: error.httpStatus ?? 422 })
  }
  console.error('[mock] error no controlado', error)
  return HttpResponse.json({ message: 'Ocurrió un error inesperado.', status: 'ERROR', code: 'ETF_UNKNOWN' } satisfies ErrorApi, { status: 500 })
}
