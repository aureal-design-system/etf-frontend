/**
 * Error inesperado en una pantalla (errorElement del router).
 * Doc 03 §7: «Ocurrió un error inesperado.» + id de referencia para
 * soporte · Reintentar / Ir al panel. Nadie queda atascado (README principio 1).
 */
import { useRouteError } from 'react-router-dom'
import { ErrorState, Panel } from '../components/ui'

export default function ErrorRuta({ enShell = false }) {
  const error = useRouteError()
  const referencia = `REF-${Date.now().toString(36).toUpperCase()}`
  if (import.meta.env.DEV) console.error('[ETF] error de pantalla', referencia, error)
  const estado = (
      <ErrorState
        size="M"
        illustrationType="error 500"
        title="Ocurrió un error inesperado."
        description={`No pudimos mostrar esta pantalla. Si se repite, informá esta referencia a soporte: ${referencia}.`}
        primaryAction="Reintentar"
        onPrimary={() => window.location.reload()}
        secondaryAction="Ir al panel"
        onSecondary={() => window.location.assign('/panel')}
      />
  )
  if (enShell) {
    return (
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">{estado}</div>
      </Panel>
    )
  }
  return (
    <main className="layout-content etf etf-estado-centrado" id="contenido">
      {estado}
    </main>
  )
}
