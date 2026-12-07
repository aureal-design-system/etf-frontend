/**
 * Cliente HTTP — doc 02 §3.3.
 *
 * `fetch` a `/api` (proxy de Vite a localhost:8080; con mocks, lo
 * intercepta MSW) con el token y el rol activo de la sesión. Normaliza
 * cualquier error (red, 5xx, 401, 403) al formato estándar
 * `{ message, status, code }` → `EtfError`.
 *
 * No conoce la sesión: la sesión le registra un proveedor de cabeceras
 * (`registrarCabeceras`). Así el cliente no depende de cómo se autentica.
 */
import { env } from '../env'
import { EtfError, type ErrorApi } from './errors'

const CODIGO_POR_HTTP: Record<number, string> = {
  401: 'ETF_UNAUTHORIZED',
  403: 'ETF_FORBIDDEN',
  404: 'ETF_NOT_FOUND',
  409: 'ETF_CONFLICT',
  503: 'ETF_UNAVAILABLE',
}

type ProveedorCabeceras = () => Record<string, string> | Promise<Record<string, string>>

let cabecerasDeSesion: ProveedorCabeceras = () => ({})

/** Lo registra la sesión: `Authorization` y `X-Etf-Rol` (rol activo, S8). */
export const registrarCabeceras = (fn: ProveedorCabeceras): void => {
  cabecerasDeSesion = fn
}

export type Query = Record<string, string | number | boolean | null | undefined>

function url(ruta: string, query?: Query): string {
  const params = new URLSearchParams()
  Object.entries(query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  })
  const qs = params.toString()
  return `${env.API_BASE}${ruta}${qs ? `?${qs}` : ''}`
}

interface OpcionesPedido {
  cuerpo?: unknown
  query?: Query
  como?: 'json' | 'texto'
  /** Cabeceras extra (p. ej. el token recién emitido, antes de guardar la sesión). */
  cabeceras?: Record<string, string>
}

async function pedir(metodo: string, ruta: string, { cuerpo, query, como = 'json', cabeceras }: OpcionesPedido = {}) {
  let respuesta: Response
  try {
    respuesta = await fetch(url(ruta, query), {
      method: metodo,
      headers: {
        Accept: como === 'json' ? 'application/json' : 'text/plain, text/csv',
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : null),
        ...(await cabecerasDeSesion()),
        ...cabeceras,
        // TODO-BACKEND: clave de idempotencia para registrar órdenes sin duplicar.
      },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new EtfError({ message: 'No hay conexión con el servidor.', code: 'ETF_NETWORK' })
  }

  if (!respuesta.ok) {
    const datos: Partial<ErrorApi> | null = await respuesta.json().catch(() => null)
    throw new EtfError({
      message: datos?.message ?? 'Ocurrió un error inesperado.',
      status: datos?.status ?? 'ERROR',
      code: datos?.code ?? CODIGO_POR_HTTP[respuesta.status] ?? (respuesta.status >= 500 ? 'ETF_UNAVAILABLE' : 'ETF_UNKNOWN'),
      httpStatus: respuesta.status,
      detalle: datos?.detalle,
    })
  }
  if (respuesta.status === 204) return null
  return como === 'texto' ? respuesta.text() : respuesta.json()
}

export const apiClient = {
  get: <T>(ruta: string, query?: Query, cabeceras?: Record<string, string>): Promise<T> => pedir('GET', ruta, { query, cabeceras }),
  getTexto: (ruta: string, query?: Query): Promise<string> => pedir('GET', ruta, { query, como: 'texto' }),
  post: <T>(ruta: string, cuerpo?: unknown): Promise<T> => pedir('POST', ruta, { cuerpo: cuerpo ?? {} }),
  put: <T>(ruta: string, cuerpo?: unknown): Promise<T> => pedir('PUT', ruta, { cuerpo: cuerpo ?? {} }),
  patch: <T>(ruta: string, cuerpo?: unknown): Promise<T> => pedir('PATCH', ruta, { cuerpo: cuerpo ?? {} }),
  del: <T>(ruta: string): Promise<T> => pedir('DELETE', ruta),
}

export type HttpClient = typeof apiClient
