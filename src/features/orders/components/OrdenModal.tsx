/**
 * ETF Mercado Primario — Orden (modal) · arquetipo detalle / formulario
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta»: 07b «Detalle de orden · Editable
 *   (modal)» (2173:63210), 07c «Confirmar baja de orden» (2173:63383) y
 *   07h «Orden dada de baja» (2173:75192, Toast).
 *
 * REQUERIMIENTO
 *   «En la tabla de órdenes, el ícono de la derecha […] se tiene que
 *   reemplazar por la modal de este figma. Cuando se está por dar de baja
 *   que salga otra modal que pregunte y dé segunda confirmación; si
 *   confirma sale un Toast abajo a la derecha de Éxito o Error. Si sólo se
 *   da a guardar cambios, lo mismo.» «Si no se puede editar que se vean
 *   los detalles y nada más; que redireccione a la liquidación T1.»
 *
 * FICHA
 *   Actor: AP (sus órdenes) · Objetivo: revisar, modificar o dar de baja
 *   una orden sin salir de la tabla · Entidad: orden · Un modo por opción
 *   del menú «⋮» de la fila (OrdenesAp):
 *     ver ........ «Ver detalle»: los datos en sólo lectura · «Ver en
 *                  Monitor de T1» si ya es vinculante (no si está dada de baja)
 *     modificar .. «Modificar»: UMC y títulos editables · «Cancelar» ·
 *                  «Modificar» → confirmación → Toast
 *     baja ....... «Dar de baja»: directo la confirmación (sin la modal de
 *                  detalle) → Toast
 *   «Modificar» y «Dar de baja» sólo se habilitan si la orden es editable
 *   (Registrada y antes de las 18:00 de T0, edicionDeOrden). La ventana
 *   puede cerrar con la modal abierta: se revisa cada 15 s y «Modificar»
 *   pasa sola a sólo lectura.
 *
 * CONTENIDO (pieza → componente, en el orden del frame 07b)
 *   «Orden CR-0107» (ver) / «Modificar orden CR-0107» (modificar) +
 *     «Creación · ARGBL · Registrada el … a las …»
 *     → Modal size L: title + subtitle (832 × 656, el del frame)
 *   Estado | Próximo paso → KeyValue 2 columnas + Tag del kit (TagEstado de
 *     la tabla: «Dada de baja» en esta sección)
 *   ETF | PCF de referencia → Input readOnly
 *   Cantidad de UMC * | Unidades ETF a crear → Input | Input readOnly
 *   Ver: Títulos a integrar en efectivo | Cash estimado → Input readOnly
 *   Modificar (Figma 07i, 2220:26909 / 2220:27125): «Títulos a integrar en
 *     efectivo · opcional» → TitulosEnEfectivo (buscador + tabla con
 *     Checkbox y «Cantidad nominal» por fila, RN-06) y debajo «Cash estimado
 *     a integrar» en media columna
 *   Nota del pie → .etf-nota (mensajesOrden.notaDeOrden)
 *   Historial (Figma 2236:10761, prop `historial`): «· Solo consulta» en la
 *     bajada, «Liquidación» en lugar de «Próximo paso», «Unidades ETF»,
 *     «Cash integrado», nota de cómo terminó la orden y «Cerrar» en el pie.
 *   Pie (modificar) → Modal: secundaria «Cancelar» · primaria «Modificar»
 *     (el mismo verbo en el botón, la confirmación y el Toast — README,
 *     principio 7; pedido del usuario: «en vez de guardar cambios es Modificar»)
 *   Confirmaciones → ConfirmDialog (Modal S warning, «Volver» + acción). Mientras
 *     está abierta, la modal de detalle se oculta; «Volver» la vuelve a mostrar
 *     con lo cargado (el estado vive en este componente). Al confirmar se
 *     cierra todo y el resultado (éxito o error) va en el Toast
 *   Resultado → Toast del kit (ToastProvider, abajo a la derecha)
 *   Cantidad inválida (Modificar) → mensaje de validateUmc en el campo, lo
 *     escrito no se toca; «Unidades ETF» y el cash muestran «—» mientras
 *     tanto (no un cálculo con un número que no es la orden)
 *   Cerrar con cambios sin guardar (Modificar: Escape, ✕ o «Cancelar») →
 *     «Tenés cambios sin guardar» (Salir / Seguir editando), como «Nueva orden»
 *
 * TRAZABILIDAD
 *   «ícono de la derecha → modal» → OrdenesAp.rowActions abre esta modal
 *   «dropdown icon con Modificar y Destruir, modales por separado» → menú
 *     «⋮» con Ver detalle · Modificar · Dar de baja, un modo cada uno
 *     (el texto «Dar de baja» en lugar de «Destruir» lo eligió el usuario:
 *     «Destruir» se confundía con las órdenes de destrucción)
 *   «segunda confirmación al dar de baja» → ConfirmDialog confirmacionBaja
 *   «guardar cambios: lo mismo» → ConfirmDialog confirmacionGuardar
 *   «Toast de éxito o error» → toastGuardada / toastDadaDeBaja / toastDeError
 *   «si no se puede editar, sólo detalles» → modo sólo lectura
 *   «que redireccione a la liquidación T1» → «Ver en Monitor de T1» (/liquidacion?orden=)
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → edicionDeOrden + nota
 *   HU-2.2 «UMC entera, > 0» → validateUmc antes de confirmar
 *
 * SUPUESTOS
 *   - «Modificar» se habilita recién cuando cambia la cantidad o los
 *     títulos.                                              [no viene del pedido]
 *   - Confirmada la acción, la modal se cierra salga bien o mal: el Toast
 *     dice qué pasó y, si falló, la orden se reabre desde el ícono de la
 *     fila (con el dato que tenga el servidor).             ← pedido de revisión
 *   - Unidades y cash se recalculan con el PCF del día (sólo se editan
 *     órdenes de hoy); en sólo lectura se muestran los que devuelve el
 *     backend, sin recalcular.
 *   - Figma dibuja «Títulos…» como Combo Box; se usa el mismo campo que
 *     «Nueva orden» para que las dos modales se comporten igual.
 *
 * DATOS
 *   Recibe la orden de la tabla (useOrdenes). Modificar y dar de baja van
 *   por useModificarOrden / useCancelarOrden → OrdersRepository → PATCH
 *   /api/orders/:id y POST /api/orders/:id/cancel (contrato.ts). Al salir
 *   bien, React Query refresca la tabla sola (queryClient).
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAhora } from '../../../core/clock'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import { declaradoDesdeNominales, edicionDeOrden, estimarCashConCashInLieu, sentidoCash, validarNominalesPorTitulo, validateUmc } from '../../../domain/orders/orderRules'
import type { Orden } from '../../../domain/orders/types'
import ConfirmDialog from '../../../shared/components/ConfirmDialog'
import KeyValue from '../../../shared/components/KeyValue'
import { useToast } from '../../../shared/components/Toaster'
import { fmtEntero, fmtFecha, fmtHora } from '../../../shared/format/format'
import { Alert, Input, Modal, Spinner } from '../../../shared/ui'
import { usePcfDelDia } from '../../pcf/hooks/usePcf'
import { useCancelarOrden, useModificarOrden } from '../hooks/useOrdenes'
import {
  liquidacionDeOrden,
  notaHistorial,
  confirmacionBaja,
  confirmacionGuardar,
  notaDeOrden,
  proximoPaso,
  toastDadaDeBaja,
  toastDeError,
  toastGuardada,
} from '../mensajesOrden'
import { pesos, SIN_DATO } from './ordenes.shared'
import TitulosEnEfectivo from './TitulosEnEfectivo'
import { referenciaPcf, TagEstado } from './tablaOrdenesAp'

const LIQUIDADA_O_CERRADA = ['LIQUIDADA', 'CERRADA']
/** Mismo cash in lieu declarado (títulos y nominales), sin importar el orden. */
const mismoDeclarado = (a: Record<string, number>, b: Record<string, number>) =>
  JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())
/** «GGAL: 14.400 · YPFD: 2.000» */
const textoDeclarado = (d: Record<string, number>) =>
  Object.entries(d)
    .map(([t, nom]) => `${t}: ${fmtEntero(nom)}`)
    .join(' · ')

export type ModoOrden = 'ver' | 'modificar' | 'baja'

interface Props {
  orden: Orden
  /** Qué opción del menú la abrió. */
  modo: ModoOrden
  /** ETFs en alcance, para mostrar el nombre del ETF si la orden no lo trae. */
  etfs?: { id: string; nombre: string }[]
  /** Desde «Órdenes › Historial»: rueda anterior, sólo consulta. */
  historial?: boolean
  onCerrar: () => void
}

export default function OrdenModal({ orden, modo, etfs, historial = false, onCerrar }: Props) {
  const navigate = useNavigate()
  const toast = useToast()
  const modificar = useModificarOrden()
  const cancelar = useCancelarOrden()
  // La ventana puede cerrar con la modal abierta: se revisa cada 15 s.
  const ahora = useAhora(15000)
  const editable = edicionDeOrden(orden, orden.derivada.estado, ahora).editable
  // Los campos se editan sólo en «Modificar» y mientras la orden siga siendo editable.
  const enEdicion = modo === 'modificar' && editable
  const pcfDelDia = usePcfDelDia(orden.etfId, { enabled: enEdicion })
  const d = pcfDelDia.data
  const vigente = enEdicion && Boolean(d?.pcf && d?.valuacion && d?.estado === 'VALIDO')

  const declaradoInicial = orden.cashInLieu ?? {}
  const [umc, setUmc] = useState(String(orden.umc))
  const [errorUmc, setErrorUmc] = useState<string | null>(null)
  const [titulos, setTitulos] = useState<string[]>(Object.keys(declaradoInicial))
  // Nominales por ticker, como texto (lo que escribe el AP); arrancan con los declarados.
  const [nominales, setNominales] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(declaradoInicial).map(([t, nom]) => [t, String(nom)])),
  )
  const [intentado, setIntentado] = useState(false)
  // «Dar de baja» abre directo la confirmación.
  const [confirmar, setConfirmar] = useState<'guardar' | 'baja' | 'descartar' | null>(modo === 'baja' ? 'baja' : null)

  const creacion = orden.tipo === 'CREACION'
  const tipoTxt = TIPOS_ORDEN[orden.tipo].label
  const nombreEtf = orden.etf?.nombre ?? d?.etf?.nombre ?? etfs?.find((e) => e.id === orden.etfId)?.nombre
  // Sólo una cantidad válida entra en los cálculos; inválida, «—» en lo calculado.
  const umcValida = validateUmc(umc) === null
  const n = umcValida ? Number(umc.trim()) : 0
  const sinDato = enEdicion && !umcValida

  // Con PCF vigente se recalcula con lo que el AP va cargando; si no, lo que devolvió el backend.
  const valuacion = vigente ? d.valuacion : null
  const declarado = creacion ? declaradoDesdeNominales(titulos, nominales) : {}
  const erroresCil = valuacion && creacion ? validarNominalesPorTitulo(valuacion.filas, n, titulos, nominales) : {}
  const unidades = valuacion ? n * valuacion.unidadesPorUmc : orden.derivada.unidades
  const cash = valuacion
    ? (() => {
        const total = estimarCashConCashInLieu(valuacion, n, declarado).total
        return { monto: Math.abs(total), aCargoDelAp: sentidoCash(orden.tipo, total).aCargoDelAp || total === 0 }
      })()
    : { monto: orden.derivada.cash.monto, aCargoDelAp: orden.derivada.cash.aCargoDelAp || orden.derivada.cash.monto === 0 }
  const cashLabel = cash.aCargoDelAp ? 'Cash estimado a integrar' : 'Cash estimado a recibir'

  const hayCambios = umc.trim() !== String(orden.umc) || (creacion && !mismoDeclarado(declarado, declaradoInicial))
  /** Escape, ✕ y «Cancelar» en Modificar: con cambios, primero la confirmación. */
  const pedirCerrar = () => (enEdicion && hayCambios ? setConfirmar('descartar') : onCerrar())
  const ocupado = modificar.isPending || cancelar.isPending
  const paso = historial ? { label: 'Liquidación', valor: liquidacionDeOrden(orden) + (LIQUIDADA_O_CERRADA.includes(orden.derivada.estado) ? ' · T1' : '') } : proximoPaso(orden, editable)

  const alternarTitulo = (ticker: string) => {
    if (titulos.includes(ticker)) {
      setTitulos((ts) => ts.filter((t) => t !== ticker))
      setNominales(({ [ticker]: _quitado, ...resto }) => resto)
    } else {
      setTitulos((ts) => [...ts, ticker])
    }
  }

  /** «Modificar»: valida antes de pedir la confirmación. */
  const pedirGuardar = () => {
    const problema = validateUmc(umc)
    setErrorUmc(problema)
    setIntentado(true)
    if (problema || Object.keys(erroresCil).length || !hayCambios) return
    setConfirmar('guardar')
  }

  // Confirmada la acción se cierra todo, salga bien o mal: el resultado lo cuenta el Toast.
  const guardar = async () => {
    try {
      await modificar.mutateAsync({ id: orden.id, umc: n, ...(creacion ? { cashInLieu: declarado } : null) })
      toast.mostrar(toastGuardada(orden.tipo, orden.id, n))
    } catch (e) {
      toast.mostrar(toastDeError('guardar', orden.id, e))
    } finally {
      onCerrar()
    }
  }

  const darDeBaja = async () => {
    try {
      await cancelar.mutateAsync(orden.id)
      toast.mostrar(toastDadaDeBaja(orden.tipo, orden.id))
    } catch (e) {
      toast.mostrar(toastDeError('baja', orden.id, e))
    } finally {
      onCerrar()
    }
  }

  const textoConfirmacion =
    confirmar === 'baja'
      ? confirmacionBaja(orden.id)
      : confirmacionGuardar({
          id: orden.id,
          umcAntes: orden.umc,
          umcDespues: n,
          unidadesDespues: unidades,
          cilAntes: creacion ? declaradoInicial : null,
          cilDespues: creacion ? declarado : null,
          cashLabel,
          cashTexto: pesos(cash.monto),
        })

  // Pie según el modo: historial → Cerrar; modificar → cancelar + guardar; ver → Monitor de T1 si ya es vinculante.
  const pie = historial
    ? { primaryAction: 'Cerrar', onPrimary: onCerrar }
    : enEdicion
    ? {
        primaryAction: 'Modificar',
        onPrimary: pedirGuardar,
        primaryDisabled: !vigente || !hayCambios,
        secondaryAction: 'Cancelar',
        onSecondary: pedirCerrar,
      }
    : !editable && orden.derivada.estado !== 'CANCELADA'
      ? { primaryAction: 'Ver en Monitor de T1', onPrimary: () => navigate(`/liquidacion?orden=${encodeURIComponent(orden.id)}`) }
      : {}

  return (
    <>
      {/* Con la confirmación abierta la modal de detalle se oculta; su estado vive en este
          componente, así que al volver (o si la acción falla) reaparece con lo cargado. */}
      {modo !== 'baja' && !confirmar && (
      <Modal
        size="L"
        className="etf-modal-orden"
        title={enEdicion ? `Modificar orden ${orden.id}` : `Orden ${orden.id}`}
        subtitle={`${tipoTxt} · ${orden.etfId} · Registrada el ${fmtFecha(orden.registradaAt)} a las ${fmtHora(orden.registradaAt)}${historial ? ' · Solo consulta' : ''}`}
        onClose={ocupado ? () => {} : pedirCerrar}
        {...pie}
      >
        <div className="etf-orden-modal">
          <KeyValue
            columnas={2}
            className="etf-orden-modal__resumen"
            items={[
              { label: 'Estado', valor: <TagEstado orden={orden} /> },
              { label: paso.label, valor: paso.valor },
            ]}
          />

          {enEdicion && !pcfDelDia.isLoading && !vigente && (
            <Alert
              feedback="error"
              size="large"
              title={pcfDelDia.error ? `No pudimos cargar el PCF de ${orden.etfId}.` : `${orden.etfId} no tiene PCF válido hoy.`}
              description="Sin PCF vigente no se pueden recalcular las unidades ni el cash: por ahora no podés modificarla."
              closeIcon={false}
            />
          )}

          <div className="etf-orden-modal__grilla">
            <Input type="readOnly" label="ETF" value={nombreEtf ? `${orden.etfId} · ${nombreEtf}` : orden.etfId} showCopy={false} inputProps={{ readOnly: true }} />
            <Input
              type="readOnly"
              label="PCF de referencia"
              value={vigente && d.pcf.id === orden.pcfId ? `${referenciaPcf(orden)} · Vigente` : referenciaPcf(orden)}
              showCopy={false}
              inputProps={{ readOnly: true }}
            />

            {enEdicion ? (
              <Input
                label="Cantidad de UMC *"
                value={umc}
                onChange={(v: string) => {
                  setUmc(v)
                  if (errorUmc) setErrorUmc(validateUmc(v))
                }}
                placeholder="0"
                state={errorUmc ? 'error' : vigente ? 'default' : 'disabled'}
                feedback={errorUmc ?? (valuacion ? `1 UMC = ${fmtEntero(valuacion.unidadesPorUmc)} unidades ETF` : undefined)}
                showClear={false}
                inputProps={{ name: 'umc', inputMode: 'numeric', onBlur: () => setErrorUmc(validateUmc(umc)) }}
              />
            ) : (
              <Input type="readOnly" label="Cantidad de UMC" value={fmtEntero(orden.umc)} showCopy={false} inputProps={{ readOnly: true }} />
            )}
            <Input
              type="readOnly"
              label={historial ? 'Unidades ETF' : creacion ? 'Unidades ETF a crear' : 'Unidades ETF a destruir'}
              value={pcfDelDia.isLoading && enEdicion ? '…' : sinDato ? SIN_DATO : fmtEntero(unidades)}
              showCopy={false}
              inputProps={{ readOnly: true }}
            />

            {!enEdicion && (
              <>
                <Input
                  type="readOnly"
                  label="Títulos a integrar en efectivo"
                  value={!creacion ? 'No aplica' : Object.keys(declaradoInicial).length ? textoDeclarado(declaradoInicial) : historial ? 'Sin cash in lieu' : 'Ninguno'}
                  feedback={!creacion ? 'En destrucción la canasta se entrega completa en especie.' : undefined}
                  showCopy={false}
                  inputProps={{ readOnly: true }}
                />
                <Input
                  type="readOnly"
                  label={historial && LIQUIDADA_O_CERRADA.includes(orden.derivada.estado) ? 'Cash integrado' : cashLabel}
                  value={pesos(cash.monto)}
                  feedback={creacion ? 'Cash component + cash in lieu' : 'Cash component'}
                  showCopy={false}
                  inputProps={{ readOnly: true }}
                />
              </>
            )}
          </div>

          {enEdicion && creacion && valuacion && (
            <TitulosEnEfectivo
              filas={valuacion.filas}
              umc={n}
              titulos={titulos}
              nominales={nominales}
              errores={erroresCil}
              intentado={intentado}
              onAlternar={alternarTitulo}
              onCambiar={(t, v) => setNominales((ns) => ({ ...ns, [t]: v }))}
            />
          )}

          {enEdicion && (
            <div className="etf-orden-modal__grilla">
              <Input
                type="readOnly"
                label={cashLabel}
                value={pcfDelDia.isLoading ? '…' : sinDato ? SIN_DATO : pesos(cash.monto)}
                feedback={creacion ? 'Cash component + cash in lieu' : 'Cash component'}
                showCopy={false}
                inputProps={{ readOnly: true }}
              />
            </div>
          )}

          {enEdicion && pcfDelDia.isLoading ? (
            <span className="etf-orden-modal__cargando">
              <Spinner size="XS" label="Cargando el PCF del día" />
            </span>
          ) : (
            <p className="etf-nota">{historial ? notaHistorial(orden) : notaDeOrden(orden, editable)}</p>
          )}
        </div>
      </Modal>
      )}

      {confirmar === 'descartar' && (
        <ConfirmDialog
          titulo="Tenés cambios sin guardar"
          tipo="warning"
          confirmar="Salir"
          cancelar="Seguir editando"
          onConfirmar={onCerrar}
          onCerrar={() => setConfirmar(null)}
        >
          <p>Modificaste la orden {orden.id} y no la guardaste. Si salís, se pierden los cambios.</p>
        </ConfirmDialog>
      )}

      {confirmar && confirmar !== 'descartar' && (
        <ConfirmDialog
          tipo="warning"
          titulo={textoConfirmacion.titulo}
          confirmar={confirmar === 'baja' ? 'Dar de baja' : 'Modificar'}
          cancelar="Volver"
          cargando={ocupado}
          onConfirmar={confirmar === 'baja' ? darDeBaja : guardar}
          // Desde «Modificar», «Volver» regresa al formulario; desde «Dar de baja», cierra.
          onCerrar={modo === 'baja' ? onCerrar : () => setConfirmar(null)}
        >
          <p>{textoConfirmacion.texto}</p>
        </ConfirmDialog>
      )}
    </>
  )
}
