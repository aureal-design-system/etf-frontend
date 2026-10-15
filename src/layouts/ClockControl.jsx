/**
 * MOCK: control de simulación (doc 02 §3.4, F07 «Simulación en modo mock»).
 * Sólo existe con `VITE_USE_MOCKS=true`, rotulado «Hora simulada» para que
 * nadie lo confunda con la hora real. Se elimina al integrar.
 *
 * Es un `FloatingButton` del kit (abajo a la derecha, fuera del flujo de la
 * pantalla) con su panel de opciones (Listbox), que abre hacia arriba.
 * Antes vivía en la barra de jornada, que salió de arriba de la pantalla.
 * Además de los atajos de hora: reiniciar la simulación, forzar errores
 * de carga y de acción (para ver los estados de error) y vencer la sesión.
 */
import { useSyncExternalStore } from 'react'
import { FloatingButton } from '../components/ui'
import Icon from '../components/Icon'
import { ATAJOS_RELOJ, clock } from '../services/clock'
import { store } from '../mocks/store'
import { useAuth } from '../auth/AuthContext'
import { useToast } from '../components/Toaster'

export default function ClockControl() {
  const { forzarVencimiento } = useAuth()
  const toast = useToast()
  useSyncExternalStore(store.subscribe, store.revision)
  const { fallas } = store.get()

  const acciones = {
    ...Object.fromEntries(ATAJOS_RELOJ.map((a) => [a.label, () => clock.set(a.valor)])),
    'Avanzar 15 minutos': () => clock.avanzar(15),
    'Avanzar 1 hora': () => clock.avanzar(60),
    'Reiniciar simulación': () => {
      store.reiniciar()
      clock.reiniciar()
      toast.mostrar({ estado: 'informative', titulo: 'Simulación reiniciada', texto: 'Datos y hora volvieron al inicio: mié 14/10 11:05.' })
    },
    [fallas.carga ? 'Quitar error de carga' : 'Simular error de carga']: () =>
      store.mutar((s) => {
        s.fallas.carga = !s.fallas.carga
      }),
    [fallas.accion ? 'Quitar error al confirmar' : 'Simular error al confirmar']: () =>
      store.mutar((s) => {
        s.fallas.accion = !s.fallas.accion
      }),
    'Vencer la sesión': forzarVencimiento,
  }

  return (
    <div className="etf-simulacion-flotante">
      <FloatingButton
        icon={<Icon name="more_time" />}
        label="Hora simulada: cambiar la hora operativa y simular errores"
        title="Hora simulada"
        options={Object.keys(acciones)}
        onSelect={(opcion) => acciones[opcion]?.()}
      />
    </div>
  )
}
