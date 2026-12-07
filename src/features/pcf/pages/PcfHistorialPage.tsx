/**
 * ETF Mercado Primario — Historial de PCF · arquetipo listado con filtros
 *
 * FUENTE
 *   AP: Figma 2218:951. Emisor: capturas del 20/10/2026. Caja: capturas del
 *   22/10/2026 («H2 · Historial de PCF», «E3 · filtro sin resultados»,
 *   «H3 · Detalle de PCF histórico»). + HU-1.7.
 *
 * REQUERIMIENTO
 *   HU-1.7 «El usuario visualiza los PCF de los últimos 7 días hábiles del
 *   ETF activo y puede ver el detalle de cada uno.»
 *
 * FICHA
 *   Actor: AP / Emisor / Caja · Objetivo: consultar los PCF publicados ·
 *   Cardinalidad: muchos · Acción de fila: ícono de documento «Ver detalle
 *   del PCF» → DetallePcfModal (Modal XL, sólo lectura). Cada rol tiene su
 *   vista (abajo); esta página sólo elige cuál.
 *
 * SIN ETFs EN EL ALCANCE (AP con la autorización pendiente: ap.allaria)
 *   `/pcf/historial` muestra el mismo vacío guiado que `/pcf` («No tenés
 *   ETFs activos… Cuando Caja apruebe tu autorización…», SinEtfsActivos),
 *   con el chrome de la sección; antes redirigía a «Acceso denegado».
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Retención del historial (TODO-NEGOCIO).
 *   - Caja veía acá todas las versiones con su distribución a BYMA (vista
 *     anterior, F02): el diseño en alta de Caja (22/10/2026) lista sólo los
 *     PCF publicados, como el Emisor.
 */
import { Navigate, useParams } from 'react-router'
import HistorialPcfAp from '../components/HistorialPcfAp'
import HistorialPcfConsulta from '../components/HistorialPcfConsulta'
import SinEtfsActivos from '../components/SinEtfsActivos'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useAuth } from '../../auth/AuthProvider'

/**
 * Subsección «Historial» de PCF (menú PCF › Historial). Una vista por rol:
 * el AP ve «PCF publicados · últimos 7 días hábiles» (Figma 2218:951,
 * HistorialPcfAp); Emisor y Caja, el diseño en alta de los roles de
 * consulta (HistorialPcfConsulta, HU-1.7). Todas abren el mismo detalle
 * (DetallePcfModal).
 * Sin ETF en la ruta (`/pcf/historial`, el destino del menú) abre el ETF activo.
 */
export default function PcfHistorialPage() {
  const { etfId } = useParams()
  const { rol } = useAuth()
  if (!etfId) return <HistorialDelEtfActivo />
  if (rol === 'AP') return <HistorialPcfAp key={etfId} etfId={etfId} />
  return <HistorialPcfConsulta key={etfId} rol={rol === 'EMISOR' ? 'EMISOR' : 'CAJA'} etfId={etfId} />
}

/** `/pcf/historial` → el historial del ETF activo (o del primero del alcance); sin ETFs, el vacío guiado. */
function HistorialDelEtfActivo() {
  const { scope } = useAuth()
  const disponibles = scope('pcf.historial')
  const [activo] = useEtfActivo(disponibles)
  const destino = activo ?? disponibles[0]
  if (!destino) {
    return (
      <SinEtfsActivos
        titulo="Historial de PCF"
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF', ruta: '/pcf' }, { label: 'Historial' }]}
        que="el historial de PCF"
      />
    )
  }
  return <Navigate to={`/pcf/${destino}/historial`} replace />
}
