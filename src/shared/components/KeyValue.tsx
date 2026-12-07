/**
 * KeyValue — resúmenes en `<dl>` (NAV, cash component, datos de la orden).
 *
 * NO es un componente del kit. Requerimiento: doc 02 §6, «KeyValue —
 * resúmenes (NAV, cash component) · `<dl>`».
 * Pariente más cercano: `DataBox` (dato + label de 40px con label
 * flotante). No se usó porque es una caja por dato y su label flotante no
 * envuelve: una valuación de 6 datos serían 6 cajas apiladas, sin la
 * semántica de lista de definiciones. Superficie: la del contenedor.
 * Sólo tokens. Cifras tabulares (doc 02 §6, MoneyText).
 */
import type { ReactNode } from 'react'

export interface ItemKeyValue {
  label: string
  valor: ReactNode
  nota?: ReactNode
  numerico?: boolean
}

export default function KeyValue({ items, columnas = 1, className = '' }: { items: (ItemKeyValue | false | null | undefined)[]; columnas?: number; className?: string }) {
  return (
    <dl className={['etf-kv', columnas > 1 && `etf-kv--${columnas}`, className].filter(Boolean).join(' ')}>
      {items.filter((it): it is ItemKeyValue => Boolean(it)).map((it) => (
        <div className="etf-kv__fila" key={it.label}>
          <dt className="etf-kv__clave">{it.label}</dt>
          <dd className={['etf-kv__valor', it.numerico && 'etf-kv__valor--numerico'].filter(Boolean).join(' ')}>
            {it.valor}
            {it.nota && <span className="etf-kv__nota">{it.nota}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
