/**
 * ETF Mercado Primario — Autorizaciones de AP (Caja) · arquetipo listado con filtros
 *
 * FUENTE
 *   F03-gestion-de-aps.md, flujo B. Supuesto S7.
 *
 * REQUERIMIENTO
 *   «Pestañas: Pendientes (default) / Resueltas. Filtros: ETF, Emisor. Cada
 *   fila: ETF, Emisor que solicita, AP propuesto, solicitado el, otros ETFs
 *   donde ese AP ya opera. Aprobar y Rechazar visibles en la fila;
 *   "Rechazar" como botón secundario, no rojo.»
 *
 * FICHA
 *   Actor: Caja · Objetivo: aprobar / rechazar · Cardinalidad: muchos ·
 *   Acciones de fila: Rechazar (secondary) · Aprobar (primary).
 *
 * CONTENIDO
 *   Vistas → Tabs del kit · Grilla → Table con filtros select (ETF, Emisor)
 *   Aprobar → ConfirmDialog S · Rechazar → ConfirmDialog M con Input textArea
 *   (motivo obligatorio, mín. 10 caracteres)
 *
 * TRAZABILIDAD
 *   «Rechazar: motivo obligatorio… "El Emisor va a ver este motivo."» → textArea + feedback
 *   «La fila pasa a Resueltas con el resultado» → recarga + highlight en Resueltas
 *   «Caja intenta resolver una solicitud que el Emisor canceló» → error en el diálogo (ETF_CONFLICT)
 *   «Error de red al confirmar: error dentro del diálogo, se conserva lo cargado» → ConfirmDialog
 *
 * SUPUESTOS
 *   - Los botones de la fila van en una columna propia y no en `rowActions`
 *     (que son íconos): la doc pide los dos botones con texto visibles.
 */
import { useState } from 'react'
import { Button, Input, Table, Tabs } from '../../components/ui'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import ConfirmDialog from '../../components/ConfirmDialog'
import useCarga from '../../components/useCarga'
import { useToast } from '../../components/Toaster'
import { etfApi } from '../../services/etfApi'
import { REGLAS } from '../../config/businessRules'
import { ESTADOS_AUTORIZACION } from '../../domain/statusCatalog'
import { aDate, fmtFechaHoraCorta } from '../../domain/format'


export default function AutorizacionesPage() {
  const toast = useToast()
  const [vista, setVista] = useState('PENDIENTES')
  const pendientes = useCarga(() => etfApi.getAutorizaciones({ vista: 'PENDIENTES' }), [], { vivo: true })
  const resueltas = useCarga(() => etfApi.getAutorizaciones({ vista: 'RESUELTAS' }), [], { vivo: true })
  const [dialogo, setDialogo] = useState(null) // { decision, fila }
  const [motivo, setMotivo] = useState('')
  const [errorMotivo, setErrorMotivo] = useState(null)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState(null)
  const [resaltadas, setResaltadas] = useState([])

  const carga = vista === 'PENDIENTES' ? pendientes : resueltas
  const cerrar = () => {
    setDialogo(null)
    setMotivo('')
    setErrorMotivo(null)
    setError(null)
  }

  const resolver = async () => {
    if (dialogo.decision === 'RECHAZAR' && motivo.trim().length < REGLAS.MOTIVO_RECHAZO_MIN) {
      setErrorMotivo(motivo.trim() ? `El motivo tiene que tener al menos ${REGLAS.MOTIVO_RECHAZO_MIN} caracteres.` : 'Escribí el motivo del rechazo; el Emisor lo va a ver.')
      return
    }
    setEnviando(true)
    setError(null)
    try {
      await etfApi.resolverAutorizacion(dialogo.fila.id, dialogo.decision, motivo)
      toast.mostrar({ estado: 'positive', titulo: dialogo.decision === 'APROBAR' ? 'Autorización aprobada.' : 'Autorización rechazada.', texto: `${dialogo.fila.entidad} en ${dialogo.fila.etfId}. Se notificó al Emisor.` })
      setResaltadas([dialogo.fila.id])
      cerrar()
      pendientes.recargar()
      resueltas.recargar()
    } catch (e) {
      setError(e)
      if (e.code === 'ETF_CONFLICT') pendientes.recargar()
    } finally {
      setEnviando(false)
    }
  }

  const todas = [...(pendientes.datos ?? []), ...(resueltas.datos ?? [])]
  const filtros = [
    { id: 'etf', columnId: 'etfId', label: 'ETF', type: 'select', options: [...new Set(todas.map((a) => a.etfId))].sort() },
    { id: 'emisor', columnId: 'emisor', label: 'Emisor', type: 'select', options: [...new Set(todas.map((a) => a.emisor))].sort() },
  ]

  const comunes = [
    { id: 'etfId', header: 'ETF', cell: (r) => <strong>{r.etfId}</strong> },
    { id: 'emisor', header: 'Emisor que solicita' },
    { id: 'entidad', header: 'AP propuesto' },
    { id: 'solicitadaAt', header: 'Solicitado', cell: (r) => fmtFechaHoraCorta(r.solicitadaAt), sortValue: (r) => aDate(r.solicitadaAt).getTime() },
  ]

  const columnas =
    vista === 'PENDIENTES'
      ? [
          ...comunes,
          { id: 'tambienOperaEn', header: 'También opera en', cell: (r) => (r.tambienOperaEn.length ? r.tambienOperaEn.join(', ') : '—'), sortable: false },
          {
            id: 'acciones',
            header: 'Acciones',
            type: 'actions',
            hideable: false,
            cell: (r) => (
              <span className="etf-acciones-fila">
                <Button type="secondary" size="small" onClick={() => setDialogo({ decision: 'RECHAZAR', fila: r })} aria-label={`Rechazar a ${r.entidad} en ${r.etfId}`}>
                  Rechazar
                </Button>
                <Button type="primary" size="small" onClick={() => setDialogo({ decision: 'APROBAR', fila: r })} aria-label={`Aprobar a ${r.entidad} en ${r.etfId}`}>
                  Aprobar
                </Button>
              </span>
            ),
          },
        ]
      : [
          ...comunes,
          { id: 'estado', header: 'Resultado', type: 'status', cell: (r) => <StatusBadge catalogo={ESTADOS_AUTORIZACION} estado={r.estado} /> },
          { id: 'resueltaAt', header: 'Resuelto', cell: (r) => (r.resueltaAt ? fmtFechaHoraCorta(r.resueltaAt) : '—'), sortValue: (r) => (r.resueltaAt ? aDate(r.resueltaAt).getTime() : null) },
          { id: 'resueltaPor', header: 'Por', cell: (r) => r.resueltaPor ?? '—' },
          { id: 'motivo', header: 'Motivo', cell: (r) => r.motivo ?? '—', maxWidth: '24rem' },
        ]

  const n = pendientes.datos?.length

  return (
    <>
      <PageHeader
        migas={[{ label: 'Panel', ruta: '/panel' }, { label: 'Autorizaciones' }]}
        titulo="Autorizaciones de AP"
        subtitulo="Los Emisores solicitan autorizar APs en sus ETFs. Hasta que Caja aprueba, el AP no ve el PCF ni carga órdenes."
      />
      <div className="layout-span-12">
        <Tabs
          label="Vista de autorizaciones"
          value={vista}
          onChange={setVista}
          items={[
            { id: 'PENDIENTES', label: n == null ? 'Pendientes' : `Pendientes (${n})`, panelId: 'tabla-autorizaciones' },
            { id: 'RESUELTAS', label: 'Resueltas', panelId: 'tabla-autorizaciones' },
          ]}
        />
      </div>

      <Table
        key={vista}
        id="tabla-autorizaciones"
        role="tabpanel"
        title={vista === 'PENDIENTES' ? 'Pendientes de aprobación' : 'Resueltas'}
        subtitle={vista === 'PENDIENTES' ? 'Las más antiguas primero.' : 'Aprobadas, rechazadas, canceladas y revocadas.'}
        loading={carga.cargando ? 'skeleton' : carga.actualizando ? 'refresh' : false}
        error={carga.error ? { title: 'No pudimos cargar las autorizaciones.', description: carga.error.message, onRetry: carga.recargar } : null}
        filters={filtros}
        columns={columnas}
        data={carga.datos ?? []}
        pagination={(carga.datos?.length ?? 0) > 10}
        getRowId={(r) => r.id}
        getRowLabel={(r) => `${r.entidad} en ${r.etfId}`}
        highlightedRowIds={resaltadas}
        emptyState={{
          title: vista === 'PENDIENTES' ? 'No hay autorizaciones pendientes' : 'Todavía no hay autorizaciones resueltas',
          description: vista === 'PENDIENTES' ? 'Cuando un Emisor solicite autorizar un AP, la vas a ver acá.' : '',
          filteredTitle: 'Ninguna autorización coincide con los filtros.',
        }}
      />

      {dialogo?.decision === 'APROBAR' && (
        <ConfirmDialog titulo="Aprobar autorización" tipo="success" confirmar="Aprobar" cargando={enviando} error={error} onConfirmar={resolver} onCerrar={cerrar}>
          <p>
            Aprobar a {dialogo.fila.entidad} como AP de {dialogo.fila.etfId} (emisor {dialogo.fila.emisor}). Desde ese momento podrá ver el PCF y cargar órdenes de {dialogo.fila.etfId}.
          </p>
        </ConfirmDialog>
      )}

      {dialogo?.decision === 'RECHAZAR' && (
        <ConfirmDialog
          size="M"
          titulo={`Rechazar a ${dialogo.fila.entidad} en ${dialogo.fila.etfId}`}
          confirmar="Rechazar"
          cargando={enviando}
          error={error}
          onConfirmar={resolver}
          onCerrar={cerrar}
        >
          <Input
            type="textArea"
            label="Motivo del rechazo"
            placeholder="Ej.: falta el convenio de AP firmado por el apoderado."
            value={motivo}
            onChange={(t) => {
              setMotivo(t)
              if (errorMotivo) setErrorMotivo(null)
            }}
            state={errorMotivo ? 'error' : 'default'}
            feedback={errorMotivo ?? 'El Emisor va a ver este motivo.'}
            inputProps={{ 'aria-required': true, maxLength: 400 }}
          />
        </ConfirmDialog>
      )}
    </>
  )
}
