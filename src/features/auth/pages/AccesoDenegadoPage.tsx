/**
 * ETF Mercado Primario — Acceso denegado · arquetipo estado de pantalla
 *
 * FUENTE
 *   F00 «Ruta sin permiso» + doc 02 §4 + README principio 1 («Nadie queda atascado»).
 *
 * REQUERIMIENTO
 *   «/acceso-denegado: "Esta sección es para el rol Emisor. Estás operando
 *   como AP." → "Volver al panel" y, si tiene ese rol, "Cambiar a Emisor".»
 *   «ap.allaria toca un link a /ordenes/nueva/creacion → Acceso denegado
 *   con el mismo texto del Panel.»
 *   «Orden o ETF fuera de alcance por URL → el texto no revela si el
 *   recurso existe.»
 *
 * CONTENIDO
 *   ErrorState del kit, ilustración `no access`, size M dentro de un Panel L.
 */
import { useLocation, useNavigate } from 'react-router'
import { ErrorState, Panel } from '../../../shared/ui'
import PageHeader from '../../../shared/components/PageHeader'
import { useAuth } from '../AuthProvider'
import { rolesConAccion } from '../../../domain/access/permissions'
import { ROLES } from '../../../domain/access/roles'
import { useToast } from '../../../shared/components/Toaster'

export default function AccesoDenegadoPage() {
  const { rol, roles, cambiarRol, pendientes } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()

  const necesarios = state?.accion ? rolesConAccion(state.accion) : []
  const alcanzable = necesarios.find((r) => r !== rol && roles.includes(r))
  const nombre = (r) => ROLES[r]?.label
  const pendiente = rol === 'AP' && pendientes()[0]

  let descripcion
  if (pendiente && necesarios.includes('AP')) {
    descripcion = `Tu autorización como AP en ${pendiente.etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder ver el PCF y cargar órdenes.`
  } else if (necesarios.length && !necesarios.includes(rol)) {
    descripcion = `Esta sección es para el rol ${necesarios.map(nombre).join(' o ')}. Estás operando como ${nombre(rol)}.`
  } else {
    descripcion = 'No tenés acceso a este recurso con tu rol actual. Si creés que deberías verlo, consultá con quien administra tu entidad.'
  }

  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Acceso denegado' }]} titulo="Acceso denegado" />
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">
          <ErrorState
            size="M"
            illustrationType="no access"
            title="No tenés permiso para ver esta sección"
            description={descripcion}
            primaryAction="Volver al panel"
            onPrimary={() => navigate('/panel')}
            secondaryAction={alcanzable ? `Cambiar a ${nombre(alcanzable)}` : undefined}
            onSecondary={() => {
              cambiarRol(alcanzable)
              toast.mostrar({ estado: 'informative', titulo: `Ahora operás como ${nombre(alcanzable)}.` })
              navigate(state?.desde ?? '/panel', { replace: true })
            }}
          />
        </div>
      </Panel>
    </>
  )
}
