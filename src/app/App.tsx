/**
 * App: providers (tema, caché de datos, repositorios) + router.
 */
import type { QueryClient } from '@tanstack/react-query'
import { RouterProvider } from 'react-router/dom'
import type { Dependencies } from './providers/dependencies'
import { AppProviders } from './providers/AppProviders'
import type { Tema } from './providers/ThemeProvider'
import { router } from './router/router'

interface Props {
  queryClient: QueryClient
  dependencies: Dependencies
  tema?: Tema | null
}

// React Router 7: el RouterProvider de DOM sale de `react-router/dom` (usa
// `flushSync` de react-dom). Los future flags de v6 ya son el default.
export function App({ queryClient, dependencies, tema }: Props) {
  return (
    <AppProviders queryClient={queryClient} dependencies={dependencies} tema={tema}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
