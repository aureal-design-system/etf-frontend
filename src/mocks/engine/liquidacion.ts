/**
 * MOCK: simulación del ciclo de liquidación (F07 «Simulación en modo mock»).
 * Se elimina al integrar: con backend, el estado de cada orden y de cada
 * instrucción llega del orquestador.
 *
 * Deriva, para una orden y una hora, su estado, su historial, la
 * coreografía de instrucciones (Visión §6.3–6.4, Manual §2.4 y §3.3),
 * la situación actual en lenguaje simple y los datos de excepción
 * (diferimiento, reprogramación, verificación, cash in lieu).
 *
 * TODO-BACKEND: la lista concreta de instrucciones de cada orden viene
 * del backend; acá se genera a partir de estas plantillas.
 */
import { REGLAS } from '../../domain/jornada/reglas'
import { habilesEntre, siguienteHabil, sumarHabiles } from '../../domain/jornada/calendario'
import { enHora, fmtDiaCorto, fmtFecha, fmtFechaCorta, fmtHora, fmtMonto, fmtEntero, isoFecha, isoFechaHora } from '../../shared/format/format'
import { calcularT1, momentoVinculante, montoCashInLieu, sentidoCash } from '../../domain/orders/orderRules'

export const ESCENARIOS = {
  CREACION: [
    { id: 'NORMAL', label: 'Liquidación normal' },
    { id: 'FALTA_FONDEO', label: 'Falta de fondeo' },
    { id: 'FALTANTE_NO_SUSTITUIBLE', label: 'Faltante no sustituible' },
    { id: 'FALLA_TOTAL', label: 'Falla total' },
  ],
  DESTRUCCION: [
    { id: 'NORMAL', label: 'Liquidación normal' },
    { id: 'FALTA_FONDEO', label: 'Faltan unidades ETF del AP' },
    { id: 'FALLA_EMISOR', label: 'Falla del Emisor' },
  ],
}

/* Cuentas como las nombra el Monitor de T1 (Figma 2571:1807). */
const COMITENTE_AP = 'Comitente del AP'
const INTERMEDIACION = 'Intermediación'
const EMISION = 'Emisión'
const DEPOSITARIA = 'Depositaria del Emisor'

/* ─── Plantillas ──────────────────────────────────────────────────── */

/**
 * Cada paso: momentos de carga, match y liquidación ('T0 HH:mm' /
 * 'T1 HH:mm'), y opcionalmente cómo falla en el escenario.
 *
 * Los pasos y sus nombres son los del Monitor de T1 (Figma, sección
 * 2571:1807): creación en 5 pasos, destrucción en 4. «Cargada por»: AP,
 * Caja, Emisor o Sistema (las que arma Nasdaq solo, sin contraparte, no
 * tienen matching).
 *
 * `espera`: la instrucción quedó trabada esperando algo (lo dice la
 * columna Matching: «Esperando DFP», «Faltan unidades», «Falta fondeo»).
 * `bloqueada`: desde que se carga no avanza (la contraparte no llega).
 */
function pasosCreacion(o, escenario) {
  const fondeo = escenario === 'FALTA_FONDEO'
  const faltante = escenario === 'FALTANTE_NO_SUSTITUIBLE'
  const total = escenario === 'FALLA_TOTAL'
  return [
    {
      paso: 1,
      nombre: 'DFP · Entrega de canasta',
      cargadaPor: 'AP',
      origen: COMITENTE_AP,
      destino: INTERMEDIACION,
      especies: o.especies,
      cash: null,
      carga: total ? null : 'T1 10:00',
      match: 'T1 17:30',
      liq: faltante ? null : 'T1 17:40',
      discrepancia: faltante ? o.discrepancia : null,
      espera: 'Esperando RFP',
      falla: faltante ? { at: 'T1 20:30', estado: 'DIFERIDA' } : total ? { at: 'T1 18:30', estado: 'CANCELADA' } : null,
    },
    {
      paso: 2,
      nombre: 'RFP · Recepción de canasta',
      cargadaPor: 'Caja',
      origen: COMITENTE_AP,
      destino: INTERMEDIACION,
      especies: o.especies,
      cash: null,
      carga: 'T1 11:00',
      match: 'T1 17:30',
      liq: faltante || total ? null : 'T1 17:40',
      espera: 'Esperando DFP',
      bloqueada: faltante || total,
      falla: faltante ? { at: 'T1 20:30', estado: 'DIFERIDA' } : total ? { at: 'T1 18:30', estado: 'CANCELADA' } : null,
    },
    {
      paso: 3,
      nombre: 'Issuance · Emisión del ETF',
      cargadaPor: 'Sistema',
      origen: EMISION,
      destino: INTERMEDIACION,
      especies: null,
      unidades: o.unidades,
      cash: null,
      carga: faltante || total ? null : 'T1 17:40',
      match: null,
      liq: 'T1 18:30',
    },
    {
      paso: 4,
      nombre: 'DVP · Entrega del ETF contra cash',
      cargadaPor: 'Sistema',
      origen: INTERMEDIACION,
      destino: COMITENTE_AP,
      especies: null,
      unidades: o.unidades,
      cash: o.cash,
      carga: faltante || total ? null : 'T1 18:30',
      match: null,
      liq: fondeo ? null : 'T1 19:00',
      espera: fondeo ? 'Falta fondeo' : null,
      bloqueada: fondeo,
      falla: fondeo ? { at: 'T1 20:30', estado: 'DIFERIDA' } : null,
    },
    {
      paso: 5,
      nombre: 'ITC · Cash al Emisor',
      cargadaPor: 'Sistema',
      origen: INTERMEDIACION,
      destino: DEPOSITARIA,
      especies: null,
      cash: o.cash,
      carga: fondeo || faltante || total ? null : 'T1 20:30',
      match: null,
      liq: 'T1 20:45',
    },
  ]
}

function pasosDestruccion(o, escenario) {
  const emisor = escenario === 'FALLA_EMISOR'
  // Destrucción «falta de fondeo»: el AP no tiene las unidades ETF en su comitente.
  const unidades = escenario === 'FALTA_FONDEO'
  const falla = emisor || unidades
  return [
    {
      paso: 1,
      nombre: 'Entrega de unidades ETF',
      cargadaPor: 'AP',
      origen: COMITENTE_AP,
      destino: INTERMEDIACION,
      especies: null,
      unidades: o.unidades,
      cash: null,
      carga: 'T1 10:00',
      match: 'T1 17:30',
      liq: falla ? null : 'T1 17:50',
      espera: unidades ? 'Faltan unidades' : 'Esperando la canasta',
      bloqueada: falla,
      falla: falla ? { at: 'T1 20:30', estado: 'REPROGRAMADA' } : null,
    },
    {
      paso: 2,
      nombre: 'Entrega de canasta del Emisor',
      cargadaPor: 'Emisor',
      origen: DEPOSITARIA,
      destino: INTERMEDIACION,
      especies: o.especies,
      cash: null,
      carga: emisor ? null : 'T1 17:00',
      match: 'T1 17:30',
      liq: emisor ? null : 'T1 17:45',
      falla: emisor ? { at: 'T1 20:30', estado: 'REPROGRAMADA' } : null,
    },
    {
      paso: 3,
      nombre: 'Entrega de canasta al AP',
      cargadaPor: 'Sistema',
      origen: INTERMEDIACION,
      destino: COMITENTE_AP,
      especies: o.especies,
      cash: o.cash,
      carga: falla ? null : 'T1 18:40',
      match: null,
      liq: 'T1 19:00',
    },
    {
      paso: 4,
      nombre: 'Burn · Cancelación de unidades',
      cargadaPor: 'Sistema',
      origen: INTERMEDIACION,
      destino: null,
      especies: null,
      unidades: o.unidades,
      cash: null,
      carga: falla ? null : 'T1 20:30',
      match: null,
      liq: 'T1 21:00',
    },
  ]
}

/** Línea de estados de la orden por escenario: [momento, estado]. */
function lineaDeEstados(tipo, escenario) {
  if (tipo === 'CREACION') {
    const comun = [['T0 18:00', 'VINCULANTE'], ['T1 17:30', 'PENDIENTE_ENTREGA']]
    switch (escenario) {
      case 'FALTA_FONDEO':
        return [...comun, ['T1 17:40', 'CANASTA_MATCHEADA'], ['T1 18:30', 'ETF_EMITIDO'], ['T1 19:00', 'PENDIENTE_FONDEO'], ['T1 20:30', 'DIFERIDA']]
      case 'FALTANTE_NO_SUSTITUIBLE':
        return [...comun, ['T1 20:30', 'DIFERIDA']]
      case 'FALLA_TOTAL':
        return [...comun, ['T1 18:30', 'FALLA_TOTAL']]
      default:
        return [...comun, ['T1 17:40', 'CANASTA_MATCHEADA'], ['T1 18:30', 'ETF_EMITIDO'], ['T1 19:00', 'LIQUIDADA'], ['T1 20:45', 'CERRADA']]
    }
  }
  const comun = [['T0 18:00', 'VINCULANTE'], ['T1 17:30', 'PENDIENTE_VERIFICACION']]
  switch (escenario) {
    case 'FALLA_EMISOR':
      return [...comun, ['T1 20:30', 'REPROGRAMADA']]
    case 'FALTA_FONDEO':
      // Las unidades ETF del AP no llegan: la verificación queda esperándolas.
      return [...comun, ['T1 17:45', 'PENDIENTE_FONDEO'], ['T1 20:30', 'REPROGRAMADA']]
    default:
      return [...comun, ['T1 17:50', 'VERIFICADA'], ['T1 19:00', 'LIQUIDADA'], ['T1 21:00', 'CERRADA']]
  }
}

/* ─── Derivación ──────────────────────────────────────────────────── */

const momento = (fechas, ref) => {
  if (!ref) return null
  const [dia, hora] = ref.split(' ')
  return enHora(dia === 'T0' ? fechas.t0 : fechas.t1, hora)
}

function estadoInstruccion(paso, fechas, ahora) {
  const carga = momento(fechas, paso.carga)
  const match = momento(fechas, paso.match)
  const liq = momento(fechas, paso.liq)
  const falla = paso.falla ? momento(fechas, paso.falla.at) : null

  if (falla && ahora >= falla) {
    return {
      estado: paso.falla.estado,
      matching: paso.discrepancia ? 'DISCREPANCIA' : carga && ahora >= carga && match ? (ahora >= match && !paso.bloqueada ? 'MATCHEADA' : 'SIN_CONTRAPARTE') : null,
      cargadaAt: carga && ahora >= carga ? carga : null,
      trabada: Boolean(paso.bloqueada),
    }
  }
  if (!carga || ahora < carga) return { estado: 'NO_CARGADA', matching: null, cargadaAt: null }
  if (paso.bloqueada) return { estado: 'PENDIENTE', matching: match ? 'SIN_CONTRAPARTE' : null, cargadaAt: carga, trabada: true }
  if (paso.discrepancia && match && ahora >= match) return { estado: 'PENDIENTE', matching: 'DISCREPANCIA', cargadaAt: carga }
  if (match && ahora < match) return { estado: 'PENDIENTE', matching: 'SIN_CONTRAPARTE', cargadaAt: carga }
  if (!liq || ahora < liq) {
    return { estado: match ? 'MATCHEADA' : 'PENDIENTE', matching: match ? 'MATCHEADA' : null, cargadaAt: carga }
  }
  return { estado: 'LIQUIDADA', matching: match ? 'MATCHEADA' : null, cargadaAt: carga, liquidadaAt: liq }
}

/**
 * Deriva todo lo que la UI necesita de una orden a una hora dada.
 * @param ctx { pcf, etf, cuentaAp, nombreAp, ahora }
 */
export function derivarOrden(orden, ctx) {
  const { pcf, etf, ahora } = ctx
  const t0 = orden.fechaT0
  const t1 = calcularT1(t0)
  const fechas = { t0, t1 }
  const escenario = orden.escenario ?? 'NORMAL'
  const unidades = orden.umc * etf.unidadesPorUmc
  const cashTotal = (pcf?.cashComponentPorUmc ?? 0) * orden.umc
  const cash = sentidoCash(orden.tipo, cashTotal)
  const especiesNoSustituibles = (pcf?.composicion ?? []).filter((e) => !e.integrableCash)
  // `orden.diferencia` ({ ticker, faltan }): la canasta llegó con menos nominales de esa especie.
  const faltante = (orden.diferencia && pcf?.composicion.find((e) => e.ticker === orden.diferencia.ticker)) ?? especiesNoSustituibles[0]
  const pide = faltante ? faltante.nominalPorUmc * orden.umc : 0
  const faltan = Math.min(orden.diferencia?.faltan ?? pide, pide)
  const diferenciaCanasta =
    faltante && escenario === 'FALTANTE_NO_SUSTITUIBLE' ? { ticker: faltante.ticker, pide, entregado: pide - faltan, faltan } : null
  const discrepancia = faltante ? `Cantidad esperada ${fmtEntero(pide)} ${faltante.ticker}, recibida ${fmtEntero(pide - faltan)}.` : null

  const base = {
    t1,
    unidades,
    cash,
    cashTotal,
    especies: pcf?.composicion.length ?? 0,
    vinculanteAt: isoFechaHora(momentoVinculante(orden)),
  }

  // — Dada de baja por el AP (S2) —
  if (orden.canceladaAt) {
    return {
      ...base,
      estado: 'CANCELADA',
      instrucciones: [],
      historial: historialBase(orden).concat({
        estado: 'CANCELADA',
        at: orden.canceladaAt,
        origen: 'Usuario',
        detalle: `Cancelada por ${orden.canceladaPor ?? orden.registradaPor}.`,
      }),
      situacion: `Dada de baja por el AP el ${fmtFecha(orden.canceladaAt)} a las ${fmtHora(orden.canceladaAt)}. No genera instrucciones de liquidación.`,
      requiereAccionDe: [],
    }
  }

  // — Estado según la línea del escenario —
  const linea = lineaDeEstados(orden.tipo, escenario).map(([ref, estado]) => ({ at: momento(fechas, ref), estado }))
  let estado = 'REGISTRADA'
  linea.forEach((hito) => {
    if (ahora >= hito.at) estado = hito.estado
  })

  // — Diferimiento (HU-5.3): día N de 5 —
  let diferimiento = null
  if (estado === 'DIFERIDA') {
    const hoy = isoFecha(ahora)
    const dia = Math.max(1, habilesEntre(t1, hoy))
    const limite = sumarHabiles(t1, REGLAS.DIAS_DIFERIMIENTO - 1)
    const vencido = hoy > limite || (hoy === limite && ahora >= enHora(limite, REGLAS.CICLO_FIN))
    if (vencido) {
      estado = 'CAIDA'
      diferimiento = { dia: REGLAS.DIAS_DIFERIMIENTO, de: REGLAS.DIAS_DIFERIMIENTO, limite, caidaAt: `${limite}T${REGLAS.CICLO_FIN}` }
    } else {
      diferimiento = {
        dia: Math.min(dia, REGLAS.DIAS_DIFERIMIENTO),
        de: REGLAS.DIAS_DIFERIMIENTO,
        limite,
        proximoReintento: `${hoy === t1 || ahora >= enHora(hoy, REGLAS.CICLO_FIN) ? siguienteHabil(hoy) : hoy}T${REGLAS.CICLO_INICIO}`,
      }
    }
  }

  // — Reprogramación (HU-5.6) —
  let reprogramacion = null
  if (estado === 'REPROGRAMADA') {
    reprogramacion = {
      para: siguienteHabil(t1),
      parteFallida: escenario === 'FALLA_EMISOR' ? 'Emisor' : 'AP',
      original: orden.id,
    }
  }

  // — Instrucciones —
  const ctxPasos = {
    cuentaAp: ctx.cuentaAp,
    especies: base.especies,
    unidades,
    cash: cash.monto,
    cashAFavorAp: !cash.aCargoDelAp,
    discrepancia,
  }
  const pasos = orden.tipo === 'CREACION' ? pasosCreacion(ctxPasos, escenario) : pasosDestruccion(ctxPasos, escenario)
  const instrucciones = pasos.map((p) => {
    const st = estadoInstruccion(p, fechas, ahora)
    return {
      id: `${orden.id}-${p.paso}`,
      ordenId: orden.id,
      paso: p.paso,
      nombre: p.nombre,
      cargadaPor: p.cargadaPor,
      origen: p.origen,
      destino: p.destino,
      especies: p.especies,
      unidades: p.unidades ?? null,
      cash: p.cash,
      estado: st.estado,
      matching: st.matching,
      discrepancia: st.matching === 'DISCREPANCIA' ? p.discrepancia : null,
      // TODO-BACKEND: Nasdaq informa el motivo; acá sale de la plantilla.
      detalleMatching:
        st.matching === 'DISCREPANCIA' && diferenciaCanasta ? `Diferencia en ${diferenciaCanasta.ticker}` : st.trabada && p.espera ? p.espera : null,
      etfId: orden.etfId,
      cargadaAt: st.cargadaAt ? isoFechaHora(st.cargadaAt) : null,
      // Fecha y hora de la instrucción en el detalle de la orden (D2).
      liquidadaAt: st.liquidadaAt ? isoFechaHora(st.liquidadaAt) : null,
    }
  })

  // — Verificación de destrucción (HU-4.1) —
  let verificacion = null
  if (orden.tipo === 'DESTRUCCION' && ahora >= momento(fechas, 'T1 17:30')) {
    const canastaOk = escenario !== 'FALLA_EMISOR' && ahora >= momento(fechas, 'T1 17:45')
    const unidadesOk = escenario !== 'FALTA_FONDEO' && ahora >= momento(fechas, 'T1 17:30')
    verificacion = [
      { id: 'canasta', label: 'Canasta del Emisor conforme al PCF', ok: canastaOk, faltante: 'Falta la canasta del Emisor' },
      { id: 'unidades', label: `Unidades ETF del AP fondeadas (${fmtEntero(unidades)})`, ok: unidadesOk, faltante: 'Faltan las unidades ETF del AP' },
    ]
  }

  // — Cantidades de la entrega de canasta (HU-4.2) —
  let cantidades = null
  if (orden.tipo === 'DESTRUCCION' && pcf) {
    const recibioEmisor = escenario !== 'FALLA_EMISOR' && ahora >= momento(fechas, 'T1 18:00')
    cantidades = pcf.composicion.map((e) => {
      const solicitada = (e.nominalPorUmc ?? 0) * orden.umc
      const recibida = recibioEmisor ? solicitada : 0
      return { ticker: e.ticker, solicitada, recibida, entregada: Math.min(solicitada, recibida) }
    })
  }

  // — Cash in lieu (HU-5.1): desglose por especie en creación —
  let cashInLieu = null
  if (orden.tipo === 'CREACION' && pcf && ahora >= momento(fechas, 'T1 17:40')) {
    cashInLieu = pcf.composicion.map((e, i) => {
      const nominal = (e.nominalPorUmc ?? 0) * orden.umc
      if (escenario === 'FALTANTE_NO_SUSTITUIBLE' && e === faltante) {
        return { ticker: e.ticker, nominal, enEspecie: nominal - faltan, enCash: 0, pendiente: faltan, sustituible: e.integrableCash }
      }
      // MOCK: en el escenario de faltante, la primera sustituible llega incompleta y se integra en cash.
      if (escenario === 'FALTANTE_NO_SUSTITUIBLE' && !orden.diferencia && i === 0 && e.integrableCash) {
        const enCash = Math.round(nominal * 0.25)
        return {
          ticker: e.ticker,
          nominal,
          enEspecie: nominal - enCash,
          enCash,
          montoCash: montoCashInLieu(e, enCash),
          pendiente: 0,
          sustituible: true,
        }
      }
      // Lo que el AP declaró integrar en cash al cargar la orden (HU-5.1).
      const declarado = e.integrableCash ? Math.min(orden.cashInLieu?.[e.ticker] ?? 0, nominal) : 0
      if (declarado > 0) {
        return { ticker: e.ticker, nominal, enEspecie: nominal - declarado, enCash: declarado, montoCash: montoCashInLieu(e, declarado), pendiente: 0, sustituible: true }
      }
      return { ticker: e.ticker, nominal, enEspecie: nominal, enCash: 0, pendiente: 0, sustituible: e.integrableCash }
    })
  }

  const historial = historialBase(orden).concat(
    linea
      .filter((h) => ahora >= h.at)
      .map((h) => ({ estado: h.estado, at: isoFechaHora(h.at), origen: 'Sistema', detalle: detalleHito(h.estado, orden) })),
  )
  if (diferimiento && estado === 'DIFERIDA') {
    for (let d = 2; d <= diferimiento.dia; d += 1) {
      const dia = sumarHabiles(t1, d - 1)
      historial.push({ estado: 'DIFERIDA', at: `${dia}T${REGLAS.CICLO_INICIO}`, origen: 'Sistema', detalle: `Reintento: día ${d} de ${diferimiento.de}.` })
    }
  }
  if (estado === 'CAIDA') {
    historial.push({ estado: 'CAIDA', at: diferimiento.caidaAt, origen: 'Sistema', detalle: 'Superó el 5.º día hábil sin regularizar.' })
  }

  const derivada: any = {
    ...base,
    estado,
    escenario,
    instrucciones,
    historial: historial.sort((a, b) => (a.at < b.at ? -1 : 1)),
    diferimiento,
    reprogramacion,
    verificacion,
    cantidades,
    cashInLieu,
    diferenciaCanasta,
    progreso: { liquidadas: instrucciones.filter((i) => i.estado === 'LIQUIDADA').length, total: instrucciones.length },
  }
  derivada.situacion = situacion(orden, derivada, { faltante, nombreAp: ctx.nombreAp, etf })
  derivada.requiereAccionDe = requiereAccion(estado, derivada)
  return derivada
}

function historialBase(orden) {
  const h = [{ estado: 'REGISTRADA', at: orden.registradaAt, origen: 'Usuario', detalle: `Registrada por ${orden.registradaPor} (${orden.umcOriginal ?? orden.umc} UMC).` }]
  ;(orden.modificaciones ?? []).forEach((m) =>
    h.push({ estado: 'REGISTRADA', at: m.at, origen: 'Usuario', detalle: `Modificada por ${m.por}: ${m.antes} UMC → ${m.despues} UMC.` }),
  )
  return h
}

function detalleHito(estado, orden) {
  const textos = {
    VINCULANTE: 'Pasó a vinculante a las 18:00.',
    PENDIENTE_ENTREGA: 'Comenzó el ciclo de liquidación.',
    CANASTA_MATCHEADA: 'La canasta matcheó contra el PCF.',
    ETF_EMITIDO: 'Issuance liquidada en la cuenta de intermediación.',
    PENDIENTE_FONDEO: orden.tipo === 'CREACION' ? 'La DVP de entrega espera el fondeo del cash component.' : 'Faltan las unidades ETF del AP.',
    LIQUIDADA: orden.tipo === 'CREACION' ? 'DVP de entrega liquidada: el AP recibió las unidades.' : 'Entrega de canasta liquidada.',
    CERRADA: orden.tipo === 'CREACION' ? 'ITC al Emisor liquidado. Posición nula.' : 'Burn de unidades en el post-ciclo. Posición nula.',
    DIFERIDA: 'Diferida: día 1 de 5.',
    FALLA_TOTAL: 'Falla total: se cancelaron las instrucciones pendientes.',
    PENDIENTE_VERIFICACION: 'Comenzó la verificación de condiciones.',
    VERIFICADA: 'Condiciones verificadas.',
    REPROGRAMADA: 'Reprogramada al próximo día hábil.',
  }
  return textos[estado] ?? ''
}

/** Situación actual en lenguaje simple: qué pasó, qué falta y quién actúa (F06 §4). */
function situacion(orden, d, { faltante, nombreAp, etf }) {
  const cashTxt = `${fmtMonto(d.cash.monto)} ${d.cash.texto}`
  const unidadesTxt = `${fmtEntero(d.unidades)} unidades de ${etf.id}`
  const ciclo = `${fmtDiaCorto(d.t1)} de ${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}`
  switch (d.estado) {
    case 'REGISTRADA':
      return orden.tipo === 'CREACION'
        ? `Registrada. A las ${REGLAS.VENTANA_CIERRE} pasa a vinculante. En T1 ${nombreAp} entrega la canasta con el DFP desde su cuenta comitente.`
        : `Registrada. A las ${REGLAS.VENTANA_CIERRE} pasa a vinculante. ${nombreAp} tiene que tener ${unidadesTxt} en su cuenta comitente ETF para T1.`
    case 'VINCULANTE':
      return `Vinculante desde las ${REGLAS.VENTANA_CIERRE} del ${fmtFechaCorta(orden.fechaT0)}. Se liquida en el ciclo del ${ciclo}.`
    case 'PENDIENTE_ENTREGA':
      return d.diferenciaCanasta && d.instrucciones.some((i) => i.matching === 'DISCREPANCIA')
        ? `Diferencia en la canasta: para ${d.diferenciaCanasta.ticker} ${nombreAp} entregó ${fmtEntero(d.diferenciaCanasta.entregado)} nominales y el PCF pide ${fmtEntero(d.diferenciaCanasta.pide)}.`
        : `Ciclo en curso: esperando la entrega de la canasta de ${nombreAp}.`
    case 'CANASTA_MATCHEADA':
      return 'La canasta matcheó contra el PCF. Sigue la emisión de las unidades (Issuance).'
    case 'ETF_EMITIDO':
      return `Se emitieron ${unidadesTxt}. Falta la DVP de entrega al AP contra el cash component (${cashTxt}).`
    case 'PENDIENTE_FONDEO':
      return orden.tipo === 'CREACION'
        ? `Esperando que ${nombreAp} fondee el cash component (${fmtMonto(d.cash.monto)}) para liquidar la DVP.`
        : `Esperando que ${nombreAp} deposite ${unidadesTxt} en su cuenta comitente. Sin las unidades la destrucción no se liquida.`
    case 'LIQUIDADA':
      return orden.tipo === 'CREACION'
        ? `Liquidada: ${nombreAp} recibió ${unidadesTxt}. Falta la distribución al Emisor en el post-ciclo (${REGLAS.CICLO_FIN} a ${REGLAS.POST_CICLO_FIN}).`
        : `Liquidada: ${nombreAp} recibió la canasta. Falta el burn de las unidades en el post-ciclo (${REGLAS.CICLO_FIN} a ${REGLAS.POST_CICLO_FIN}).`
    case 'CERRADA':
      return 'Cerrada. La cuenta de intermediación quedó en posición nula para esta orden.'
    case 'DIFERIDA':
      return d.escenario === 'FALTANTE_NO_SUSTITUIBLE'
        ? `Diferida: día ${d.diferimiento.dia} de ${d.diferimiento.de}. Falta ${faltante?.ticker}, que no es sustituible por cash. Si no se entrega antes del ${fmtFecha(d.diferimiento.limite)} a las ${REGLAS.CICLO_FIN}, la creación cae.`
        : `Diferida: día ${d.diferimiento.dia} de ${d.diferimiento.de}. Si no se fondea antes del ${fmtFecha(d.diferimiento.limite)} a las ${REGLAS.CICLO_FIN}, la creación cae.`
    case 'CAIDA':
      return `Caída el ${fmtFecha(d.diferimiento.limite)}: superó los ${REGLAS.DIAS_DIFERIMIENTO} días hábiles de diferimiento. Se notificó al AP y al Emisor.`
    case 'FALLA_TOTAL':
      return `Falla total: ${nombreAp} no entregó la canasta ni cargó sus instrucciones. No se emitieron unidades. Caja recibió la alerta operativa.`
    case 'PENDIENTE_VERIFICACION':
      return d.verificacion?.some((c) => !c.ok)
        ? `Pendiente de verificación: ${d.verificacion.filter((c) => !c.ok).map((c) => c.faltante.charAt(0).toLowerCase() + c.faltante.slice(1)).join(' y ')}.`
        : 'Pendiente de verificación.'
    case 'VERIFICADA':
      return 'Verificada: la canasta del Emisor es conforme al PCF y el AP fondeó las unidades. Lista para liquidar.'
    case 'REPROGRAMADA':
      return `Reprogramada para el ${fmtDiaCorto(d.reprogramacion.para)}: ${d.reprogramacion.parteFallida === 'Emisor' ? 'el Emisor no entregó la canasta' : `${nombreAp} no tenía las ${unidadesTxt} en su cuenta comitente`} en T1.`
    default:
      return ''
  }
}

/** Qué rol tiene que actuar (marca «Requiere tu acción»). */
function requiereAccion(estado, d) {
  if (estado === 'PENDIENTE_FONDEO') return ['AP']
  if (estado === 'DIFERIDA') return ['AP']
  if (estado === 'PENDIENTE_VERIFICACION' && d.verificacion?.some((c) => c.id === 'canasta' && !c.ok)) return ['EMISOR']
  if (estado === 'REPROGRAMADA') return [d.reprogramacion.parteFallida === 'Emisor' ? 'EMISOR' : 'AP']
  if (estado === 'FALLA_TOTAL') return ['CAJA']
  return []
}
