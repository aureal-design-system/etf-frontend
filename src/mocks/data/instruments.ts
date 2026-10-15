/**
 * MOCK: ETFs de prueba (F00). Se elimina al integrar.
 * TODO-BACKEND: maestro de ETFs con su emisor y unidades por UMC.
 */
export const ETFS = [
  // El del maquetado en alta (Figma 2102:15287): PCF del día del AP.
  {
    id: 'ARGBL',
    nombre: 'Argentina Blue Chip ETF',
    emisorId: 'quinto',
    unidadesPorUmc: 5000,
    moneda: 'ARS',
    depositaria: 'Banco de Valores (depositaria)',
  },
  {
    id: 'ARGTR',
    nombre: 'Argentina Total Return',
    emisorId: 'galicia',
    unidadesPorUmc: 10000,
    moneda: 'ARS',
    depositaria: 'Banco de Galicia (depositaria)',
  },
  {
    id: 'ARGBND',
    nombre: 'Argentina Bonos',
    emisorId: 'galicia',
    unidadesPorUmc: 5000,
    moneda: 'ARS',
    depositaria: 'Banco de Galicia (depositaria)',
  },
  {
    id: 'BLZCD',
    nombre: 'Balanz Cedears',
    emisorId: 'balanz',
    unidadesPorUmc: 20000,
    moneda: 'ARS',
    depositaria: 'Banco de Valores (depositaria)',
  },
]

export const etf = (id) => ETFS.find((e) => e.id === id) ?? null
