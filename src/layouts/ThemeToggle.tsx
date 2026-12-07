/**
 * ThemeToggle — el cambio de tema claro / oscuro de la plataforma.
 *
 * En las pantallas internas vive en el menú del Profile Chip (el switch
 * «Modo oscuro» del kit), y es el ÚNICO control que cambia el tema de ETF.
 * `useThemeToggle()` le pasa al chip el estado y la acción del tema de la
 * app (`app/tema.ts`), que además recuerda la elección.
 */
import { useTheme } from '../app/tema'

export function useThemeToggle(): { darkMode: boolean; onToggleTheme: () => void; showThemeToggle: true } {
  const { oscuro, alternarTema } = useTheme()
  return { darkMode: oscuro, onToggleTheme: alternarTema, showThemeToggle: true }
}
