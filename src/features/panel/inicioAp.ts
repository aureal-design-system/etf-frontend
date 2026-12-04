/**
 * Inicio del AP (Figma «HOME - AP», 2431:15822: H1 2388:5081 y A1
 * 2388:5305): qué dice cada bloque
 * según la hora operativa, el PCF del ETF activo y las órdenes del AP.
 *
 * Funciones puras, como `avisosDelPcf`: reciben la hora, no la leen, así
 * cada franja se verifica moviendo la hora simulada.
 *
 *   resumenPcf ......... Status Summary «PCF del día»
 *   resumenCarga ....... Status Summary «Carga de órdenes»
 *   resumenOrdenesHoy .. Status Summary «Mis órdenes de hoy»
 *   resumenLiquidacion . Status Summary «Liquidación (T1)»
 *   pendientesDelAp .... Action List «Acciones pendientes»
 *   agendaDelDia ....... Status Tracker «Agenda de hoy»
 *
 * Colores (descripción del Status Summary en Figma): verde = ok,
 * amarillo = atención, azul = informativo / en curso, rojo = error,
 * gris = sin datos / no habilitado. El texto del Tag siempre coincide.
 *
 * Fechas como las escribe el diseño: dd/mm/aaaa («Próxima: 15/10/2026»,
 * «Vence 16/10/2026»). Sin dato, el valor del resumen es «—» (A1).
 */
import type { DefEstado } from '../../domain/catalogo'
import { REGLAS } from '../../domain/jornada/reglas'
import type { Ventana } from '../../domain/jornada/ventana'
import type { EtfConPcfHoy } from '../../domain/etf/types'
import { ESTADOS_EN_CURSO, ESTADOS_ORDEN } from '../../domain/orders/estados'
import { edicionDeOrden } from '../../domain/orders/orderRules'
import type { EstadoOrden, Orden } from '../../domain/orders/types'
import { TONOS } from '../../shared/components/tonos'
import { fmtDuracion, fmtEntero, fmtFecha, fmtHora12, fmtMonto, isoFecha, minutosDe } from '../../shared/format/format'
import { faltan } from '../pcf/avisosPcf'

export type EstadoResumen = 'operativo' | 'degradado' | 'mantenimiento' | 'fuera-de-servicio' | 'sin-datos'

/** Props del StatusSummary M del kit, sin la acción (la pone la pantalla). */
export interface Resumen {
  status: EstadoResumen
  statusLabel: string
  value: string
  description: string
  updatedAt?: string
}

const APERTURA = fmtHora12(REGLAS.VENTANA_APERTURA)
const CIERRE = fmtHora12(REGLAS.VENTANA_CIERRE)
const LIMITE_PCF = fmtHora12(REGLAS.PCF_LIMITE_PUBLICACION)

const minutos = (ahora: Date) => ahora.getHours() * 60 + ahora.getMinutes()
const antesDelLimitePcf = (ahora: Date) => minutos(ahora) < minutosDe(REGLAS.PCF_LIMITE_PUBLICACION)
export const plural = (n: number, uno: string, varios: string) => `${fmtEntero(n)} ${n === 1 ? uno : varios}`
/** Valor del Status Summary sin dato (A1: «—»). */
const SIN_DATO = '—'

/** PCF válido de hoy (con valuación). El AP no ve el detalle de un rechazo: para él es «sin PCF» (HU-1.3). */
export const pcfVigente = (etf: EtfConPcfHoy | undefined) => Boolean(etf && etf.pcfHoy.estado === 'VALIDO' && etf.pcfHoy.valuacion)

/** Estado de la rueda en el subtítulo de la página: «Rueda abierta», «Esperando el PCF»… */
export function estadoRueda(v: Ventana, vigente: boolean): string {
  if (v.fase === 'NO_HABIL') return 'Día no hábil'
  if (!vigente) return 'Esperando el PCF'
  if (v.fase === 'PRE_APERTURA') return 'Rueda por abrir'
  if (v.fase === 'ABIERTA') return v.porCerrar ? 'Rueda por cerrar' : 'Rueda abierta'
  return 'Rueda cerrada'
}

/* ─── Estado del día · Status Summary ─────────────────────────────── */

export function resumenPcf(etf: EtfConPcfHoy, v: Ventana, ahora: Date): Resumen {
  const p = etf.pcfHoy
  if (pcfVigente(etf)) {
    return {
      status: 'operativo',
      statusLabel: 'Vigente',
      value: fmtMonto(p.valuacion!.navUmc),
      description: `NAV / UMC · ${etf.id}`,
      updatedAt: p.recibidoAt ? `Publicado a las ${fmtHora12(p.recibidoAt)}` : undefined,
    }
  }
  if (v.fase === 'NO_HABIL') {
    return { status: 'sin-datos', statusLabel: 'Sin PCF', value: 'Sin rueda', description: 'En los días no hábiles no se publica PCF.' }
  }
  if (antesDelLimitePcf(ahora)) {
    return {
      status: 'sin-datos',
      statusLabel: 'No recibido',
      value: SIN_DATO,
      description: `Se espera antes de las ${LIMITE_PCF}; la pantalla se actualiza sola cuando llega.`,
    }
  }
  return {
    status: 'fuera-de-servicio',
    statusLabel: 'Sin PCF válido',
    value: 'Sin publicar',
    description: `La operatoria de ${etf.id} está suspendida hasta que el Emisor publique un PCF válido.`,
  }
}

export function resumenCarga(v: Ventana, vigente: boolean): Resumen {
  const proxima = `La próxima abre el ${fmtFecha(v.proxima)} a las ${APERTURA}.`
  if (v.fase === 'NO_HABIL') {
    return { status: 'sin-datos', statusLabel: 'No habilitada', value: 'Sin rueda', description: `Hoy no se cargan órdenes. ${proxima}` }
  }
  if (v.fase === 'VINCULANTE') {
    return {
      status: 'sin-datos',
      statusLabel: 'Cerrada',
      value: `Cerró ${CIERRE}`,
      description: `Las órdenes de hoy ya son vinculantes. ${proxima}`,
    }
  }
  if (!vigente) {
    return { status: 'sin-datos', statusLabel: 'No habilitada', value: SIN_DATO, description: 'Se habilita cuando llega un PCF válido.' }
  }
  if (v.fase === 'PRE_APERTURA') {
    return {
      status: 'mantenimiento',
      statusLabel: 'Por abrir',
      value: `Desde ${APERTURA}`,
      description: `Faltan ${faltan(v.faltaMs ?? 0)}. Mientras tanto podés consultar el PCF vigente.`,
    }
  }
  return {
    status: v.porCerrar ? 'degradado' : 'operativo',
    statusLabel: v.porCerrar ? 'Por cerrar' : 'Abierta',
    value: `Hasta ${CIERRE}`,
    description: `Faltan ${v.porCerrar ? faltan(v.restanteMs ?? 0) : fmtDuracion(v.restanteMs ?? 0)}. Después, tus órdenes del día quedan vinculantes.`,
    updatedAt: `Abrió a las ${APERTURA}`,
  }
}

/** Las órdenes de hoy del AP (sin las dadas de baja). */
export const ordenesDeHoy = (ordenes: Orden[], hoy: string) => ordenes.filter((o) => o.fechaT0 === hoy && o.derivada.estado !== 'CANCELADA')

export function resumenOrdenesHoy(deHoy: Orden[], ahora: Date): Resumen {
  if (!deHoy.length) {
    return { status: 'sin-datos', statusLabel: 'Sin órdenes', value: SIN_DATO, description: 'Todavía no registraste órdenes hoy.' }
  }
  const creaciones = deHoy.filter((o) => o.tipo === 'CREACION').length
  const umc = deHoy.reduce((total, o) => total + o.umc, 0)
  const editables = deHoy.some((o) => edicionDeOrden(o, o.derivada.estado, ahora).editable)
  return {
    status: 'mantenimiento',
    statusLabel: editables ? 'Editables' : 'Vinculantes',
    value: fmtEntero(deHoy.length),
    description: `${plural(creaciones, 'creación', 'creaciones')} · ${plural(deHoy.length - creaciones, 'destrucción', 'destrucciones')} · ${fmtEntero(umc)} UMC`,
    updatedAt: editables ? `Editables hasta las ${CIERRE}` : `Vinculantes desde las ${CIERRE}`,
  }
}

/** Estados de liquidación que piden algo para no caer (el Tag rojo «N con error»). */
const CON_ERROR: EstadoOrden[] = ['DIFERIDA', 'REPROGRAMADA']

/**
 * Órdenes de ruedas anteriores que todavía se están liquidando. Sin
 * «Vinculante» (es de hoy: todavía no entró al ciclo) ni «Liquidada»
 * (ya se liquidó; sólo falta el post-ciclo).
 */
export const enLiquidacion = (ordenes: Orden[], hoy: string) =>
  ordenes.filter((o) => o.fechaT0 < hoy && ESTADOS_EN_CURSO.includes(o.derivada.estado) && !['VINCULANTE', 'LIQUIDADA'].includes(o.derivada.estado))

export function resumenLiquidacion(enCurso: Orden[], v: Ventana): Resumen {
  const conError = enCurso.filter((o) => CON_ERROR.includes(o.derivada.estado)).length
  return {
    status: conError ? 'fuera-de-servicio' : enCurso.length ? 'mantenimiento' : 'sin-datos',
    statusLabel: conError ? `${fmtEntero(conError)} con error` : enCurso.length ? 'En curso' : 'Sin órdenes',
    value: `${fmtEntero(enCurso.length)} en curso`,
    description: enCurso.length ? 'Órdenes de ruedas anteriores liquidándose en Nasdaq' : 'No tenés órdenes de ruedas anteriores en liquidación.',
    updatedAt: `Próxima: ${fmtFecha(v.proxima)}`,
  }
}

/* ─── Acciones pendientes · Action List ───────────────────────────── */

export interface Pendiente {
  id: string
  status: string
  statusColor: string
  dueDate?: string
  urgency: 'normal' | 'today' | 'overdue'
  title: string
  description: string
  /** «Revisar» abre la orden para modificarla (modal); «Ver detalle» va al detalle (D2). */
  accion: 'revisar' | 'detalle'
}

const tagDe = (estado: EstadoOrden) => {
  const def: DefEstado = ESTADOS_ORDEN[estado]
  return { status: def.corto ?? def.label, statusColor: TONOS[def.tono].color }
}

const tipoTexto = (o: Orden) => (o.tipo === 'CREACION' ? 'la creación' : 'la destrucción')

/** Vence hoy → `today`; ya pasó → `overdue` (ordena la lista; el texto lo dice: «Vence hoy», «Venció …»). */
const urgenciaDe = (fecha: string, hoy: string): Pendiente['urgency'] => (fecha < hoy ? 'overdue' : fecha === hoy ? 'today' : 'normal')

const vence = (fecha: string, hoy: string, hora?: string) =>
  fecha === hoy ? `Vence hoy${hora ? ` · ${hora}` : ''}` : `${fecha < hoy ? 'Venció' : 'Vence'} ${fmtFecha(fecha)}`

/**
 * Lo que el AP tiene que hacer con sus órdenes, lo más urgente primero:
 *   Registrada y editable → «Revisar» antes de que quede vinculante.
 *   Pendiente de fondeo → fondear el cash component en el ciclo de T1.
 *   Diferida → resolver el faltante antes del día 5 o la orden cae.
 *   Cualquier otra que pida acción del AP (`requiereAccionDe`) → su situación.
 */
export function pendientesDelAp(ordenes: Orden[], ahora: Date): Pendiente[] {
  const hoy = isoFecha(ahora)
  const lista: Pendiente[] = []

  ordenes.forEach((o) => {
    const d = o.derivada
    const tag = tagDe(d.estado)
    if (d.estado === 'REGISTRADA' && edicionDeOrden(o, d.estado, ahora).editable) {
      lista.push({
        id: o.id,
        ...tag,
        dueDate: vence(o.fechaT0, hoy, CIERRE),
        urgency: urgenciaDe(o.fechaT0, hoy),
        title: `Editable hasta las ${CIERRE}`,
        description: o.tipo === 'CREACION' ? 'Revisá cantidad y cash in lieu antes de que quede vinculante.' : 'Revisá la cantidad antes de que quede vinculante.',
        accion: 'revisar',
      })
    } else if (d.estado === 'PENDIENTE_FONDEO') {
      lista.push({
        id: o.id,
        ...tag,
        dueDate: vence(d.t1, hoy, fmtHora12(REGLAS.CICLO_FIN)),
        urgency: urgenciaDe(d.t1, hoy),
        // Destrucción: lo que falta son las unidades ETF en la comitente (Monitor de T1, E3).
        title: o.tipo === 'CREACION' ? 'Falta fondeo del cash component' : 'Faltan unidades ETF',
        description:
          o.tipo === 'CREACION'
            ? `Fondeá ${fmtMonto(d.cash.monto)} en tu cuenta comitente para liquidar ${tipoTexto(o)}.`
            : `Depositá ${fmtEntero(d.unidades)} unidades ${o.etfId} en tu cuenta comitente para liquidar ${tipoTexto(o)}.`,
        accion: 'detalle',
      })
    } else if (d.estado === 'DIFERIDA' && d.diferimiento) {
      const proximo: string | undefined = d.diferimiento.proximoReintento
      const reintento = proximo
        ? ` Nasdaq reintenta ${proximo.slice(0, 10) === hoy ? `hoy a las ${fmtHora12(proximo)}` : `el ${fmtFecha(proximo)}.`}`
        : ''
      lista.push({
        id: o.id,
        ...tag,
        dueDate: vence(d.diferimiento.limite, hoy),
        urgency: urgenciaDe(d.diferimiento.limite, hoy),
        title: `Liquidación diferida · día ${d.diferimiento.dia} de ${d.diferimiento.de}`,
        description: `Resolvelo antes del ${fmtFecha(d.diferimiento.limite)} o la orden cae.${reintento}`,
        accion: 'detalle',
      })
    } else if (d.requiereAccionDe.includes('AP')) {
      lista.push({ id: o.id, ...tag, urgency: 'normal', title: ESTADOS_ORDEN[d.estado].label, description: d.situacion, accion: 'detalle' })
    }
  })

  const peso = { overdue: 0, today: 1, normal: 2 }
  return lista.sort((a, b) => peso[a.urgency] - peso[b.urgency])
}

/** «3 órdenes · 1 vence hoy» (H1). */
export function subtituloPendientes(pendientes: Pendiente[]): string {
  const hoy = pendientes.filter((p) => p.urgency === 'today').length
  const vencidas = pendientes.filter((p) => p.urgency === 'overdue').length
  return [
    plural(pendientes.length, 'orden', 'órdenes'),
    vencidas ? plural(vencidas, 'vencida', 'vencidas') : null,
    hoy ? `${fmtEntero(hoy)} ${hoy === 1 ? 'vence' : 'vencen'} hoy` : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/* ─── Agenda de hoy · Status Tracker ──────────────────────────────── */

export interface Etapa {
  status: 'completado' | 'en-curso' | 'pendiente' | 'error'
  statusLabel?: string
  title: string
  detail: string
}

/** Las cinco etapas de la rueda T0 → T1, con la que está en curso marcada. */
export function agendaDelDia(etf: EtfConPcfHoy, v: Ventana, ahora: Date): Etapa[] {
  const vigente = pcfVigente(etf)
  const t1 = fmtFecha(v.proxima)

  const pcf: Etapa = vigente
    ? { status: 'completado', title: 'PCF del día publicado', detail: `${fmtHora12(etf.pcfHoy.recibidoAt)} · válido` }
    : antesDelLimitePcf(ahora)
      ? { status: 'en-curso', title: 'PCF del día', detail: `Esperando publicación · antes de las ${LIMITE_PCF}` }
      : { status: 'error', statusLabel: 'No recibido', title: 'PCF del día', detail: 'Operatoria suspendida' }

  const abrio = vigente && v.fase !== 'PRE_APERTURA'
  const apertura: Etapa = abrio
    ? { status: 'completado', title: 'Apertura de la carga de órdenes', detail: APERTURA }
    : vigente
      ? { status: 'en-curso', title: 'Apertura de la carga de órdenes', detail: `${APERTURA} · faltan ${faltan(v.faltaMs ?? 0)}` }
      : { status: 'pendiente', title: 'Apertura de la carga de órdenes', detail: APERTURA }

  const cierre: Etapa =
    v.fase === 'VINCULANTE'
      ? { status: 'completado', title: 'Cierre de la carga · órdenes vinculantes', detail: CIERRE }
      : abrio && v.fase === 'ABIERTA'
        ? { status: 'en-curso', title: 'Cierre de la carga · órdenes vinculantes', detail: `${CIERRE} · faltan ${faltan(v.restanteMs ?? 0)}` }
        : { status: 'pendiente', title: 'Cierre de la carga · órdenes vinculantes', detail: CIERRE }

  return [
    pcf,
    apertura,
    cierre,
    { status: 'pendiente', title: 'Liquidación (T1)', detail: `${t1} · Nasdaq` },
    { status: 'pendiente', title: 'Distribución al Emisor', detail: t1 },
  ]
}
