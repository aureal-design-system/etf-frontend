/**
 * ETF Mercado Primario — Historial de PCF (AP) · subsección «Historial» de PCF
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», «PCF · Historial · Detalle de PCF»
 *   (2218:951): la pantalla de fondo (vista del AP).
 *
 * REQUERIMIENTO
 *   «Mejor armalo en una subsección de PCF de Historial que se llame así y
 *   tenga un filtrado hasta 7 días hábiles. Así que sí, en otra página al
 *   final.» Se llega desde el menú: PCF › Historial (panel de segundo nivel
 *   del Sidebar del kit).
 *
 * CONTENIDO
 *   Migas «Inicio › PCF › Historial» · «Historial de PCF» + «ETF · nombre ·
 *     Emisor · Últimos 7 días hábiles» → PageHeader; «ETF activo» → Input
 *     selector (el mismo de «PCF del día»)
 *   «PCF publicados · últimos 7 días hábiles» → HistorialPcfTabla (Table del
 *     kit con el ícono de detalle → DetallePcfModal)
 */
import { useNavigate } from 'react-router'
import PageHeader from '../../../shared/components/PageHeader'
import { Input } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { usePcfDelDia } from '../hooks/usePcf'
import HistorialPcfTabla from './HistorialPcfTabla'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export default function HistorialPcfAp({ etfId }: { etfId: string }) {
  const navigate = useNavigate()
  const [, elegirEtfActivo] = useEtfActivo()
  const etfs = useInstrumentos('pcf.historial')
  const etf = etfs.data?.find((e) => e.id === etfId)
  const emisor = usePcfDelDia(etfId).data?.etf.emisor // misma caché que «PCF del día»

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.data?.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}/historial`)
  }

  const subtitulo = [etf ? opcionEtf(etf) : etfId, emisor && `Emisor: ${emisor}`, 'Últimos 7 días hábiles'].filter(Boolean).join(' · ')

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF', ruta: '/pcf' }, { label: 'Historial' }]}
        titulo="Historial de PCF"
        tituloDocumento={`Historial de PCF ${etfId}`}
        subtitulo={subtitulo}
        acciones={
          etfs.data &&
          etf && (
            <Input
              className="etf-pcf-ap__etf"
              label="ETF activo"
              value={opcionEtf(etf)}
              options={etfs.data.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
              onSelect={cambiarEtf}
              showClear={false}
              inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
            />
          )
        }
      />

      {etf && <HistorialPcfTabla etf={etf} />}
    </>
  )
}
