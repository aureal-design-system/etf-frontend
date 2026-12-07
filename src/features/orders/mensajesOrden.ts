/**
 * Textos de la modal de orden en «Órdenes» (AP): «Próximo paso», nota del
 * pie, las dos confirmaciones (modificar · dar de baja) y los Toast
 * del resultado.
 *
 * Funciones puras, fuente única del copy de OrdenModal: la modal no arma
 * textos. Los Toast siguen el formato de los que ya existen en la sección
 * (NuevaOrdenModal: «Orden de creación #CR-0107 registrada.» + qué puede
 * hacer después). La cancelación del AP se llama «dar de baja» en todas
 * las pantallas de órdenes (modal, página del alta y detalle). También
 * vive acá el mensaje de una orden que no se puede abrir (404 / 403).
 *
 * Desvío pedido en el requerimiento de esta modal: el error de la acción
 * va en un Toast `negative` abajo a la derecha. La doc 03 §8 dice que los
 * errores van inline; acá se pidió explícitamente el Toast.
 */
import { textoDeError } from '../../core/http/errors'
import { REGLAS } from '../../domain/jornada/reglas'
import { TIPOS_ORDEN } from '../../domain/orders/estados'
import type { Orden, TipoOrden } from '../../domain/orders/types'
import type { DatosToast } from '../../shared/components/Toaster'
import { fmtEntero, fmtFecha, fmtHora } from '../../shared/format/format'

const CIERRE = REGLAS.VENTANA_CIERRE

/** «Orden de creación #CR-0107»: el mismo sujeto que el Toast de alta. */
const sujeto = (tipo: TipoOrden, id: string) => `Orden de ${TIPOS_ORDEN[tipo].label.toLowerCase()} #${id}`

const conPunto = (t: string) => (/[.!?]$/.test(t.trim()) ? t.trim() : `${t.trim()}.`)

const lista = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`)

/* ─── Contenido de la modal ─────────────────────────────────────────── */

/** Segundo dato del resumen, junto al Estado (Figma: «Próximo paso»). */
export function proximoPaso(orden: Orden, editable: boolean): { label: string; valor: string } {
  if (orden.derivada.estado === 'CANCELADA' && orden.canceladaAt) {
    return { label: 'Dada de baja', valor: `${fmtFecha(orden.canceladaAt)} a las ${fmtHora(orden.canceladaAt)}` }
  }
  if (editable) return { label: 'Próximo paso', valor: `Vinculante a las ${CIERRE} de T0` }
  return { label: 'Próximo paso', valor: orden.derivada.situacion }
}

/** Nota del pie según el modo: qué se puede hacer y hasta cuándo, o por qué ya no. */
export function notaDeOrden(orden: Orden, editable: boolean): string {
  if (orden.derivada.estado === 'CANCELADA') return 'La orden está dada de baja: no se procesa en T1.'
  if (editable) return `Podés modificarla o darla de baja hasta las ${CIERRE} de T0.`
  return `Es vinculante desde las ${CIERRE} de T0: ya no se puede modificar ni dar de baja.`
}

/* ─── Historial (ruedas anteriores, sólo consulta) ──────────────────── */

const LIQUIDADAS = ['LIQUIDADA', 'CERRADA']

/** Columna «Liquidación»: el día del ciclo T1, «Sin fondeo» si cayó, «—» si no se liquidó. */
export function liquidacionDeOrden(orden: Orden): string {
  const e = orden.derivada.estado
  if (LIQUIDADAS.includes(e)) return fmtFecha(orden.derivada.t1)
  if (e === 'CAIDA') return 'Sin fondeo'
  if (e === 'FALLA_TOTAL' || e === 'CANCELADA') return '—'
  return `${fmtFecha(orden.derivada.t1)} (prevista)`
}

/** Nota del pie del detalle en el historial: cómo terminó la orden. */
export function notaHistorial(orden: Orden): string {
  const e = orden.derivada.estado
  const t1 = fmtFecha(orden.derivada.t1)
  if (LIQUIDADAS.includes(e)) {
    return orden.tipo === 'CREACION'
      ? `Orden liquidada. Las unidades ETF se entregaron a tu comitente el ${t1}.`
      : `Orden liquidada. La canasta y el cash se acreditaron el ${t1}.`
  }
  if (e === 'CANCELADA') return 'La orden fue dada de baja: no se procesó en T1.'
  return orden.derivada.situacion
}

/* ─── Confirmaciones (Modal S warning) ──────────────────────────────── */

export interface CambiosPropuestos {
  id: string
  umcAntes: number
  umcDespues: number
  unidadesDespues: number
  /** Cash in lieu declarado (nominales por ticker); `null` en destrucción. */
  cilAntes: Record<string, number> | null
  cilDespues: Record<string, number> | null
  /** «Cash estimado a integrar» / «Cash estimado a recibir». */
  cashLabel: string
  cashTexto: string
}

export function confirmacionGuardar(c: CambiosPropuestos): { titulo: string; texto: string } {
  const partes: string[] = []
  if (c.umcAntes !== c.umcDespues) {
    partes.push(`Pasa de ${fmtEntero(c.umcAntes)} a ${fmtEntero(c.umcDespues)} UMC (${fmtEntero(c.unidadesDespues)} unidades ETF).`)
  }
  const orden = (d: Record<string, number>) => JSON.stringify(Object.entries(d).sort())
  if (c.cilAntes && c.cilDespues && orden(c.cilAntes) !== orden(c.cilDespues)) {
    const despues = Object.entries(c.cilDespues)
    partes.push(
      despues.length
        ? `Integra en efectivo ${lista(despues.map(([t, nom]) => `${fmtEntero(nom)} nominales de ${t}`))}.`
        : 'Ya no integra títulos en efectivo.',
    )
  }
  partes.push(`${c.cashLabel}: ${c.cashTexto}.`)
  partes.push(`Podés volver a modificarla hasta las ${CIERRE} de T0.`)
  return { titulo: `¿Modificar la orden ${c.id}?`, texto: partes.join(' ') }
}

export function confirmacionBaja(id: string): { titulo: string; texto: string } {
  return {
    titulo: `¿Dar de baja la orden ${id}?`,
    texto: `No se va a procesar en T1 y no se puede recuperar. Si la necesitás, podés cargar una nueva hasta las ${CIERRE} de T0.`,
  }
}

/* ─── Toast del resultado ───────────────────────────────────────────── */

export const toastGuardada = (tipo: TipoOrden, id: string, umc: number): DatosToast => ({
  estado: 'positive',
  titulo: `${sujeto(tipo, id)} modificada.`,
  texto: `Ahora es de ${fmtEntero(umc)} UMC. Podés modificarla o darla de baja hasta las ${CIERRE}.`,
})

export const toastDadaDeBaja = (tipo: TipoOrden, id: string): DatosToast => ({
  estado: 'positive',
  titulo: `${sujeto(tipo, id)} dada de baja.`,
  texto: 'No se va a procesar en T1.',
})

/** ¿La acción falló porque la orden ya es vinculante (pasaron las 18:00 de T0)? */
const esVinculante = (error: any) => error?.code === 'ETF_ORDER_BINDING'

export function toastDeError(accion: 'guardar' | 'baja', id: string, error: any): DatosToast {
  if (esVinculante(error)) {
    return {
      estado: 'negative',
      titulo: `La orden #${id} ya es vinculante.`,
      texto: `Pasaron las ${CIERRE} de T0: ya no se puede modificar ni dar de baja.`,
    }
  }
  return {
    estado: 'negative',
    titulo: accion === 'baja' ? `No pudimos dar de baja la orden #${id}.` : `No pudimos modificar la orden #${id}.`,
    texto: `${conPunto(textoDeError(error))} La orden no cambió: probá de nuevo.`,
  }
}

/* ─── Orden que no se puede abrir (detalle) ─────────────────────────── */

/**
 * ¿La orden no existe o no está en el alcance del usuario (404 o 403)? Las
 * dos respuestas se cuentan IGUAL (F06: «sin revelar si existe»): si el
 * mensaje cambiara entre una y otra, probando números se sabría qué órdenes
 * hay en otros ETF. Y no se ofrece «Reintentar»: volver a pedirla da lo
 * mismo. «Reintentar» queda para la red y los 5xx.
 */
export const esOrdenFueraDeAlcance = (error: any) =>
  ['ETF_NOT_FOUND', 'ETF_FORBIDDEN'].includes(error?.code) || [403, 404].includes(error?.httpStatus)

export const ordenFueraDeAlcance = (id: string) => ({
  titulo: `No encontramos la orden ${id} en tu alcance.`,
  texto: 'Revisá el número: puede que no exista o que sea de un ETF o un AP que no podés ver con tu rol actual. En «Órdenes» están todas las que podés consultar.',
})
