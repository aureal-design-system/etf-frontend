/**
 * Tema claro / oscuro (tokens Aureal + tema BYMA, ver `index.css`).
 *
 * El estado del tema es el store del kit (`shared/ui/tema`): una sola
 * fuente de verdad que pone `data-theme` en `<html>` y que mueve tanto
 * el switch «Modo oscuro» del Profile Menu como cualquier ThemeToggle.
 * Este provider aplica el tema inicial pedido por la URL (`?tema=`, lo
 * usa la documentación del design system al embeber la app) y expone
 * `useTheme()` a las pantallas.
 */
import { useLayoutEffect, type ReactNode } from 'react'
import { cambiarTema, useTema } from '../../shared/ui'

export type Tema = 'dark' | 'light'

export function ThemeProvider({ inicial, children }: { inicial?: Tema | null; children: ReactNode }) {
  useLayoutEffect(() => {
    if (inicial) cambiarTema(inicial)
  }, [inicial])
  return <>{children}</>
}

/** `{ tema, oscuro, alternarTema, cambiarTema }` del store del kit. */
export const useTheme = (): { tema: Tema; oscuro: boolean; alternarTema: () => void; cambiarTema: (t: Tema) => void } => useTema()
