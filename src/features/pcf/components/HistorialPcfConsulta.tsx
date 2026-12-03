/**
 * ETF Mercado Primario — Historial de PCF (Emisor y Caja) · subsección «Historial» de PCF
 *
 * FUENTE
 *   Capturas del diseño en alta: Emisor (20/10/2026) y Caja (22/10/2026,
 *   «H2 · Historial de PCF», «E3 · Historial · filtro sin resultados»,
 *   «H3 · Detalle de PCF histórico»), vista de ARGBL, + HU-1.7.
 *
 * REQUERIMIENTO
 *   HU-1.7 «Ruta: Inicio > PCF > Historial.» «El usuario visualiza los PCF de
 *   los últimos 7 días hábiles del ETF activo y puede ver el detalle de cada
 *   uno.» Se llega desde el menú: PCF › Historial (sección del Sidebar
 *   del kit), desde «Ver historial de PCF» de «PCF del día» y,
 *   en Caja, desde «Ver historial» junto al selector de ETF.
 *
 * CONTENIDO
 *   Migas «Inicio › PCF › Historial» · «Historial de PCF» + «ETF · nombre ·
 *     Emisor: … · Últimos 7 días hábiles» → PageHeader; «ETF activo» → Input
 *     selector (el mismo de «PCF del día»)
 *   «PCF publicados · últimos 7 días hábiles» → HistorialPcfConsultaTabla
 *
 * AVISOS
 *   - El PCF de hoy no está en la lista (todavía no llegó, o llegó
 *     inválido) → Alert informative / error con el motivo y «Ver PCF del
 *     día»: el historial sólo lista PCF publicados (válidos), y sin el aviso
 *     la fila de hoy simplemente falta. El copy cambia por rol: el Emisor
 *     lo corrige en su endpoint; Caja espera a que el Emisor lo publique.
 *     Con el de hoy inválido, el último válido sigue «Vigente» en la tabla
 *     (HU-1.2, el mismo que muestra «PCF del día») y el aviso lo dice.
 *   - Falla la lista de ETF → Alert error «No pudimos cargar el historial»
 *     + «Reintentar» (sin el ETF no se puede valuar el historial).
 *   - Errores de la tabla → HistorialPcfConsultaTabla.
 *   Probar: «Hora simulada › PCF de ARGBL: Sin recibir / Inválido» y
 *   «Simular error de carga».
 *
 * Pantalla de los roles que sólo consultan el PCF (Emisor y Caja: el mismo
 * diseño). La del AP es HistorialPcfAp.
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
import HistorialPcfConsultaTabla from './HistorialPcfConsultaTabla'
import type { RolConsulta } from './PcfDelDiaConsulta'
// MOCK: sin alertas de estado hasta elegir un horario o un evento en «Hora simulada».
import { useAvisosVisibles } from '../../simulacion/hooks/useAvisosVisibles'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export default function HistorialPcfConsulta({ rol, etfId }: { rol: RolConsulta; etfId: string }) {
  const avisosVisibles = useAvisosVisibles()
  const navigate = useNavigate()
  const [, elegirEtfActivo] = useEtfActivo()
  const etfs = useInstrumentos('pcf.historial')
  const etf = etfs.data?.find((e) => e.id === etfId)
  // Misma caché que «PCF del día»: el estado del PCF de hoy.
  const hoy = usePcfDelDia(etfId).data
  const avisoHoy = hoy?.habil && hoy.estado !== 'VALIDO' ? avisoDelPcfDeHoy(hoy, etfId, rol) : null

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
              className="etf-pcf-consulta__etf"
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

      {avisosVisibles && avisoHoy && (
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
        <HistorialPcfConsultaTabla rol={rol} etf={etf} />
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
function avisoDelPcfDeHoy(hoy, etfId: string, rol: RolConsulta): { feedback: 'informative' | 'error'; titulo: string; texto: string } {
  const emisor = rol === 'EMISOR'
  if (hoy.estado === 'RECHAZADO') {
    return {
      feedback: 'error',
      titulo: `El PCF de hoy (${fmtFecha(hoy.fecha)}) es inválido y no figura en el historial.`,
      texto: `${hoy.pcf?.motivoRechazo ?? 'Faltan campos obligatorios.'} El historial sólo lista los PCF publicados${
        hoy.ultimoValido ? `; sigue vigente el último válido, del ${fmtFecha(hoy.ultimoValido.fecha)}` : ''
      }. ${
        emisor
          ? 'Corregilo en tu endpoint: cuando llegue uno válido aparece primero en la lista.'
          : 'Cuando el Emisor envíe uno válido aparece primero en la lista.'
      }`,
    }
  }
  return {
    feedback: 'informative',
    titulo: emisor
      ? `Todavía no recibimos el PCF de ${etfId} de hoy (${fmtFecha(hoy.fecha)}).`
      : `El PCF de ${etfId} de hoy (${fmtFecha(hoy.fecha)}) todavía no se publicó.`,
    texto: emisor
      ? 'Cuando se publique en tu endpoint y supere la validación aparece primero en la lista, como vigente.'
      : 'Cuando el Emisor lo publique y supere la validación aparece primero en la lista, como vigente.',
  }
}
