/**
 * KPI del Monitor de T1 — Figma «KPI Module» (2599:4807), size s, sin
 * tendencia, sin ícono ni menú: label · valor · Divider secondary · pie.
 *
 *   padding 20 · gap 12 · radio 12 · fondo como el Panel (blue-800 oscuro)
 *   Label  lato/14px/regular, primary
 *   Valor  montserrat/32px/semibold
 *   Pie    Divider secondary + lato/14px/regular, secondary (gap 8)
 *
 * Es de solo lectura: según la descripción del componente, el menú es lo
 * único interactivo (y estos no lo muestran).
 */
import { Divider, Skeleton } from '../../../shared/ui'
import { fmtEntero } from '../../../shared/format/format'

export default function KpiT1({ label, valor, pie, cargando = false }: { label: string; valor: number; pie: string; cargando?: boolean }) {
  return (
    <section className="etf-kpi" aria-label={label}>
      <p className="etf-kpi__label">{label}</p>
      {cargando ? <Skeleton variant="block" width="4rem" height="3rem" /> : <p className="etf-kpi__valor">{fmtEntero(valor)}</p>}
      <div className="etf-kpi__pie">
        <Divider type="secondary" />
        <p className="etf-kpi__nota">{cargando ? ' ' : pie}</p>
      </div>
    </section>
  )
}
