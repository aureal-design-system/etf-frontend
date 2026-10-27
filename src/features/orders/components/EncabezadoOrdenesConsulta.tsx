/**
 * Encabezado de las pantallas de órdenes de consulta (Emisor y Caja:
 * «Órdenes» e «Historial de órdenes»): migas, un <h1> oculto (las capturas
 * no tienen título de página: el título es el de la tabla) y el selector
 * «ETF activo» sólo si el Emisor tiene más de un ETF. Caja ve todos los
 * ETF: no lleva selector (la pantalla le pasa `etfs` vacío).
 *
 * `useEtfDelEmisor`: el ETF activo dentro de los ETF del Emisor (el que
 * eligió en PCF; si no, el primero). Las tablas muestran las órdenes de
 * ese ETF («… de ARGBL»). Mientras cargan los ETF del rol no hay ETF: el
 * activo guardado puede ser de OTRO rol (balanz.operador pasa de AP de
 * ARGTR a Emisor de BLZCD) y pedir sus AP daba 403.
 */
import { useEffect } from 'react'
import useIrA from '../../../shared/hooks/useIrA'
import { Breadcrumb, Input } from '../../../shared/ui'
import { useEtfActivo } from '../../etf/hooks/useEtfActivo'
import { useInstrumentos } from '../../etf/hooks/useInstrumentos'

const opcionEtf = (e: { id: string; nombre: string }) => `${e.id} · ${e.nombre}`

export function useEtfDelEmisor() {
  const etfs = useInstrumentos('ordenes.ver')
  const ids = etfs.data?.map((e) => e.id)
  // `?? []`: sin la lista del rol actual, ningún activo guardado es válido.
  const [activo, elegir] = useEtfActivo(ids ?? [])
  return { etfId: activo ?? ids?.[0] ?? null, etfs: etfs.data ?? [], elegir, reintentarEtfs: () => etfs.refetch() }
}

interface Props {
  titulo: string
  migas: { label: string; ruta?: string }[]
  etfId: string | null
  etfs: { id: string; nombre: string }[]
}

export default function EncabezadoOrdenesConsulta({ titulo, migas, etfId, etfs }: Props) {
  const irA = useIrA()
  const [, elegir] = useEtfActivo()
  const etf = etfs.find((e) => e.id === etfId)

  // WCAG 2.4.2: el título de la pestaña sigue a la pantalla (no hay título visible).
  useEffect(() => {
    document.title = `${titulo} · ETF Mercado Primario`
  }, [titulo])

  return (
    <header className="etf-page-header etf-ordenes-consulta__encabezado layout-span-12">
      <div className="etf-page-header__fila">
        <Breadcrumb items={migas.map((m) => (m.ruta ? { label: m.label, href: m.ruta, onClick: irA(m.ruta) } : { label: m.label }))} />
        {etfs.length > 1 && etf && (
          <Input
            className="etf-ordenes-consulta__etf"
            label="ETF activo"
            value={opcionEtf(etf)}
            options={etfs.map((e) => ({ label: opcionEtf(e), selected: e.id === etfId }))}
            onSelect={(opcion: string) => elegir(etfs.find((e) => opcionEtf(e) === opcion)?.id ?? etfId)}
            showClear={false}
            inputProps={{ readOnly: true, 'aria-label': 'ETF activo' }}
          />
        )}
      </div>
      <h1 className="visually-hidden">{titulo}</h1>
    </header>
  )
}
