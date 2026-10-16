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
 *   Títulos a integrar en efectivo → Input chip + desplegable con checkbox:
 *     sólo los sustituibles del PCF; opcional | Cash estimado a integrar
 *     (readOnly, «Cash component + cash in lieu»)
 *   «Podés modificarla o darla de baja hasta las 18:00 de T0.» → nota del pie
 *   Errores del servidor / orden del día existente / ventana por cerrar o
 *     cerrada / sin PCF vigente → Alert arriba del formulario
 *
 * TRAZABILIDAD
 *   HU-2.2 «cantidad entera de UMC, > 0» → validateUmc al confirmar
 *   Negocio (16/10/2026) cash in lieu: el sistema calcula el monto
 *     (nominales × cierre T0 con el margen del PCF) → estimarCashConCashInLieu
 *   S3 «una orden por AP + ETF + tipo + día» → useOrdenDelDia: Alert + «Registrar» deshabilitado
 *   F04 «el PCF cambió mientras cargabas» → 409 ETF_PCF_CHANGED: Alert, se recalcula con el nuevo
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → nota del pie
 *
 * SUPUESTOS
 *   - El diseño elige TÍTULOS, no nominales: cada título elegido se integra
 *     completo en efectivo (los nominales de la orden, cashInLieuPorTitulos).
 *     El contrato sigue mandando nominales por especie: una integración
 *     parcial sólo cambiaría este modal.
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
import { cashInLieuPorTitulos, estimarCashConCashInLieu, sentidoCash, validarCashInLieu, validateUmc } from '../../../domain/orders/orderRules'
import type { TipoOrden } from '../../../domain/orders/types'
import type { Valuacion } from '../../../domain/pcf/types'
import { useToast } from '../../../shared/components/Toaster'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { Alert, Chip, Input, Modal, TextSwitch } from '../../../shared/ui'
import { faltan } from '../../pcf/avisosPcf'
import { usePcfDelDia } from '../../pcf/hooks/usePcf'
import { useOrdenDelDia, useRegistrarOrden } from '../hooks/useOrdenes'

const pesos = (n: number) => `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`
const TIPOS: Record<string, TipoOrden> = { Creación: 'CREACION', Destrucción: 'DESTRUCCION' }

interface Props {
  /** ETF de la orden. El modal pide su PCF del día (misma caché que la pantalla de PCF). */
  etfId: string
  /** Si se pasa con más de un ETF, el campo ETF es un selector (desde «Órdenes»); si no, queda fijo. */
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
  // Tickers que el AP integra en efectivo (cash in lieu), en el orden en que los eligió.
  const [titulos, setTitulos] = useState<string[]>([])
  const [error, setError] = useState<any>(null)
  const delDia = useOrdenDelDia(etfId, tipo)
  // La ventana puede cerrar con el modal abierto: se revisa cada 15 s.
  const ventana = ventanaDe(useAhora(15000))

  const creacion = tipo === 'CREACION'
  const n = /^\d+$/.test(umc.trim()) ? Number(umc) : 0
  const sustituibles = valuacion.filas.filter((e) => e.integrableCash)
  const declarado = creacion ? cashInLieuPorTitulos(valuacion.filas, n, titulos) : {}
  const erroresCil = validarCashInLieu(valuacion.filas, n, declarado)
  const cash = estimarCashConCashInLieu(valuacion, n, declarado)
  const sentido = sentidoCash(tipo, cash.total)
  const existente = delDia.data && !delDia.data.canceladaAt ? delDia.data : null
  const elegirEtf = etfs && etfs.length > 1

  // Otro ETF: los títulos elegidos eran de la canasta anterior.
  useEffect(() => {
    setTitulos([])
    setError(null)
  }, [etfId])

  const cambiarTipo = (opcion: string) => {
    setTipo(TIPOS[opcion])
    setError(null)
  }

  const alternarTitulo = (etiqueta: string) => {
    const ticker = sustituibles.find((e) => opcionTitulo(e) === etiqueta)?.ticker
    if (ticker) setTitulos((ts) => (ts.includes(ticker) ? ts.filter((t) => t !== ticker) : [...ts, ticker]))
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

  return (
    <Modal
      size="L"
      className="modal--compact"
      title="Nueva orden"
      subtitle={d ? `${etf.id} · ${etf.nombre} · T0 ${fmtFecha(d.fecha)}` : etf.id}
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
            description={elegirEtf ? 'Elegí otro ETF o esperá a que el Emisor publique el PCF de T0.' : 'Esperá a que el Emisor publique el PCF de T0.'}
            closeIcon={false}
          />
        )}

        {vigente && (
          <div className="etf-nueva-orden__tipo">
            <span className="etf-nueva-orden__etiqueta" aria-hidden="true">
              Tipo de orden
            </span>
            <TextSwitch label="Tipo de orden" options={['Creación', 'Destrucción']} value={TIPOS_ORDEN[tipo].label} onChange={cambiarTipo} />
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
                state={errorUmc ? 'error' : 'default'}
                feedback={errorUmc ?? `1 UMC = ${fmtEntero(valuacion.unidadesPorUmc)} unidades ETF`}
                showClear={false}
                inputProps={{ name: 'umc', inputMode: 'numeric', autoFocus: true, onBlur: () => umc && setErrorUmc(validateUmc(umc)) }}
              />
              <Input
                type="readOnly"
                label={creacion ? 'Unidades ETF a crear' : 'Unidades ETF a destruir'}
                value={fmtEntero(n * valuacion.unidadesPorUmc)}
                showCopy={false}
                inputProps={{ readOnly: true }}
              />
              <Input
                type="chip"
                label="Títulos a integrar en efectivo"
                placeholder={creacion ? 'Elegí los títulos' : 'No aplica'}
                value=""
                chip={creacion && titulos.length ? titulos.map((t) => <Chip key={t} as="span" label={t} />) : null}
                dropdownType="checkbox"
                options={sustituibles.map((e) => ({ label: opcionTitulo(e), checked: titulos.includes(e.ticker) }))}
                onSelect={alternarTitulo}
                state={creacion && sustituibles.length ? 'default' : 'disabled'}
                feedback={
                  !creacion
                    ? 'En destrucción la canasta se entrega completa en especie.'
                    : sustituibles.length
                      ? 'Opcional. Solo títulos sustituibles del PCF.'
                      : 'El PCF de T0 no tiene títulos sustituibles.'
                }
                showClear={false}
                inputProps={{ readOnly: true, 'aria-label': 'Títulos a integrar en efectivo' }}
              />
              <Input
                type="readOnly"
                label={sentido.aCargoDelAp || cash.total === 0 ? 'Cash estimado a integrar' : 'Cash estimado a recibir'}
                value={pesos(Math.abs(cash.total))}
                feedback={creacion ? 'Cash component + cash in lieu' : 'Cash component'}
                showCopy={false}
                inputProps={{ readOnly: true }}
              />
            </>
          )}
        </div>

        {vigente && (
          <p className="etf-nota">
            Podés modificarla o darla de baja hasta las {REGLAS.VENTANA_CIERRE} de T0.
          </p>
        )}
      </div>
    </Modal>
  )
}

/** Opción del desplegable de títulos: ticker y especie («GGAL · Grupo Financiero Galicia»). */
function opcionTitulo(e: Valuacion['filas'][number]) {
  return `${e.ticker} · ${e.descripcion}`
}
