/**
 * ETF Mercado Primario — Cronograma T0 → T1 · arquetipo detalle de referencia
 *
 * FUENTE
 *   F08-cronograma.md. Visión §6.6, Manual §4 y §1.6.
 *
 * REQUERIMIENTO
 *   «Mostrar la línea de tiempo completa de la operatoria, quién actúa en
 *   cada ventana y qué hace, marcando dónde está la jornada ahora… Incluye
 *   el glosario de cuentas intervinientes.»
 *
 * FICHA
 *   Actor: todos (mismo contenido) · Objetivo: entender la operatoria ·
 *   Filtro: «Solo mi rol» · Resaltado «Te toca» en las filas del rol activo.
 *
 * CONTENIDO
 *   T0 y T1 → Panel M cada uno con una lista ordenada (Stepper), marcador
 *   «Ahora» con `aria-current="time"` · Solo mi rol → Switch del kit ·
 *   Cuentas intervinientes → Panel L + KeyValue (`<dl>`).
 *
 * TRAZABILIDAD
 *   «Línea de tiempo T0 → T1 con ventana, rol y acción» → Stepper por bloque
 *   «Glosario de cuentas (§1.6)» → KeyValue con id="cuentas" (ancla «#cuentas»)
 *   «Saber dónde está la jornada» → Tag «Ahora · HH:mm»
 *
 * SUPUESTOS
 *   - AP sin ETF activos (autorización pendiente de Caja): no se marca
 *     «Te toca» en los pasos del AP (todavía no los puede hacer) y un Alert
 *     explica por qué; el cronograma queda como referencia.
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Horarios definitivos, idealmente servidos por configuración (TODO-BACKEND / TODO-NEGOCIO).
 */
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { Alert, Panel, Switch, Tag } from '../../../shared/ui'
import Icon from '../../../shared/components/Icon'
import PageHeader from '../../../shared/components/PageHeader'
import KeyValue from '../../../shared/components/KeyValue'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { useAuth } from '../../auth/AuthProvider'
import { useCronograma } from '../hooks/useCronograma'
import { useAhora } from '../../../core/clock'
import { ROLES } from '../../../domain/access/roles'
import { fmtHora, isoFecha, minutosDe } from '../../../shared/format/format'
import { esHabil } from '../../../domain/jornada/calendario'

export default function CronogramaPage() {
  const { rol, activas, pendientes } = useAuth()
  const { hash } = useLocation()
  const ahora = useAhora(30000)
  const [soloMiRol, setSoloMiRol] = useState(false)
  const carga = useCronograma()

  useEffect(() => {
    if (hash && carga.data) document.querySelector<HTMLElement>(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash, carga.data])

  const minutos = ahora.getHours() * 60 + ahora.getMinutes()
  const habil = esHabil(isoFecha(ahora))
  const esAhora = (v) => habil && minutos >= minutosDe(v.desde) && minutos < minutosDe(v.hasta)
  // Un AP sin ningún ETF activo todavía no puede hacer los pasos del AP.
  const sinEtfActivos = rol === 'AP' && activas().length === 0
  const etfsPendientes = pendientes().map((p) => p.etfId)
  const meToca = (v) => v.roles.includes(rol) && !sinEtfActivos

  const bloque = (momento) => {
    const filas = (carga.data?.ventanas ?? []).filter((v) => v.momento === momento).filter((v) => !soloMiRol || v.roles.includes(rol))
    if (!filas.length) return <p className="etf-nota">Tu rol no actúa en esta etapa.</p>
    return (
      <ol className="etf-timeline">
        {filas.map((v) => {
          const actual = esAhora(v)
          return (
            <li key={v.id} className={['etf-timeline__item', actual && 'etf-timeline__item--ahora'].filter(Boolean).join(' ')} aria-current={actual ? 'time' : undefined}>
              <span className="etf-timeline__hora">{v.ventana}</span>
              <div className="etf-timeline__cuerpo">
                <div className="etf-timeline__cabecera">
                  <span className="etf-timeline__rol">{v.rol}</span>
                  {meToca(v) && (
                    <Tag color="teal" icon={<Icon name="person_pin" />}>
                      Te toca
                    </Tag>
                  )}
                  {actual && (
                    <Tag color="purple" icon={<Icon name="schedule" />}>
                      {`Ahora · ${fmtHora(ahora)}`}
                    </Tag>
                  )}
                </div>
                <p className="etf-timeline__que">{v.que}</p>
                <span className="etf-nota">{v.manual}</span>
              </div>
            </li>
          )
        })}
      </ol>
    )
  }

  return (
    <>
      <PageHeader
        migas={[{ label: 'Inicio', ruta: '/panel' }, { label: 'Cronograma' }]}
        titulo="Cronograma T0 → T1"
        subtitulo="Qué pasa en cada ventana, quién actúa y qué hace. T0 es el día de la orden; T1, el día hábil siguiente, en el que se liquida."
        acciones={
          // El Switch del kit no tiene texto visible: el <label> lo rotula.
          <label className="etf-switch-rotulado">
            {`Solo mi rol (${ROLES[rol].label})`}
            <Switch label={`Solo mi rol (${ROLES[rol].label})`} checked={soloMiRol} onChange={() => setSoloMiRol((x) => !x)} />
          </label>
        }
      />

      {sinEtfActivos && (
        <div className="layout-span-12">
          <Alert
            feedback="informative"
            size="large"
            title="Todavía no operás como AP"
            description={
              etfsPendientes.length
                ? `Tu autorización como AP en ${etfsPendientes.join(', ')} está pendiente de aprobación de Caja. Cuando se apruebe, los pasos del AP se van a marcar con «Te toca»; mientras tanto, usá el cronograma como referencia.`
                : 'No tenés ETF autorizados como AP. Para operar uno, su Emisor tiene que solicitar tu autorización y Caja, aprobarla. Mientras tanto, usá el cronograma como referencia.'
            }
            closeIcon={false}
          />
        </div>
      )}

      {carga.isLoading ? (
        <Panel size="L" showHeader={false}>
          <Cargando lineas={8} />
        </Panel>
      ) : carga.error ? (
        <Panel size="L" showHeader={false}>
          <ErrorSeccion error={carga.error} onReintentar={carga.refetch} />
        </Panel>
      ) : (
        <>
          <Panel size="M" title="T0 — día de la orden" subtitle={habil ? 'Para las órdenes de hoy.' : 'Hoy no es día hábil.'}>
            {bloque('T0')}
          </Panel>
          <Panel size="S" title="T1 — liquidación" subtitle="Para las órdenes del día hábil anterior.">
            {bloque('T1')}
          </Panel>
          <Panel size="L" title="Cuentas intervinientes" subtitle="Manual §1.6." id="cuentas">
            <KeyValue columnas={2} items={carga.data.cuentas.map((c) => ({ label: `${c.cuenta} · ${c.titular}`, valor: c.descripcion }))} />
          </Panel>
        </>
      )}
    </>
  )
}
