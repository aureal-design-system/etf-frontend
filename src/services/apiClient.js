/**
 * Cliente HTTP — doc 02 §3.3.
 * `fetch` a `/api` (proxy de Vite a localhost:8080) con el token de la
 * sesión, que normaliza cualquier error (red, 5xx, 401, 403) al formato
 * estándar `{ message, status, code }`.
 *
 * Mientras `VITE_USE_MOCKS=true` nadie lo llama: queda listo para integrar.
 */
import { EtfError } from './errors'

const CODIGO_POR_HTTP = {
  401: 'ETF_UNAUTHORIZED',
  403: 'ETF_FORBIDDEN',
  404: 'ETF_NOT_FOUND',
  409: 'ETF_CONFLICT',
  503: 'ETF_UNAVAILABLE',
}

let obtenerToken = () => null
/** Lo registra `authService` para no acoplar el cliente al proveedor de identidad. */
export const registrarProveedorDeToken = (fn) => {
  obtenerToken = fn
}

async function pedir(metodo, ruta, cuerpo) {
  let respuesta
  try {
    const token = await obtenerToken()
    respuesta = await fetch(`/api${ruta}`, {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(cuerpo ? { 'Content-Type': 'application/json' } : null),
        ...(token ? { Authorization: `Bearer ${token}` } : null),
        // TODO-BACKEND: clave de idempotencia para registrar órdenes sin duplicar.
      },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    })
  } catch {
    throw new EtfError({ message: 'No hay conexión con el servidor.', code: 'ETF_NETWORK' })
  }

  const datos = await respuesta.json().catch(() => null)
  if (!respuesta.ok) {
    throw new EtfError({
      message: datos?.message ?? 'Ocurrió un error inesperado.',
      status: datos?.status ?? 'ERROR',
      code: datos?.code ?? CODIGO_POR_HTTP[respuesta.status] ?? (respuesta.status >= 500 ? 'ETF_UNAVAILABLE' : 'ETF_UNKNOWN'),
      httpStatus: respuesta.status,
    })
  }
  return datos
}

export const apiClient = {
  get: (ruta) => pedir('GET', ruta),
  post: (ruta, cuerpo) => pedir('POST', ruta, cuerpo),
  put: (ruta, cuerpo) => pedir('PUT', ruta, cuerpo),
  del: (ruta) => pedir('DELETE', ruta),
}
