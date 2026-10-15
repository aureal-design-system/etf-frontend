import { RouterProvider } from 'react-router/dom'
import { router } from './router'

// React Router 7: el RouterProvider de DOM sale de `react-router/dom` (usa
// `flushSync` de react-dom). Los future flags de v6 ya son el default.
export default function App() {
  return <RouterProvider router={router} />
}
