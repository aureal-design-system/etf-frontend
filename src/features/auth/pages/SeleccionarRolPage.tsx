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
 *   - Sin ningún rol (p. ej. un AP al que Caja le rechazó su única
 *     autorización): en lugar de una selección vacía, un Alert explica qué
 *     pasó (rechazada o revocada, cuándo y el motivo) y qué hacer; la única
 *     salida es «Cerrar sesión» ← README principio 1 («Nadie queda atascado»).
 */
import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Checkbox, Link, Radiobutton } from '../../../shared/ui'
import AuthLayout from '../../../layouts/AuthLayout'
import Icon from '../../../shared/components/Icon'
import { useAuth } from '../AuthProvider'
import { ROLES } from '../../../domain/access/roles'
import { fmtFechaHora } from '../../../shared/format/format'
import type { AutorizacionCerrada } from '../repositories/AuthRepository'

// Lo que hace cada rol en la plataforma (doc 01 §3). El Emisor ya no
// gestiona APs: usuarios y roles se administran en OKTA (HU v2 R1).
const QUE_HABILITA = {
  AP: 'consultar el PCF y cargar órdenes',
  EMISOR: 'seguir el PCF y las órdenes de tus ETF',
  CAJA: 'aprobar autorizaciones y seguir la liquidación',
}

/** «Caja rechazó tu autorización como AP en ARGTR el 14/10/2026 11:20. Motivo: …» */
function textoCerrada(a: AutorizacionCerrada) {
  const que = a.estado === 'RECHAZADA' ? 'Caja rechazó tu autorización' : 'Se revocó tu autorización'
  return `${que} como ${ROLES[a.role]?.label ?? a.role} en ${a.etfId} el ${fmtFechaHora(a.resueltaAt)}.${a.motivo ? ` Motivo: «${a.motivo.trim().replace(/\.$/, '')}».` : ''}`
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

  const salir = () => logout().then(() => navigate('/login', { replace: true, state: { aviso: 'Cerraste sesión.' } }))
  const cerrarSesion = (
    <div className="etf-login__links">
      <Link as="button" size="medium" leadingIcon={<Icon name="logout" />} onClick={salir}>
        Cerrar sesión
      </Link>
    </div>
  )

  if (!sesion) return <Navigate to="/login" replace />
  if (unico) return sesion.activeRole ? <Navigate to={redirect} replace /> : null

  // Sin ningún rol: no hay nada que elegir. Se explica por qué y qué hacer.
  if (roles.length === 0) {
    const cerradas = sesion.autorizacionesCerradas ?? []
    return (
      <AuthLayout>
        <div className="etf-login">
          <div className="etf-login__titulo">
            <h1>No tenés un rol habilitado</h1>
            <p>
              {sesion.user.displayName} · {sesion.user.entityName}
            </p>
          </div>
          <Alert
            feedback={cerradas.some((a) => a.estado === 'RECHAZADA') ? 'error' : 'warning'}
            size="large"
            title={cerradas.length ? 'Tu entidad no tiene autorizaciones activas' : 'Tu usuario no tiene roles en la plataforma'}
            description={
              cerradas.length
                ? `${cerradas.map(textoCerrada).join(' ')} Por eso no podés ver el PCF ni cargar órdenes. Para volver a operar, el Emisor del ETF tiene que solicitar de nuevo tu autorización y Caja, aprobarla.`
                : 'Por eso no podés operar. Consultá con quien administra los usuarios de tu entidad para que te asignen un rol.'
            }
            closeIcon={false}
          />
          {/* La única salida: primaria, no un link. */}
          <Button type="primary" size="large" className="etf-login__ingresar" leadingIcon={<Icon name="logout" />} onClick={salir}>
            Cerrar sesión
          </Button>
        </div>
      </AuthLayout>
    )
  }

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
        {cerrarSesion}
      </div>
    </AuthLayout>
  )
}
