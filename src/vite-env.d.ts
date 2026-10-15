/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string
  readonly VITE_AUTH_MODE?: 'mock' | 'okta'
  readonly VITE_FEATURE_PCF_UPLOAD?: string
  readonly VITE_OKTA_ISSUER?: string
  readonly VITE_OKTA_CLIENT_ID?: string
  readonly VITE_OKTA_REDIRECT_URI?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

/** Versión del package.json, inyectada por Vite (`define`). */
declare const __APP_VERSION__: string
