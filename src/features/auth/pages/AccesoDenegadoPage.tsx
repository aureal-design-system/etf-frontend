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
 * DECISIONES
 *   - El motivo corresponde a lo pedido, en este orden: sección de otro
 *     rol · autorización pendiente DE ESE ETF · ETF fuera del alcance ·
 *     orden fuera del alcance · sin ETF autorizados para cargar órdenes.
 *     Una autorización pendiente de OTRO ETF no se nombra: no es el motivo.
 *   - «Cambiar a X» sólo si X puede ver ESE recurso (ETF u orden), no sólo
 *     la sección: lo responde el backend (`GET /auth/acceso`), que evalúa
 *     todos los roles del usuario. Así no se arma un ida y vuelta entre
 *     dos «Acceso denegado».
 *   - La orden se toma de `desde` (`/ordenes/:id`), que es lo que manda el
 *     detalle de orden al negar.
 *
 * CONTENIDO
 *   ErrorState del kit, ilustración `no access`, size M dentro de un Panel L.
 */
import { useLocation, useNavigate } from 'react-router'
import { ErrorState, Panel } from '../../../shared/ui'
import PageHeader from '../../../shared/components/PageHeader'
import { Cargando } from '../../../shared/components/EstadoSeccion'
import { useAuth } from '../AuthProvider'
import { useDiagnosticoAcceso } from '../hooks/useDiagnosticoAcceso'
import { rolesConAccion, type Accion } from '../../../domain/access/permissions'
import { ROLES, type Rol } from '../../../domain/access/roles'
import { useToast } from '../../../shared/components/Toaster'

/** `/ordenes/CR-0013` → `CR-0013` (no `historial` ni `nueva`). */
function ordenDe(desde: string | undefined): string | null {
  const m = /^\/ordenes\/([^/?#]+)(?:\/editar)?(?:[?#].*)?$/.exec(desde ?? '')
  return m && !['historial', 'nueva'].includes(m[1]) ? decodeURIComponent(m[1]) : null
}

const lista = (ids: string[]) => (ids.length > 1 ? `${ids.slice(0, -1).join(', ')} y ${ids.at(-1)}` : ids[0])

export default function AccesoDenegadoPage() {
  const { rol, cambiarRol, pendientes, activas } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const toast = useToast()

  const accion: Accion | undefined = state?.accion
  const etfId: string | null = state?.etfId ?? null
  const ordenId = ordenDe(state?.desde)
  const diagnostico = useDiagnosticoAcceso(accion ? { accion, etfId, ordenId } : null)

  const nombre = (r: Rol | null) => (r ? ROLES[r]?.label : '')
  const necesarios = accion ? rolesConAccion(accion) : []
  // Sólo un rol que puede ver ESTE recurso (no sólo la sección).
  const alcanzable = diagnostico.data?.rolesConAcceso.find((r) => r !== rol)
  const pendienteDelEtf = etfId ? pendientes().find((p) => p.etfId === etfId) : undefined

  let titulo = 'No tenés permiso para ver esta sección'
  let descripcion: string
  if (accion && necesarios.length && !necesarios.includes(rol as Rol)) {
    descripcion = `Esta sección es para el rol ${necesarios.map(nombre).join(' o ')}. Estás operando como ${nombre(rol)}.`
  } else if (pendienteDelEtf) {
    titulo = `Tu autorización en ${etfId} está pendiente`
    descripcion = `Tu autorización como ${nombre(rol)} en ${etfId} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder ver su PCF y cargar órdenes; te avisamos en Notificaciones.`
  } else if (etfId) {
    titulo = `No tenés acceso a ${etfId}`
    descripcion =
      rol === 'EMISOR'
        ? `${etfId} no es uno de los ETF que emite tu entidad: como Emisor sólo ves los tuyos.`
        : alcanzable
          ? // Con otro rol lo ve (p. ej. es su Emisor): pedir una autorización no es la salida.
            `${etfId} no está entre los ETF en los que operás como ${nombre(rol)}.`
          : `${etfId} no está entre los ETF en los que tu entidad está autorizada como ${nombre(rol)}. Para operarlo, el Emisor del ETF tiene que solicitar tu autorización y Caja, aprobarla.`
  } else if (ordenId) {
    titulo = 'No tenés acceso a esta orden'
    descripcion =
      rol === 'EMISOR'
        ? `No podés ver la orden #${ordenId} como Emisor: sólo ves las órdenes de los ETF que emite tu entidad.`
        : `No podés ver la orden #${ordenId} como ${nombre(rol)}: sólo ves las órdenes que cargó tu entidad.`
  } else if (accion === 'ordenes.cargar' && activas().length === 0) {
    const etfs = pendientes().map((p) => p.etfId)
    descripcion = etfs.length
      ? `Tu autorización como ${nombre(rol)} en ${lista(etfs)} está pendiente de aprobación de Caja. Cuando se apruebe vas a poder cargar órdenes; te avisamos en Notificaciones.`
      : `No tenés ETF autorizados como ${nombre(rol)} para cargar órdenes. Para operar un ETF, su Emisor tiene que solicitar tu autorización y Caja, aprobarla.`
  } else {
    descripcion = 'No tenés acceso a este recurso con tu rol actual. Si creés que deberías verlo, consultá con quien administra tu entidad.'
  }
  // «lo» el ETF; «la» la orden o la sección.
  if (alcanzable) descripcion += ` Como ${nombre(alcanzable)} sí ${etfId && !ordenId ? 'lo' : 'la'} podés ver.`

  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Acceso denegado' }]} titulo="Acceso denegado" />
      <Panel size="L" showHeader={false}>
        {diagnostico.isLoading ? (
          <Cargando lineas={3} label="Revisando tu acceso" />
        ) : (
          <div className="etf-estado-centrado">
            <ErrorState
              size="M"
              illustrationType="no access"
              title={titulo}
              description={descripcion}
              primaryAction="Volver al panel"
              onPrimary={() => navigate('/panel')}
              secondaryAction={alcanzable ? `Cambiar a ${nombre(alcanzable)}` : undefined}
              onSecondary={() => {
                if (!alcanzable) return
                cambiarRol(alcanzable)
                toast.mostrar({ estado: 'informative', titulo: `Ahora operás como ${nombre(alcanzable)}.` })
                navigate(state?.desde ?? '/panel', { replace: true })
              }}
            />
          </div>
        )}
      </Panel>
    </>
  )
}
