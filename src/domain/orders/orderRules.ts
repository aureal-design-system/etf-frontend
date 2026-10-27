/**
 * Reglas de órdenes — funciones puras (F04, F05, HU-2.x).
 * Las usan el formulario (feedback inmediato) y el mock (que imita al
 * backend). Al integrar, el front sigue validando, pero decide el backend.
 */
import { REGLAS } from '../jornada/reglas'
import { ESTADOS_EN_CURSO } from './estados'
import { siguienteHabil } from '../jornada/calendario'
import { enHora } from '../../shared/format/format'

/* ─── Orden ───────────────────────────────────────────────────────── */

/** T1 = el día hábil siguiente a T0. */
export const calcularT1 = (fechaT0) => siguienteHabil(fechaT0)

/** Momento en que la orden pasa a ser vinculante (HU-2.5, S1). */
export const momentoVinculante = (orden) => enHora(orden.fechaT0, REGLAS.VENTANA_CIERRE)

/** ¿La orden ya es vinculante? */
export const isBinding = (orden, ahora) => ahora >= momentoVinculante(orden)

/** ¿Se puede modificar / cancelar? (S2 + HU-2.5) */
export function puedeEditar(orden, estado, ahora) {
  if (estado === 'CANCELADA') return { puede: false, motivo: 'La orden está dada de baja.' }
  if (isBinding(orden, ahora) || estado !== 'REGISTRADA') {
    return { puede: false, motivo: `La orden es vinculante desde las ${REGLAS.VENTANA_CIERRE} y ya no se puede modificar.` }
  }
  return { puede: true, motivo: null }
}

/**
 * Columna «Edición» del listado (S2 + HU-2.5): si el AP todavía puede
 * modificarla o darla de baja, o si ya es vinculante.
 */
export function edicionDeOrden(orden, estado, ahora: Date): { editable: boolean; texto: string } {
  // Dada de baja: no hay edición que mostrar (Figma 07h, «—» en la columna).
  if (estado === 'CANCELADA') return { editable: false, texto: '—' }
  return puedeEditar(orden, estado, ahora).puede
    ? { editable: true, texto: `Editable hasta ${REGLAS.VENTANA_CIERRE}` }
    : { editable: false, texto: 'Vinculante' }
}

/**
 * ¿La orden es «de» la jornada `fecha`? (F06 §2, el «Órdenes de hoy» del
 * Inicio). Las de esa T0 y, si `fecha` es hoy, las de ruedas anteriores que
 * siguen en curso (una creación diferida, una canasta por matchear). La
 * misma regla cuenta el Inicio (mock del backend) y filtra la tabla de
 * Órdenes: si no, el contador y la tabla no coincidirían.
 */
export function esOrdenDelDia(orden: { fechaT0: string }, estado: string, fecha: string, hoy: string): boolean {
  if (orden.fechaT0 === fecha) return true
  return fecha === hoy && orden.fechaT0 < fecha && ESTADOS_EN_CURSO.includes(estado)
}

/** HU-2.2: cantidad entera de UMC, > 0. Devuelve el mensaje del catálogo o null. */
export function validateUmc(valor) {
  const texto = String(valor ?? '').trim()
  if (!texto) return 'Ingresá la cantidad de UMC.'
  if (!/^\d+$/.test(texto) || Number(texto) <= 0) return 'La cantidad tiene que ser un número entero mayor a cero.'
  if (Number(texto) > 9999) return 'La cantidad supera el máximo admitido por orden (9.999 UMC).'
  return null
}

/**
 * Sentido del cash component (F04 §5, F05).
 * `cashPorUmc` > 0 → en creación lo paga el AP; en destrucción lo recibe.
 */
export function sentidoCash(tipo, cashTotal) {
  const aCargoDelAp = tipo === 'CREACION' ? cashTotal > 0 : cashTotal < 0
  return {
    monto: Math.abs(cashTotal),
    aCargoDelAp,
    texto: cashTotal === 0 ? 'sin cash component' : aCargoDelAp ? 'a cargo del AP' : 'a favor del AP',
  }
}

/** Resumen estimado de la orden con los valores del PCF (F04 §5, F05 §5). */
export function estimarOrden(valuacion, tipo, umc) {
  const n = Number(umc) || 0
  const cashTotal = valuacion.cashComponentPorUmc * n
  return {
    umc: n,
    unidades: n * valuacion.unidadesPorUmc,
    valorCanasta: valuacion.valorCanasta * n,
    cash: sentidoCash(tipo, cashTotal),
    canasta: valuacion.filas.map((e) => ({
      ticker: e.ticker,
      descripcion: e.descripcion,
      nominal: e.nominalPorUmc == null ? null : e.nominalPorUmc * n,
      integrableCash: e.integrableCash,
    })),
  }
}

/* ─── Cash in lieu (HU-5.1, decisión de negocio 16/10/2026) ───────────
 * El AP DECLARA cuántos nominales de cada especie sustituible integra en
 * cash en lugar de entregarlos en especie; el SISTEMA calcula el monto:
 * nominales × precio de cierre de T0, con el margen de la especie que
 * fija el PCF. Sólo en creación (en destrucción la canasta se entrega
 * completa en especie). */

/** Nominales en cash por ticker, tal como los declara el AP. */
export type CashInLieuDeclarado = Record<string, number>

interface EspecieConPrecio {
  ticker: string
  integrableCash: boolean
  nominalPorUmc: number | null
  precioCierre: number
  margen: number | null
}

const redondear2 = (n: number) => Math.round(n * 100) / 100

/** Monto en cash de `nominales` de una especie: nominales × cierre T0 × (1 + margen). */
export function montoCashInLieu(especie: EspecieConPrecio, nominales: number): number {
  return redondear2(nominales * especie.precioCierre * (1 + (especie.margen ?? 0) / 100))
}

/** Nominales de la especie en la orden: nominal por UMC × UMC (el tope del cash in lieu). */
export const nominalesDeLaOrden = (especie: EspecieConPrecio, umc: number) => (especie.nominalPorUmc ?? 0) * (Number(umc) || 0)

/**
 * Cash in lieu declarado por el AP (RN-06, docs/reglas-de-negocio.md): por
 * cada título elegido, los nominales que escribió. Devuelve la forma del
 * contrato (`nominales` por ticker). Un valor a medio escribir o vacío no
 * entra: el cash estimado sólo suma lo que ya es un número.
 */
export function declaradoDesdeNominales(titulos: string[], nominales: Record<string, string>): CashInLieuDeclarado {
  return Object.fromEntries(
    titulos.map((t) => [t, (nominales[t] ?? '').trim()]).filter(([, v]) => /^\d+$/.test(v) && Number(v) > 0).map(([t, v]) => [t, Number(v)]),
  )
}

/**
 * Errores por título elegido (RN-06): los nominales son obligatorios, un
 * entero mayor a cero y como máximo los de la orden (nominal por UMC × UMC).
 * Vacío si todo está bien.
 */
export function validarNominalesPorTitulo(
  filas: EspecieConPrecio[],
  umc: number,
  titulos: string[],
  nominales: Record<string, string>,
): Record<string, string> {
  const errores: Record<string, string> = {}
  titulos.forEach((t) => {
    const texto = (nominales[t] ?? '').trim()
    if (!texto) errores[t] = 'Ingresá cuántos nominales integrás en efectivo.'
    else if (!/^\d+$/.test(texto)) errores[t] = 'Tiene que ser un número entero de nominales.'
    else if (Number(texto) === 0) errores[t] = 'Tiene que ser mayor a cero.'
  })
  const rango = validarCashInLieu(filas, umc, declaradoDesdeNominales(titulos, nominales))
  return { ...rango, ...errores }
}

/** Errores por ticker (vacío si todo está bien). */
export function validarCashInLieu(filas: EspecieConPrecio[], umc: number, declarado: CashInLieuDeclarado): Record<string, string> {
  const errores: Record<string, string> = {}
  Object.entries(declarado).forEach(([ticker, nominales]) => {
    if (!nominales) return
    const especie = filas.find((e) => e.ticker === ticker)
    if (!especie || !especie.integrableCash) errores[ticker] = `${ticker} no es sustituible según el PCF de T0.`
    else if (!Number.isInteger(nominales) || nominales < 0) errores[ticker] = 'Tiene que ser un número entero de nominales.'
    else if (nominales > nominalesDeLaOrden(especie, umc)) errores[ticker] = `Máximo ${nominalesDeLaOrden(especie, umc).toLocaleString('es-AR')} nominales (los de la orden).`
  })
  return errores
}

/**
 * Cash a integrar en una creación: el cash component más el cash in lieu
 * de lo declarado. `porEspecie` desglosa el monto de cada especie.
 */
export function estimarCashConCashInLieu(
  valuacion: { cashComponentPorUmc: number; filas: EspecieConPrecio[] },
  umc: number,
  declarado: CashInLieuDeclarado,
): { cashComponent: number; cashInLieu: number; total: number; porEspecie: { ticker: string; nominales: number; monto: number }[] } {
  const n = Number(umc) || 0
  const cashComponent = valuacion.cashComponentPorUmc * n
  const porEspecie = valuacion.filas
    .filter((e) => e.integrableCash && declarado[e.ticker] > 0)
    .map((e) => ({ ticker: e.ticker, nominales: declarado[e.ticker], monto: montoCashInLieu(e, declarado[e.ticker]) }))
  const cashInLieu = porEspecie.reduce((s, e) => s + e.monto, 0)
  return { cashComponent, cashInLieu, total: redondear2(cashComponent + cashInLieu), porEspecie }
}
