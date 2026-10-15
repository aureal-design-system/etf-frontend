/**
 * Reglas de órdenes y de la jornada — funciones puras (F04, F05, HU-2.x).
 * Las usan el formulario (feedback inmediato) y el mock (que imita al
 * backend). Al integrar, el front sigue validando, pero decide el backend.
 */
import { REGLAS } from '../config/businessRules'
import { esHabil, feriadoDe, siguienteHabil, anteriorHabil } from './calendario'
import { enHora, fmtDiaCorto, fmtDuracion, isoFecha, minutosDe } from './format'

/* ─── Jornada ─────────────────────────────────────────────────────── */

/**
 * Estado de la ventana de carga de órdenes del día (doc 03 §6).
 * fase: NO_HABIL · PRE_APERTURA · ABIERTA · VINCULANTE
 */
export function ventanaDe(ahora) {
  const fecha = isoFecha(ahora)
  const proxima = siguienteHabil(fecha)
  if (!esHabil(fecha)) {
    return { fase: 'NO_HABIL', fecha, proxima, feriado: feriadoDe(fecha), abierta: false }
  }
  const apertura = enHora(fecha, REGLAS.VENTANA_APERTURA)
  const cierre = enHora(fecha, REGLAS.VENTANA_CIERRE)
  const base = { fecha, proxima, apertura, cierre }
  if (ahora < apertura) return { ...base, fase: 'PRE_APERTURA', abierta: false, faltaMs: apertura - ahora }
  if (ahora < cierre) {
    const restanteMs = cierre - ahora
    return {
      ...base,
      fase: 'ABIERTA',
      abierta: true,
      restanteMs,
      porCerrar: restanteMs <= REGLAS.AVISO_CIERRE_MIN * 60000,
    }
  }
  return { ...base, fase: 'VINCULANTE', abierta: false }
}

/**
 * Ciclo de liquidación de T1 para las órdenes del día hábil anterior.
 * fase: NO_HABIL · ANTES · EN_CURSO · POST_CICLO · TERMINADO
 */
export function cicloDe(ahora) {
  const fecha = isoFecha(ahora)
  if (!esHabil(fecha)) return { fase: 'NO_HABIL', fecha }
  const m = ahora.getHours() * 60 + ahora.getMinutes()
  const t0 = anteriorHabil(fecha)
  if (m < minutosDe(REGLAS.CICLO_INICIO)) return { fase: 'ANTES', fecha, t0 }
  if (m < minutosDe(REGLAS.CICLO_FIN)) return { fase: 'EN_CURSO', fecha, t0 }
  if (m < minutosDe(REGLAS.POST_CICLO_FIN)) return { fase: 'POST_CICLO', fecha, t0 }
  return { fase: 'TERMINADO', fecha, t0 }
}

/** Texto de la jornada, al pie del Sidebar (doc 03 §6). */
export function textoVentana(v) {
  switch (v.fase) {
    case 'NO_HABIL':
      return `Día no hábil${v.feriado ? ` (${v.feriado.nombre})` : ''}. La próxima jornada es el ${fmtDiaCorto(v.proxima)}.`
    case 'PRE_APERTURA':
      return `Las órdenes se habilitan a las ${REGLAS.VENTANA_APERTURA}.`
    case 'ABIERTA':
      return v.porCerrar
        ? `La ventana cierra a las ${REGLAS.VENTANA_CIERRE}: faltan ${fmtDuracion(v.restanteMs)}.`
        : `Ventana abierta hasta las ${REGLAS.VENTANA_CIERRE}.`
    case 'VINCULANTE':
      return 'Las órdenes de hoy ya son vinculantes.'
    default:
      return ''
  }
}

export function textoCiclo(c) {
  if (c.fase === 'EN_CURSO') return `Ciclo de liquidación en curso (${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}).`
  if (c.fase === 'POST_CICLO') return `Post-ciclo: distribución y cancelación de unidades (hasta las ${REGLAS.POST_CICLO_FIN}).`
  return null
}

export const isWithinWindow = (ahora) => ventanaDe(ahora).abierta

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
