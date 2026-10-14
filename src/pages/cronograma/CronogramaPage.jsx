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
 *   «Glosario de cuentas (§1.6)» → KeyValue con id="cuentas" (link del Footer)
 *   «Saber dónde está la jornada» → Tag «Ahora · HH:mm»
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Horarios definitivos, idealmente servidos por configuración (TODO-BACKEND / TODO-NEGOCIO).
 */
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Panel, Switch, Tag } from '../../components/ui'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import KeyValue from '../../components/KeyValue'
import useCarga from '../../components/useCarga'
import { Cargando, ErrorSeccion } from '../../components/EstadoSeccion'
import { useAuth } from '../../auth/AuthContext'
import { etfApi } from '../../services/etfApi'
import { useAhora } from '../../services/clock'
import { ROLES } from '../../domain/statusCatalog'
import { fmtHora, isoFecha, minutosDe } from '../../domain/format'
import { esHabil } from '../../domain/calendario'

export default function CronogramaPage() {
  const { rol } = useAuth()
  const { hash } = useLocation()
  const ahora = useAhora(30000)
  const [soloMiRol, setSoloMiRol] = useState(false)
  const carga = useCarga(() => etfApi.getCronograma(), [])

  useEffect(() => {
    if (hash && carga.datos) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash, carga.datos])

  const minutos = ahora.getHours() * 60 + ahora.getMinutes()
  const habil = esHabil(isoFecha(ahora))
  const esAhora = (v) => habil && minutos >= minutosDe(v.desde) && minutos < minutosDe(v.hasta)

  const bloque = (momento) => {
    const filas = (carga.datos?.ventanas ?? []).filter((v) => v.momento === momento).filter((v) => !soloMiRol || v.roles.includes(rol))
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
                  {v.roles.includes(rol) && (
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
        migas={[{ label: 'Panel', ruta: '/panel' }, { label: 'Cronograma' }]}
        titulo="Cronograma T0 → T1"
        subtitulo="Qué pasa en cada ventana, quién actúa y qué hace. T0 es el día de la orden; T1, el día hábil siguiente, en el que se liquida."
        acciones={<Switch label={`Solo mi rol (${ROLES[rol].label})`} checked={soloMiRol} onChange={() => setSoloMiRol((x) => !x)} />}
      />

      {carga.cargando ? (
        <Panel size="L" showHeader={false}>
          <Cargando lineas={8} />
        </Panel>
      ) : carga.error ? (
        <Panel size="L" showHeader={false}>
          <ErrorSeccion error={carga.error} onReintentar={carga.recargar} />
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
            <KeyValue columnas={2} items={carga.datos.cuentas.map((c) => ({ label: `${c.cuenta} · ${c.titular}`, valor: c.descripcion }))} />
          </Panel>
        </>
      )}
    </>
  )
}
