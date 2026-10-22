/**
 * Tablas de órdenes de los roles que sólo consultan: «Órdenes» e
 * «Historial de órdenes» (capturas del diseño en alta: Emisor 20/10/2026,
 * Caja 22/10/2026; HU-2.7, HU-2.8 y HU-2.11).
 *
 * Definición de consulta, separada de la del AP (tablaOrdenesAp):
 *   - Emisor: columna y filtro «AP» (las órdenes de todos los AP de su
 *     ETF), con el nombre de la entidad; sin columna «ETF» (la tabla es del
 *     ETF activo: «… de ARGBL»).
 *   - Caja: columna y filtro «ETF · AP» (ve todos los ETF: «ARGBL · …»);
 *     el filtro ofrece los ETF y los AP (la captura filtra por un ETF sin
 *     órdenes, ARGCR).
 *   - «Fecha de registro» y «Hora de registro» en columnas separadas (R7);
 *   - «PCF de referencia» con «PCF-D-» en las destrucciones, como las
 *     capturas (el AP sigue con «PCF-» en todas: decisión del usuario,
 *     20/10/2026).
 * Comparte con el AP sólo lo que es el mismo dato: el Tag de estado
 * (TagEstado, «Dada de baja» en Órdenes) y la condición de edición.
 *
 *   Órdenes:   Nº de orden · Tipo · AP (Emisor) / ETF · AP (Caja) · UMC ·
 *              Unidades ETF · PCF de referencia · Fecha de registro · Hora
 *              de registro · Edición · Estado · Acciones (ícono de
 *              documento → OrdenConsultaModal)
 *   Historial: lo mismo con «Liquidación» en lugar de «Edición».
 *
 * Filtros: uno por columna (Chips + buscador + Drawer). «AP» ofrece los AP
 * autorizados del ETF, también los que no tienen órdenes (la captura
 * filtra por uno sin órdenes). «Fecha de registro» es un Calendar de
 * rango y «Hora de registro» la rueda del Time Picker (R7).
 */
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import type { Orden } from '../../../domain/orders/types'
import { aIso, fmtEntero, fmtFecha, fmtFechaCorta, fmtHora } from '../../../shared/format/format'
import type { RolConsulta } from '../avisosOrdenesConsulta'
import { defEstadoEnOrdenes, edicionEnOrdenes, TagEstado } from './tablaOrdenesAp'

/** «PCF-2026-10-14-ARGBL» · destrucción «PCF-D-2026-10-14-ARGBL» (capturas del Emisor y de Caja). */
export const referenciaPcfConsulta = (o: Orden) => `PCF-${o.tipo === 'DESTRUCCION' ? 'D-' : ''}${o.fechaT0}-${o.etfId}`

const numeroDeOrden = (id: string) => Number(id.replace(/\D/g, '')) || 0
const horaDeRegistro = (o: Orden) => o.registradaAt.slice(11, 16)
const unicos = <T,>(xs: T[]) => [...new Set(xs)]

const rango = (columnId: string, label: string) => [
  { id: `${columnId}Desde`, columnId, label: `${label} desde`, groupLabel: label, type: 'number', operator: 'from', placeholder: '0' },
  { id: `${columnId}Hasta`, columnId, label: `${label} hasta`, type: 'number', operator: 'to', placeholder: '0' },
]

/** «ARGBL · Santander Valores»: la columna «ETF · AP» de Caja. */
export const etfYAp = (o: Orden) => `${o.etfId} · ${o.apNombre}`

/** Columnas comunes; `ultima` es «Edición» (Órdenes) o «Liquidación» (Historial). */
function columnas(rol: RolConsulta, ultima: { id: string; header: string; accessor: (o: Orden) => string }) {
  return [
    { id: 'id', header: 'Nº de orden', nowrap: true, sortValue: (o: Orden) => numeroDeOrden(o.id) },
    { id: 'tipo', header: 'Tipo', accessor: (o: Orden) => TIPOS_ORDEN[o.tipo].label },
    rol === 'CAJA'
      ? { id: 'ap', header: 'ETF · AP', nowrap: true, accessor: etfYAp }
      : { id: 'ap', header: 'AP', accessor: (o: Orden) => o.apNombre },
    { id: 'umc', header: 'UMC', type: 'number' },
    { id: 'unidades', header: 'Unidades ETF', type: 'number', accessor: (o: Orden) => o.derivada.unidades, cell: (o: Orden) => fmtEntero(o.derivada.unidades) },
    { id: 'pcf', header: 'PCF de referencia', nowrap: true, accessor: referenciaPcfConsulta },
    {
      id: 'registradaAt',
      header: 'Fecha de registro',
      nowrap: true,
      sortValue: (o: Orden) => o.registradaAt,
      // DD/MM/AAAA: así lo compara el filtro de rango de fechas de la Table.
      accessor: (o: Orden) => fmtFecha(o.registradaAt),
    },
    { id: 'hora', header: 'Hora de registro', nowrap: true, sortValue: horaDeRegistro, accessor: (o: Orden) => fmtHora(o.registradaAt) },
    { ...ultima, nowrap: true },
    {
      id: 'estado',
      header: 'Estado',
      accessor: (o: Orden) => defEstadoEnOrdenes(o.derivada.estado)?.label ?? o.derivada.estado,
      cell: (o: Orden) => <TagEstado orden={o} />,
    },
  ]
}

export const columnasOrdenesConsulta = (rol: RolConsulta, ahora: Date) =>
  columnas(rol, { id: 'edicion', header: 'Edición', accessor: (o: Orden) => edicionEnOrdenes(o, ahora) })

export const columnasHistorialConsulta = (rol: RolConsulta, liquidacion: (o: Orden) => string) =>
  columnas(rol, { id: 'liquidacion', header: 'Liquidación', accessor: liquidacion })

interface OpcionesFiltros {
  rol: RolConsulta
  /** Los AP autorizados del ETF (nombre de la entidad). */
  aps: string[]
  /** Caja: los ETF que puede filtrar (también los que no tienen órdenes). */
  etfs?: string[]
  /** Rango de «Fecha de registro» (DD/MM/AAAA). */
  min?: string
  max?: string
  /** Columna final: «Edición» u otra con opciones. */
  ultima: { id: string; label: string; valor: (o: Orden) => string }
}

export function filtrosOrdenesConsulta(ordenes: Orden[], { rol, aps, etfs = [], min, max, ultima }: OpcionesFiltros) {
  return [
    { id: 'numero', columnId: 'id', label: 'Nº de orden', type: 'text', placeholder: 'CR-0106' },
    {
      id: 'tipo',
      columnId: 'tipo',
      label: 'Tipo',
      type: 'multiselect',
      options: Object.entries(TIPOS_ORDEN).map(([value, t]) => ({ value, label: t.label })),
      match: (o: Orden, valores: string[]) => valores.includes(o.tipo),
    },
    rol === 'CAJA'
      ? {
          // Caja: un solo criterio para la columna «ETF · AP»; elige ETF o AP.
          id: 'ap',
          columnId: 'ap',
          label: 'ETF · AP',
          type: 'multiselect',
          options: [...unicos([...etfs, ...ordenes.map((o) => o.etfId)]).sort(), ...unicos([...aps, ...ordenes.map((o) => o.apNombre)]).sort()],
          match: (o: Orden, valores: string[]) => valores.includes(o.etfId) || valores.includes(o.apNombre),
        }
      : {
          id: 'ap',
          columnId: 'ap',
          label: 'AP',
          type: 'multiselect',
          options: unicos([...aps, ...ordenes.map((o) => o.apNombre)]).sort(),
          match: (o: Orden, valores: string[]) => valores.includes(o.apNombre),
        },
    ...rango('umc', 'UMC'),
    ...rango('unidades', 'Unidades ETF'),
    { id: 'pcf', columnId: 'pcf', label: 'PCF de referencia', type: 'text', placeholder: 'PCF-2026-10-14-ARGBL' },
    { id: 'registro', columnId: 'registradaAt', label: 'Fecha de registro', type: 'dateRange', min, max },
    // Una sola rueda HH · MM · SS, como en Órdenes del AP: abre en el inicio de la ventana.
    { id: 'hora', columnId: 'hora', label: 'Hora de registro', type: 'time', placeholder: '10:30:00' },
    {
      id: ultima.id,
      columnId: ultima.id,
      label: ultima.label,
      type: 'multiselect',
      options: unicos(ordenes.map(ultima.valor)),
      match: (o: Orden, valores: string[]) => valores.includes(ultima.valor(o)),
    },
    {
      id: 'estado',
      columnId: 'estado',
      label: 'Estado',
      type: 'multiselect',
      options: unicos(ordenes.map((o) => o.derivada.estado)).map((e) => ({ value: e, label: defEstadoEnOrdenes(e)?.label ?? e })),
      match: (o: Orden, valores: string[]) => valores.includes(o.derivada.estado),
    },
  ]
}

/**
 * Vacío filtrado: nombra lo elegido. Emisor: el AP («Participante 401») o
 * el rango, dentro de su ETF. Caja: el ETF («ARGCR no tiene órdenes
 * registradas en el período…», captura), el AP o el rango.
 */
export function vacioFiltradoConsulta(rol: RolConsulta, etfId: string, etfs: string[] = []) {
  return {
    titulo: 'No hay órdenes para este filtro',
    descripcion: (filtros: Record<string, any>) => {
      const elegidos: string[] = filtros.ap ?? []
      const r = filtros.registro
      const otros = Object.entries(filtros).some(([k, v]) => k !== 'ap' && k !== 'registro' && v != null && v !== '' && !(Array.isArray(v) && !v.length))
      const donde = rol === 'CAJA' ? '' : ` en ${etfId}`
      if (elegidos.length === 1 && !otros && !(r?.from || r?.to)) {
        const [uno] = elegidos
        if (rol === 'CAJA' && etfs.includes(uno)) return `${uno} no tiene órdenes registradas en el período. Probá con otro ETF o quitá el filtro.`
        return `${uno} no registró órdenes${rol === 'CAJA' ? ' en el período' : donde}. Probá con otro AP o quitá el filtro.`
      }
      if ((r?.from || r?.to) && !elegidos.length && !otros) {
        const a = r.from || r.to
        const b = r.to || r.from
        return `Entre el ${fmtFechaCorta(aIso(a))} y el ${fmtFechaCorta(aIso(b))} los AP no registraron órdenes${donde}. Probá con otro rango de fechas.`
      }
      return 'Ninguna orden coincide con los filtros elegidos. Probá con otros criterios o quitá los filtros.'
    },
  }
}
