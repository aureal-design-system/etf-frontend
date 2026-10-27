/**
 * ETF Mercado Primario — No encontrado (404) · arquetipo estado de pantalla
 *
 * FUENTE
 *   doc 02 §4: «Rutas inexistentes → 404 con "Ir al panel"».
 *
 * También lo muestra el guard de ruta cuando el ETF de la URL no existe
 * (`/pcf/XXXX`): eso es «no encontrado», no «acceso denegado».
 */
import { useNavigate } from 'react-router'
import { ErrorState, Panel } from '../../shared/ui'
import PageHeader from '../../shared/components/PageHeader'

interface Props {
  titulo?: string
  descripcion?: string
}

export default function NotFoundPage({
  titulo = 'No encontramos lo que buscás',
  descripcion = 'La dirección no existe o cambió. Volvé al panel para seguir desde ahí.',
}: Props) {
  const navigate = useNavigate()
  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'No encontrado' }]} titulo="Página no encontrada" />
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">
          <ErrorState
            size="M"
            illustrationType="error 404"
            title={titulo}
            description={descripcion}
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
