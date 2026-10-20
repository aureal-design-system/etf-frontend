/**
 * ETF Mercado Primario — Historial de PCF (Emisor) · subsección «Historial» de PCF
 *
 * FUENTE
 *   Capturas del diseño en alta (20/10/2026), vista Emisor de ARGBL, + HU-1.7.
 *
 * REQUERIMIENTO
 *   HU-1.7 «Ruta: Inicio > PCF > Historial.» «El usuario visualiza los PCF de
 *   los últimos 7 días hábiles del ETF activo y puede ver el detalle de cada
 *   uno.» Se llega desde el menú: PCF › Historial (panel de segundo nivel
 *   del Sidebar del kit) o desde «Ver historial de PCF» de «PCF del día».
 *
 * CONTENIDO
 *   Migas «Inicio › PCF › Historial» · «Historial de PCF» + «ETF · nombre ·
 *     Emisor: … · Últimos 7 días hábiles» → PageHeader; «ETF activo» → Input
 *     selector (el mismo de «PCF del día» del Emisor)
 *   «PCF publicados · últimos 7 días hábiles» → HistorialPcfEmisorTabla
 *
 * AVISOS
 *   - El PCF de hoy no está en la lista (todavía no llegó, o llegó
 *     inválido) → Alert informative / error con el motivo y «Ver PCF del
 *     día»: el historial sólo lista PCF publicados (válidos), y sin el aviso
 *     la fila de hoy simplemente falta.
 *   - Falla la lista de ETF → Alert error «No pudimos cargar el historial»
 *     + «Reintentar» (sin el ETF no se puede valuar el historial).
 *   - Errores de la tabla → HistorialPcfEmisorTabla.
 *   Probar: «Hora simulada › PCF de ARGBL: Sin recibir / Inválido» y
 *   «Simular error de carga».
 *
 * Pantalla propia del Emisor: la del AP es HistorialPcfAp y la de Caja,
 * la tabla de versiones de PcfHistorialPage.
 */
import { useNavigate } from 'react-router'
import { Cargando } from '../../../shared/components/EstadoSeccion'
import PageHeader from '../../../shared/components/PageHeader'
import { fmtFecha } from '../../../shared/format/format'
import { Alert, Panel, Input } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { usePcfDelDia } from '../hooks/usePcf'
import AlertaDeCarga from './AlertaDeCarga'
import HistorialPcfEmisorTabla from './HistorialPcfEmisorTabla'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export default function HistorialPcfEmisor({ etfId }: { etfId: string }) {
  const navigate = useNavigate()
  const [, elegirEtfActivo] = useEtfActivo()
  const etfs = useInstrumentos('pcf.historial')
  const etf = etfs.data?.find((e) => e.id === etfId)
  // Misma caché que «PCF del día»: el estado del PCF de hoy.
  const hoy = usePcfDelDia(etfId).data
  const avisoHoy = hoy?.habil && hoy.estado !== 'VALIDO' ? avisoDelPcfDeHoy(hoy, etfId) : null

  const cambiarEtf = (opcion: string) => {
    const elegido = etfs.data?.find((e) => opcionEtf(e) === opcion)
    if (!elegido || elegido.id === etfId) return
    elegirEtfActivo(elegido.id)
    navigate(`/pcf/${elegido.id}/historial`)
  }

  const subtitulo = [etf ? opcionEtf(etf) : etfId, etf?.emisor && `Emisor: ${etf.emisor}`, 'Últimos 7 días hábiles'].filter(Boolean).join(' · ')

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
              className="etf-pcf-emisor__etf"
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

      {avisoHoy && (
        <div className="layout-span-12">
          <Alert
            feedback={avisoHoy.feedback}
            size="large"
            title={avisoHoy.titulo}
            description={avisoHoy.texto}
            closeIcon={false}
            actionLabel="Ver PCF del día"
            onAction={() => navigate(`/pcf/${etfId}`)}
          />
        </div>
      )}

      {etf ? (
        <HistorialPcfEmisorTabla etf={etf} />
      ) : etfs.error ? (
        <AlertaDeCarga
          tipo="inicial"
          que={`el historial de PCF de ${etfId}`}
          error={etfs.error}
          onReintentar={() => etfs.refetch()}
          impacto="los PCF publicados"
        />
      ) : (
        etfs.isLoading && (
          <Panel size="L" showHeader={false}>
            <Cargando lineas={6} label="Cargando el historial de PCF" />
          </Panel>
        )
      )}
    </>
  )
}

/** Por qué el PCF de hoy no figura en el historial (sólo lista los publicados). */
function avisoDelPcfDeHoy(hoy, etfId: string): { feedback: 'informative' | 'error'; titulo: string; texto: string } {
  if (hoy.estado === 'RECHAZADO') {
    return {
      feedback: 'error',
      titulo: `El PCF de hoy (${fmtFecha(hoy.fecha)}) es inválido y no figura en el historial.`,
      texto: `${hoy.pcf?.motivoRechazo ?? 'Faltan campos obligatorios.'} El historial sólo lista los PCF publicados. Corregilo en tu endpoint: cuando llegue uno válido aparece primero en la lista.`,
    }
  }
  return {
    feedback: 'informative',
    titulo: `Todavía no recibimos el PCF de ${etfId} de hoy (${fmtFecha(hoy.fecha)}).`,
    texto: 'Cuando se publique en tu endpoint y supere la validación aparece primero en la lista, como vigente.',
  }
}
