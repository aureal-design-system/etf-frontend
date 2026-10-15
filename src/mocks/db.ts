/**
 * MOCK: estado mutable de la demo (órdenes, autorizaciones, PCF cargados,
 * notificaciones leídas). Vive en memoria y se guarda en sessionStorage
 * para que las acciones sobrevivan a un recargo. «Reiniciar simulación»
 * lo vuelve a los datos iniciales. Se elimina al integrar.
 */
import { AUTORIZACIONES_INICIALES } from './authorizations'
import { ORDENES_INICIALES } from './orders'
import { PCFS_INICIALES } from './pcf'

const CLAVE = 'etf.mock'
const VERSION = 3

const inicial = () => ({
  version: VERSION,
  ordenes: structuredClone(ORDENES_INICIALES),
  autorizaciones: structuredClone(AUTORIZACIONES_INICIALES),
  pcfsCargados: [],
  leidas: {}, // { [userId]: [notifId] }
  notificacionesExtra: [], // las generadas por acciones (aprobar, rechazar, solicitar…)
  /** MOCK: forzar errores para ver los estados de error en la demo. */
  fallas: { carga: false, accion: false },
  contadores: { CREACION: 14, DESTRUCCION: 6, AUT: 10, NOTIF: 1 },
})

function leer() {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CLAVE))
    if (guardado?.version === VERSION) return guardado
  } catch {
    /* sin storage */
  }
  return inicial()
}

let estado = leer()
const oyentes = new Set()
let revision = 0

function emitir() {
  revision += 1
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify(estado))
  } catch {
    /* modo privado */
  }
  oyentes.forEach((fn) => fn())
}

export const store = {
  get: () => estado,
  /** Aplica un cambio y avisa a los suscriptores. */
  mutar(fn) {
    fn(estado)
    emitir()
  },
  reiniciar() {
    estado = inicial()
    emitir()
  },
  subscribe(fn) {
    oyentes.add(fn)
    return () => oyentes.delete(fn)
  },
  revision: () => revision,
  /** Todos los PCF: los de la ingesta mock + los cargados por el Emisor. */
  pcfs: () => [...PCFS_INICIALES, ...estado.pcfsCargados],
  siguienteId(clave) {
    estado.contadores[clave] += 1
    return estado.contadores[clave]
  },
}
