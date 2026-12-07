/**
 * Contrato de la API del PCF del día — lo que el backend tiene que
 * devolver (DTO) y su traducción al modelo del dominio.
 *
 * La pantalla consume el MODELO (`domain/pcf/types`), nunca el DTO: si el
 * backend real difiere en algo (decimales como texto, campos opcionales,
 * nombres), se ajusta acá y en ningún otro lado. Contrato completo, con
 * ejemplos y códigos de error: docs/contratos-api/pcf-del-dia.md.
 *
 * Quién calcula qué: el BACKEND calcula la valuación (valor, % del
 * portfolio, valor de integración en cash, NAV) y decide el estado del
 * día (al AP un PCF rechazado le llega como SIN_PCF, sin detalle). El
 * front sólo formatea y estima la orden con esos valores.
 */
import type { Etf, EtfConPcfHoy, Especie } from '../../../domain/etf/types'
import type { EspecieValuada, EstadoPcf, EtapaPcf, Pcf, PcfDelDia, PcfVersion, Valuacion } from '../../../domain/pcf/types'

/** Número tal como puede venir de la API: número o decimal en texto ("8312.50"). */
export type NumeroApi = number | string

export interface EspecieDto {
  ticker: string
  /** ⚠️ A confirmar con backend (V2 del AP): si no llega, la celda muestra «—». */
  isin?: string | null
  descripcion: string
  codigoCV: string
  nominalPorUmc: NumeroApi | null
  precioCierre: NumeroApi
  integrableCash: boolean
  margen: NumeroApi | null
  /** ISO `YYYY-MM-DD`. */
  fechaVigencia: string
  faltantes?: string[]
}

export interface EspecieValuadaDto extends EspecieDto {
  valor: NumeroApi | null
  pct: NumeroApi | null
  valorCash: NumeroApi | null
}

export interface ValuacionDto {
  filas: EspecieValuadaDto[]
  valorCanasta: NumeroApi
  cashComponentPorUmc: NumeroApi
  navUmc: NumeroApi
  navUnidad: NumeroApi
  unidadesPorUmc: NumeroApi
  especies: number
  sustituibles: number
  noSustituibles: number
}

export interface PcfDto {
  id: string
  etfId: string
  /** ISO `YYYY-MM-DD`. */
  fecha: string
  version: number
  /** ISO local `YYYY-MM-DDTHH:mm`. */
  recibidoAt: string
  estado: EstadoPcf
  motivoRechazo: string | null
  especiesAfectadas?: string[]
  distribucion: 'DISTRIBUIDO' | 'PENDIENTE' | 'ERROR' | null
  detalleDistribucion?: string | null
  cashComponentPorUmc: NumeroApi
  /*
   * ⚠️ A confirmar con backend (V2 del AP, Analista Funcional): nombres y
   * forma de estos cuatro. Opcionales: si no llegan, la valuación muestra «—».
   */
  totalCuotapartes?: NumeroApi | null
  /** ISO `YYYY-MM-DD`. */
  fechaLiquidacion?: string | null
  /** En % (10 → «10 %»). */
  aforo?: NumeroApi | null
  etapa?: EtapaPcf | null
  composicion: EspecieDto[]
  origen: string
}

export interface EtfDto {
  id: string
  nombre: string
  emisorId: string
  emisor?: string
  unidadesPorUmc: NumeroApi
  moneda: string
  depositaria: string
}

/** `GET /api/pcf/{ticker}` */
export interface PcfDelDiaDto {
  etf: EtfDto
  fecha: string
  habil: boolean
  estado: EstadoPcf
  pcf: PcfDto | null
  valuacion: ValuacionDto | null
  versionesDelDia?: PcfDto[]
  ultimoValido?: PcfDto | null
}

/** `GET /api/pcf/versions/{pcfId}` */
export interface PcfVersionDto {
  etf: EtfDto
  pcf: PcfDto
  valuacion: ValuacionDto
  esHoy: boolean
  /** Si es el PCF vigente para el rol (ver PcfVersion.esVigente). */
  esVigente?: boolean
}

/** Un elemento de `GET /api/instruments?scope=…` */
export interface EtfConPcfHoyDto extends EtfDto {
  pcfHoy: {
    estado: EstadoPcf
    recibidoAt: string | null
    version: number | null
    distribucion: string | null
    valuacion: ValuacionDto | null
  }
}

/* ─── Traducción DTO → dominio ──────────────────────────────────────── */

const num = (v: NumeroApi): number => (typeof v === 'number' ? v : Number(String(v).replace(',', '.')))
const numONull = (v: NumeroApi | null | undefined): number | null => (v === null || v === undefined || v === '' ? null : num(v))

const aEspecie = (e: EspecieDto): Especie => ({
  ticker: e.ticker,
  isin: e.isin ?? null,
  descripcion: e.descripcion,
  codigoCV: e.codigoCV,
  nominalPorUmc: numONull(e.nominalPorUmc),
  precioCierre: num(e.precioCierre),
  integrableCash: Boolean(e.integrableCash),
  margen: numONull(e.margen),
  fechaVigencia: e.fechaVigencia,
  faltantes: e.faltantes ?? [],
})

const aEspecieValuada = (e: EspecieValuadaDto): EspecieValuada => ({
  ...aEspecie(e),
  valor: numONull(e.valor),
  pct: numONull(e.pct),
  valorCash: numONull(e.valorCash),
})

export const aValuacion = (v: ValuacionDto): Valuacion => ({
  filas: v.filas.map(aEspecieValuada),
  valorCanasta: num(v.valorCanasta),
  cashComponentPorUmc: num(v.cashComponentPorUmc),
  navUmc: num(v.navUmc),
  navUnidad: num(v.navUnidad),
  unidadesPorUmc: num(v.unidadesPorUmc),
  especies: v.especies,
  sustituibles: v.sustituibles,
  noSustituibles: v.noSustituibles,
})

export const aPcf = (p: PcfDto): Pcf => ({
  id: p.id,
  etfId: p.etfId,
  fecha: p.fecha,
  version: p.version,
  recibidoAt: p.recibidoAt,
  estado: p.estado,
  motivoRechazo: p.motivoRechazo ?? null,
  especiesAfectadas: p.especiesAfectadas ?? [],
  distribucion: p.distribucion ?? null,
  detalleDistribucion: p.detalleDistribucion ?? null,
  cashComponentPorUmc: num(p.cashComponentPorUmc),
  totalCuotapartes: numONull(p.totalCuotapartes),
  fechaLiquidacion: p.fechaLiquidacion ?? null,
  aforo: numONull(p.aforo),
  etapa: p.etapa ?? null,
  composicion: p.composicion.map(aEspecie),
  origen: p.origen,
})

export const aEtf = (e: EtfDto): Etf => ({
  id: e.id,
  nombre: e.nombre,
  emisorId: e.emisorId,
  emisor: e.emisor,
  unidadesPorUmc: num(e.unidadesPorUmc),
  moneda: e.moneda,
  depositaria: e.depositaria,
})

export const aPcfDelDia = (d: PcfDelDiaDto): PcfDelDia => ({
  etf: aEtf(d.etf),
  fecha: d.fecha,
  habil: d.habil,
  estado: d.estado,
  pcf: d.pcf ? aPcf(d.pcf) : null,
  valuacion: d.valuacion ? aValuacion(d.valuacion) : null,
  versionesDelDia: (d.versionesDelDia ?? []).map(aPcf),
  ultimoValido: d.ultimoValido ? aPcf(d.ultimoValido) : null,
})

export const aPcfVersion = (d: PcfVersionDto): PcfVersion => ({
  etf: aEtf(d.etf),
  pcf: aPcf(d.pcf),
  valuacion: aValuacion(d.valuacion),
  esHoy: d.esHoy,
  esVigente: Boolean(d.esVigente),
})

export const aEtfConPcfHoy = (e: EtfConPcfHoyDto): EtfConPcfHoy => ({
  ...aEtf(e),
  pcfHoy: {
    estado: e.pcfHoy.estado,
    recibidoAt: e.pcfHoy.recibidoAt,
    version: e.pcfHoy.version,
    distribucion: e.pcfHoy.distribucion,
    valuacion: e.pcfHoy.valuacion ? aValuacion(e.pcfHoy.valuacion) : null,
  },
})
