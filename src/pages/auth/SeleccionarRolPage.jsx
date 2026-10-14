/**
 * ETF Mercado Primario — Seleccionar rol · arquetipo formulario
 *
 * FUENTE
 *   F00 «Flujo — seleccionar rol (usuario multi-rol)» y doc 01 §5 (S8).
 *
 * REQUERIMIENTO
 *   «Título: "¿Con qué rol querés operar?". Una opción por rol, con lo que
 *   habilita… Casilla "Recordar mi elección en este navegador" (guarda
 *   solo el código de rol, nunca credenciales). Elige y presiona Continuar.»
 *
 * FICHA
 *   Actor: usuario con más de un rol · Objetivo: elegir el contexto ·
 *   Acciones: primaria «Continuar» · secundaria «Cerrar sesión».
 *
 * CONTENIDO
 *   Panel M con un radio group accesible (Radiobutton del kit, `fieldset`
 *   + `legend`), Checkbox «Recordar…», Button primary.
 *
 * TRAZABILIDAD
 *   «Una opción por rol, con lo que habilita» → label del Radiobutton con los ETFs y el alcance
 *   «Recordar mi elección» → authService.setActiveRole(rol, { recordar })
 *   «Usuario con un solo rol: la pantalla de selección se saltea» → Navigate
 *
 * SUPUESTOS
 *   - Radiobutton en lugar de «tarjetas grandes seleccionables»: el kit no
 *     tiene una Card con selección de radio ← F00 «tarjetas grandes
 *     seleccionables (radio group accesible)».
 */
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, Checkbox, Panel, Radiobutton } from '../../components/ui'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../auth/AuthContext'
import { ROLES } from '../../domain/statusCatalog'

const QUE_HABILITA = {
  AP: 'consultar el PCF y cargar órdenes',
  EMISOR: 'supervisar órdenes y gestionar APs',
  CAJA: 'aprobar autorizaciones y seguir la liquidación',
}

export default function SeleccionarRolPage() {
  const { sesion, roles, cambiarRol, logout } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [elegido, setElegido] = useState(null)
  const [recordar, setRecordar] = useState(false)
  const [error, setError] = useState(null)
  const redirect = params.get('redirect') || '/panel'

  const unico = roles.length === 1 ? roles[0] : null
  useEffect(() => {
    document.title = 'Elegir rol · ETF Mercado Primario'
    // F00: usuario con un solo rol → la selección se saltea.
    if (unico) cambiarRol(unico)
  }, [unico, cambiarRol])

  if (!sesion) return <Navigate to="/login" replace />
  if (unico) return sesion.activeRole ? <Navigate to={redirect} replace /> : null

  const etfsDe = (rol) =>
    sesion.assignments
      .filter((a) => a.role === rol)
      .map((a) => (a.status === 'ACTIVA' ? a.etfId : `${a.etfId} (pendiente de Caja)`))
      .join(' y ')

  const continuar = () => {
    if (!elegido) {
      setError('Elegí con qué rol querés operar.')
      return
    }
    cambiarRol(elegido, { recordar })
    // F00: si el rol nuevo no tiene la ruta pedida, el guard lo resuelve.
    navigate(redirect, { replace: true })
  }

  return (
    <AuthLayout>
      <div className="layout-grid">
        <Panel size="M" title="¿Con qué rol querés operar?" subtitle={`${sesion.user.displayName} · ${sesion.user.entityName}. Podés cambiarlo después desde la barra superior.`}>
          <div className="etf-rol">
            <fieldset className="etf-rol__opciones" aria-describedby={error ? 'rol-error' : undefined}>
              <legend className="visually-hidden">Rol</legend>
              {roles.map((r) => (
                <Radiobutton
                  key={r}
                  name="rol"
                  value={r}
                  checked={elegido === r}
                  color={error ? 'error' : 'default'}
                  onChange={() => {
                    setElegido(r)
                    setError(null)
                  }}
                  label={`${ROLES[r].label} ${r === 'CAJA' ? '(todos los ETFs)' : `${r === 'EMISOR' ? 'de' : 'en'} ${etfsDe(r)}`} — ${QUE_HABILITA[r]}`}
                />
              ))}
            </fieldset>
            {error && (
              <span className="etf-error" id="rol-error" role="alert">
                {error}
              </span>
            )}
            <Checkbox label="Recordar mi elección en este navegador" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />
            <div className="etf-acciones">
              <Button type="secondary" onClick={() => logout().then(() => navigate('/login', { replace: true }))}>
                Cerrar sesión
              </Button>
              <Button type="primary" onClick={continuar}>
                Continuar
              </Button>
            </div>
          </div>
        </Panel>
      </div>
    </AuthLayout>
  )
}
