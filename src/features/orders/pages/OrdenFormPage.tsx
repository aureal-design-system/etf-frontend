/**
 * ETF Mercado Primario — Nueva orden / Modificar orden · arquetipo formulario / alta
 *
 * FUENTE
 *   F04-orden-de-creacion.md + F05-orden-de-destruccion.md (sólo las
 *   diferencias). HU-2.1 a HU-2.5, CU-02, CU-04, supuestos S1–S4, S6.
 *
 * REQUERIMIENTO
 *   «Que el AP registre en la plataforma su orden de creación… con la
 *   certeza de que es válida antes de enviarla, sabiendo cuánto le va a
 *   costar y qué tiene que hacer después.»
 *
 * FICHA
 *   Actor: AP · Objetivo: registrar / modificar · Entidad: orden ·
 *   Atributos: ETF, PCF de referencia, cantidad de UMC · Rutas:
 *   /ordenes/nueva/:tipo (creacion | destruccion) y /ordenes/:id/editar ·
 *   Acciones: Cancelar (sale, con confirmación si hay cambios) · Revisar
 *   orden → diálogo → Registrar orden · Pantalla de confirmación.
 *
 * LAYOUT
 *   Dos columnas: datos a la izquierda (span 8), consecuencias a la derecha
 *   (span 4) — «el AP ve el impacto de la cantidad mientras la escribe».
 *
 * CONTENIDO
 *   Ventana → Alert con cuenta regresiva en los últimos 15 min
 *   ETF → Radiobutton por ETF con el estado del PCF (deshabilitados con motivo)
 *   PCF de referencia → KeyValue + StatusBadge + «Ver composición» (Drawer)
 *   Cantidad → CantidadUmc (Input + −/+, abajo) + equivalencia en unidades
 *   Resumen estimado → Panel S + KeyValue + Accordion con la canasta
 *   Orden del día existente (S3) → Alert warning con «Modificarla» / «Ver orden»
 *   Revisión → ConfirmDialog M · Confirmación → Panel L + Stepper «Qué sigue»
 *
 * TRAZABILIDAD
 *   «Antes de las 10:30 / Después de las 18:00 / Día no hábil» → FueraDeVentana
 *   «La ventana cierra mientras completa el formulario» → cuenta regresiva + formulario en lectura
 *   «Ningún ETF con PCF válido hoy» → Vacio
 *   «Cantidad inválida» → mensajes del catálogo (doc 03 §7) en el campo, los
 *     mismos que la modal «Nueva orden» (validateUmc), SIN transformar lo
 *     escrito: antes el campo borraba el signo, la coma y lo que pasaba de 4
 *     cifras («-3»→«3», «1,5»→«15», «10000»→«1000») y dejaba revisar otra
 *     cantidad. Mientras sea inválida, unidades y resumen muestran «—»
 *   «El PCF cambia entre que abrió el formulario y registra» → ETF_PCF_CHANGED en el diálogo + resumen recalculado
 *   «Error de red / 5xx al registrar: error dentro del diálogo, nada se pierde» → ConfirmDialog
 *   «Abandona con datos cargados» → useBlocker + beforeunload
 *   «Por URL a /editar después de las 18:00 → redirige al detalle con ese aviso» → Navigate con state
 *   «Modificar: ETF fijo; diálogo con antes/después» → modo edición
 *   F05 «sin columna sustituible, leyenda explícita; recordatorio de unidades» → variante destrucción
 *
 * RUTAS
 *   /ordenes/nueva/:tipo con un tipo que no existe → el 404 de la app
 *   (NotFoundPage), no un redirect mudo a /ordenes. `?etf=` fuera del
 *   alcance (o sin PCF válido) se ignora sin pedir su PCF (antes, 403).
 *   /ordenes/:id/editar de una orden que no existe o no está en el alcance
 *   → el detalle, que muestra el mismo mensaje para los dos casos.
 *
 * NOMBRES Y MONTOS
 *   Los del diseño de la modal: «dar de baja» y montos en «$» (antes «ARS»).
 *
 * SUPUESTOS
 *   - La cantidad se carga en UMC (enteras) ← F04 «Nota de diseño sobre la cantidad».
 *   - El selector de ETF es un radio group (son pocos y cada uno lleva su
 *     estado de PCF visible) ← F04 «selector con los ETFs del AP, cada uno con estado del PCF».
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - 17:30 vs 18:00 (S1), cancelación y modificación antes de la vinculación (S2),
 *     neteo creación / destrucción (S3), unidad de carga (UMC o unidades).
 *   - TODO-BACKEND: clave de idempotencia para que el reintento no duplique.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { Accordion, Alert, Button, CircularButton, Drawer, Input, Link, Panel, Radiobutton, Table, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import StatusBadge from '../../../shared/components/StatusBadge'
import KeyValue from '../../../shared/components/KeyValue'
import Stepper from '../../../shared/components/Stepper'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import { Cargando, ErrorSeccion, Vacio } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ESTADOS_ORDEN, TIPOS_ORDEN, tipoDesdeSlug } from '../../../domain/orders/estados'
import { ESTADOS_PCF } from '../../../domain/pcf/estados'
import { fmtDiaCorto, fmtDuracion, fmtEntero, fmtFecha, fmtHora, fmtPct } from '../../../shared/format/format'
import { calcularT1, estimarOrden, puedeEditar, validateUmc } from '../../../domain/orders/orderRules'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { monto, SIN_DATO, textoCash } from '../components/ordenes.shared'
import NotFoundPage from '../../../app/router/NotFoundPage'
import { useModificarOrden, useOrden, useOrdenDelDia, useRegistrarOrden } from '../hooks/useOrdenes'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { usePcfDelDia } from '../../pcf/hooks/usePcf'

const AVISO_SIN_GUARDAR = 'Tenés una orden sin registrar. Si salís, se pierde.'

export default function OrdenFormPage({ edicion = false }) {
  const { tipo: slug, id } = useParams()
  const orden = useOrden(id, { enabled: edicion, vivo: false })

  if (edicion) {
    if (orden.isLoading) return <Esqueleto titulo="Modificar orden" />
    // 404 o fuera de alcance: al detalle, que los cuenta igual (sin revelar si existe).
    if (orden.error) return <Navigate to={`/ordenes/${id}`} replace />
    return <Formulario key={id} tipo={orden.data.tipo} existente={orden.data} />
  }
  const tipo = tipoDesdeSlug(slug)
  // «/ordenes/nueva/otra»: la ruta no existe; el 404 de la app lo dice (antes, redirect mudo).
  if (!tipo) return <NotFoundPage />
  return <Formulario key={tipo} tipo={tipo} />
}

function Esqueleto({ titulo }) {
  return (
    <>
      <PageHeader titulo={titulo} />
      <Panel size="L" showHeader={false}>
        <Cargando lineas={6} />
      </Panel>
    </>
  )
}

function Formulario({ tipo, existente = null }) {
  const { rol, sesion, marcarCambiosSinGuardar, cambiosSinGuardar } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const ahora = useAhora(1000)
  const v = ventanaDe(ahora)
  const t = TIPOS_ORDEN[tipo]
  const creacion = tipo === 'CREACION'
  const editar = Boolean(existente)

  const etfs = useInstrumentos('ordenes.cargar')
  const registrarOrden = useRegistrarOrden()
  const modificarOrden = useModificarOrden()
  // Lo elegido (o lo que trajo `?etf=`); `etfId`, más abajo, es lo que se usa: sólo un ETF válido.
  const [etfElegido, setEtfId] = useState(existente?.etfId ?? params.get('etf'))
  const [umc, setUmc] = useState(existente ? String(existente.umc) : '')
  const [errorUmc, setErrorUmc] = useState(null)
  const [tocado, setTocado] = useState(false)
  const [abrioConVentana] = useState(() => ventanaDe(ahora).abierta)
  const [revisar, setRevisar] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState(null)
  const [verComposicion, setVerComposicion] = useState(false)
  const [registrada, setRegistrada] = useState(null)

  const habilitados = (etfs.data ?? []).filter((e) => e.pcfHoy.estado === 'VALIDO')
  useEffect(() => {
    if (!etfs.data || editar) return
    // Un ETF de la URL que no está en el alcance (o sin PCF válido) no se preselecciona.
    if (etfElegido && !habilitados.some((e) => e.id === etfElegido)) setEtfId(null)
    else if (!etfElegido && habilitados.length === 1) setEtfId(habilitados[0].id)
  }, [etfElegido, habilitados, etfs.data, editar])

  // Sólo un ETF del alcance con PCF válido cuenta (y pide su PCF): un `?etf=` ajeno
  // daba 403 antes de que el efecto de arriba lo descartara.
  const etfId = editar ? etfElegido : etfs.data && habilitados.some((e) => e.id === etfElegido) ? etfElegido : null
  const pcf = usePcfDelDia(etfId)
  const delDia = useOrdenDelDia(etfId, tipo, { enabled: !editar })
  const [pcfFijado, setPcfFijado] = useState(existente?.pcfId ?? null)
  // El PCF de referencia se fija con el primero que se ve del ETF ELEGIDO:
  // mientras llega el del ETF nuevo, `pcf.data` todavía es el del anterior.
  useEffect(() => {
    if (!editar && pcf.data?.pcf && pcf.data.etf.id === etfId && !pcfFijado) setPcfFijado(pcf.data.pcf.id)
  }, [pcf.data, pcfFijado, editar, etfId])

  const sucio = !registrada && (editar ? umc !== String(existente.umc) : Boolean(umc))
  const ventanaCerroConFormulario = abrioConVentana && !v.abierta
  const soloLectura = ventanaCerroConFormulario

  // Cambios sin guardar: confirma antes de navegar, cerrar la pestaña, cambiar de rol o cerrar sesión.
  useEffect(() => {
    marcarCambiosSinGuardar(sucio && !soloLectura ? `${AVISO_SIN_GUARDAR.replace('Si salís', 'Si cambiás de rol o cerrás sesión')}` : null)
    return () => marcarCambiosSinGuardar(null)
  }, [sucio, soloLectura, marcarCambiosSinGuardar])
  useEffect(() => {
    if (!sucio || soloLectura) return undefined
    const antes = (e) => {
      e.preventDefault()
      e.returnValue = AVISO_SIN_GUARDAR
    }
    window.addEventListener('beforeunload', antes)
    return () => window.removeEventListener('beforeunload', antes)
  }, [sucio, soloLectura])
  const bloqueo = useBlocker(
    useCallback(({ currentLocation, nextLocation }) => Boolean(cambiosSinGuardar()) && currentLocation.pathname !== nextLocation.pathname, [cambiosSinGuardar]),
  )

  const val = pcf.data?.valuacion
  const etf = pcf.data?.etf
  // Sólo una cantidad válida entra en el cálculo; vacía cuenta como 0 y, si es inválida, «—».
  const umcValida = validateUmc(umc) === null
  const sinDato = umc.trim() !== '' && !umcValida
  const estimado = useMemo(() => (val ? estimarOrden(val, tipo, umcValida ? Number(umc.trim()) : 0) : null), [val, tipo, umc, umcValida])

  // Edición fuera de término: al detalle con el aviso (HU-2.5).
  if (editar) {
    const ed = puedeEditar(existente, existente.derivada.estado, ahora)
    if (existente.apId !== sesion.user.entityId) return <Navigate to={`/ordenes/${existente.id}`} replace />
    if (!ed.puede && !registrada && !revisar) return <Navigate to={`/ordenes/${existente.id}`} replace state={{ aviso: ed.motivo }} />
  }

  if (registrada) return <Confirmacion orden={registrada} tipo={tipo} />

  const migas = [
    { label: 'Inicio', ruta: '/panel' },
    { label: 'Órdenes', ruta: '/ordenes' },
    ...(editar ? [{ label: `#${existente.id}`, ruta: `/ordenes/${existente.id}` }, { label: 'Modificar' }] : [{ label: `Nueva orden de ${t.label.toLowerCase()}` }]),
  ]
  const titulo = editar ? `Modificar orden #${existente.id}` : `Nueva orden de ${t.label.toLowerCase()}`
  const subtitulo = v.abierta ? `Ventana abierta hasta las ${REGLAS.VENTANA_CIERRE} · faltan ${fmtDuracion(v.restanteMs)}` : undefined
  const encabezado = <PageHeader migas={migas} titulo={titulo} subtitulo={subtitulo} estados={<StatusBadgeTipo tipo={tipo} />} />

  if (!v.abierta && !abrioConVentana) return <FueraDeVentana encabezado={encabezado} v={v} navigate={navigate} />

  if (etfs.isLoading) return <Esqueleto titulo={titulo} />
  if (etfs.error) {
    return (
      <>
        {encabezado}
        <Panel size="L" showHeader={false}>
          <ErrorSeccion error={etfs.error} titulo="No pudimos cargar tus ETFs." onReintentar={etfs.refetch} />
        </Panel>
      </>
    )
  }
  if (!editar && habilitados.length === 0) {
    return (
      <>
        {encabezado}
        <Panel size="L" showHeader={false}>
          <div className="etf-estado-centrado">
            <Vacio
              ilustracion="no data"
              titulo="Ninguno de tus ETFs tiene PCF válido hoy"
              descripcion="La operatoria está suspendida: no se pueden cargar órdenes hasta que haya un PCF válido."
              accion="Ver PCF del día"
              onAccion={() => navigate('/pcf')}
              secundaria="Ir al panel"
              onSecundaria={() => navigate('/panel')}
            />
          </div>
        </Panel>
      </>
    )
  }

  const existenteDelDia = !editar ? delDia.data : null
  const validarCampo = () => {
    const e = validateUmc(umc)
    setErrorUmc(e)
    return e
  }

  const abrirRevision = () => {
    setTocado(true)
    if (!etfId) return
    if (validarCampo()) {
      document.querySelector<HTMLElement>('.etf-stepper-numero input')?.focus()
      return
    }
    setErrorEnvio(null)
    setRevisar(true)
  }

  const registrar = async () => {
    setEnviando(true)
    setErrorEnvio(null)
    try {
      if (editar) {
        await modificarOrden.mutateAsync({ id: existente.id, umc: Number(umc) })
        marcarCambiosSinGuardar(null)
        toast.mostrar({ estado: 'positive', titulo: 'Orden modificada.' })
        setRevisar(false)
        setRegistrada({ id: existente.id, soloNavegar: true })
        navigate(`/ordenes/${existente.id}`, { replace: true })
        return
      }
      const nueva = await registrarOrden.mutateAsync({ tipo, etfId, umc: Number(umc), pcfId: pcfFijado })
      marcarCambiosSinGuardar(null)
      setRevisar(false)
      setRegistrada(nueva)
      toast.mostrar({ estado: 'positive', titulo: `Orden de ${t.label.toLowerCase()} registrada.`, texto: `Podés modificarla hasta las ${REGLAS.VENTANA_CIERRE}.` })
    } catch (e) {
      setErrorEnvio(e)
      // F04: si el PCF cambió, se recalcula el resumen y hay que confirmar de nuevo.
      if (e.code === 'ETF_PCF_CHANGED') {
        setPcfFijado(e.detalle?.pcfId ?? null)
        pcf.refetch()
      }
    } finally {
      setEnviando(false)
    }
  }

  const unidades = estimado?.unidades ?? 0

  return (
    <>
      {encabezado}

      {ventanaCerroConFormulario && (
        <div className="layout-span-12">
          <Alert feedback="error" size="large" title="Cerró la ventana. La orden no se registró." description={`Las órdenes se cargan de ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}. Podés cargarla el próximo día hábil (${fmtDiaCorto(v.proxima)}).`} closeIcon={false} actionLabel="Ir a mis órdenes" onAction={() => navigate('/ordenes')} />
        </div>
      )}
      {v.abierta && v.porCerrar && (
        <div className="layout-span-12">
          <Alert feedback="warning" size="large" title={`La ventana cierra a las ${REGLAS.VENTANA_CIERRE}: faltan ${fmtDuracion(v.restanteMs)}.`} description="Registrá la orden antes del cierre; después pasa a ser vinculante el día." closeIcon={false} />
        </div>
      )}

      <div className="etf-columna etf-columna--principal">
        <Panel size="M" title="Datos de la orden">
          <div className="etf-form">
            {editar ? (
              <KeyValue items={[{ label: 'ETF', valor: `${existente.etf.id} — ${existente.etf.nombre}`, nota: 'No se cambia el ETF de una orden: se da de baja y se carga otra.' }]} />
            ) : (
              <fieldset className="etf-form__grupo" aria-describedby={tocado && !etfId ? 'etf-error' : undefined}>
                <legend className="etf-form__legend">ETF</legend>
                {etfs.data.map((e) => {
                  const ok = e.pcfHoy.estado === 'VALIDO'
                  return (
                    <div key={e.id} className="etf-form__opcion">
                      <Radiobutton
                        name="etf"
                        checked={etfId === e.id}
                        disabled={!ok || soloLectura}
                        onChange={() => {
                          setEtfId(e.id)
                          setPcfFijado(null)
                        }}
                        label={`${e.id} — ${e.nombre}`}
                        aria-describedby={`etf-estado-${e.id}`}
                      />
                      <span className="etf-nota" id={`etf-estado-${e.id}`}>
                        {ok ? `PCF válido (versión ${e.pcfHoy.version}, ${fmtHora(e.pcfHoy.recibidoAt)})` : `${ESTADOS_PCF[e.pcfHoy.estado].label}: operatoria suspendida hoy`}
                      </span>
                    </div>
                  )
                })}
                {tocado && !etfId && (
                  <span className="etf-error" id="etf-error" role="alert">
                    Elegí el ETF.
                  </span>
                )}
              </fieldset>
            )}

            {existenteDelDia && (
              <Alert
                feedback="warning"
                size="large"
                title={`Ya tenés una orden de ${t.label.toLowerCase()} de ${etfId} para hoy (#${existenteDelDia.id}, ${existenteDelDia.umc} UMC).`}
                description="Se carga una sola orden por ETF y día: modificá la existente en lugar de cargar otra."
                closeIcon={false}
                action={
                  <span className="etf-acciones-fila">
                    <Button type="secondary" size="small" onClick={() => navigate(`/ordenes/${existenteDelDia.id}`)}>
                      Ver orden
                    </Button>
                    <Button type="primary" size="small" onClick={() => navigate(`/ordenes/${existenteDelDia.id}/editar`)}>
                      Modificarla
                    </Button>
                  </span>
                }
              />
            )}

            {etfId && (
              <section className="etf-form__bloque" aria-labelledby="pcf-ref">
                <h2 id="pcf-ref" className="etf-seccion__titulo">
                  PCF de referencia
                </h2>
                {pcf.isLoading ? (
                  <Cargando lineas={2} />
                ) : pcf.error ? (
                  <ErrorSeccion error={pcf.error} onReintentar={pcf.refetch} />
                ) : pcf.data.estado !== 'VALIDO' ? (
                  <Alert feedback="error" size="large" title={`El PCF de ${etfId} ya no es válido.`} description="La operatoria quedó suspendida y la orden no se puede registrar." closeIcon={false} />
                ) : (
                  <>
                    <div className="etf-pcf-ref">
                      <span>
                        {fmtFecha(pcf.data.pcf.fecha)} · versión {pcf.data.pcf.version} · {fmtHora(pcf.data.pcf.recibidoAt)}
                      </span>
                      <StatusBadge catalogo={ESTADOS_PCF} estado="VALIDO" />
                    </div>
                    <p className="etf-nota">
                      1 UMC = {fmtEntero(val.unidadesPorUmc)} unidades de {etfId}.{!creacion && ' En destrucción la canasta se entrega completa en especie.'}{' '}
                      <Link type="accent" size="small" as="button" onClick={() => setVerComposicion(true)}>
                        Ver composición
                      </Link>
                    </p>
                  </>
                )}
              </section>
            )}

            <CantidadUmc
              value={umc}
              onChange={(x) => {
                setUmc(x)
                if (errorUmc) setErrorUmc(validateUmc(x))
              }}
              onBlur={() => umc && validarCampo()}
              error={errorUmc}
              disabled={soloLectura || !etfId}
              ayuda={
                etfId && val
                  ? creacion
                    ? `= ${sinDato ? SIN_DATO : fmtEntero(unidades)} unidades de ${etfId}`
                    : `Vas a entregar ${sinDato ? SIN_DATO : fmtEntero(unidades)} unidades de ${etfId}`
                  : 'Elegí el ETF para ver la equivalencia en unidades.'
              }
            />
            {editar && <p className="etf-nota">Antes: {existente.umc} UMC.</p>}
          </div>
        </Panel>
      </div>

      <div className="etf-columna etf-columna--lateral">
        <Panel size="S" title="Resumen estimado">
          {!estimado ? (
            <p className="etf-nota">Elegí el ETF y la cantidad para ver cuánto implica la orden.</p>
          ) : (
            <Resumen estimado={estimado} creacion={creacion} etfId={etfId} sinDato={sinDato} />
          )}
        </Panel>
      </div>

      <div className="layout-span-12 etf-acciones etf-acciones--pie">
        <Button type="secondary" onClick={() => navigate(editar ? `/ordenes/${existente.id}` : '/ordenes')}>
          Cancelar
        </Button>
        <Button type="primary" disabled={soloLectura || Boolean(existenteDelDia) || pcf.data?.estado !== 'VALIDO'} onClick={abrirRevision}>
          {editar ? 'Revisar cambios' : 'Revisar orden'}
        </Button>
      </div>

      {verComposicion && val && (
        <Drawer fixed title={`Composición de ${etfId}`} onClose={() => setVerComposicion(false)}>
          <Table
            title={`PCF ${fmtFecha(pcf.data.pcf.fecha)} · versión ${pcf.data.pcf.version}`}
            interactive={false}
            pagination={false}
            columns={[
              { id: 'ticker', header: 'Ticker' },
              { id: 'nominalPorUmc', header: 'Nominal / UMC', type: 'number', cell: (r) => fmtEntero(r.nominalPorUmc) },
              { id: 'pct', header: '%', type: 'number', cell: (r) => fmtPct(r.pct) },
              ...(creacion ? [{ id: 'integrableCash', header: 'En cash', cell: (r) => (r.integrableCash ? 'Sí' : 'No sustituible') }] : []),
            ]}
            data={val.filas}
            getRowId={(r) => r.ticker}
          />
        </Drawer>
      )}

      {revisar && estimado && (
        <ConfirmDialog
          size="M"
          titulo={editar ? 'Revisá los cambios' : `Revisá tu orden de ${t.label.toLowerCase()}`}
          confirmar={editar ? 'Guardar cambios' : 'Registrar orden'}
          cancelar="Volver a editar"
          cargando={enviando}
          error={errorEnvio}
          onConfirmar={registrar}
          onCerrar={() => setRevisar(false)}
        >
          <KeyValue
            items={[
              { label: 'ETF', valor: `${etfId} — ${etf?.nombre ?? ''}` },
              {
                label: 'Cantidad',
                valor: editar ? `${existente.umc} UMC → ${umc} UMC (${fmtEntero(unidades)} unidades)` : `${umc} UMC (${fmtEntero(unidades)} unidades)`,
              },
              { label: 'PCF de referencia', valor: `${fmtFecha(pcf.data.pcf.fecha)} · versión ${pcf.data.pcf.version}` },
              { label: 'Cash component', valor: textoCash(estimado.cash, true) },
              !creacion && { label: 'Entregás', valor: `${fmtEntero(unidades)} unidades de ${etfId}` },
            ]}
          />
          <p className="etf-nota etf-nota--info">
            <Icon name="info" size={16} /> Podés modificarla o darla de baja hasta las {REGLAS.VENTANA_CIERRE} de hoy. Desde ese momento es vinculante.
          </p>
        </ConfirmDialog>
      )}

      {bloqueo.state === 'blocked' && (
        <ConfirmDialog
          titulo="Tenés cambios sin guardar"
          tipo="warning"
          confirmar="Salir"
          cancelar="Seguir editando"
          onConfirmar={() => {
            marcarCambiosSinGuardar(null)
            bloqueo.proceed()
          }}
          onCerrar={() => bloqueo.reset()}
        >
          <p>{AVISO_SIN_GUARDAR}</p>
        </ConfirmDialog>
      )}
    </>
  )
}

function StatusBadgeTipo({ tipo }) {
  const t = TIPOS_ORDEN[tipo]
  return (
    <span className="etf-nota">
      <Icon name={t.icono} size={16} /> {t.label}
    </span>
  )
}

/**
 * Cantidad de UMC con −/+ (F04 §4). Compone Input + CircularButton del kit
 * y NO transforma lo escrito: el NumberStepper que había antes (ya borrado)
 * quitaba lo que no era cifra y cortaba en 4 dígitos, y la revisión salía
 * con otra cantidad. Acá el texto queda como lo escribió el
 * AP y validateUmc dice qué está mal (los mismos mensajes que la modal).
 */
function CantidadUmc({ value, onChange, onBlur, error, ayuda, disabled, min = 1, max = 9999 }) {
  const n = /^\d+$/.test(String(value).trim()) ? Number(value) : 0
  const cambiar = (delta) => onChange(String(Math.min(max, Math.max(min, n + delta))))
  return (
    <div className="etf-stepper-numero">
      <div className="etf-stepper-numero__fila">
        <CircularButton type="tertiary" size="medium" icon={<Icon name="remove" />} label="Restar 1 UMC" disabled={disabled || n <= min} onClick={() => cambiar(-1)} />
        <Input
          label="Cantidad de UMC"
          value={value}
          onChange={onChange}
          state={disabled ? 'disabled' : error ? 'error' : 'default'}
          feedback={error ?? ayuda}
          showClear={false}
          placeholder="0"
          inputProps={{ name: 'umc', inputMode: 'numeric', onBlur, 'aria-required': true }}
        />
        <CircularButton type="tertiary" size="medium" icon={<Icon name="add" />} label="Sumar 1 UMC" disabled={disabled || n >= max} onClick={() => cambiar(1)} />
      </div>
    </div>
  )
}

function Resumen({ estimado, creacion, etfId, sinDato = false }) {
  // Cantidad inválida: «—» en lo calculado, no montos con un número que no es la orden.
  const unidades = sinDato ? SIN_DATO : fmtEntero(estimado.unidades)
  const cash = sinDato ? SIN_DATO : monto(estimado.cash.monto)
  return (
    <div className="etf-resumen">
      <KeyValue
        items={
          creacion
            ? [
                { label: 'Cantidad', valor: sinDato ? SIN_DATO : `${estimado.umc} UMC = ${unidades} unidades`, numerico: true },
                { label: 'Valor de canasta', valor: sinDato ? SIN_DATO : monto(estimado.valorCanasta), numerico: true },
                { label: 'Cash component', valor: cash, numerico: true, nota: sinDato ? null : `${estimado.cash.texto} (estimado)` },
              ]
            : [
                { label: 'Entregás', valor: sinDato ? SIN_DATO : `${unidades} unidades de ${etfId}`, numerico: true },
                { label: 'Recibís', valor: `La canasta (${estimado.canasta.length} especies)` },
                { label: 'Cash component', valor: cash, numerico: true, nota: sinDato ? null : `${estimado.cash.texto} (estimado)` },
              ]
        }
      />
      <Accordion
        items={[
          {
            title: creacion ? `Canasta a integrar (${estimado.canasta.length})` : `Canasta a recibir (${estimado.canasta.length})`,
            content: (
              <Table
                label={creacion ? 'Canasta a integrar' : 'Canasta a recibir'}
                interactive={false}
                pagination={false}
                columns={[
                  { id: 'ticker', header: 'Especie' },
                  { id: 'nominal', header: 'Nominal', type: 'number', cell: (e) => (sinDato ? SIN_DATO : fmtEntero(e.nominal)) },
                  creacion && {
                    id: 'integrableCash',
                    header: 'Sustitución en cash',
                    align: 'center',
                    cell: (e) =>
                      e.integrableCash ? (
                        <Tag color="green" icon={<Icon name="check_circle" />}>Sustituible</Tag>
                      ) : (
                        <Tag color="yellow" icon={<Icon name="block" />}>No sustituible</Tag>
                      ),
                  },
                ].filter(Boolean)}
                data={estimado.canasta}
                getRowId={(e) => e.ticker}
              />
            ),
          },
        ]}
      />
      <p className="etf-nota">
        {creacion
          ? 'Estimado con los valores del PCF. El cash component definitivo se determina con los precios de cierre de T0.'
          : `Asegurate de tener ${unidades} unidades de ${etfId} en tu cuenta comitente ETF para el ciclo de T1.`}
      </p>
    </div>
  )
}

function FueraDeVentana({ encabezado, v, navigate }) {
  const textos = {
    PRE_APERTURA: {
      titulo: `Las órdenes se habilitan a las ${REGLAS.VENTANA_APERTURA}`,
      descripcion: 'Mientras tanto podés revisar el PCF de hoy.',
      accion: 'Ver PCF del día',
      destino: '/pcf',
    },
    VINCULANTE: {
      titulo: `La ventana de hoy cerró a las ${REGLAS.VENTANA_CIERRE}`,
      descripcion: `Podés cargar órdenes el próximo día hábil (${fmtDiaCorto(v.proxima)}) desde las ${REGLAS.VENTANA_APERTURA}.`,
      accion: 'Ir a mis órdenes',
      destino: '/ordenes',
    },
    NO_HABIL: {
      titulo: 'Hoy no es día hábil',
      descripcion: `La próxima jornada es el ${fmtDiaCorto(v.proxima)}.`,
      accion: 'Ver cronograma',
      destino: '/cronograma',
    },
  }[v.fase]
  return (
    <>
      {encabezado}
      <Panel size="L" showHeader={false}>
        <div className="etf-estado-centrado">
          <Vacio ilustracion="no event" titulo={textos.titulo} descripcion={textos.descripcion} accion={textos.accion} onAccion={() => navigate(textos.destino)} secundaria="Ir al panel" onSecundaria={() => navigate('/panel')} />
        </div>
      </Panel>
    </>
  )
}

/** F04 §9: pantalla de confirmación — el AP necesita saber qué sigue. */
function Confirmacion({ orden, tipo }) {
  const navigate = useNavigate()
  if (orden.soloNavegar) return null
  const creacion = tipo === 'CREACION'
  const d = orden.derivada
  const pasos = creacion
    ? [
        { titulo: 'Cargá las instrucciones DFP intraagente', texto: 'Desde tu cuenta de liquidación hacia tu cuenta comitente ETF.' },
        { titulo: `A las ${REGLAS.VENTANA_CIERRE} la orden pasa a ser vinculante`, texto: 'Hasta entonces podés modificarla o darla de baja.' },
        { titulo: `En T1 (${fmtDiaCorto(calcularT1(orden.fechaT0))}, ${REGLAS.CICLO_INICIO} a ${REGLAS.CICLO_FIN}) se liquida`, texto: `Entregá la canasta y fondeá el cash component (${textoCash(d.cash, true)}) antes de la DVP.` },
      ]
    : [
        { titulo: `Fondeá tu cuenta comitente ETF con ${fmtEntero(d.unidades)} unidades`, texto: `Unidades de ${orden.etfId} disponibles para el ciclo de T1.` },
        { titulo: `A las ${REGLAS.VENTANA_CIERRE} la orden pasa a ser vinculante`, texto: 'Hasta entonces podés modificarla o darla de baja.' },
        { titulo: 'En T1 el Emisor entrega la canasta', texto: `CVSA te la transfiere y cancela las unidades en el post-ciclo (${REGLAS.CICLO_FIN} a ${REGLAS.POST_CICLO_FIN}).` },
      ]
  return (
    <>
      <PageHeader migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Órdenes', ruta: '/ordenes' }, { label: `#${orden.id}` }]} titulo={`Orden de ${creacion ? 'creación' : 'destrucción'} registrada`} tituloDocumento="Orden registrada" />
      <Panel size="L" title={`Orden #${orden.id}`} subtitle={`${orden.etfId} · ${orden.umc} UMC (${fmtEntero(d.unidades)} unidades) · registrada a las ${fmtHora(orden.registradaAt)}`}>
        <div className="etf-confirmacion">
          <div className="etf-confirmacion__estado">
            <Icon name="check_circle" size={32} filled />
            <StatusBadge catalogo={ESTADOS_ORDEN} estado="REGISTRADA" />
          </div>
          <h2 className="etf-seccion__titulo">Qué sigue</h2>
          <Stepper pasos={pasos} label="Qué sigue" />
          <div className="etf-acciones">
            <Button type="secondary" onClick={() => navigate('/panel')}>
              Ir al panel
            </Button>
            <Button type="secondary" onClick={() => navigate('/ordenes')}>
              Ir a mis órdenes
            </Button>
            <Button type="primary" onClick={() => navigate(`/ordenes/${orden.id}`)}>
              Ver orden
            </Button>
          </div>
        </div>
      </Panel>
    </>
  )
}
