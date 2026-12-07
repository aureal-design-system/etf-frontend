/**
 * MOCK: control de simulación (doc 02 §3.4, F07 «Simulación en modo mock»).
 * Sólo existe con `VITE_USE_MOCKS=true`, rotulado «Hora simulada» para que
 * nadie lo confunda con la hora real. Se elimina al integrar.
 *
 * Es un `CircularButton` del kit en el Header (slot `search`), con su
 * panel de opciones (Listbox). Habla con la API mock (`/__sim/*`), no con
 * `src/mocks/` directo: mueve la hora del «servidor», reinicia la
 * simulación, fuerza errores de carga y de acción (para ver los estados
 * de error), elige el estado del PCF de hoy de ARGBL y vence la sesión.
 */
import { CircularButton } from '../../shared/ui'
import Icon from '../../shared/components/Icon'
import { useToast } from '../../shared/components/Toaster'
import { useAuth } from '../auth/AuthProvider'
import { useAccionDeSimulacion, useEstadoSimulacion } from './hooks/useSimulacion'

export default function ClockControl() {
  const { forzarVencimiento } = useAuth()
  const toast = useToast()
  const estado = useEstadoSimulacion()
  const simular = useAccionDeSimulacion()
  const fallas = estado.data?.fallas ?? { carga: false, accion: false }

  const acciones: Record<string, () => void> = {
    ...Object.fromEntries((estado.data?.atajos ?? []).map((a) => [a.label, () => simular.mutate((s) => s.moverReloj({ accion: 'set', valor: a.valor }))])),
    'Avanzar 15 minutos': () => simular.mutate((s) => s.moverReloj({ accion: 'avanzar', minutos: 15 })),
    'Avanzar 1 hora': () => simular.mutate((s) => s.moverReloj({ accion: 'avanzar', minutos: 60 })),
    'Reiniciar simulación': () =>
      simular.mutate((s) => s.reiniciar(), {
        onSuccess: () => toast.mostrar({ estado: 'informative', titulo: 'Simulación reiniciada', texto: 'Datos y hora volvieron al inicio: mié 14/10 11:05.' }),
      }),
    [fallas.carga ? 'Quitar error de carga' : 'Simular error de carga']: () => simular.mutate((s) => s.fallas({ carga: !fallas.carga })),
    [fallas.accion ? 'Quitar error al confirmar' : 'Simular error al confirmar']: () => simular.mutate((s) => s.fallas({ accion: !fallas.accion })),
    // PCF de hoy de ARGBL: los estados del PCF del día del Emisor (emisor.quinto).
    ...Object.fromEntries(
      (estado.data?.escenariosPcf ?? []).map((e) => [
        `PCF de ARGBL: ${e.label}${e.id === estado.data?.escenarioPcf ? ' (actual)' : ''}`,
        // Sin Toast: el cambio lo avisa el Alert de la pantalla (sin recibir,
        // inválido, nueva versión), que es el que cumple la función.
        () => simular.mutate((s) => s.escenarioPcf(e.id)),
      ]),
    ),
    'Vencer la sesión': forzarVencimiento,
  }

  return (
    <div className="etf-simulacion">
      <CircularButton
        type="tertiary"
        size="small"
        icon={<Icon name="more_time" />}
        label="Hora simulada: cambiar la hora operativa y simular errores"
        title="Hora simulada"
        options={Object.keys(acciones)}
        onSelect={(opcion: string) => acciones[opcion]?.()}
      />
    </div>
  )
}
