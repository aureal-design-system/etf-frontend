/**
 * MOCK: envoltorio de cada endpoint.
 *
 * Simula la latencia, resuelve la sesión del pedido (salvo en los
 * endpoints públicos), lee el cuerpo JSON y traduce los `EtfError` al
 * contrato de error de la API. Un handler sólo devuelve datos o lanza.
 */
import { HttpResponse, type HttpResponseResolver } from 'msw'
import { env } from '../../core/env'
import type { ContextoAcceso } from '../../domain/access/permissions'
import { respuestaDeError } from './errors'
import { sesionDe } from './session'
import { latencia } from './simulation'

/** Ruta completa de un endpoint de la API (`/api/...`). */
export const api = (ruta: string) => `${env.API_BASE}${ruta}`

export interface Pedido {
  request: Request
  params: Record<string, string>
  query: URLSearchParams
  body: any
  session: ContextoAcceso
}

interface Opciones {
  /** Latencia simulada (ms). */
  ms?: number
  /** Sin sesión: login y controles de simulación. */
  publico?: boolean
}

export function ruta(fn: (p: Pedido) => unknown, { ms = 350, publico = false }: Opciones = {}): HttpResponseResolver {
  return async ({ request, params }) => {
    if (ms) await latencia(ms)
    try {
      const session = publico ? null : sesionDe(request)
      const body = ['POST', 'PUT', 'PATCH'].includes(request.method) ? await request.json().catch(() => ({})) : null
      const query = new URL(request.url).searchParams
      const resultado = await fn({ request, params: params as Record<string, string>, query, body, session })
      if (resultado === undefined) return new HttpResponse(null, { status: 204 })
      if (resultado instanceof Response) return resultado
      return HttpResponse.json(resultado as any)
    } catch (error) {
      return respuestaDeError(error)
    }
  }
}
