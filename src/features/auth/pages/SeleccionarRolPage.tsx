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
 * CHROME
 *   AuthLayout: el mismo panel de acceso del login (Figma 2050:6149).
 *
 * CONTENIDO
 *   Título + quién ingresó (como «Bienvenido» en el login) · radio group
 *   accesible (Radiobutton del kit, `fieldset` + `legend`) · Checkbox
 *   «Recordar…» · Button primary «Continuar» a todo el ancho · Link
 *   «Cerrar sesión» centrado (en el lugar de «¿Olvidaste la contraseña?»).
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
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Button, Checkbox, Link, Radiobutton } from '../../../shared/ui'
import AuthLayout from '../../../layouts/AuthLayout'
import Icon from '../../../shared/components/Icon'
import { useAuth } from '../AuthProvider'
import { ROLES } from '../../../domain/access/roles'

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
      <div className="etf-login">
        <div className="etf-login__titulo">
          <h1>¿Con qué rol querés operar?</h1>
          <p>
            {sesion.user.displayName} · {sesion.user.entityName}. Podés cambiarlo después desde «Cambiar de rol», arriba a la derecha.
          </p>
        </div>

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

        <Button type="primary" size="large" className="etf-login__ingresar" onClick={continuar}>
          Continuar
        </Button>
        <div className="etf-login__links">
          <Link as="button" size="medium" leadingIcon={<Icon name="logout" />} onClick={() => logout().then(() => navigate('/login', { replace: true }))}>
            Cerrar sesión
          </Link>
        </div>
      </div>
    </AuthLayout>
  )
}
