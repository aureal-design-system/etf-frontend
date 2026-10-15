/**
 * Todos los providers de la app, en orden: tema → caché de datos →
 * repositorios. Los que necesitan el router (sesión, toasts) van en la
 * raíz de las rutas (`router/RaizApp`).
 */
import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Dependencies } from './dependencies'
import { DependenciesProvider } from './DependenciesProvider'
import { QueryProvider } from './QueryProvider'
import { ThemeProvider, type Tema } from './ThemeProvider'

interface Props {
  queryClient: QueryClient
  dependencies: Dependencies
  tema?: Tema | null
  children: ReactNode
}

export function AppProviders({ queryClient, dependencies, tema, children }: Props) {
  return (
    <ThemeProvider inicial={tema}>
      <QueryProvider client={queryClient}>
        <DependenciesProvider dependencies={dependencies}>{children}</DependenciesProvider>
      </QueryProvider>
    </ThemeProvider>
  )
}
