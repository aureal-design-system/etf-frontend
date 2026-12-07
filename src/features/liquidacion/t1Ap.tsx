/**
 * Monitor de T1 del AP — cómo se muestran las instrucciones y la orden
 * (Figma «ETF — Wireframes en alta», sección 2571:1807: M1, M2, E4 y los
 * detalles D1, E1, E2, E3). Lo comparten el monitor (MonitorT1Ap) y el
 * detalle de la orden (OrdenT1Page).
 *
 * ESTADOS DE INSTRUCCIÓN (Tag, como los frames)
 *   Liquidada green · En curso blue · Pendiente yellow · Diferida orange ·
 *   Reprogramada orange · No cargada gray (Cancelada gray: falla total).
 *   «Pendiente» es la instrucción trabada que espera algo del lado del AP
 *   (una diferencia en la canasta, la contraparte, unidades o fondeo); el
 *   resto de lo que Nasdaq está procesando es «En curso».
 *
 * MATCHING
 *   El motivo cuando lo hay («Diferencia en YPFD», «Esperando DFP»,
 *   «Faltan unidades»); si no, «Matcheada» / «Sin contraparte»; las
 *   instrucciones que arma Nasdaq solo (Sistema) no tienen: «—».
 */
import { REGLAS } from '../../domain/jornada/reglas'
import { TIPOS_ORDEN } from '../../domain/orders/estados'
import type { EstadoOrden, InstruccionLiquidacion, Orden } from '../../domain/orders/types'
import { fmtEntero, fmtFecha, fmtHora12 } from '../../shared/format/format'
import { Tag } from '../../shared/ui'
import { monto } from '../orders/components/ordenes.shared'
import { referenciaPcf } from '../orders/components/tablaOrdenesAp'

/* ─── Estado de la instrucción ────────────────────────────────────── */

export const ESTADOS_T1 = {
  LIQUIDADA: { label: 'Liquidada', color: 'green' },
  EN_CURSO: { label: 'En curso', color: 'blue' },
  PENDIENTE: { label: 'Pendiente', color: 'yellow' },
  DIFERIDA: { label: 'Diferida', color: 'orange' },
  REPROGRAMADA: { label: 'Reprogramada', color: 'orange' },
  CANCELADA: { label: 'Cancelada', color: 'gray' },
  NO_CARGADA: { label: 'No cargada', color: 'gray' },
} as const

export type EstadoT1 = keyof typeof ESTADOS_T1

/** «Requieren tu acción» (KPI) y el filtro de M2: Pendiente, Diferida y Reprogramada. */
export const REQUIEREN_ACCION: EstadoT1[] = ['PENDIENTE', 'DIFERIDA', 'REPROGRAMADA']

export function estadoT1(i: InstruccionLiquidacion): EstadoT1 {
  if (['LIQUIDADA', 'DIFERIDA', 'REPROGRAMADA', 'CANCELADA', 'NO_CARGADA'].includes(i.estado)) return i.estado as EstadoT1
  // PENDIENTE / MATCHEADA: trabada esperando algo → Pendiente; si no, Nasdaq la está procesando.
  return i.detalleMatching ? 'PENDIENTE' : 'EN_CURSO'
}

export const etiquetaT1 = (i: InstruccionLiquidacion) => ESTADOS_T1[estadoT1(i)].label

export function TagT1({ instruccion }: { instruccion: InstruccionLiquidacion }) {
  const e = ESTADOS_T1[estadoT1(instruccion)]
  return (
    <Tag color={e.color} showIcon={false}>
      {e.label}
    </Tag>
  )
}

const MATCHING_TEXTO: Record<string, string> = {
  MATCHEADA: 'Matcheada',
  SIN_CONTRAPARTE: 'Sin contraparte',
  PREMATCHEADA: 'Prematcheada',
  DISCREPANCIA: 'Con diferencia',
}

export const textoMatching = (i: InstruccionLiquidacion) => i.detalleMatching ?? (i.matching ? MATCHING_TEXTO[i.matching] ?? i.matching : '—')

/** «6 especies» (canasta) · «ARGBL» (unidades del ETF) · «—» (sólo cash). */
export const textoEspecies = (i: InstruccionLiquidacion) =>
  i.especies ? `${i.especies} ${Number(i.especies) === 1 ? 'especie' : 'especies'}` : i.unidades ? i.etfId ?? '—' : '—'

/** Fecha y hora de la instrucción: cuándo se liquidó; si no, cuándo se cargó. */
const momento = (i: InstruccionLiquidacion) => i.liquidadaAt ?? i.cargadaAt ?? null

/** ¿Es del ciclo `fecha`? Cargada, y si ya se liquidó, liquidada ese día (las diferidas de ciclos anteriores traen sólo lo que sigue abierto). */
export const esDelCiclo = (i: InstruccionLiquidacion, fecha: string) =>
  i.estado !== 'NO_CARGADA' && !(i.estado === 'LIQUIDADA' && i.liquidadaAt && i.liquidadaAt.slice(0, 10) !== fecha)

/* ─── Columnas y filtros ──────────────────────────────────────────── */

export type FilaT1 = InstruccionLiquidacion & { tipo?: Orden['tipo'] }

const ORDEN_ESTADO: EstadoT1[] = ['PENDIENTE', 'DIFERIDA', 'REPROGRAMADA', 'EN_CURSO', 'LIQUIDADA', 'CANCELADA', 'NO_CARGADA']
const numeroDeOrden = (id: string) => Number(id.replace(/\D/g, '')) || 0

/** Monitor (M1): con «N° de orden» y «Tipo». Detalle (D1): con «Fecha» y «Hora». */
export function columnasT1({ monitor }: { monitor: boolean }) {
  return [
    ...(monitor
      ? [
          { id: 'ordenId', header: 'N° de orden', nowrap: true, sortValue: (r: FilaT1) => numeroDeOrden(r.ordenId) * 10 + Number(r.paso) },
          { id: 'tipo', header: 'Tipo', accessor: (r: FilaT1) => (r.tipo ? TIPOS_ORDEN[r.tipo].label : '—') },
        ]
      : []),
    { id: 'paso', header: 'Paso', type: 'number' },
    { id: 'nombre', header: 'Instrucción' },
    { id: 'cargadaPor', header: 'Cargada por' },
    { id: 'origen', header: 'Origen' },
    { id: 'destino', header: 'Destino', accessor: (r: FilaT1) => r.destino ?? '—' },
    { id: 'especies', header: 'Especies', accessor: textoEspecies },
    { id: 'cash', header: 'Cash', type: 'number', accessor: (r: FilaT1) => (r.cash ? monto(r.cash) : '—'), sortValue: (r: FilaT1) => r.cash ?? 0 },
    { id: 'matching', header: 'Matching', accessor: textoMatching },
    ...(monitor
      ? []
      : [
          // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
          { id: 'fecha', header: 'Fecha', nowrap: true, sortValue: (r: FilaT1) => momento(r) ?? '', accessor: (r: FilaT1) => (momento(r) ? fmtFecha(momento(r)) : '—') },
          { id: 'hora', header: 'Hora', nowrap: true, sortValue: (r: FilaT1) => momento(r)?.slice(11) ?? '', accessor: (r: FilaT1) => (momento(r) ? fmtHora12(momento(r)) : '—') },
        ]),
    {
      id: 'estado',
      header: 'Estado',
      accessor: etiquetaT1,
      sortValue: (r: FilaT1) => ORDEN_ESTADO.indexOf(estadoT1(r)),
      cell: (r: FilaT1) => <TagT1 instruccion={r} />,
    },
  ]
}

const unicos = (xs: string[]) => [...new Set(xs)]

/** Opciones de «Estado»: las del catálogo, en el orden de atención (Pendiente primero, como el chip de M2). */
const opcionesEstado = (filas: FilaT1[]) =>
  ORDEN_ESTADO.filter((e) => filas.some((r) => estadoT1(r) === e)).map((e) => ESTADOS_T1[e].label)

/** M1: N° de orden · Tipo · Instrucción · Matching · Estado. */
export function filtrosMonitorT1(filas: FilaT1[]) {
  return [
    { id: 'orden', columnId: 'ordenId', label: 'N° de orden', type: 'multiselect', options: unicos(filas.map((r) => r.ordenId)).sort() },
    { id: 'tipo', columnId: 'tipo', label: 'Tipo', type: 'multiselect', options: Object.values(TIPOS_ORDEN).map((t) => t.label) },
    { id: 'instruccion', columnId: 'nombre', label: 'Instrucción', type: 'multiselect', options: unicos(filas.map((r) => r.nombre)).sort() },
    { id: 'matching', columnId: 'matching', label: 'Matching', type: 'multiselect', options: unicos(filas.map(textoMatching)).sort() },
    // Todas las opciones del catálogo: «Caída» de E4 no existe para una instrucción; sí las que puede tomar.
    { id: 'estado', columnId: 'estado', label: 'Estado', type: 'multiselect', options: ORDEN_ESTADO.filter((e) => e !== 'NO_CARGADA').map((e) => ESTADOS_T1[e].label) },
  ]
}

/** Detalle: Instrucción · Cargada por · Matching · Fecha · Estado (el frame no trae filtros; pedido del usuario). */
export function filtrosDetalleT1(filas: FilaT1[]) {
  return [
    { id: 'instruccion', columnId: 'nombre', label: 'Instrucción', type: 'multiselect', options: unicos(filas.map((r) => r.nombre)) },
    { id: 'cargadaPor', columnId: 'cargadaPor', label: 'Cargada por', type: 'multiselect', options: unicos(filas.map((r) => r.cargadaPor)).sort() },
    { id: 'matching', columnId: 'matching', label: 'Matching', type: 'multiselect', options: unicos(filas.map(textoMatching)).sort() },
    { id: 'fecha', columnId: 'fecha', label: 'Fecha', type: 'dateRange' },
    { id: 'estado', columnId: 'estado', label: 'Estado', type: 'multiselect', options: opcionesEstado(filas) },
  ]
}

/* ─── Seguimiento (StatusTracker horizontal) ──────────────────────── */

type Paso = { status: 'completado' | 'en-curso' | 'pendiente' | 'error'; title: string; detail?: string; statusLabel?: string }

/** Las etapas del frame y el hito del historial que completa cada una. */
const ETAPAS: Record<Orden['tipo'], { titulo: string; hito: EstadoOrden; enCurso: string }[]> = {
  CREACION: [
    { titulo: 'Registrada', hito: 'REGISTRADA', enCurso: '' },
    { titulo: 'Vinculante', hito: 'VINCULANTE', enCurso: '' },
    { titulo: 'Canasta matcheada', hito: 'CANASTA_MATCHEADA', enCurso: 'Matching de la canasta en Nasdaq' },
    { titulo: 'ETF emitido', hito: 'ETF_EMITIDO', enCurso: 'Issuance en curso en Nasdaq' },
    { titulo: 'Liquidada', hito: 'LIQUIDADA', enCurso: 'DVP en curso en Nasdaq' },
  ],
  DESTRUCCION: [
    { titulo: 'Registrada', hito: 'REGISTRADA', enCurso: '' },
    { titulo: 'Vinculante', hito: 'VINCULANTE', enCurso: '' },
    { titulo: 'Verificación', hito: 'VERIFICADA', enCurso: 'Verificación en Nasdaq' },
    { titulo: 'Entrega de canasta', hito: 'LIQUIDADA', enCurso: 'Entrega de canasta en curso en Nasdaq' },
    { titulo: 'Cancelación de unidades', hito: 'CERRADA', enCurso: 'Burn en curso en Nasdaq' },
  ],
}

const CON_ERROR: EstadoOrden[] = ['DIFERIDA', 'CAIDA', 'FALLA_TOTAL', 'REPROGRAMADA']
const EN_CICLO: EstadoOrden[] = ['PENDIENTE_ENTREGA', 'CANASTA_MATCHEADA', 'ETF_EMITIDO', 'PENDIENTE_FONDEO', 'PENDIENTE_VERIFICACION', 'VERIFICADA', 'LIQUIDADA']

const fechaYHora = (iso: string) => `${fmtFecha(iso)} · ${fmtHora12(iso)}`
const plural = (n: number, uno: string, varios: string) => `${fmtEntero(n)} ${n === 1 ? uno : varios}`

/** La diferencia en la canasta, si la DFP la tiene ahora (E2). */
export function diferenciaActiva(o: Orden) {
  const d = o.derivada
  return d.diferenciaCanasta && d.instrucciones.some((i) => i.matching === 'DISCREPANCIA') ? d.diferenciaCanasta : null
}

const textoDiferencia = (dif: { ticker: string; faltan: number }) => `Diferencia en ${dif.ticker}: faltan ${fmtEntero(dif.faltan)} nominales`
const unidadesEtf = (o: Orden) => `${fmtEntero(o.derivada.unidades)} unidades ${o.etfId}`

function motivoDelError(o: Orden): string {
  const d = o.derivada
  const reintento = d.diferimiento?.proximoReintento ? ` · reintento el ${fmtFecha(d.diferimiento.proximoReintento)}` : ''
  switch (d.estado) {
    case 'DIFERIDA':
      return d.diferenciaCanasta ? `${textoDiferencia(d.diferenciaCanasta)}${reintento}` : `Falta fondeo${reintento}`
    case 'CAIDA':
      return `Cayó el ${fmtFecha(d.diferimiento?.limite)}`
    case 'FALLA_TOTAL':
      return 'Falla total · no se entregó la canasta'
    case 'REPROGRAMADA':
      return d.reprogramacion?.parteFallida === 'Emisor' ? 'El Emisor no entregó la canasta' : `Faltan ${unidadesEtf(o)}`
    default:
      return ''
  }
}

export function seguimientoT1(o: Orden): Paso[] {
  const d = o.derivada
  const dif = diferenciaActiva(o)
  const reprogramada = d.estado === 'REPROGRAMADA' && d.reprogramacion?.para ? `${fmtFecha(d.reprogramacion.para)} (reprogramada)` : null
  let enJuego = false
  return ETAPAS[o.tipo].map(({ titulo, hito, enCurso }): Paso => {
    const at = hito === 'REGISTRADA' ? o.registradaAt : d.historial.find((h) => h.estado === hito)?.at
    if (at) return { status: 'completado', title: titulo, detail: fechaYHora(at) }
    const previsto = reprogramada ?? (hito === 'VINCULANTE' ? `${fmtFecha(o.fechaT0)} · ${fmtHora12(REGLAS.VENTANA_CIERRE)}` : 'T1')
    if (enJuego) return { status: 'pendiente', title: titulo, detail: previsto }
    enJuego = true
    if (d.estado === 'CANCELADA') return { status: 'error', title: titulo, statusLabel: 'Dada de baja', detail: o.canceladaAt ? fechaYHora(o.canceladaAt) : undefined }
    if (CON_ERROR.includes(d.estado)) return { status: 'error', title: titulo, detail: motivoDelError(o) }
    if (dif) return { status: 'error', title: titulo, detail: textoDiferencia(dif) }
    if (d.estado === 'PENDIENTE_FONDEO') {
      return { status: 'en-curso', title: titulo, detail: o.tipo === 'CREACION' ? `Falta fondear ${monto(d.cash.monto)}` : `Faltan ${unidadesEtf(o)}` }
    }
    if (EN_CICLO.includes(d.estado)) return { status: 'en-curso', title: titulo, detail: enCurso }
    return { status: 'pendiente', title: titulo, detail: previsto }
  })
}

/* ─── Alerta de la orden (E1, E2, E3) ─────────────────────────────── */

export type AlertaT1 = { feedback: 'error' | 'warning' | 'informative'; titulo: string; texto: string }

export function alertaT1(o: Orden): AlertaT1 | null {
  const d = o.derivada
  const reintento = d.diferimiento?.proximoReintento ? fmtFecha(d.diferimiento.proximoReintento) : ''
  const dif = diferenciaActiva(o)
  const corte = fmtHora12(REGLAS.CICLO_FIN)
  switch (d.estado) {
    case 'DIFERIDA':
      return {
        feedback: 'error',
        titulo: 'La liquidación está diferida',
        texto: d.diferenciaCanasta
          ? `Faltan ${fmtEntero(d.diferenciaCanasta.faltan)} nominales de ${d.diferenciaCanasta.ticker} en la canasta. Nasdaq vuelve a intentarlo el ${reintento}; si no se entregan antes del ${REGLAS.DIAS_DIFERIMIENTO}.° día hábil, la orden cae.`
          : `Falta fondear ${monto(d.cash.monto)} en tu cuenta comitente. Nasdaq vuelve a intentarlo el ${reintento}; si no se fondea antes del ${REGLAS.DIAS_DIFERIMIENTO}.° día hábil, la orden cae.`,
      }
    case 'REPROGRAMADA':
      return {
        feedback: 'warning',
        titulo: `La destrucción se reprogramó para el ${fmtFecha(d.reprogramacion?.para)}`,
        texto:
          d.reprogramacion?.parteFallida === 'Emisor'
            ? 'El Emisor no entregó la canasta en T1. Nasdaq la vuelve a intentar en el próximo ciclo; no tenés que hacer nada.'
            : `No había ${unidadesEtf(o)} disponibles en tu cuenta comitente. Depositalas antes del próximo ciclo para que la destrucción se liquide.`,
      }
    case 'PENDIENTE_FONDEO':
      return o.tipo === 'CREACION'
        ? {
            feedback: 'warning',
            titulo: 'Falta fondear el cash component',
            texto: `Fondeá ${monto(d.cash.monto)} en tu cuenta comitente antes de las ${corte} para que la DVP se liquide hoy; si no, la orden se difiere.`,
          }
        : {
            feedback: 'warning',
            titulo: 'Faltan unidades en tu cuenta comitente',
            texto: `Depositá ${unidadesEtf(o)} antes de las ${corte} para que la destrucción se liquide hoy; si no, se reprograma.`,
          }
    case 'CAIDA':
      return { feedback: 'error', titulo: 'La orden cayó', texto: d.situacion }
    case 'FALLA_TOTAL':
      return { feedback: 'error', titulo: 'Falla total de la orden', texto: d.situacion }
    default:
      return dif
        ? {
            feedback: 'warning',
            titulo: 'Hay una diferencia en la canasta que entregaste',
            texto: `Para ${dif.ticker} entregaste ${fmtEntero(dif.entregado)} nominales y el PCF pide ${fmtEntero(dif.pide)}. Corregí la instrucción DFP en Nasdaq para que la orden pueda avanzar.`,
          }
        : null
  }
}

/* ─── Datos de la orden (una fila de 6) ───────────────────────────── */

export function datosT1(o: Orden) {
  const d = o.derivada
  const etf = { label: 'ETF', valor: o.etf ? `${o.etf.id} · ${o.etf.nombre}` : o.etfId }
  const umc = { label: 'Cantidad de UMC', valor: fmtEntero(o.umc), numerico: true }
  const dif = diferenciaActiva(o) ?? (d.estado === 'DIFERIDA' ? d.diferenciaCanasta : null)
  const ultimo =
    d.estado === 'DIFERIDA' && d.diferimiento?.proximoReintento
      ? { label: 'Próximo intento', valor: fmtFecha(d.diferimiento.proximoReintento), numerico: true }
      : d.estado === 'REPROGRAMADA' && d.reprogramacion?.para
        ? { label: 'Nueva fecha de liquidación', valor: fmtFecha(d.reprogramacion.para), numerico: true }
        : { label: 'Liquidación', valor: `${fmtFecha(d.t1)} (T1)`, numerico: true }
  if (o.tipo === 'DESTRUCCION') {
    return [
      etf,
      { label: 'PCF de destrucción', valor: referenciaPcf(o) },
      umc,
      { label: 'Unidades ETF a destruir', valor: fmtEntero(d.unidades), numerico: true },
      { label: 'Cash component', valor: d.cash.monto ? monto(d.cash.monto) : 'Sin cash component', numerico: true },
      ultimo,
    ]
  }
  return [
    etf,
    { label: 'PCF de referencia', valor: referenciaPcf(o) },
    umc,
    { label: 'Unidades ETF', valor: fmtEntero(d.unidades), numerico: true },
    dif
      ? { label: 'Especie con diferencia', valor: `${dif.ticker} · faltan ${fmtEntero(dif.faltan)} nominales` }
      : { label: 'Cash a integrar', valor: d.cash.monto ? monto(d.cash.monto) : 'Sin cash component', numerico: true },
    ultimo,
  ]
}

/* ─── KPIs del ciclo (M1) ─────────────────────────────────────────── */

export function kpisT1(filas: FilaT1[], fecha: string) {
  const ordenes = [...new Map(filas.map((r) => [r.ordenId, r.tipo])).values()]
  const creaciones = ordenes.filter((t) => t === 'CREACION').length
  const cuenta = (e: EstadoT1) => filas.filter((r) => estadoT1(r) === e).length
  const conDiferencia = filas.filter((r) => estadoT1(r) === 'PENDIENTE' && r.matching === 'DISCREPANCIA').length
  const pendientes = cuenta('PENDIENTE') - conDiferencia
  const accion = [
    cuenta('DIFERIDA') && plural(cuenta('DIFERIDA'), 'diferida', 'diferidas'),
    conDiferencia && `${fmtEntero(conDiferencia)} con diferencia`,
    cuenta('REPROGRAMADA') && plural(cuenta('REPROGRAMADA'), 'reprogramada', 'reprogramadas'),
    pendientes && plural(pendientes, 'pendiente', 'pendientes'),
  ].filter(Boolean)
  return [
    {
      id: 'ordenes',
      label: 'Órdenes del ciclo',
      valor: ordenes.length,
      pie: `${plural(creaciones, 'creación', 'creaciones')} · ${plural(ordenes.length - creaciones, 'destrucción', 'destrucciones')}`,
    },
    { id: 'en-curso', label: 'En curso', valor: cuenta('EN_CURSO'), pie: 'Esperando confirmación de Nasdaq' },
    {
      id: 'accion',
      label: 'Requieren tu acción',
      valor: REQUIEREN_ACCION.reduce((s, e) => s + cuenta(e), 0),
      pie: accion.length ? accion.join(' · ') : 'Nada pendiente de tu lado',
    },
    { id: 'liquidadas', label: 'Liquidadas', valor: cuenta('LIQUIDADA'), pie: `Ciclo del ${fmtFecha(fecha)}` },
  ]
}
