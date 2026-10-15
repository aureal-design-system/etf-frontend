/**
 * Variables de entorno — doc 02 §10.
 * Única puerta a `import.meta.env`: ninguna otra pieza lee `VITE_*`.
 */
const leerBooleano = (valor, porDefecto) => {
  if (valor === undefined || valor === '') return porDefecto
  return String(valor).toLowerCase() === 'true'
}

export const env = {
  /** `true`: `etfApi` resuelve contra `src/mocks/`. */
  USE_MOCKS: leerBooleano(import.meta.env.VITE_USE_MOCKS, true),
  /** `mock` = login temporal · `okta` = Okta (no integrado). */
  AUTH_MODE: import.meta.env.VITE_AUTH_MODE || 'mock',
  /** Muestra la carga de PCF del Emisor (supuesto S5). */
  FEATURE_PCF_UPLOAD: leerBooleano(import.meta.env.VITE_FEATURE_PCF_UPLOAD, true),
  // TODO-OKTA: completar al integrar Okta.
  OKTA_ISSUER: import.meta.env.VITE_OKTA_ISSUER || '',
  OKTA_CLIENT_ID: import.meta.env.VITE_OKTA_CLIENT_ID || '',
  OKTA_REDIRECT_URI: import.meta.env.VITE_OKTA_REDIRECT_URI || '',
  /** Versión del package.json (inyectada por Vite). */
  VERSION: typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '0.0.0',
}
