/**
 * Reglas del PCF — funciones puras, sin React (F02, HU-1.3 a HU-1.6).
 *
 * El PCF entra SÓLO por la API de ingesta del Emisor: la validación de
 * campos mínimos (HU-1.2) la hace el backend al ingestarlo. La plataforma
 * no lo carga ni lo modifica.
 */

const redondear = (n) => Math.round(n * 100) / 100

/**
 * Valuación por UMC y composición calculada.
 * Valor = nominal × precio de cierre T0; % = valor / valor de canasta;
 * valor de integración en cash = valor × (1 + margen) en las sustituibles;
 * NAV por UMC = canasta + cash component.
 */
export function valuarPcf(pcf, unidadesPorUmc) {
  const conValor = pcf.composicion.map((e) => ({
    ...e,
    valor: e.nominalPorUmc == null ? null : redondear(e.nominalPorUmc * e.precioCierre),
  }))
  const valorCanasta = redondear(conValor.reduce((s, e) => s + (e.valor ?? 0), 0))
  const filas = conValor.map((e) => ({
    ...e,
    pct: e.faltantes?.includes('pct') || e.valor == null ? null : (e.valor / valorCanasta) * 100,
    valorCash: e.integrableCash && e.valor != null ? redondear(e.valor * (1 + e.margen / 100)) : null,
  }))
  const navUmc = redondear(valorCanasta + pcf.cashComponentPorUmc)
  return {
    filas,
    valorCanasta,
    cashComponentPorUmc: pcf.cashComponentPorUmc,
    navUmc,
    navUnidad: redondear(navUmc / unidadesPorUmc),
    unidadesPorUmc,
    especies: filas.length,
    sustituibles: filas.filter((e) => e.integrableCash).length,
    noSustituibles: filas.filter((e) => !e.integrableCash).length,
  }
}

/**
 * Estado del PCF de un ETF para una fecha (HU-1.3, S6).
 * El vigente es la última versión VALIDO del día. Un PCF de un día
 * anterior NUNCA es vigente hoy.
 */
export function estadoPcfDelDia(versionesDelDia) {
  const ordenadas = [...versionesDelDia].sort((a, b) => b.version - a.version)
  const vigente = ordenadas.find((p) => p.estado === 'VALIDO') ?? null
  if (vigente) return { estado: 'VALIDO', pcf: vigente, versiones: ordenadas }
  const rechazado = ordenadas.find((p) => p.estado === 'RECHAZADO') ?? null
  if (rechazado) return { estado: 'RECHAZADO', pcf: rechazado, versiones: ordenadas }
  return { estado: 'SIN_PCF', pcf: null, versiones: ordenadas }
}
