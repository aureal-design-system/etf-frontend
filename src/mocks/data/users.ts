/**
 * MOCK: usuarios temporales, se elimina al integrar Okta (F00).
 *
 * Contraseña de todos: `etf2026`. Los roles por ETF NO están acá: salen
 * de los ETFs (Emisor), de las autorizaciones (AP) y del alcance global
 * (Caja), igual que deberá resolverlos el backend. Así, cuando Caja
 * aprueba una autorización, el AP la ve en su próxima carga de datos.
 */
export const PASSWORD_MOCK = 'etf2026'

export const USUARIOS = [
  {
    id: 'u-emisor-galicia',
    username: 'emisor.galicia',
    displayName: 'Lucía Fernández',
    email: 'lfernandez@galicia.demo',
    entityId: 'galicia',
    resumen: 'Emisor de ARGTR y ARGBND',
    prueba: 'Emisor con dos ETFs, uno con PCF válido y otro rechazado.',
  },
  {
    id: 'u-emisor-quinto',
    username: 'emisor.quinto',
    displayName: 'Paula Medina',
    email: 'pmedina@quinto.demo',
    entityId: 'quinto',
    resumen: 'Emisor de ARGBL',
    prueba: 'PCF del día e historial del Emisor (diseño en alta). Los estados del PCF de hoy se eligen en «Hora simulada».',
  },
  {
    id: 'u-ap-santander',
    username: 'ap.santander',
    displayName: 'Martín Gómez',
    email: 'mgomez@santander.demo',
    entityId: 'santander',
    resumen: 'AP en ARGBL, ARGTR y BLZCD',
    prueba: 'AP de tres ETFs de emisores distintos (ARGBL es el PCF del maquetado); alta de órdenes.',
  },
  {
    id: 'u-ap-macro',
    username: 'ap.macro',
    displayName: 'Carla Ruiz',
    email: 'cruiz@macro.demo',
    entityId: 'macro',
    resumen: 'AP en ARGTR',
    prueba: 'Segundo AP del mismo ETF: no ve las órdenes de Santander.',
  },
  {
    id: 'u-balanz',
    username: 'balanz.operador',
    displayName: 'Diego Herrera',
    email: 'dherrera@balanz.demo',
    entityId: 'balanz',
    resumen: 'Emisor de BLZCD · AP en ARGTR',
    prueba: 'Usuario multi-rol: selección y cambio de rol.',
  },
  {
    id: 'u-ap-allaria',
    username: 'ap.allaria',
    displayName: 'Tomás Acosta',
    email: 'tacosta@allaria.demo',
    entityId: 'allaria',
    resumen: 'AP en ARGTR, pendiente de Caja',
    prueba: 'AP sin ETFs activos: estado vacío guiado.',
  },
  {
    id: 'u-caja',
    username: 'caja.operador',
    displayName: 'Valeria Sosa',
    email: 'vsosa@cajadevalores.demo',
    entityId: 'caja',
    resumen: 'Caja (todos los ETFs)',
    prueba: 'Lectura total y aprobación de autorizaciones.',
  },
]
