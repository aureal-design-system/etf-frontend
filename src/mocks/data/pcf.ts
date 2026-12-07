/**
 * MOCK: PCF de prueba (F02). Se elimina al integrar.
 *
 * ARGTR y BLZCD con PCF válido hoy; ARGBND con el PCF de hoy rechazado
 * (operatoria suspendida, S6). El historial cubre el último mes hábil
 * con un reemplazo (reingesta forzada) y rechazos.
 *
 * Los precios, los ISIN (salvo los de ARGBL, que son los del diseño), las
 * cuotapartes en circulación y el aforo son ficticios. Valor, % del portfolio, NAV y valor de
 * integración en cash NO se guardan: se calculan en `domain/pcfRules.js`
 * a partir de nominal × precio, igual que tendrá que llegar del backend.
 *
 * TODO-BACKEND: obtener el PCF vigente de un ETF para la fecha operativa.
 * Cabecera (versión, hora de recepción, estado de validación y de
 * distribución), valuación y composición por especie. Endpoint y forma
 * de respuesta a definir con el orquestador.
 */
import { esHabil, siguienteHabil } from '../../domain/jornada/calendario'
import { aDate, isoFecha } from '../../shared/format/format'

export const HOY_MOCK = '2026-10-14'
/** Último día del mes de datos «armado a mano» (con versiones especiales). */
const ULTIMO_DIA_MOCK = '2026-10-16'
/** Hasta dónde hay PCF: la hora simulada avanza en tiempo real, y pasado
 *  el 16/10 la demo se quedaba sin PCF (operatoria suspendida en todos). */
const FIN_DATOS_MOCK = '2026-12-31'

const MARGENES = [2, 2.5, 3]

/* [ticker, descripción, código CV, nominal por UMC, precio de cierre, integrable en cash, margen %?] */
const BASE = {
  // El maquetado en alta del PCF del AP (Figma «Versión 2 · PCF del día
  // (AP)», 2854:2152): mismos títulos, ISIN, nominales, cierres, márgenes,
  // cuotapartes y aforo. `exactoHoy`: el 14/10 sin variación de precio,
  // para que la pantalla muestre los valores del diseño
  // (canasta $ 242.630.500,00 · NAV/UMC $ 242.758.950,75).
  ARGBL: {
    cashComponentPorUmc: 128450.75,
    totalCuotapartes: 1250000,
    aforo: 10,
    exactoHoy: true,
    isin: {
      GGAL: 'ARP495251018',
      YPFD: 'ARP9897X1319',
      PAMP: 'ARP7464E1061',
      BMA: 'ARP125991090',
      VIST: 'US92837L1098',
      LOMA: 'ARLOMA010019',
    },
    especies: [
      ['GGAL', 'Grupo Financiero Galicia', '02510', 7200, 8312.5, true, 5],
      ['YPFD', 'YPF S.A.', '05614', 2400, 46180, true, 4],
      ['PAMP', 'Pampa Energía', '04815', 4100, 5945, true, 5],
      ['BMA', 'Banco Macro', '01180', 1800, 9740, true, 5],
      ['VIST', 'Vista Energy (CEDEAR)', '09411', 900, 21640, false],
      ['LOMA', 'Loma Negra', '03340', 3600, 2935, false],
    ],
  },
  ARGTR: {
    cashComponentPorUmc: 12430,
    totalCuotapartes: 2400000,
    aforo: 10,
    especies: [
      ['GGAL', 'Grupo Financiero Galicia', '00534', 1200, 1326, true],
      ['YPFD', 'YPF', '00710', 800, 1620, false],
      ['PAMP', 'Pampa Energía', '00457', 450, 2795, false],
      ['BMA', 'Banco Macro', '00561', 1100, 1073, true],
      ['TXAR', 'Ternium Argentina', '00665', 1600, 690, true],
      ['ALUA', 'Aluar Aluminio Argentino', '00028', 2100, 495, true],
      ['CEPU', 'Central Puerto', '00916', 1300, 760, true],
      ['TGSU2', 'Transportadora de Gas del Sur', '00670', 310, 3105, false],
      ['COME', 'Sociedad Comercial del Plata', '00117', 9800, 90.3, true],
      ['LOMA', 'Loma Negra', '00908', 520, 1678, true],
      ['CRES', 'Cresud', '00186', 870, 958, true],
      ['EDN', 'Edenor', '00918', 610, 1348.05, true],
    ],
  },
  BLZCD: {
    cashComponentPorUmc: -3120,
    totalCuotapartes: 850000,
    aforo: 15,
    especies: [
      ['AAPL', 'Apple Inc. (CEDEAR)', '08445', 79, 14250, true],
      ['MSFT', 'Microsoft Corp. (CEDEAR)', '08449', 71, 15900, true],
      ['GOOGL', 'Alphabet Inc. (CEDEAR)', '08441', 165, 6820, true],
      ['AMZN', 'Amazon.com Inc. (CEDEAR)', '08443', 527, 2130, true],
      ['NVDA', 'NVIDIA Corp. (CEDEAR)', '08452', 123, 9140, true],
      ['META', 'Meta Platforms (CEDEAR)', '08448', 36, 31450, true],
      ['TSLA', 'Tesla Inc. (CEDEAR)', '08454', 30, 37800, true],
      ['KO', 'Coca-Cola Co. (CEDEAR)', '08413', 60, 18600, true],
      ['JPM', 'JPMorgan Chase (CEDEAR)', '08412', 41, 27300, true],
      ['V', 'Visa Inc. (CEDEAR)', '08458', 34, 32800, true],
      ['DIS', 'Walt Disney Co. (CEDEAR)', '08405', 94, 11950, true],
      ['BABA', 'Alibaba Group (CEDEAR)', '08401', 108, 10400, false],
      ['MELI', 'MercadoLibre Inc. (CEDEAR)', '08447', 45, 24700, false],
      ['XOM', 'Exxon Mobil (CEDEAR)', '08409', 53, 21050, true],
      ['WMT', 'Walmart Inc. (CEDEAR)', '08459', 256, 4380, true],
    ],
  },
  ARGBND: {
    cashComponentPorUmc: 4210,
    totalCuotapartes: 3100000,
    aforo: 20,
    especies: [
      ['AL30', 'Bonar 2030 (ley local)', '05921', 2400, 715.5, true],
      ['GD30', 'Global 2030 (ley NY)', '81086', 2100, 742, true],
      ['AL35', 'Bonar 2035 (ley local)', '05924', 1900, 838, true],
      ['GD35', 'Global 2035 (ley NY)', '81089', 1700, 865, true],
      ['AE38', 'Bonar 2038 (ley local)', '05923', 1500, 901, false],
      ['GD38', 'Global 2038 (ley NY)', '81088', 1400, 935, true],
      ['AL41', 'Bonar 2041 (ley local)', '05925', 1300, 802, true],
      ['GD41', 'Global 2041 (ley NY)', '81090', 1200, 829, true],
      ['TX26', 'Boncer 2026', '05405', 3000, 1168, false],
      ['TZX26', 'Bono dual CER 2026', '05497', 2800, 410.5, true],
    ],
  },
}

/** ISIN ficticio (12 caracteres) a partir del código CV, para los ETF sin ISIN en el diseño. */
const isinMock = (codigoCV) => `AR${codigoCV.padStart(9, '0')}0`

/** Variación determinística del precio por día: el historial no es una copia del día. */
const factorDia = (indice, k) => 1 + 0.006 * Math.sin(indice * 1.7 + k * 0.9)

function composicionDe(etfId, fecha, indiceDia) {
  const base = BASE[etfId]
  const exacto = base.exactoHoy && fecha === HOY_MOCK
  return base.especies.map(([ticker, descripcion, codigoCV, nominal, precio, integrable, margen], k) => ({
    ticker,
    isin: base.isin?.[ticker] ?? isinMock(codigoCV),
    descripcion,
    codigoCV,
    nominalPorUmc: nominal,
    precioCierre: exacto ? precio : Math.round(precio * factorDia(indiceDia, k) * 100) / 100,
    integrableCash: integrable,
    margen: integrable ? (margen ?? MARGENES[k % MARGENES.length]) : null,
    fechaVigencia: fecha,
  }))
}

/* ─── Versiones especiales del mes ───────────────────────────────── */

const ESPECIALES = {
  // ARGTR — reingesta forzada el 13/10: la v1 quedó reemplazada por la v2.
  'ARGTR|2026-10-13': [
    {
      version: 1,
      hora: '07:58',
      estado: 'REEMPLAZADO',
      motivo: 'Reemplazado por reingesta forzada: el Emisor corrigió el nominal de CEPU.',
      distribucion: 'DISTRIBUIDO',
    },
    { version: 2, hora: '08:31', estado: 'VALIDO', distribucion: 'DISTRIBUIDO' },
  ],
  // ARGTR — rechazo el 08/10 y versión válida posterior.
  'ARGTR|2026-10-08': [
    {
      version: 1,
      hora: '08:20',
      estado: 'RECHAZADO',
      motivo: 'Falta el % del portfolio en LOMA (fila 10).',
      faltantes: { LOMA: ['pct'] },
      distribucion: null,
    },
    { version: 2, hora: '09:12', estado: 'VALIDO', distribucion: 'DISTRIBUIDO' },
  ],
  'ARGTR|2026-10-14': [{ version: 1, hora: '08:42', estado: 'VALIDO', distribucion: 'DISTRIBUIDO' }],
  'ARGBL|2026-10-14': [{ version: 1, hora: '08:35', estado: 'VALIDO', distribucion: 'DISTRIBUIDO' }],
  // ARGBND — hoy rechazado: operatoria suspendida.
  'ARGBND|2026-10-14': [
    {
      version: 1,
      hora: '09:10',
      estado: 'RECHAZADO',
      motivo:
        'Faltan campos obligatorios: cantidad nominal por UMC en AL35 (fila 3) y % del portfolio en GD35 (fila 4).',
      faltantes: { AL35: ['nominalPorUmc'], GD35: ['pct'] },
      distribucion: null,
    },
  ],
  // ARGBND — el 01/10 no se publicó PCF.
  'ARGBND|2026-10-01': [],
  // BLZCD — hoy válido pero con error de distribución a BYMA (HU-1.3).
  'BLZCD|2026-10-14': [
    {
      version: 1,
      hora: '08:55',
      estado: 'VALIDO',
      distribucion: 'ERROR',
      detalleDistribucion: 'BYMA no confirmó la recepción (timeout 09:02). Reintento automático pendiente.',
    },
  ],
  // BLZCD — el jueves 15/10 el Emisor no publica PCF: el AP ve la operatoria
  // suspendida (atajo «T1 19:00» o cualquier hora del 15/10 desde las 10:00).
  'BLZCD|2026-10-15': [],
  'BLZCD|2026-10-09': [
    { version: 1, hora: '08:47', estado: 'VALIDO', distribucion: 'DISTRIBUIDO' },
  ],
}

/* ─── Generación del mes ─────────────────────────────────────────── */

function diasHabilesHasta(hasta, cantidad) {
  const dias = []
  const d = aDate(hasta)
  while (dias.length < cantidad) {
    const iso = isoFecha(d)
    if (esHabil(iso)) dias.push(iso)
    d.setDate(d.getDate() - 1)
  }
  return dias.reverse()
}

function diasHabilesDespuesDe(desde, hasta) {
  const dias = []
  const d = aDate(desde)
  d.setDate(d.getDate() + 1)
  while (isoFecha(d) <= hasta) {
    const iso = isoFecha(d)
    if (esHabil(iso)) dias.push(iso)
    d.setDate(d.getDate() + 1)
  }
  return dias
}

const HORAS_BASE = { ARGBL: '08:3', ARGTR: '08:4', BLZCD: '08:5', ARGBND: '09:0' }

function generar() {
  const lista = []
  // El mes hasta el viernes 16/10 y, después, un PCF válido por día hábil
  // hasta fin de año. Los de días futuros existen, pero sólo se ven cuando
  // la hora simulada pasa su hora de recepción.
  const dias = [...diasHabilesHasta(ULTIMO_DIA_MOCK, 25), ...diasHabilesDespuesDe(ULTIMO_DIA_MOCK, FIN_DATOS_MOCK)]
  Object.keys(BASE).forEach((etfId) => {
    dias.forEach((fecha, indice) => {
      const especiales = ESPECIALES[`${etfId}|${fecha}`]
      const versiones = especiales ?? [
        {
          version: 1,
          hora: `${HORAS_BASE[etfId]}${indice % 10}`,
          estado: 'VALIDO',
          distribucion: 'DISTRIBUIDO',
        },
      ]
      versiones.forEach((v) => {
        const composicion = composicionDe(etfId, fecha, indice).map((e) => {
          const faltan = v.faltantes?.[e.ticker] ?? []
          return {
            ...e,
            ...(faltan.includes('nominalPorUmc') ? { nominalPorUmc: null } : null),
            faltantes: faltan,
          }
        })
        lista.push({
          id: `PCF-${etfId}-${fecha.replaceAll('-', '')}-${v.version}`,
          etfId,
          fecha,
          version: v.version,
          recibidoAt: `${fecha}T${v.hora}`,
          estado: v.estado,
          motivoRechazo: v.motivo ?? null,
          especiesAfectadas: Object.keys(v.faltantes ?? {}),
          distribucion: v.distribucion,
          detalleDistribucion: v.detalleDistribucion ?? null,
          cashComponentPorUmc: BASE[etfId].cashComponentPorUmc,
          totalCuotapartes: BASE[etfId].totalCuotapartes,
          // Se liquida en T+1 (el día hábil siguiente a la fecha del PCF).
          fechaLiquidacion: siguienteHabil(fecha),
          aforo: BASE[etfId].aforo,
          // La etapa (inicio / fin de jornada) depende de la hora simulada:
          // la pone `pcfsVisibles` (db.ts).
          etapa: 'INICIO_JORNADA',
          composicion,
          origen: 'API del Emisor',
        })
      })
    })
  })
  return lista
}

export const PCFS_INICIALES = generar()

/* ─── Escenario del PCF de hoy de ARGBL (simulación) ─────────────── */

/**
 * MOCK: los estados del PCF del día del diseño del Emisor (ARGBL, Quinto).
 * Se eligen en «Hora simulada › PCF de hoy de ARGBL». Cambia el dato para
 * todos los roles, como lo haría el backend; cada rol lo muestra a su
 * manera (el AP no ve el detalle de un PCF inválido).
 *
 *   RECIBIDO       la v1 de las 08:35, válida (el dato de siempre)
 *   SIN_RECIBIR    el Emisor todavía no lo publicó
 *   INVALIDO       llegó una v1 sin campos obligatorios: no reemplaza al
 *                  último válido (HU-1.2)
 *   NUEVA_VERSION  la v1 válida y, desde que se elige el escenario, una v2
 *                  válida con otros cierres: la pantalla avisa sin
 *                  reemplazar lo que se está mirando
 */
export const ESCENARIOS_PCF = [
  { id: 'RECIBIDO', label: 'Recibido y válido' },
  { id: 'SIN_RECIBIR', label: 'Sin recibir' },
  { id: 'INVALIDO', label: 'Inválido' },
  { id: 'NUEVA_VERSION', label: 'Nueva versión' },
] as const

export type EscenarioPcf = (typeof ESCENARIOS_PCF)[number]['id']

const ETF_ESCENARIO = 'ARGBL'

export function aplicarEscenarioPcf(lista: any[], escenario: EscenarioPcf, elegidoAt: string | null) {
  if (!escenario || escenario === 'RECIBIDO') return lista
  const esHoy = (p) => p.etfId === ETF_ESCENARIO && p.fecha === HOY_MOCK
  const v1 = lista.find((p) => esHoy(p) && p.version === 1)
  const resto = lista.filter((p) => !esHoy(p))
  if (!v1 || escenario === 'SIN_RECIBIR') return resto
  if (escenario === 'INVALIDO') {
    const faltantes = { YPFD: ['margen'], LOMA: ['pct'] }
    return [
      ...resto,
      {
        ...v1,
        estado: 'RECHAZADO',
        motivoRechazo: 'Faltan campos obligatorios en 2 especies (YPFD: margen · LOMA: % del portfolio).',
        especiesAfectadas: Object.keys(faltantes),
        distribucion: null,
        composicion: v1.composicion.map((e) => ({ ...e, faltantes: faltantes[e.ticker] ?? [] })),
      },
    ]
  }
  // NUEVA_VERSION: la v2 llega en el momento en que se eligió el escenario.
  const v2 = {
    ...v1,
    id: v1.id.replace(/-1$/, '-2'),
    version: 2,
    recibidoAt: elegidoAt ?? v1.recibidoAt,
    composicion: v1.composicion.map((e, k) => ({ ...e, precioCierre: Math.round(e.precioCierre * factorDia(3, k) * 100) / 100 })),
  }
  return [...resto, v1, v2]
}
