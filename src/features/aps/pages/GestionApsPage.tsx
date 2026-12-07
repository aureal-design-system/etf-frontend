/**
 * ETF Mercado Primario — Gestión de APs (Emisor) · arquetipo listado + panel lateral
 *
 * FUENTE
 *   F03-gestion-de-aps.md, flujos A, C y D. HU-0.1, HU-0.2, supuesto S7.
 *
 * REQUERIMIENTO
 *   «Que el Emisor defina qué APs pueden operar cada uno de sus ETFs, y que
 *   Caja apruebe o rechace esas autorizaciones antes de que el AP quede
 *   habilitado.»
 *
 * FICHA
 *   Actor: Emisor · Entidad: autorización AP–ETF · Cardinalidad: muchos ·
 *   Atributos: entidad, estado, solicitado, resuelto, resuelto por, motivo ·
 *   Acciones: primaria «Autorizar AP» (Drawer) · de fila: Cancelar
 *   solicitud (pendiente), Revocar (activa) — siempre las mismas, el
 *   estado decide cuáles se habilitan.
 *
 * CONTENIDO
 *   ETF → ButtonDropdown (si tiene uno solo, texto fijo en el subtítulo)
 *   Grilla → Table con StatusBadge y el motivo del rechazo en la fila
 *   Autorizar AP → Drawer fijo (blue-800) con Searchbar + Radiobutton por
 *     candidato (no seleccionables con su motivo) + chip informativo
 *   Confirmaciones → ConfirmDialog (Modal S, tipo warning / error)
 *
 * TRAZABILIDAD
 *   «La explicación de que Caja interviene está en el subtítulo» → PageHeader
 *   «Ya autorizado / Pendiente de Caja / Es el Emisor de este ETF → no seleccionable» → Radiobutton disabled + motivo
 *   «Chip informativo "AP en otros 2 ETFs"» → Tag en la opción
 *   «Validación final (HU-0.2) al confirmar… el diálogo no se cierra» → ConfirmDialog con error
 *   «la fila aparece con "Pendiente de Caja" y se resalta brevemente» → highlightedRowIds
 *   «Revocar: consecuencia explícita y conteo de órdenes de hoy» → ConfirmDialog
 *   «ETF sin APs: estado vacío + "Autorizar AP"» → emptyState de la Table
 *
 * SUPUESTOS
 *   - El buscador es un Searchbar + lista de Radiobutton y no un Combobox:
 *     el ComboBox del kit es de selección múltiple con checkbox y no
 *     admite opciones deshabilitadas con motivo ← F03 «Combobox con opciones deshabilitadas y motivo».
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Qué pasa con las órdenes no vinculantes de un AP revocado (TODO-NEGOCIO).
 *   - Alta de entidades nuevas (fuera del MVP).
 *
 * PEDIDOS AL KIT ⚠️
 *   - Combobox de selección única con opciones deshabilitadas y su motivo.
 */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, ButtonDropdown, Drawer, Radiobutton, Searchbar, Table, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useApsDeEtf, useCancelarSolicitudAp, useCandidatos, useRevocarAp, useSolicitarAp } from '../hooks/useAps'
import { ESTADOS_AUTORIZACION } from '../../../domain/aps/estados'
import { aDate, fmtFechaHoraCorta } from '../../../shared/format/format'

export default function GestionApsPage() {
  const { scope, rol } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const etfs = scope('aps.gestionar')
  const etfId = etfs.includes(params.get('etf')) ? params.get('etf') : etfs[0]
  const aps = useApsDeEtf(etfId)
  const cancelarSolicitud = useCancelarSolicitudAp()
  const revocarAp = useRevocarAp()
  const [panel, setPanel] = useState(false)
  const [dialogo, setDialogo] = useState(null) // { tipo: 'cancelar' | 'revocar', fila }
  const [enviando, setEnviando] = useState(false)
  const [errorDialogo, setErrorDialogo] = useState(null)
  const [resaltadas, setResaltadas] = useState([])

  const activos = (aps.data ?? []).filter((a) => a.estado === 'ACTIVA').length

  const ejecutar = async () => {
    setEnviando(true)
    setErrorDialogo(null)
    try {
      if (dialogo.tipo === 'cancelar') await cancelarSolicitud.mutateAsync(dialogo.fila.id)
      else await revocarAp.mutateAsync(dialogo.fila.id)
      toast.mostrar({ estado: 'positive', titulo: dialogo.tipo === 'cancelar' ? 'Solicitud cancelada.' : `${dialogo.fila.entidad} quedó revocado en ${etfId}.` })
      setResaltadas([dialogo.fila.id])
      setDialogo(null)
      aps.refetch()
    } catch (e) {
      setErrorDialogo(e)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Gestión de APs' }]}
        titulo="Gestión de APs"
        subtitulo={`APs que pueden operar tus ETFs. Cada autorización necesita la aprobación de Caja.${etfs.length === 1 ? ` ETF: ${etfId}.` : ''}`}
        acciones={
          <>
            {etfs.length > 1 && (
              <ButtonDropdown
                size="small"
                label={`ETF: ${etfId}${aps.data ? ` · ${activos} ${activos === 1 ? 'AP activo' : 'APs activos'}` : ''}`}
                options={etfs.map((id) => ({ label: id, selected: id === etfId }))}
                onSelect={(id) => setParams({ etf: id })}
              />
            )}
            <Button type="primary" size="medium" leadingIcon={<Icon name="person_add" />} onClick={() => setPanel(true)}>
              Autorizar AP
            </Button>
          </>
        }
      />

      <Table
        key={etfId}
        title={`APs de ${etfId}`}
        subtitle="Los rechazos muestran el motivo de Caja en la fila."
        loading={aps.isLoading ? 'skeleton' : aps.isRefetching ? 'refresh' : false}
        error={aps.error ? { title: 'No pudimos cargar los APs.', description: aps.error.message, onRetry: aps.refetch } : null}
        columns={[
          { id: 'entidad', header: 'Entidad', cell: (r) => <strong>{r.entidad}</strong> },
          { id: 'estado', header: 'Estado', align: 'center', type: 'status', cell: (r) => <StatusBadge catalogo={ESTADOS_AUTORIZACION} estado={r.estado} /> },
          { id: 'solicitadaAt', header: 'Solicitado', cell: (r) => fmtFechaHoraCorta(r.solicitadaAt), sortValue: (r) => aDate(r.solicitadaAt).getTime() },
          { id: 'resueltaAt', header: 'Resuelto', cell: (r) => (r.resueltaAt ? fmtFechaHoraCorta(r.resueltaAt) : '—'), sortValue: (r) => (r.resueltaAt ? aDate(r.resueltaAt).getTime() : null) },
          { id: 'resueltaPor', header: 'Resuelto por', cell: (r) => r.resueltaPor ?? '—' },
          { id: 'motivo', header: 'Motivo', cell: (r) => (r.estado === 'RECHAZADA' ? `«${r.motivo}»` : '—'), maxWidth: '24rem' },
        ]}
        data={aps.data ?? []}
        pagination={(aps.data?.length ?? 0) > 10}
        getRowId={(r) => r.id}
        getRowLabel={(r) => r.entidad}
        highlightedRowIds={resaltadas}
        rowActions={(r) => [
          { label: 'Cancelar solicitud', icon: <Icon name="cancel_schedule_send" />, disabled: r.estado !== 'PENDIENTE_CAJA', onClick: () => setDialogo({ tipo: 'cancelar', fila: r }) },
          { label: 'Revocar', icon: <Icon name="person_remove" />, disabled: r.estado !== 'ACTIVA', onClick: () => setDialogo({ tipo: 'revocar', fila: r }) },
        ]}
        emptyState={{
          title: `Todavía no hay APs autorizados en ${etfId}`,
          description: 'Sin APs nadie puede cargar órdenes de este ETF.',
          actionLabel: 'Autorizar AP',
          onAction: () => setPanel(true),
        }}
      />

      {panel && (
        <AutorizarApPanel
          etfId={etfId}
          onCerrar={() => setPanel(false)}
          onSolicitada={(nueva) => {
            setPanel(false)
            setResaltadas([nueva.id])
            aps.refetch()
            toast.mostrar({ estado: 'positive', titulo: 'Autorización solicitada.', texto: 'Queda pendiente de aprobación de Caja.' })
          }}
        />
      )}

      {dialogo?.tipo === 'cancelar' && (
        <ConfirmDialog
          titulo="Cancelar la solicitud"
          tipo="warning"
          confirmar="Cancelar solicitud"
          cargando={enviando}
          error={errorDialogo}
          onConfirmar={ejecutar}
          onCerrar={() => {
            setDialogo(null)
            setErrorDialogo(null)
          }}
        >
          <p>
            La solicitud para {dialogo.fila.entidad} en {etfId} deja de estar disponible para Caja. Podés volver a solicitarla.
          </p>
        </ConfirmDialog>
      )}

      {dialogo?.tipo === 'revocar' && (
        <ConfirmDialog
          titulo={`Revocar a ${dialogo.fila.entidad}`}
          tipo="error"
          confirmar="Revocar"
          destructivo
          cargando={enviando}
          error={errorDialogo}
          onConfirmar={ejecutar}
          onCerrar={() => {
            setDialogo(null)
            setErrorDialogo(null)
          }}
        >
          <p>{textoRevocar(dialogo.fila, etfId)}</p>
        </ConfirmDialog>
      )}

    </>
  )
}

function textoRevocar(fila, etfId) {
  const n = fila.ordenesHoy ?? 0
  const ordenes = n ? `Las ${n} ${n === 1 ? 'orden que ya registró' : 'órdenes que ya registró'} hoy no se ven afectadas.` : 'No tiene órdenes registradas hoy.'
  return `${fila.entidad} deja de poder cargar órdenes de ${etfId}. ${ordenes}`
}

function AutorizarApPanel({ etfId, onCerrar, onSolicitada }) {
  const [texto, setTexto] = useState('')
  const [elegida, setElegida] = useState(null)
  const [confirmar, setConfirmar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const [errorCampo, setErrorCampo] = useState(null)
  const [busqueda, setBusqueda] = useState('')
  const candidatos = useCandidatos(etfId, busqueda)
  const solicitarAp = useSolicitarAp()

  useEffect(() => {
    const t = setTimeout(() => setBusqueda(texto), 250)
    return () => clearTimeout(t)
  }, [texto])

  const entidad = candidatos.data?.find((c) => c.id === elegida)

  const solicitar = async () => {
    setEnviando(true)
    setError(null)
    try {
      const nueva = await solicitarAp.mutateAsync({ etfId, entidadId: elegida })
      onSolicitada(nueva)
    } catch (e) {
      setError(e)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <Drawer
        fixed
        title={`Autorizar AP en ${etfId}`}
        onClose={onCerrar}
        actions={
          <>
            <Button type="secondary" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button
              type="primary"
              onClick={() => {
                if (!elegida) {
                  setErrorCampo('Elegí la entidad que querés autorizar.')
                  return
                }
                setConfirmar(true)
              }}
            >
              Solicitar autorización
            </Button>
          </>
        }
      >
        <div className="etf-form">
          <Searchbar label="Buscar entidad por nombre o código" showLabel placeholder="Ej.: Santander o SAN" value={texto} onChange={setTexto} />
          {candidatos.isLoading ? (
            <Cargando lineas={4} />
          ) : candidatos.error ? (
            <ErrorSeccion error={candidatos.error} onReintentar={candidatos.refetch} />
          ) : candidatos.data.length === 0 ? (
            <p className="etf-nota">No encontramos entidades con ese nombre. El alta de entidades nuevas no es parte del MVP.</p>
          ) : (
            <fieldset className="etf-candidatos" aria-describedby={errorCampo ? 'candidato-error' : undefined}>
              <legend className="visually-hidden">Entidad</legend>
              {candidatos.data.map((c) => (
                <div key={c.id} className={['etf-candidatos__opcion', c.bloqueo && 'etf-candidatos__opcion--bloqueada'].filter(Boolean).join(' ')}>
                  <Radiobutton
                    name="entidad"
                    checked={elegida === c.id}
                    disabled={Boolean(c.bloqueo)}
                    onChange={() => {
                      setElegida(c.id)
                      setErrorCampo(null)
                    }}
                    label={`${c.nombre} (${c.codigo})`}
                    aria-describedby={c.bloqueo ? `motivo-${c.id}` : undefined}
                  />
                  <div className="etf-candidatos__detalle">
                    {c.bloqueo ? (
                      <span className="etf-nota" id={`motivo-${c.id}`}>
                        <Icon name="block" size={16} /> {c.bloqueo}
                      </span>
                    ) : (
                      <span className="etf-nota">Disponible</span>
                    )}
                    {c.otrosEtfs > 0 && (
                      <Tag color="light-blue" showIcon={false}>
                        {`AP en ${c.otrosEtfs === 1 ? 'otro ETF' : `otros ${c.otrosEtfs} ETFs`}`}
                      </Tag>
                    )}
                  </div>
                </div>
              ))}
            </fieldset>
          )}
          {errorCampo && (
            <span className="etf-error" id="candidato-error" role="alert">
              {errorCampo}
            </span>
          )}
        </div>
      </Drawer>

      {confirmar && entidad && (
        <ConfirmDialog
          titulo="Solicitar autorización"
          tipo="warning"
          confirmar="Solicitar autorización"
          cargando={enviando}
          error={error}
          onConfirmar={solicitar}
          onCerrar={() => {
            setConfirmar(false)
            setError(null)
          }}
        >
          <p>
            Vas a solicitar que {entidad.nombre} opere como AP en {etfId}. Va a quedar pendiente hasta que Caja la apruebe.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}
