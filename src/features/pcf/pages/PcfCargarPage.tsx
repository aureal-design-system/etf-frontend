/**
 * ETF Mercado Primario — Carga de PCF (Emisor) · arquetipo formulario por pasos
 *
 * FUENTE
 *   F02 «Flujo — cargar PCF (Emisor, solo con FEATURE_PCF_UPLOAD)» + S5.
 *
 * REQUERIMIENTO
 *   «Paso 1 — ETF y archivo · Paso 2 — Revisión (validación de campos
 *   mínimos HU-1.2; el resultado oficial lo da el backend; no hay edición
 *   en grilla) · Paso 3 — Confirmar: "Vas a cargar el PCF de ARGTR para el
 *   14/10/2026. Una vez confirmado no se puede modificar desde la plataforma."»
 *
 * FICHA
 *   Actor: Emisor · Objetivo: cargar el PCF del día · Entidad: PCF ·
 *   Acciones: Revisar, Elegir otro archivo, Cancelar, Confirmar carga.
 *
 * CONTENIDO
 *   Pasos → Stepper (sin componente en el kit)
 *   ETF → Radiobutton (sólo los suyos) · Fecha operativa → Input disabled
 *   Archivo → DragAndDrop + Archive del kit
 *   Revisión → Alert (resumen) + Table (filas con la celda faltante señalada)
 *   Confirmación → ConfirmDialog (Modal S)
 *
 * TRAZABILIDAD
 *   «Si ya existe un PCF válido hoy, el paso 1 lo advierte» → Alert warning
 *   «Falta la cantidad nominal por UMC en GGAL (fila 3).» → un mensaje por fila
 *   «El archivo corresponde a BLZCD; elegiste ARGTR.» → validación del ETF del archivo
 *   «Resultado: badge de validación y de distribución» → toast + PCF del día
 *
 * SUPUESTOS
 *   - Formato: el mismo CSV que produce «Descargar» (separado por «;»,
 *     números es-AR). ← F02 «Formato TODO-NEGOCIO».
 *   - MOCK: dos archivos de ejemplo (válido y con errores) para la demo.
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Si el Emisor carga el PCF en la plataforma (HU-1.1). Formato, canal,
 *     idempotencia y regla de versionado.
 */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { Alert, Archive, Button, DragAndDrop, Input, Link, Panel, Radiobutton, Table } from '../../../shared/ui'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'
import { useCargarPcf } from '../hooks/usePcf'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import Stepper from '../../../shared/components/Stepper'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import { Cargando } from '../../../shared/components/EstadoSeccion'
import { useToast } from '../../../shared/components/Toaster'
import { useAuth } from '../../auth/AuthProvider'
import { clock } from '../../../core/clock'
import { env } from '../../../core/env'
import { validarComposicion } from '../../../domain/pcf/pcfRules'
import { fmtEntero, fmtFecha, fmtHora, fmtNumero, isoFecha } from '../../../shared/format/format'

const PASOS = [{ titulo: 'ETF y archivo' }, { titulo: 'Revisión' }, { titulo: 'Confirmar' }]

/** «1.234,50» → 1234.5 */
const numeroAr = (t) => {
  const s = String(t ?? '').trim()
  if (!s) return null
  const n = Number(s.replace(/\./g, '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
const fechaIso = (t) => {
  const m = String(t ?? '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null
}

/** Lee el CSV: la línea «ETF;…» y, desde «Ticker», una fila por especie. */
function leerCsv(texto) {
  const lineas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim())
  const celdas = (l) => l.split(';').map((c) => c.replace(/^"|"$/g, '').replace(/""/g, '"').trim())
  const etf = celdas(lineas.find((l) => celdas(l)[0] === 'ETF') ?? '')[1] ?? null
  const inicio = lineas.findIndex((l) => celdas(l)[0] === 'Ticker')
  if (inicio < 0) throw new Error('No encontramos la fila de encabezados («Ticker; Descripción; …»). Revisá el formato del archivo.')
  const filas = lineas.slice(inicio + 1).map((l) => {
    const [ticker, descripcion, codigoCV, nominal, precio, , pct, cash, margen, vigencia] = celdas(l)
    return {
      ticker: ticker || null,
      descripcion,
      codigoCV: codigoCV || null,
      nominalPorUmc: numeroAr(nominal),
      precioCierre: numeroAr(precio) ?? 0,
      pct: numeroAr(pct),
      integrableCash: cash === 'Sí' ? true : cash === 'No' ? false : null,
      margen: numeroAr(margen),
      fechaVigencia: fechaIso(vigencia),
    }
  })
  return { etf, filas }
}

export default function PcfCargarPage() {
  const { scope } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const [params] = useSearchParams()
  const etfs = useInstrumentos('pcf.cargar', { vivo: false })
  const { pcf: pcfRepo } = useDependencies()
  const cargarPcf = useCargarPcf()
  const [etfId, setEtfId] = useState(params.get('etf'))
  const [archivo, setArchivo] = useState(null) // { nombre, etf, filas }
  const [errorArchivo, setErrorArchivo] = useState(null)
  const [paso, setPaso] = useState(0)
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [errorEnvio, setErrorEnvio] = useState(null)
  const hoy = isoFecha(clock.now())

  useEffect(() => {
    if (!etfId && scope('pcf.cargar').length === 1) setEtfId(scope('pcf.cargar')[0])
  }, [etfId, scope])

  const elegido = etfs.data?.find((e) => e.id === etfId)
  const errores = useMemo(() => (archivo ? validarComposicion(archivo.filas) : []), [archivo])
  const especiesConError = [...new Set(errores.map((e) => e.ticker))]

  const leerArchivo = async (archivos) => {
    const f = archivos[0]
    setErrorArchivo(null)
    if (!f) return
    if (!/\.csv$/i.test(f.name)) {
      setErrorArchivo('El archivo tiene que ser un CSV (separado por «;»).')
      return
    }
    try {
      const datos = leerCsv(await f.text())
      setArchivo({ nombre: f.name, ...datos })
    } catch (e) {
      setErrorArchivo(e.message)
    }
  }

  // MOCK: archivos de ejemplo armados con el PCF del día.
  const usarEjemplo = async (conErrores) => {
    setErrorArchivo(null)
    const d = await pcfRepo.delDia(etfId)
    const base = d.pcf ?? d.ultimoValido
    if (!base) return
    // El CSV del PCF base, tal como lo descarga el sistema (sin el BOM).
    const csv = (await pcfRepo.csv(base.id)).replace(/^\uFEFF/, '')
    let { filas } = leerCsv(csv)
    filas = filas.map((f) => ({ ...f, fechaVigencia: hoy }))
    if (conErrores) {
      filas = filas.map((f, i) => (i === 2 ? { ...f, nominalPorUmc: null } : i === 5 ? { ...f, pct: null } : i === 8 ? { ...f, codigoCV: null } : f))
    }
    setArchivo({ nombre: `PCF_${etfId}_${hoy}${conErrores ? '_con_errores' : ''}.csv`, etf: etfId, filas })
  }

  const revisar = () => {
    if (!etfId) {
      setErrorArchivo('Elegí el ETF.')
      return
    }
    if (!archivo) {
      setErrorArchivo('Elegí el archivo del PCF.')
      return
    }
    if (archivo.etf && archivo.etf !== etfId) {
      setErrorArchivo(`El archivo corresponde a ${archivo.etf}; elegiste ${etfId}.`)
      return
    }
    setPaso(1)
  }

  const confirmar = async () => {
    setEnviando(true)
    setErrorEnvio(null)
    try {
      const pcf = await cargarPcf.mutateAsync({ etfId, filas: archivo.filas })
      setConfirmando(false)
      toast.mostrar({
        estado: pcf.estado === 'VALIDO' ? 'positive' : 'negative',
        titulo: pcf.estado === 'VALIDO' ? 'PCF cargado' : 'El PCF quedó rechazado',
        texto: pcf.estado === 'VALIDO' ? `${etfId} versión ${pcf.version}: válido. Distribución a BYMA pendiente.` : pcf.motivoRechazo,
      })
      navigate(`/pcf/${etfId}`)
    } catch (e) {
      setErrorEnvio(e)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'PCF del día', ruta: '/pcf' }, { label: 'Cargar PCF' }]}
        titulo="Cargar PCF"
        subtitulo="Carga manual del Emisor. Una vez confirmado, el PCF no se puede modificar desde la plataforma."
      />

      <Panel size="L" showHeader={false}>
        <Stepper pasos={PASOS} actual={paso} label="Pasos de la carga" />
      </Panel>

      {paso === 0 && (
        <Panel size="L" title="ETF y archivo">
          {etfs.isLoading ? (
            <Cargando lineas={3} />
          ) : (
            <div className="etf-form">
              <fieldset className="etf-form__grupo">
                <legend className="etf-form__legend">ETF</legend>
                {etfs.data.map((e) => (
                  <Radiobutton
                    key={e.id}
                    name="etf"
                    checked={etfId === e.id}
                    onChange={() => {
                      setEtfId(e.id)
                      setArchivo(null)
                    }}
                    label={`${e.id} — ${e.nombre}`}
                  />
                ))}
              </fieldset>

              {elegido?.pcfHoy.estado === 'VALIDO' && (
                <Alert
                  feedback="warning"
                  size="large"
                  title={`${elegido.id} ya tiene PCF válido (versión ${elegido.pcfHoy.version}, ${fmtHora(elegido.pcfHoy.recibidoAt)}).`}
                  description="Si cargás otro, se aplica la regla de versionado: la versión nueva reemplaza a la vigente (supuesto a confirmar con negocio)."
                  closeIcon={false}
                />
              )}

              <div className="etf-form__fila">
                <Input label="Fecha operativa" value={fmtFecha(hoy)} state="disabled" />
              </div>

              <DragAndDrop label="Archivo del PCF (CSV)" error={errorArchivo} onFiles={leerArchivo}>
                {archivo && (
                  <Archive
                    name={`${archivo.nombre} · ${archivo.filas.length} especies`}
                    icon={<Icon name="description" />}
                    options={['Quitar']}
                    onSelect={() => setArchivo(null)}
                  />
                )}
              </DragAndDrop>

              {env.USE_MOCKS && etfId && (
                <p className="etf-nota">
                  Simulación:{' '}
                  <Link type="accent" size="small" as="button" onClick={() => usarEjemplo(false)}>
                    usar un archivo de ejemplo válido
                  </Link>{' '}
                  o{' '}
                  <Link type="accent" size="small" as="button" onClick={() => usarEjemplo(true)}>
                    uno con datos faltantes
                  </Link>
                  .
                </p>
              )}

              <div className="etf-acciones">
                <Button type="secondary" onClick={() => navigate(etfId ? `/pcf/${etfId}` : '/pcf')}>
                  Cancelar
                </Button>
                <Button type="primary" onClick={revisar}>
                  Revisar
                </Button>
              </div>
            </div>
          )}
        </Panel>
      )}

      {paso >= 1 && archivo && (
        <>
          <div className="layout-span-12">
            {errores.length ? (
              <Alert
                feedback="error"
                size="large"
                title={`${especiesConError.length} ${especiesConError.length === 1 ? 'especie con datos faltantes' : 'especies con datos faltantes'}. El PCF no se puede confirmar.`}
                description={errores.map((e) => e.mensaje).join(' ')}
                closeIcon={false}
              />
            ) : (
              <Alert
                feedback="success"
                size="large"
                title="El archivo tiene todos los campos mínimos."
                description={`${archivo.filas.length} especies leídas para ${etfId} del ${fmtFecha(hoy)}. El resultado oficial de la validación lo da el backend al confirmar.`}
                closeIcon={false}
              />
            )}
          </div>

          <Table
            title={`Revisión — ${archivo.nombre}`}
            subtitle="Lo que se leyó del archivo. No se edita en la grilla: el PCF no se corrige en la plataforma."
            interactive={false}
            pagination={false}
            columns={[
              { id: 'fila', header: 'Fila', type: 'number', accessor: (r) => r.__fila },
              { id: 'ticker', header: 'Ticker', cell: (r) => r.ticker ?? <Falta /> },
              { id: 'descripcion', header: 'Descripción' },
              { id: 'codigoCV', header: 'Cód. CV', cell: (r) => r.codigoCV ?? <Falta /> },
              { id: 'nominalPorUmc', header: 'Nominal por UMC', type: 'number', cell: (r) => (r.nominalPorUmc == null ? <Falta /> : fmtEntero(r.nominalPorUmc)) },
              { id: 'precioCierre', header: 'Precio cierre T0', type: 'number', cell: (r) => fmtNumero(r.precioCierre) },
              { id: 'pct', header: '% del portfolio', type: 'number', cell: (r) => (r.pct == null ? <Falta /> : `${fmtNumero(r.pct)} %`) },
              { id: 'integrableCash', header: 'En cash', cell: (r) => (r.integrableCash == null ? <Falta /> : r.integrableCash ? 'Sí' : 'No') },
              { id: 'fechaVigencia', header: 'Vigencia', cell: (r) => (r.fechaVigencia ? fmtFecha(r.fechaVigencia) : <Falta />) },
            ]}
            data={archivo.filas.map((f, i) => ({ ...f, __fila: i + 1 }))}
            getRowId={(r) => String(r.__fila)}
          />

          <div className="layout-span-12 etf-acciones">
            <Button type="secondary" onClick={() => navigate(etfId ? `/pcf/${etfId}` : '/pcf')}>
              Cancelar
            </Button>
            <Button
              type="secondary"
              onClick={() => {
                setArchivo(null)
                setPaso(0)
              }}
            >
              Elegir otro archivo
            </Button>
            {!errores.length && (
              <Button
                type="primary"
                onClick={() => {
                  setPaso(2)
                  setConfirmando(true)
                }}
              >
                Confirmar carga
              </Button>
            )}
          </div>
        </>
      )}

      {confirmando && (
        <ConfirmDialog
          titulo="Confirmar la carga del PCF"
          tipo="warning"
          confirmar="Confirmar carga"
          cargando={enviando}
          error={errorEnvio}
          onConfirmar={confirmar}
          onCerrar={() => {
            setConfirmando(false)
            setPaso(1)
          }}
        >
          <p>
            Vas a cargar el PCF de {etfId} para el {fmtFecha(hoy)}. Una vez confirmado no se puede modificar desde la plataforma.
          </p>
        </ConfirmDialog>
      )}
    </>
  )
}

const Falta = () => (
  <span className="etf-celda-falta">
    <Icon name="error" size={16} /> Falta
  </span>
)
