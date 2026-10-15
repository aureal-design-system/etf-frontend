/**
 * ETF activo: el último ETF que el usuario eligió (PCF, alta de órdenes).
 * Las pantallas que necesitan un ETF y no lo traen en la URL arrancan
 * con este. Se recuerda en la pestaña (sessionStorage).
 */
import { useCallback, useSyncExternalStore } from 'react'

const CLAVE = 'etf.activo'
const oyentes = new Set<() => void>()

function leer(): string | null {
  try {
    return sessionStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

let actual = leer()

export function elegirEtfActivo(etfId: string | null) {
  actual = etfId
  try {
    if (etfId) sessionStorage.setItem(CLAVE, etfId)
    else sessionStorage.removeItem(CLAVE)
  } catch {
    /* sin storage */
  }
  oyentes.forEach((fn) => fn())
}

const suscribir = (fn: () => void) => {
  oyentes.add(fn)
  return () => {
    oyentes.delete(fn)
  }
}

/** `[etfActivo, elegir]`. `disponibles`: si el activo no está entre ellos, se ignora. */
export function useEtfActivo(disponibles?: string[]): [string | null, (etfId: string | null) => void] {
  const etf = useSyncExternalStore(suscribir, () => actual)
  const valido = etf && (!disponibles || disponibles.includes(etf)) ? etf : null
  return [valido, useCallback(elegirEtfActivo, [])]
}
