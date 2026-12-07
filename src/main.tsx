/**
 * Entrada de la app.
 *
 * 1. Con `VITE_USE_MOCKS=true` arranca la API mock (MSW) — único import
 *    de `src/mocks/`, dinámico: con la API real no entra al bundle.
 * 2. Parámetros de entrada (los usa la documentación del design system
 *    al embeber la app), que después se quitan de la URL:
 *      ?usuario=…&rol=…  → MOCK: entra directo con ese usuario de prueba.
 *    `?tema=` ya no se lee: ETF abre siempre en oscuro y sólo el switch
 *    del Profile Chip lo cambia (`app/tema.ts`). Se sigue quitando de la
 *    URL por los enlaces viejos.
 * 3. Sincroniza la hora operativa con el servidor, le pasa esa hora al
 *    «hoy» de los calendarios del kit y monta React.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// El design system primero (tokens → tipografía → componentes → pantallas):
// la cascada depende del orden. No reordenar.
import './index.css'
import { App } from './app/App'
import { createDependencies } from './app/providers/dependencies'
import { aplicarTemaInicial } from './app/tema'
import { clock } from './core/clock'
import { createQueryClient } from './core/query/queryClient'
import type { Rol } from './domain/access/roles'
import { sesionStore } from './features/auth/session'
import { configurarHoy } from './shared/ui'

/** Estático a propósito (no `env.USE_MOCKS`): Vite reemplaza la variable al
 *  compilar y, con `VITE_USE_MOCKS=false`, descarta los imports de mocks
 *  — `src/mocks/` ni siquiera se genera en el bundle. */
const CON_MOCKS = import.meta.env.VITE_USE_MOCKS !== 'false'

// Antes de cualquier `await`: oscuro, salvo que el usuario haya elegido claro.
aplicarTemaInicial()

async function iniciar() {
  if (CON_MOCKS) {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass', quiet: true })
  }

  const dependencies = createDependencies()
  const params = new URLSearchParams(window.location.search)
  const usuario = params.get('usuario')
  if (usuario && CON_MOCKS) {
    const { ingresarComoPrueba } = await import('./features/simulacion/ingresarComoPrueba')
    await ingresarComoPrueba(dependencies, usuario, params.get('rol') as Rol | null)
  }
  if (params.has('tema') || usuario) {
    ;['tema', 'usuario', 'rol'].forEach((k) => params.delete(k))
    const query = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  }

  await clock.sincronizar()
  // Los calendarios del kit (Date Picker, filtros de fecha de la Table)
  // marcan «hoy» con la hora OPERATIVA, no la del navegador: con la hora
  // simulada, hoy es el 14/10/2026 aunque la máquina diga otra cosa. Es una
  // función: cada calendario la evalúa al dibujarse, así que sigue a
  // «Hora simulada» sin volver a configurar.
  configurarHoy(() => clock.now())

  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>
      <App queryClient={createQueryClient({ onNoAutenticado: () => sesionStore.forzarVencimiento() })} dependencies={dependencies} />
    </StrictMode>,
  )
}

iniciar()
