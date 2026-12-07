/**
 * ETF Mercado Primario — Nueva orden (modal) · arquetipo formulario
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», modal «Nueva orden» sobre «Órdenes»
 *   (captura) y F04 / F05 (alta de órdenes de creación y destrucción).
 *
 * REQUERIMIENTO
 *   «Necesito este diseño de modal para el botón Nueva orden.» El AP carga
 *   la orden sobre un ETF y su PCF vigente sin salir de la pantalla (Órdenes
 *   o PCF del día).
 *
 * FICHA
 *   Actor: AP · Objetivo: registrar una orden · Entidad: orden ·
 *   Acciones: primaria «Registrar orden» · secundaria «Cancelar».
 *
 * CONTENIDO (en el orden del diseño: grilla de 2 columnas)
 *   «Nueva orden» + ETF · nombre · T0 → título y subtítulo del Modal L
 *   Tipo de orden → TextSwitch del kit (Creación | Destrucción)
 *   ETF | PCF de referencia → Input readOnly (contexto, no se edita). Desde
 *     «Órdenes», con más de un ETF, el ETF es un selector
 *   Cantidad de UMC* (ayuda «1 UMC = N unidades ETF») | Unidades ETF a crear
 *     (readOnly)
 *   Títulos a integrar en efectivo · opcional (sólo creación) →
 *     TitulosEnEfectivo: buscador + tabla de los sustituibles con Checkbox y
 *     «Cantidad nominal» por fila (Figma 07i, 2220:26909 / 2220:27125, RN-06)
 *   Cash estimado a integrar → Input readOnly en media columna, debajo de la
 *     tabla («Cash component + cash in lieu»; en destrucción, «Cash component»)
 *   «Podés modificarla o darla de baja hasta las 18:00 de T0.» → nota del pie
 *   Errores del servidor / orden del día existente / ventana por cerrar o
 *     cerrada / sin PCF vigente → Alert arriba del formulario
 *
 * TRAZABILIDAD
 *   HU-2.2 «cantidad entera de UMC, > 0» → validateUmc al confirmar
 *   Negocio (16/10/2026) cash in lieu: el sistema calcula el monto
 *     (nominales × cierre T0 con el margen del PCF) → estimarCashConCashInLieu
 *   RN-01 «una orden de creación y una de destrucción por AP + ETF + día»
 *     (docs/reglas-de-negocio.md) → useOrdenDelDia de los dos tipos: la regla
 *     siempre a la vista debajo del tipo; el tipo ya cargado queda
 *     deshabilitado en el TextSwitch y se elige solo el libre; con los dos
 *     cargados, Alert + formulario y «Registrar» deshabilitados. «Modificar
 *     orden» abre la existente (OrdenModal) cuando lo abre «Órdenes»
 *   F04 «el PCF cambió mientras cargabas» → 409 ETF_PCF_CHANGED: Alert, se recalcula con el nuevo
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → nota del pie
 *
 * ESTADOS
 *   Cantidad inválida (vacía, no entera, ≤ 0 o > 9.999) → el mensaje de
 *     validateUmc en el campo; lo escrito no se toca. Mientras sea inválida,
 *     «Unidades ETF» y el cash estimado muestran «—» (no un cálculo con un
 *     número que no es la orden).
 *   Cerrar con datos cargados (Escape, ✕ o «Cancelar») → «Tenés cambios sin
 *     guardar» con «Salir» / «Seguir editando», el mismo diálogo que la
 *     página del alta. Mientras tanto, cambiar de rol o cerrar sesión también
 *     avisa (marcarCambiosSinGuardar).
 *
 * SUPUESTOS
 *   - Por cada título elegido el AP escribe los nominales que integra en
 *     efectivo (obligatorio, entero, > 0 y hasta los de la orden); el cash
 *     estimado suma el monto de cada uno (RN-06). El campo arranca vacío.
 *   - En destrucción no hay cash in lieu (la canasta se entrega completa en
 *     especie): el campo queda deshabilitado y el cash estimado es el cash
 *     component, a favor o a cargo del AP según el signo.
 *   - Al registrar, el modal se cierra y un Toast confirma con el número
 *     de orden: el AP sigue en la pantalla desde la que lo abrió.
 *
 * DATOS
 *   Recibe sólo el ETF: pide su PCF del día con `usePcfDelDia` (desde el
 *   PCF ya está en caché). Sin PCF vigente para ese ETF, lo dice y no deja
 *   registrar.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import { textoDeError } from '../../../core/http/errors'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import { declaradoDesdeNominales, estimarCashConCashInLieu, sentidoCash, validarNominalesPorTitulo, validateUmc } from '../../../domain/orders/orderRules'
import type { Orden, TipoOrden } from '../../../domain/orders/types'
import type { Valuacion } from '../../../domain/pcf/types'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import { useToast } from '../../../shared/components/Toaster'
import { fmtEntero, fmtFecha } from '../../../shared/format/format'
import { Alert, Input, Modal, TextSwitch } from '../../../shared/ui'
import { useAuth } from '../../auth/AuthProvider'
import { faltan } from '../../pcf/avisosPcf'
import { usePcfDelDia } from '../../pcf/hooks/usePcf'
import { useOrdenDelDia, useRegistrarOrden } from '../hooks/useOrdenes'
import { pesos, SIN_DATO } from './ordenes.shared'
import TitulosEnEfectivo from './TitulosEnEfectivo'

/** Mismo texto que la página del alta (OrdenFormPage). */
const AVISO_SIN_GUARDAR = 'Tenés una orden sin registrar. Si salís, se pierde.'
const TIPOS: Record<string, TipoOrden> = { Creación: 'CREACION', Destrucción: 'DESTRUCCION' }

interface Props {
  /** ETF de la orden. El modal pide su PCF del día (misma caché que la pantalla de PCF). */
  etfId: string
  /** Si se pasa con más de un ETF, el campo ETF es un selector (desde «Órdenes»); si no, queda fijo. */
  etfs?: { id: string; nombre: string }[]
  onCambiarEtf?: (etfId: string) => void
  /** Abrir una orden existente para modificarla (desde «Órdenes»). Sin él, «Ver orden» navega al detalle. */
  onModificarOrden?: (ordenId: string) => void
  onCerrar: () => void
}

/** Sin PCF vigente el formulario no se muestra; esto sólo evita cálculos sobre `null`. */
const VALUACION_VACIA: Valuacion = {
  filas: [],
  valorCanasta: 0,
  cashComponentPorUmc: 0,
  navUmc: 0,
  navUnidad: 0,
  unidadesPorUmc: 0,
  especies: 0,
  sustituibles: 0,
  noSustituibles: 0,
}

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export default function NuevaOrdenModal({ etfId, etfs, onCambiarEtf, onModificarOrden, onCerrar }: Props) {
  const pcfDelDia = usePcfDelDia(etfId)
  const d = pcfDelDia.data
  const vigente = Boolean(d?.pcf && d?.valuacion && d?.estado === 'VALIDO')
  const valuacion = vigente ? d.valuacion : VALUACION_VACIA
  const pcf = vigente ? d.pcf : null
  const etf = d?.etf ?? etfs?.find((e) => e.id === etfId) ?? { id: etfId, nombre: '' }
  const navigate = useNavigate()
  const toast = useToast()
  const registrar = useRegistrarOrden()
  const [tipo, setTipo] = useState<TipoOrden>('CREACION')
  const [umc, setUmc] = useState('')
  const [errorUmc, setErrorUmc] = useState<string | null>(null)
  // Tickers que el AP integra en efectivo (cash in lieu), en el orden en que los eligió.
  const [titulos, setTitulos] = useState<string[]>([])
  // Nominales que el AP integra en efectivo, por ticker (lo que escribió en cada campo).
  const [nominales, setNominales] = useState<Record<string, string>>({})
  const [intentado, setIntentado] = useState(false)
  const [error, setError] = useState<any>(null)
  // «Tenés cambios sin guardar» abierto: la modal se oculta (su estado vive acá) y vuelve con lo cargado.
  const [descartar, setDescartar] = useState(false)
  const { marcarCambiosSinGuardar } = useAuth()
  // RN-01: una orden de creación y una de destrucción por ETF y por día (la dada de baja no cuenta).
  const delDiaCreacion = useOrdenDelDia(etfId, 'CREACION')
  const delDiaDestruccion = useOrdenDelDia(etfId, 'DESTRUCCION')
  // La ventana puede cerrar con el modal abierto: se revisa cada 15 s.
  const ventana = ventanaDe(useAhora(15000))

  const creacion = tipo === 'CREACION'
  // Sólo una cantidad válida entra en los cálculos; a medio escribir o inválida, «—».
  const umcValida = validateUmc(umc) === null
  const n = umcValida ? Number(umc.trim()) : 0
  const sinDato = umc.trim() !== '' && !umcValida
  const declarado = creacion ? declaradoDesdeNominales(titulos, nominales) : {}
  const erroresCil = creacion ? validarNominalesPorTitulo(valuacion.filas, n, titulos, nominales) : {}
  const cash = estimarCashConCashInLieu(valuacion, n, declarado)
  const sentido = sentidoCash(tipo, cash.total)
  const activa = (o: Orden | null | undefined) => (o && !o.canceladaAt ? o : null)
  const delDia: Record<TipoOrden, Orden | null> = {
    CREACION: activa(delDiaCreacion.data),
    DESTRUCCION: activa(delDiaDestruccion.data),
  }
  const existente = delDia[tipo]
  const ambasCargadas = Boolean(delDia.CREACION && delDia.DESTRUCCION)
  const otro: TipoOrden = creacion ? 'DESTRUCCION' : 'CREACION'
  const elegirEtf = etfs && etfs.length > 1
  const hayCambios = umc.trim() !== '' || titulos.length > 0

  // Con datos cargados, cambiar de rol o cerrar sesión pide confirmación (Layout).
  useEffect(() => {
    marcarCambiosSinGuardar(hayCambios ? AVISO_SIN_GUARDAR.replace('Si salís', 'Si cambiás de rol o cerrás sesión') : null)
    return () => marcarCambiosSinGuardar(null)
  }, [hayCambios, marcarCambiosSinGuardar])

  /** Escape, ✕ y «Cancelar»: con datos cargados, primero la confirmación. */
  const pedirCerrar = () => (hayCambios && !registrar.isPending ? setDescartar(true) : onCerrar())

  // El tipo ya cargado hoy no se puede elegir: si es el que estaba, pasa solo al libre.
  useEffect(() => {
    if (delDia[tipo] && !delDia[otro]) setTipo(otro)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delDia.CREACION?.id, delDia.DESTRUCCION?.id])

  // Otro ETF: los títulos elegidos eran de la canasta anterior.
  useEffect(() => {
    setTitulos([])
    setNominales({})
    setIntentado(false)
    setError(null)
  }, [etfId])

  const cambiarTipo = (opcion: string) => {
    setTipo(TIPOS[opcion])
    setError(null)
  }

  const alternarTitulo = (ticker: string) => {
    if (titulos.includes(ticker)) {
      setTitulos((ts) => ts.filter((t) => t !== ticker))
      setNominales(({ [ticker]: _quitado, ...resto }) => resto)
    } else {
      setTitulos((ts) => [...ts, ticker])
    }
  }

  const confirmar = async () => {
    const problema = validateUmc(umc)
    setErrorUmc(problema)
    setIntentado(true)
    setError(null)
    if (problema || Object.keys(erroresCil).length) return
    try {
      const orden = await registrar.mutateAsync({ tipo, etfId, umc: n, pcfId: pcf?.id ?? null, cashInLieu: declarado })
      toast.mostrar({
        estado: 'positive',
        titulo: `Orden de ${TIPOS_ORDEN[tipo].label.toLowerCase()} #${orden.id} registrada.`,
        texto: `Podés modificarla o darla de baja hasta las ${REGLAS.VENTANA_CIERRE}.`,
      })
      onCerrar()
    } catch (e) {
      setError(e)
    }
  }

  if (descartar) {
    return (
      <ConfirmDialog
        titulo="Tenés cambios sin guardar"
        tipo="warning"
        confirmar="Salir"
        cancelar="Seguir editando"
        onConfirmar={() => {
          marcarCambiosSinGuardar(null)
          onCerrar()
        }}
        onCerrar={() => setDescartar(false)}
      >
        <p>{AVISO_SIN_GUARDAR}</p>
      </ConfirmDialog>
    )
  }

  return (
    <Modal
      size="L"
      className="etf-modal-orden"
      title="Nueva orden"
      subtitle={d ? `${etf.id} · ${etf.nombre} · Rueda T0 ${fmtFecha(d.fecha)}` : etf.id}
      primaryAction="Registrar orden"
      secondaryAction="Cancelar"
      onPrimary={confirmar}
      onSecondary={pedirCerrar}
      primaryLoading={registrar.isPending}
      primaryDisabled={!vigente || Boolean(existente) || !ventana.abierta}
      onClose={pedirCerrar}
    >
      <div className="etf-nueva-orden">
        {!ventana.abierta ? (
          <Alert
            feedback="error"
            size="large"
            title={`La ventana de órdenes cerró a las ${REGLAS.VENTANA_CIERRE}.`}
            description={`Las órdenes de hoy ya son vinculantes: no se pueden registrar nuevas. La próxima ventana abre a las ${REGLAS.VENTANA_APERTURA} del próximo día hábil.`}
            closeIcon={false}
          />
        ) : (
          ventana.porCerrar && (
            <Alert
              feedback="warning"
              size="large"
              title={`La ventana cierra a las ${REGLAS.VENTANA_CIERRE}: faltan ${faltan(ventana.restanteMs ?? 0)}.`}
              description="Registrá la orden antes del cierre: después queda fuera de horario."
              closeIcon={false}
            />
          )
        )}
        {ambasCargadas ? (
          <Alert
            feedback="warning"
            size="large"
            title={`Ya cargaste tu orden de creación y tu orden de destrucción de hoy para ${etf.id}.`}
            description={`Se permite una sola orden de cada tipo por ETF y por día: ya tenés la de creación (#${delDia.CREACION.id}) y la de destrucción (#${delDia.DESTRUCCION.id}). Modificalas o dalas de baja desde «Órdenes» hasta las ${REGLAS.VENTANA_CIERRE}.`}
            closeIcon={false}
          />
        ) : (
          existente && (
            <Alert
              feedback="warning"
              size="large"
              title={`Ya tenés una orden de ${TIPOS_ORDEN[tipo].label.toLowerCase()} de ${etf.id} para hoy (#${existente.id}, ${existente.umc} UMC).`}
              description="Una sola orden por ETF, tipo y día: modificala en lugar de cargar otra."
              closeIcon={false}
              actionLabel={onModificarOrden ? 'Modificar orden' : 'Ver orden'}
              onAction={() => (onModificarOrden ? onModificarOrden(existente.id) : navigate(`/ordenes/${existente.id}`))}
            />
          )
        )}
        {error && <Alert feedback="error" size="large" title="No pudimos registrar la orden" description={textoDeError(error)} closeIcon={false} />}
        {!pcfDelDia.isLoading && !vigente && (
          <Alert
            feedback="error"
            size="large"
            title={pcfDelDia.error ? `No pudimos cargar el PCF de ${etfId}.` : `${etfId} no tiene PCF válido hoy: no se pueden cargar órdenes.`}
            description={elegirEtf ? 'Elegí otro ETF o esperá a que el Emisor publique el PCF de T0.' : 'Esperá a que el Emisor publique el PCF de T0.'}
            closeIcon={false}
          />
        )}

        {vigente && (
          <div className="etf-nueva-orden__tipo">
            <span className="etf-nueva-orden__etiqueta" aria-hidden="true">
              Tipo de orden
            </span>
            <TextSwitch
              label="Tipo de orden"
              options={['Creación', 'Destrucción']}
              value={TIPOS_ORDEN[tipo].label}
              disabled={ambasCargadas}
              disabledOptions={(['CREACION', 'DESTRUCCION'] as TipoOrden[]).filter((t) => delDia[t]).map((t) => TIPOS_ORDEN[t].label)}
              onChange={cambiarTipo}
            />
            {/* RN-01 siempre a la vista: el AP sabe la regla antes de intentar una segunda orden. */}
            <p className="etf-nota">{reglaUnicidad(etf.id, delDia)}</p>
          </div>
        )}

        <div className="etf-nueva-orden__grilla">
          {elegirEtf ? (
            <Input
              label="ETF"
              value={opcionEtf(etf)}
              options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
              onSelect={(op: string) => onCambiarEtf?.(etfs.find((e) => opcionEtf(e) === op)?.id ?? etfId)}
              showClear={false}
              inputProps={{ readOnly: true, 'aria-label': 'ETF de la orden' }}
            />
          ) : (
            <Input type="readOnly" label="ETF" value={opcionEtf(etf)} showCopy={false} inputProps={{ readOnly: true }} />
          )}
          <Input
            type="readOnly"
            label="PCF de referencia"
            value={pcfDelDia.isLoading ? 'Cargando…' : pcf ? `PCF-${pcf.fecha}-${pcf.etfId} · Vigente` : 'Sin PCF válido hoy'}
            showCopy={false}
            inputProps={{ readOnly: true }}
          />

          {vigente && (
            <>
              <Input
                label="Cantidad de UMC *"
                value={umc}
                onChange={(v: string) => {
                  setUmc(v)
                  if (errorUmc) setErrorUmc(validateUmc(v))
                }}
                placeholder="0"
                state={errorUmc ? 'error' : existente ? 'disabled' : 'default'}
                feedback={errorUmc ?? `1 UMC = ${fmtEntero(valuacion.unidadesPorUmc)} unidades ETF`}
                showClear={false}
                inputProps={{ name: 'umc', inputMode: 'numeric', autoFocus: true, onBlur: () => umc && setErrorUmc(validateUmc(umc)) }}
              />
              <Input
                type="readOnly"
                label={creacion ? 'Unidades ETF a crear' : 'Unidades ETF a destruir'}
                value={sinDato ? SIN_DATO : fmtEntero(n * valuacion.unidadesPorUmc)}
                showCopy={false}
                inputProps={{ readOnly: true }}
              />
            </>
          )}
        </div>

        {vigente && creacion && (
          <TitulosEnEfectivo
            filas={valuacion.filas}
            umc={n}
            titulos={titulos}
            nominales={nominales}
            errores={erroresCil}
            intentado={intentado}
            deshabilitado={Boolean(existente)}
            onAlternar={alternarTitulo}
            onCambiar={(t, v) => setNominales((ns) => ({ ...ns, [t]: v }))}
          />
        )}

        {vigente && (
          <div className="etf-nueva-orden__grilla">
            <Input
              type="readOnly"
              label={sentido.aCargoDelAp || cash.total === 0 ? 'Cash estimado a integrar' : 'Cash estimado a recibir'}
              value={sinDato ? SIN_DATO : pesos(Math.abs(cash.total))}
              feedback={creacion ? 'Cash component + cash in lieu' : 'Cash component'}
              showCopy={false}
              inputProps={{ readOnly: true }}
            />
          </div>
        )}

        {vigente && (
          <p className="etf-nota">
            Podés modificarla o darla de baja hasta las {REGLAS.VENTANA_CIERRE} de T0.
          </p>
        )}
      </div>
    </Modal>
  )
}

/** RN-01 en una línea, con lo que ya se cargó hoy para ese ETF. */
function reglaUnicidad(etfId: string, delDia: Record<TipoOrden, Orden | null>) {
  const base = `Una sola orden de cada tipo por ETF y por día: una de creación y una de destrucción.`
  const c = delDia.CREACION
  const dd = delDia.DESTRUCCION
  if (c && dd) return `${base} Hoy ya cargaste la de creación (#${c.id}) y la de destrucción (#${dd.id}) de ${etfId}.`
  if (c) return `${base} Hoy ya cargaste la de creación de ${etfId} (#${c.id}).`
  if (dd) return `${base} Hoy ya cargaste la de destrucción de ${etfId} (#${dd.id}).`
  return base
}

