/**
 * Stepper — secuencia real numerada (doc 02 §6: «lista ordenada semántica»).
 * Lo usan «Qué sigue» (F04/F05), la carga de PCF (F02) y las
 * instrucciones en vista de pasos (F06).
 *
 * NO es un componente del kit. Requerimiento: «Qué sigue, en pasos (es
 * una secuencia real, por eso numerada)» (F04 §9).
 * Pariente más cercano: `Accordion` / `Collapsible` (listas con
 * encabezado). No se usó porque no hay nada que expandir: es una lista
 * ordenada con estado por paso. Superficie: la del contenedor.
 * Candidata a entrar al kit: que lo decida diseño.
 */
import type { ReactNode } from 'react'
import Icon from './Icon'

export interface Paso {
  id?: string
  titulo: ReactNode
  texto?: ReactNode
  extra?: ReactNode
  estado?: 'hecho' | 'actual' | 'pendiente' | 'error' | string
}

export default function Stepper({ pasos, actual, label }: { pasos: Paso[]; actual?: number | null; label: string }) {
  return (
    <ol className="etf-stepper" aria-label={label}>
      {pasos.map((p, i) => {
        const estado = p.estado ?? (actual == null ? 'pendiente' : i < actual ? 'hecho' : i === actual ? 'actual' : 'pendiente')
        return (
          <li key={p.id ?? i} className={`etf-stepper__paso etf-stepper__paso--${estado}`} aria-current={estado === 'actual' ? 'step' : undefined}>
            <span className="etf-stepper__marca" aria-hidden="true">
              {estado === 'hecho' ? <Icon name="check" size={16} /> : i + 1}
            </span>
            <div className="etf-stepper__texto">
              <span className="etf-stepper__titulo">{p.titulo}</span>
              {p.texto && <span className="etf-stepper__detalle">{p.texto}</span>}
              {p.extra}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
