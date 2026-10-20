/**
 * App: providers (caché de datos, repositorios) + router.
 */
import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import type { Dependencies } from './providers/dependencies'
import { AppProviders } from './providers/AppProviders'
import { router } from './router/router'

interface Props {
  queryClient: QueryClient
  dependencies: Dependencies
}

// React Router 7: el RouterProvider de DOM sale de `react-router/dom` (usa
// `flushSync` de react-dom). Los future flags de v6 ya son el default.
export function App({ queryClient, dependencies }: Props) {
  return (
    <AppProviders queryClient={queryClient} dependencies={dependencies}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
