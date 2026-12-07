/**
 * ETF Mercado Primario — Órdenes · arquetipo listado con filtros
 *
 * FUENTE
 *   F06-ordenes-listado-y-detalle.md, flujo «listado». HU-2.6, 2.7, 2.8.
 *
 * REQUERIMIENTO
 *   «Que cada rol siga las órdenes dentro de su alcance y entienda, para
 *   cada una, en qué paso está, quién tiene que actuar y qué falta.»
 *
 * Una pantalla por rol (esta página sólo elige cuál):
 *   AP → la vista del maquetado en alta (`components/OrdenesAp`).
 *   Emisor → «Órdenes de los AP» y Caja → «Órdenes de todos los ETF»: la
 *   pantalla de los roles que sólo consultan (`components/OrdenesConsulta`,
 *   capturas del 20/10 y del 22/10/2026).
 *
 * PENDIENTES FUNCIONALES ⚠️
 *   - Caja tenía acá un listado de gestión (pestañas Todas / Creación /
 *     Destrucción, «Requiere tu acción», fila que abría /ordenes/:id). El
 *     diseño en alta de Caja (22/10/2026) es de sólo consulta, como el del
 *     Emisor, y lo reemplaza.
 */
import { useAuth } from '../../auth/AuthProvider'
import OrdenesAp from '../components/OrdenesAp'
import OrdenesConsulta from '../components/OrdenesConsulta'

export default function OrdenesPage() {
  const { rol } = useAuth()
  if (rol === 'AP') return <OrdenesAp />
  return <OrdenesConsulta rol={rol === 'EMISOR' ? 'EMISOR' : 'CAJA'} />
}
