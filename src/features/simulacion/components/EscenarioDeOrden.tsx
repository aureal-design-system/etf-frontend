/**
 * MOCK: selector de escenario de simulación de una orden (F07): qué le va
 * a pasar en el ciclo de liquidación al avanzar la hora simulada.
 * Se elimina al integrar.
 */
import Icon from '../../../shared/components/Icon'
import { ButtonDropdown, Tag } from '../../../shared/ui'
import { useAccionDeSimulacion, useEstadoSimulacion } from '../hooks/useSimulacion'

export default function EscenarioDeOrden({ orden }: { orden: { id: string; tipo: string; escenario?: string } }) {
  const estado = useEstadoSimulacion()
  const simular = useAccionDeSimulacion()
  const opciones = estado.data?.escenarios[orden.tipo] ?? []
  const actual = opciones.find((e) => e.id === orden.escenario) ?? opciones[0]
  if (!actual) return null
  return (
    <div className="layout-span-12 etf-simulacion">
      <Tag color="purple" icon={<Icon name="science" />}>
        Simulación
      </Tag>
      <span className="etf-nota">Destino de la orden al avanzar la hora simulada:</span>
      <ButtonDropdown
        size="small"
        label={`Escenario: ${actual.label}`}
        options={opciones.map((e) => ({ label: e.label, selected: e.id === actual.id }))}
        onSelect={(label: string) => simular.mutate((s) => s.escenarioDeOrden(orden.id, opciones.find((e) => e.label === label).id))}
      />
    </div>
  )
}
