/**
 * ETF Mercado Primario — No encontrado (404) · arquetipo estado de pantalla
 *
 * FUENTE
 *   doc 02 §4: «Rutas inexistentes → 404 con "Ir al panel"».
 */
import { useNavigate } from 'react-router'
import { ErrorState, Panel } from '../../shared/ui'
import PageHeader from '../../shared/components/PageHeader'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'No encontrado' }]} titulo="Página no encontrada" />
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">
          <ErrorState
            size="M"
            illustrationType="error 404"
            title="No encontramos lo que buscás"
            description="La dirección no existe o cambió. Volvé al panel para seguir desde ahí."
            primaryAction="Ir al panel"
            onPrimary={() => navigate('/panel')}
            secondaryAction="Volver"
            onSecondary={() => navigate(-1)}
          />
        </div>
      </Panel>
    </>
  )
}
