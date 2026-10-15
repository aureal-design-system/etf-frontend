/**
 * ThemeToggle — el cambio de tema claro / oscuro de la plataforma.
 *
 * En las pantallas internas vive en el menú del Profile Chip (el switch
 * «Modo oscuro» del kit). `useThemeToggle()` le pasa al chip el estado y
 * la acción del tema de la app (`ThemeProvider`), para que el switch y
 * cualquier otro control del tema muevan la misma fuente de verdad.
 */
import { useTheme } from '../app/providers/ThemeProvider'

export function useThemeToggle(): { darkMode: boolean; onToggleTheme: () => void; showThemeToggle: true } {
  const { oscuro, alternarTema } = useTheme()
  return { darkMode: oscuro, onToggleTheme: alternarTema, showThemeToggle: true }
}
