/**
 * Tema claro / oscuro de ETF (tokens Aureal + tema BYMA, ver `index.css`).
 *
 * ETF abre SIEMPRE en oscuro. Lo pasa a claro sólo el usuario, con el
 * switch «Modo oscuro» del menú del Profile Chip; esa elección se
 * recuerda (`localStorage` → `etf-tema`) y queda hasta que la vuelva a
 * cambiar desde ahí.
 *
 * Nada más mueve el tema: ni un `?tema=` en la URL ni el `aureal-theme`
 * que el store del kit deja en el storage. Antes la documentación del
 * design system embebía la app con `?tema=` y el kit lo guardaba, así que
 * ETF quedaba en claro también al abrirla directo. Por eso ETF tiene su
 * propia clave, que sólo escribe `elegirTema()`.
 *
 * El estado sigue siendo el store del kit (`shared/ui/tema`): una sola
 * fuente de verdad que pone `data-theme` en `<html>` y que leen todos los
 * componentes.
 */
import { cambiarTema, obtenerTema, useTema } from '../shared/ui'

export type Tema = 'dark' | 'light'

/** Clave propia de ETF en `localStorage`: sólo la escribe `elegirTema()`. */
export const CLAVE_TEMA = 'etf-tema'

/** El tema con el que abre ETF: oscuro, salvo que el usuario haya elegido claro. */
export function temaInicial(): Tema {
  try {
    return localStorage.getItem(CLAVE_TEMA) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/**
 * Aplica el tema inicial. Se llama al cargar `main.tsx`, antes de
 * cualquier `await`: el kit ya aplicó lo que tuviera `aureal-theme` al
 * importarse, y esto lo corrige en el mismo tick, antes de que se pinte.
 */
export function aplicarTemaInicial(): void {
  cambiarTema(temaInicial())
}

/** El cambio de tema del usuario (switch «Modo oscuro» del Profile Chip): lo aplica y lo recuerda. */
export function elegirTema(tema: Tema): void {
  cambiarTema(tema)
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    /* storage bloqueado: el tema igual aplica en esta sesión */
  }
}

/** `{ tema, oscuro, alternarTema, cambiarTema }`: el tema del kit, con los cambios que recuerda ETF. */
export function useTheme(): { tema: Tema; oscuro: boolean; alternarTema: () => void; cambiarTema: (t: Tema) => void } {
  const { tema, oscuro } = useTema()
  return {
    tema,
    oscuro,
    cambiarTema: elegirTema,
    alternarTema: () => elegirTema(obtenerTema() === 'dark' ? 'light' : 'dark'),
  }
}
