/**
 * MOCK: Drawer «Usuarios de prueba» del login temporal (F00).
 * Los usuarios salen de la API mock (`GET /__sim/usuarios`); tocar una
 * Card devuelve usuario y contraseña para completar el formulario (no
 * ingresa sola). Se elimina al integrar Okta.
 */
import { useQuery } from '@tanstack/react-query'
import { useDependencies } from '../../../app/providers/DependenciesProvider'
import { Cargando, ErrorSeccion } from '../../../shared/components/EstadoSeccion'
import { Card, Drawer, Tag } from '../../../shared/ui'
import { simulacionKeys } from '../hooks/useSimulacion'
import type { UsuarioDePrueba } from '../repositories/SimulationRepository'

const TAG_ROL = (u: UsuarioDePrueba) =>
  u.username.startsWith('caja') ? 'Caja' : u.username.startsWith('emisor') ? 'Emisor' : u.username.startsWith('balanz') ? 'Multi-rol' : 'AP'
const COLOR_ROL: Record<string, string> = { Caja: 'purple', Emisor: 'blue', 'Multi-rol': 'orange', AP: 'teal' }

interface Props {
  onElegir: (username: string, password: string) => void
  onCerrar: () => void
}

export default function UsuariosDePrueba({ onElegir, onCerrar }: Props) {
  const { simulation } = useDependencies()
  const carga = useQuery({ queryKey: simulacionKeys.custom('usuarios'), queryFn: () => simulation.usuarios(), staleTime: Infinity })

  return (
    <Drawer fixed title="Usuarios de prueba" onClose={onCerrar} className="etf-login__drawer">
      <div className="etf-login__prueba">
        {carga.isLoading ? (
          <Cargando lineas={6} label="Cargando los usuarios de prueba" />
        ) : carga.error ? (
          <ErrorSeccion error={carga.error} titulo="No pudimos cargar los usuarios de prueba." onReintentar={() => carga.refetch()} />
        ) : (
          <>
            <p className="etf-nota">
              Acceso temporal hasta integrar Okta. Contraseña de todos: <strong>{carga.data.password}</strong>. Elegí uno para completar los campos.
            </p>
            {carga.data.usuarios.map((u) => (
              <Card
                key={u.username}
                size="S"
                tag={
                  <Tag color={COLOR_ROL[TAG_ROL(u)]} showIcon={false}>
                    {TAG_ROL(u)}
                  </Tag>
                }
                title={u.resumen}
                info={`${u.displayName} · ${u.username}`}
                slot={u.prueba}
                cardLabel={`Usar el usuario de prueba ${u.username}: ${u.resumen}`}
                onClick={() => onElegir(u.username, carga.data.password)}
              />
            ))}
          </>
        )}
      </div>
    </Drawer>
  )
}
