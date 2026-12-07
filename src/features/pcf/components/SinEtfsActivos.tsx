/**
 * Vacío guiado de PCF para quien no tiene ETFs en su alcance (un AP cuya
 * autorización todavía no aprobó Caja: ap.allaria). Lo usan «PCF del día»
 * (/pcf) y «Historial» (/pcf/historial) para decir lo mismo con el chrome
 * de la sección: antes el Historial redirigía a «Acceso denegado», que
 * sugiere un problema de permisos cuando lo que falta es la aprobación.
 */
import { useNavigate } from 'react-router'
import { Vacio } from '../../../shared/components/EstadoSeccion'
import PageHeader from '../../../shared/components/PageHeader'
import { Panel } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'

interface Props {
  /** Título de la página («PCF del día» / «Historial de PCF»). */
  titulo: string
  migas: { label: string; ruta?: string }[]
  /** Qué va a ver cuando tenga un ETF: «el PCF del día», «el historial de PCF». */
  que: string
}

export default function SinEtfsActivos({ titulo, migas, que }: Props) {
  const navigate = useNavigate()
  const { rol } = useAuth()
  return (
    <>
      <PageHeader migas={migas} titulo={titulo} />
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">
          <Vacio
            ilustracion="no data"
            titulo="No tenés ETFs activos"
            descripcion={
              rol === 'AP'
                ? `Cuando Caja apruebe tu autorización como AP vas a ver acá ${que}.`
                : `Cuando tengas un ETF asignado vas a ver acá ${que}. Si creés que ya deberías tenerlo, consultá con quien administra tu entidad.`
            }
            accion="Ir al panel"
            onAccion={() => navigate('/panel')}
          />
        </div>
      </Panel>
    </>
  )
}
