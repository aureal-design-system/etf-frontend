/**
 * ETF Mercado Primario — Nueva orden (modal) · arquetipo formulario
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», modal «Nueva orden» (desde captura)
 *   y F04 / F05 (alta de órdenes de creación y destrucción).
 *
 * REQUERIMIENTO
 *   «Cuando haga click en Nueva orden quiero que se vea este modal, así no
 *   me voy de la pantalla.» El AP carga la orden sobre el ETF activo y el
 *   PCF vigente sin salir del PCF del día.
 *
 * FICHA
 *   Actor: AP · Objetivo: registrar una orden · Entidad: orden ·
 *   Acciones: primaria «Registrar orden» · secundaria «Cancelar».
 *
 * CONTENIDO (en el orden del diseño)
 *   «Nueva orden» + ETF · nombre · Rueda T0 → título y subtítulo del Modal L
 *   Tipo de orden → TextSwitch del kit (Creación | Destrucción)
 *   ETF · PCF de referencia → Input deshabilitados (contexto, no se editan)
 *   Cantidad de UMC* → Input (teclado numérico) · Unidades y Cash estimado → Input deshabilitados
 *   Cash in lieu (sólo creación) → Table estática del kit: por especie
 *     sustituible, los nominales de la orden, un Input con los nominales que
 *     el AP integra en cash y el monto que calcula el sistema
 *   Nota del cash estimado y del horario vinculante → texto
 *   Errores del servidor / orden del día existente → Alert dentro del modal
 *   Ventana por cerrar (warning, cuenta regresiva) / cerrada (error, sin
 *     «Registrar») → Alert dentro del modal: la hora sigue corriendo con él abierto
 *
 * TRAZABILIDAD
 *   HU-2.2 «cantidad entera de UMC, > 0» → validateUmc al confirmar
 *   Negocio (16/10/2026) «el AP declara qué nominales por especie integra en cash;
 *     el sistema calcula el monto» → validarCashInLieu + estimarCashConCashInLieu
 *     (nominales × cierre T0 con el margen del PCF)
 *   S3 «una orden por AP + ETF + tipo + día» → useOrdenDelDia: Alert + «Registrar» deshabilitado
 *   F04 «el PCF cambió mientras cargabas» → 409 ETF_PCF_CHANGED: Alert, se recalcula con el nuevo
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → nota del pie
 *
 * SUPUESTOS
 *   - El cash estimado de una destrucción es el cash component (a favor o
 *     a cargo del AP según el signo); no hay cash in lieu en destrucción.
 *   - Al registrar, el modal se cierra y un Toast confirma con el número
 *     de orden: el AP sigue en la pantalla desde la que lo abrió.
 *
 * DATOS
 *   Recibe sólo el ETF: pide su PCF del día con `usePcfDelDia` (desde el
 *   PCF ya está en caché). Desde «Órdenes» el campo ETF es un selector; sin
 *   PCF vigente para ese ETF, lo dice y no deja registrar.
 */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import { REGLAS } from '../../../domain/jornada/reglas'
import { ventanaDe } from '../../../domain/jornada/ventana'
import { estimarCashConCashInLieu, montoCashInLieu, nominalesDeLaOrden, sentidoCash, validarCashInLieu, validateUmc, type CashInLieuDeclarado } from '../../../domain/orders/orderRules'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import type { TipoOrden } from '../../../domain/orders/types'
import type { Valuacion } from '../../../domain/pcf/types'
import { Cargando } from '../../../shared/components/EstadoSeccion'
import { usePcfDelDia } from '../../pcf/hooks/usePcf'
import { useToast } from '../../../shared/components/Toaster'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { faltan } from '../../pcf/avisosPcf'
import { textoDeError } from '../../../core/http/errors'
import { Alert, Divider, Input, Modal, Table, TextSwitch } from '../../../shared/ui'
import { useOrdenDelDia, useRegistrarOrden } from '../hooks/useOrdenes'

const pesos = (n: number) => `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`
const margen = (n: number | null) => `${String(n ?? 0).replace('.', ',')} %`
const TIPOS: Record<string, TipoOrden> = { Creación: 'CREACION', Destrucción: 'DESTRUCCION' }

type Sustituible = Valuacion['filas'][number]

interface Props {
  /** ETF de la orden. El modal pide su PCF del día (misma caché que la pantalla de PCF). */
  etfId: string
  /** Si se pasa, el campo ETF es un selector (desde «Órdenes»); si no, queda fijo (desde el PCF). */
  etfs?: { id: string; nombre: string }[]
  onCambiarEtf?: (etfId: string) => void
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

export default function NuevaOrdenModal({ etfId, etfs, onCambiarEtf, onCerrar }: Props) {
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
  // Lo que escribe el AP, por ticker (texto: puede estar a medio tipear).
  const [cashInLieu, setCashInLieu] = useState<Record<string, string>>({})
  const [error, setError] = useState<any>(null)
  const delDia = useOrdenDelDia(etfId, tipo)
  // La ventana puede cerrar con el modal abierto: se revisa cada 15 s.
  const ventana = ventanaDe(useAhora(15000))

  const creacion = tipo === 'CREACION'
  const n = /^\d+$/.test(umc.trim()) ? Number(umc) : 0
  const sustituibles = valuacion.filas.filter((e) => e.integrableCash)
  const declarado: CashInLieuDeclarado = creacion
    ? Object.fromEntries(Object.entries(cashInLieu).filter(([, v]) => /^\d+$/.test(v.trim()) && Number(v) > 0).map(([t, v]) => [t, Number(v)]))
    : {}
  const noNumericos = creacion ? Object.entries(cashInLieu).filter(([, v]) => v.trim() && !/^\d+$/.test(v.trim())).map(([t]) => t) : []
  const erroresCil: Record<string, string> = {
    ...validarCashInLieu(valuacion.filas, n, declarado),
    ...Object.fromEntries(noNumericos.map((t) => [t, 'Tiene que ser un número entero de nominales.'])),
  }
  const cash = estimarCashConCashInLieu(valuacion, n, declarado)
  const sentido = sentidoCash(tipo, cash.total)
  const existente = delDia.data && !delDia.data.canceladaAt ? delDia.data : null

  // Otro ETF: lo cargado era de la canasta anterior.
  useEffect(() => {
    setCashInLieu({})
    setError(null)
  }, [etfId])

  const cambiarTipo = (opcion: string) => {
    setTipo(TIPOS[opcion])
    setError(null)
  }


  const confirmar = async () => {
    const problema = validateUmc(umc)
    setErrorUmc(problema)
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

  const nota = creacion
    ? `El cash estimado incluye el cash component (${pesos(cash.cashComponent)})${
        cash.porEspecie.length ? ` y el cash in lieu de ${cash.porEspecie.map((e) => `${e.ticker} (${fmtEntero(e.nominales)} nominales)`).join(', ')}` : ''
      }. `
    : `En destrucción no aplica cash in lieu: la canasta se entrega completa en especie. El cash component queda ${sentido.texto}. `

  return (
    <Modal
      size="L"
      className="modal--compact"
      title="Nueva orden"
      subtitle={d ? `${etf.id} · ${etf.nombre} · Rueda T0 ${fmtFecha(d.fecha)}` : etf.id}
      primaryAction="Registrar orden"
      secondaryAction="Cancelar"
      onPrimary={confirmar}
      onSecondary={onCerrar}
      primaryLoading={registrar.isPending}
      primaryDisabled={!vigente || Boolean(existente) || !ventana.abierta}
      onClose={onCerrar}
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
        {existente && (
          <Alert
            feedback="warning"
            size="large"
            title={`Ya tenés una orden de ${TIPOS_ORDEN[tipo].label.toLowerCase()} de ${etf.id} para hoy (#${existente.id}, ${existente.umc} UMC).`}
            description="Una sola orden por ETF, tipo y día: modificala en lugar de cargar otra."
            closeIcon={false}
            actionLabel="Ver orden"
            onAction={() => navigate(`/ordenes/${existente.id}`)}
          />
        )}
        {error && <Alert feedback="error" size="large" title="No pudimos registrar la orden" description={textoDeError(error)} closeIcon={false} />}
        {!pcfDelDia.isLoading && !vigente && (
          <Alert
            feedback="error"
            size="large"
            title={pcfDelDia.error ? `No pudimos cargar el PCF de ${etfId}.` : `${etfId} no tiene PCF válido hoy: no se pueden cargar órdenes.`}
            description={etfs ? 'Elegí otro ETF o esperá a que el Emisor publique el PCF de T0.' : 'Esperá a que el Emisor publique el PCF de T0.'}
            closeIcon={false}
          />
        )}

        {etfs && (
          <Input
            label="ETF"
            value={opcionEtf(etf)}
            options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
            onSelect={(op: string) => onCambiarEtf?.(etfs.find((e) => opcionEtf(e) === op)?.id ?? etfId)}
            showClear={false}
            inputProps={{ readOnly: true, 'aria-label': 'ETF de la orden' }}
          />
        )}

        {pcfDelDia.isLoading && <Cargando lineas={4} label="Cargando el PCF del ETF" />}

        {vigente && (
          <>
            <div className="etf-nueva-orden__tipo">
              <span className="etf-nueva-orden__etiqueta" aria-hidden="true">
                Tipo de orden
              </span>
              <TextSwitch label="Tipo de orden" options={['Creación', 'Destrucción']} value={TIPOS_ORDEN[tipo].label} onChange={cambiarTipo} />
            </div>

            <div className="etf-nueva-orden__fila etf-nueva-orden__fila--2">
              {!etfs && <Input label="ETF" value={opcionEtf(etf)} state="disabled" showClear={false} />}
              <Input label="PCF de referencia" value={`PCF-${pcf.fecha}-${pcf.etfId} · Vigente`} state="disabled" showClear={false} />
            </div>

            <div className="etf-nueva-orden__fila etf-nueva-orden__fila--3">
              <Input
                label="Cantidad de UMC *"
                value={umc}
                onChange={(v: string) => {
                  setUmc(v)
                  if (errorUmc) setErrorUmc(validateUmc(v))
                }}
                placeholder="0"
                state={errorUmc ? 'error' : 'default'}
                feedback={errorUmc}
                showClear={false}
                inputProps={{ name: 'umc', inputMode: 'numeric', autoFocus: true, onBlur: () => umc && setErrorUmc(validateUmc(umc)) }}
              />
              <Input label={creacion ? 'Unidades ETF a crear' : 'Unidades ETF a destruir'} value={fmtEntero(n * valuacion.unidadesPorUmc)} state="disabled" showClear={false} />
              <Input
                label={sentido.aCargoDelAp || cash.total === 0 ? 'Cash estimado a integrar' : 'Cash estimado a recibir'}
                value={pesos(Math.abs(cash.total))}
                state="disabled"
                showClear={false}
              />
            </div>

            <Divider />

            {creacion && (
              <fieldset className="etf-nueva-orden__cil">
                <legend className="etf-nueva-orden__titulo">Integración en efectivo (cash in lieu) · opcional</legend>
                <p className="etf-nota">
                  Declará cuántos nominales de cada especie vas a integrar en $ en lugar de entregarlos en especie. Solo se listan las sustituibles según el
                  PCF de T0; el sistema calcula el monto a precio de cierre más el margen.
                </p>
                <Table
                  label="Cash in lieu por especie"
                  interactive={false}
                  pagination={false}
                  columns={[
                    { id: 'ticker', header: 'Especie', cell: (e: Sustituible) => `${e.ticker} · margen ${margen(e.margen)}`, nowrap: true },
                    { id: 'nominales', header: 'Nominales de la orden', type: 'number', cell: (e: Sustituible) => (n ? fmtEntero(nominalesDeLaOrden(e, n)) : '—') },
                    {
                      id: 'enCash',
                      header: 'En cash',
                      cell: (e: Sustituible) => (
                        <Input
                          className="etf-nueva-orden__nominales"
                          value={cashInLieu[e.ticker] ?? ''}
                          onChange={(v: string) => setCashInLieu((c) => ({ ...c, [e.ticker]: v }))}
                          placeholder="0"
                          state={!n ? 'disabled' : erroresCil[e.ticker] ? 'error' : 'default'}
                          feedback={erroresCil[e.ticker]}
                          showClear={false}
                          inputProps={{ inputMode: 'numeric', 'aria-label': `Nominales de ${e.ticker} a integrar en cash` }}
                        />
                      ),
                    },
                    {
                      id: 'monto',
                      header: 'Monto en cash',
                      type: 'number',
                      cell: (e: Sustituible) => (declarado[e.ticker] && !erroresCil[e.ticker] ? pesos(montoCashInLieu(e, declarado[e.ticker])) : '—'),
                    },
                  ]}
                  data={sustituibles}
                  getRowId={(e: Sustituible) => e.ticker}
                />
              </fieldset>
            )}

            <p className="etf-nota">
              {nota}Podés modificar o dar de baja la orden hasta las {REGLAS.VENTANA_CIERRE} de T0; después queda vinculante.
            </p>
          </>
        )}
      </div>
    </Modal>
  )
}
