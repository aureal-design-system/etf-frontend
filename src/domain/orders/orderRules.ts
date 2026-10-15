/**
 * Reglas de órdenes — funciones puras (F04, F05, HU-2.x).
 * Las usan el formulario (feedback inmediato) y el mock (que imita al
 * backend). Al integrar, el front sigue validando, pero decide el backend.
 */
import { REGLAS } from '../jornada/reglas'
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
  if (estado === 'CANCELADA') return { puede: false, motivo: 'La orden está cancelada.' }
  if (isBinding(orden, ahora) || estado !== 'REGISTRADA') {
    return { puede: false, motivo: `La orden es vinculante desde las ${REGLAS.VENTANA_CIERRE} y ya no se puede modificar.` }
  }
  return { puede: true, motivo: null }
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

/**
 * Cash a integrar en una creación con cash in lieu (HU-5.1): el cash
 * component más el valor de integración en cash (cierre T0 + margen) de
 * las especies sustituibles que el AP elige integrar en $ en lugar de en
 * especie. En destrucción no aplica cash in lieu.
 */
export function estimarCashConCashInLieu(
  valuacion: { cashComponentPorUmc: number; filas: { ticker: string; integrableCash: boolean; valorCash: number | null }[] },
  umc: number,
  tickers: string[],
): { cashComponent: number; cashInLieu: number; total: number } {
  const n = Number(umc) || 0
  const cashComponent = valuacion.cashComponentPorUmc * n
  const cashInLieu = valuacion.filas
    .filter((e) => e.integrableCash && tickers.includes(e.ticker))
    .reduce((s, e) => s + (e.valorCash ?? 0) * n, 0)
  return { cashComponent, cashInLieu, total: Math.round((cashComponent + cashInLieu) * 100) / 100 }
}
