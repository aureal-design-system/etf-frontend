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
 *   Cash in lieu (sólo creación) → Checkbox por especie sustituible, con su margen
 *   Nota del cash estimado y del horario vinculante → texto
 *   Errores del servidor / orden del día existente → Alert dentro del modal
 *
 * TRAZABILIDAD
 *   HU-2.2 «cantidad entera de UMC, > 0» → validateUmc al confirmar
 *   HU-5.1 «integración en cash a precio de cierre T0 + margen» → estimarCashConCashInLieu
 *   S3 «una orden por AP + ETF + tipo + día» → useOrdenDelDia: Alert + «Registrar» deshabilitado
 *   F04 «el PCF cambió mientras cargabas» → 409 ETF_PCF_CHANGED: Alert, se recalcula con el nuevo
 *   S2 «modificar o dar de baja hasta las 18:00 de T0» → nota del pie
 *
 * SUPUESTOS
 *   - El cash estimado de una destrucción es el cash component (a favor o
 *     a cargo del AP según el signo); no hay cash in lieu en destrucción.
 *   - Al registrar, el modal se cierra y un Toast confirma con el número
 *     de orden: el AP sigue en el PCF.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { REGLAS } from '../../../domain/jornada/reglas'
import { estimarCashConCashInLieu, sentidoCash, validateUmc } from '../../../domain/orders/orderRules'
import { TIPOS_ORDEN } from '../../../domain/orders/estados'
import type { TipoOrden } from '../../../domain/orders/types'
import type { Pcf, Valuacion } from '../../../domain/pcf/types'
import { useToast } from '../../../shared/components/Toaster'
import { fmtEntero, fmtFecha, fmtNumero } from '../../../shared/format/format'
import { textoDeError } from '../../../core/http/errors'
import { Alert, Checkbox, Divider, Input, Modal, TextSwitch } from '../../../shared/ui'
import { useOrdenDelDia, useRegistrarOrden } from '../hooks/useOrdenes'

const pesos = (n: number) => `${n < 0 ? '-' : ''}$ ${fmtNumero(Math.abs(n))}`
const margen = (n: number | null) => `${String(n ?? 0).replace('.', ',')} %`
const TIPOS: Record<string, TipoOrden> = { Creación: 'CREACION', Destrucción: 'DESTRUCCION' }

interface Props {
  etf: { id: string; nombre: string }
  /** Fecha de la rueda T0 (fecha operativa). */
  fecha: string
  pcf: Pcf
  valuacion: Valuacion
  onCerrar: () => void
}

export default function NuevaOrdenModal({ etf, fecha, pcf, valuacion, onCerrar }: Props) {
  const navigate = useNavigate()
  const toast = useToast()
  const registrar = useRegistrarOrden()
  const [tipo, setTipo] = useState<TipoOrden>('CREACION')
  const [umc, setUmc] = useState('')
  const [errorUmc, setErrorUmc] = useState<string | null>(null)
  const [cashInLieu, setCashInLieu] = useState<string[]>([])
  const [error, setError] = useState<any>(null)
  const delDia = useOrdenDelDia(etf.id, tipo)

  const creacion = tipo === 'CREACION'
  const n = /^\d+$/.test(umc.trim()) ? Number(umc) : 0
  const sustituibles = valuacion.filas.filter((e) => e.integrableCash)
  const elegidas = creacion ? cashInLieu : []
  const cash = estimarCashConCashInLieu(valuacion, n, elegidas)
  const sentido = sentidoCash(tipo, cash.total)
  const existente = delDia.data && !delDia.data.canceladaAt ? delDia.data : null

  const cambiarTipo = (opcion: string) => {
    setTipo(TIPOS[opcion])
    setError(null)
  }

  const alternarEspecie = (ticker: string) => setCashInLieu((t) => (t.includes(ticker) ? t.filter((x) => x !== ticker) : [...t, ticker]))

  const confirmar = async () => {
    const problema = validateUmc(umc)
    setErrorUmc(problema)
    setError(null)
    if (problema) return
    try {
      const orden = await registrar.mutateAsync({ tipo, etfId: etf.id, umc: n, pcfId: pcf.id, cashInLieu: elegidas })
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
    ? `El cash estimado incluye el cash component (${pesos(cash.cashComponent)})${elegidas.length ? ` y el cash in lieu de ${elegidas.join(', ')}` : ''}. `
    : `En destrucción no aplica cash in lieu: la canasta se entrega completa en especie. El cash component queda ${sentido.texto}. `

  return (
    <Modal
      size="L"
      className="modal--compact"
      title="Nueva orden"
      subtitle={`${etf.id} · ${etf.nombre} · Rueda T0 ${fmtFecha(fecha)}`}
      primaryAction="Registrar orden"
      secondaryAction="Cancelar"
      onPrimary={confirmar}
      onSecondary={onCerrar}
      primaryLoading={registrar.isPending}
      primaryDisabled={Boolean(existente)}
      onClose={onCerrar}
    >
      <div className="etf-nueva-orden">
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

        <div className="etf-nueva-orden__tipo">
          <span className="etf-nueva-orden__etiqueta" aria-hidden="true">
            Tipo de orden
          </span>
          <TextSwitch label="Tipo de orden" options={['Creación', 'Destrucción']} value={TIPOS_ORDEN[tipo].label} onChange={cambiarTipo} />
        </div>

        <div className="etf-nueva-orden__fila etf-nueva-orden__fila--2">
          <Input label="ETF" value={`${etf.id} · ${etf.nombre}`} state="disabled" showClear={false} />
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
              Seleccioná los títulos que vas a integrar en $ en lugar de entregarlos en especie. Solo se listan los sustituibles según el PCF de T0; se
              valúan a precio de cierre más el margen.
            </p>
            <div className="etf-nueva-orden__especies">
              {sustituibles.map((e) => (
                <Checkbox
                  key={e.ticker}
                  label={`${e.ticker} · margen ${margen(e.margen)}`}
                  checked={cashInLieu.includes(e.ticker)}
                  onChange={() => alternarEspecie(e.ticker)}
                />
              ))}
            </div>
          </fieldset>
        )}

        <p className="etf-nota">
          {nota}Podés modificar o dar de baja la orden hasta las {REGLAS.VENTANA_CIERRE} de T0; después queda vinculante.
        </p>
      </div>
    </Modal>
  )
}
