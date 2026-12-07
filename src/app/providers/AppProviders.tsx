/**
 * Todos los providers de la app, en orden: caché de datos → repositorios.
 * Los que necesitan el router (sesión, toasts) van en la raíz de las rutas
 * (`router/RaizApp`). El tema no es un provider: lo aplica `main.tsx`
 * antes de montar (ver `app/tema.ts`).
 */
import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { Dependencies } from './dependencies'
import { DependenciesProvider } from './DependenciesProvider'
import { QueryProvider } from './QueryProvider'

interface Props {
  queryClient: QueryClient
  dependencies: Dependencies
  children: ReactNode
}

export function AppProviders({ queryClient, dependencies, children }: Props) {
  return (
    <QueryProvider client={queryClient}>
      <DependenciesProvider dependencies={dependencies}>{children}</DependenciesProvider>
    </QueryProvider>
  )
}
