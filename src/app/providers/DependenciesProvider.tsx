/**
 * Provider de dependencias: expone los repositorios a toda la app.
 */
import { createContext, useContext, type ReactNode } from 'react'
import type { Dependencies } from './dependencies'

const Contexto = createContext<Dependencies | null>(null)

export function DependenciesProvider({ dependencies, children }: { dependencies: Dependencies; children: ReactNode }) {
  return <Contexto.Provider value={dependencies}>{children}</Contexto.Provider>
}

export function useDependencies(): Dependencies {
  const ctx = useContext(Contexto)
  if (!ctx) throw new Error('useDependencies fuera de <DependenciesProvider>')
  return ctx
}
