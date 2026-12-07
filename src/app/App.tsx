/**
 * App: providers (caché de datos, repositorios) + router.
 */
import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import type { Dependencies } from './providers/dependencies'
import { AppProviders } from './providers/AppProviders'
import { crearRouter } from './router/router'

interface Props {
  queryClient: QueryClient
  dependencies: Dependencies
}

let router: ReturnType<typeof crearRouter> | undefined

// React Router 7: el RouterProvider de DOM sale de `react-router/dom` (usa
// `flushSync` de react-dom). Los future flags de v6 ya son el default.
export function App({ queryClient, dependencies }: Props) {
  // Uno solo por app, creado al dibujarla por primera vez (ver `crearRouter`).
  router ??= crearRouter()
  return (
    <AppProviders queryClient={queryClient} dependencies={dependencies}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
