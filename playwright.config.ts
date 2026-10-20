/**
 * Tests de punta a punta (Playwright) contra la app con la API mock.
 *
 *   pnpm test:e2e
 *
 * Usa el puerto de ETF embebida en la documentación (5175): si ya está
 * corriendo (`npm run dev` de la documentación), la reusa; si no, la
 * levanta.
 */
import { defineConfig, devices } from '@playwright/test'

const PUERTO = 5175

export default defineConfig({
  testDir: './e2e',
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PUERTO}`,
    viewport: { width: 1920, height: 1080 },
  },
  webServer: {
    command: `pnpm exec vite --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})
