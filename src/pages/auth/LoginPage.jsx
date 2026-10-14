/**
 * ETF Mercado Primario — Login temporal · arquetipo formulario
 *
 * FUENTE
 *   F00-login-y-sesion.md (requerimiento en texto).
 *
 * REQUERIMIENTO
 *   «Permitir entrar a la plataforma con usuarios de prueba que representan
 *   cada rol (y combinaciones de roles)… La pieza está aislada para que
 *   reemplazarla por Okta no toque las pantallas.»
 *
 * FICHA
 *   Actor: cualquier usuario · Objetivo: ingresar · Entidad: sesión ·
 *   Acciones: primaria «Ingresar»; tocar una tarjeta de prueba completa los
 *   campos y enfoca «Ingresar» (no ingresa sola) · Estados: credenciales
 *   incorrectas, campos vacíos, «Cerraste sesión.».
 *
 * CHROME
 *   AuthLayout: Header con la marca. Sin Sidebar ni Footer (sin sesión).
 *
 * CONTENIDO
 *   Contexto del producto y de la jornada → Panel S (blue-800)
 *   Formulario → Panel M: Input usuario · Input contraseña (inputProps
 *     type=password) · Checkbox «Mostrar contraseña» · Button primary
 *   Usuarios de prueba → Card S clickeables (rol en un Tag)
 *   Error de credenciales → Alert error large (inline, arriba del form)
 *
 * TRAZABILIDAD
 *   «Contraseña de todos: etf2026» → nota bajo «Usuarios de prueba»
 *   «completa los campos y enfoca el botón Ingresar» → onClick de la Card
 *   «Usuario o contraseña incorrectos.» → Alert; se vacía sólo la contraseña y el foco va a ella
 *   «Enter envía. El foco inicial está en Usuario» → onKeyDown + autoFocus
 *   «Ya tiene sesión y entra a /login → /panel» → Navigate
 *   «Se oculta automáticamente si VITE_AUTH_MODE !== 'mock'» → env.AUTH_MODE
 *
 * SUPUESTOS
 *   - «Mostrar contraseña» es un Checkbox y no un botón con aria-pressed
 *     dentro del campo: el Input del kit no tiene acción de mostrar
 *     contraseña (sus íconos derechos son limpiar y desplegar) ← doc F00 «botón accesible (aria-pressed)».
 *   - El botón en carga muestra el Spinner del kit (conserva el ancho) en
 *     lugar del texto «Ingresando…» ← spec del Button del kit.
 *
 * PEDIDOS AL KIT ⚠️
 *   - Input con acción «mostrar / ocultar contraseña».
 */
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Button, Card, Checkbox, Input, Panel, Tag } from '../../components/ui'
import Icon from '../../components/Icon'
import KeyValue from '../../components/KeyValue'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../auth/AuthContext'
import { env } from '../../config/env'
import { REGLAS } from '../../config/businessRules'
// MOCK: el bloque «Usuarios de prueba» es el login temporal mismo (F00); se elimina con Okta.
import { USUARIOS, PASSWORD_MOCK } from '../../mocks/users'
import { fmtDiaLargoTitulo, isoFecha } from '../../domain/format'
import { textoVentana, ventanaDe } from '../../domain/orderRules'
import { useAhora } from '../../services/clock'
import { textoDeError } from '../../services/errors'

const TAG_ROL = (u) => (u.username.startsWith('caja') ? 'Caja' : u.username.startsWith('emisor') ? 'Emisor' : u.username.startsWith('balanz') ? 'Multi-rol' : 'AP')
const COLOR_ROL = { Caja: 'purple', Emisor: 'blue', 'Multi-rol': 'orange', AP: 'teal' }

export default function LoginPage() {
  const { sesion, login } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const [params] = useSearchParams()
  const ahora = useAhora(30000)
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [ver, setVer] = useState(false)
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const formRef = useRef(null)
  const redirect = params.get('redirect') || '/panel'

  useEffect(() => {
    document.title = 'Ingresar · ETF Mercado Primario'
  }, [])

  if (sesion?.activeRole) return <Navigate to="/panel" replace />

  const enfocar = (selector) => setTimeout(() => formRef.current?.querySelector(selector)?.focus(), 0)

  const ingresar = async () => {
    const nuevos = {}
    if (!usuario.trim()) nuevos.usuario = 'Ingresá tu usuario.'
    if (!clave) nuevos.clave = 'Ingresá tu contraseña.'
    setErrores(nuevos)
    setError(null)
    if (Object.keys(nuevos).length) {
      enfocar(nuevos.usuario ? 'input[name="usuario"]' : 'input[name="clave"]')
      return
    }
    setCargando(true)
    try {
      const nueva = await login(usuario, clave)
      if (!nueva) return
      navigate(nueva.activeRole ? redirect : `/seleccionar-rol?redirect=${encodeURIComponent(redirect)}`, { replace: true })
    } catch (e) {
      setError(e)
      setClave('')
      enfocar('input[name="clave"]')
    } finally {
      setCargando(false)
    }
  }

  const alEnter = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      ingresar()
    }
  }

  const elegirPrueba = (u) => {
    setUsuario(u.username)
    setClave(PASSWORD_MOCK)
    setErrores({})
    setError(null)
    enfocar('.etf-login__ingresar')
  }

  const v = ventanaDe(ahora)

  return (
    <AuthLayout>
      <div className="layout-grid">
        <Panel size="S" title="ETF Mercado Primario" subtitle="Creación y destrucción de unidades de ETF.">
          <div className="etf-login__contexto">
            <p>Registrá órdenes de creación y destrucción, consultá el PCF del día y seguí la liquidación de cada operación.</p>
            <KeyValue
              items={[
                { label: 'Jornada', valor: fmtDiaLargoTitulo(isoFecha(ahora)) },
                { label: 'Órdenes', valor: `De ${REGLAS.VENTANA_APERTURA} a ${REGLAS.VENTANA_CIERRE}` },
                { label: 'Hoy', valor: textoVentana(v) },
              ]}
            />
          </div>
        </Panel>

        <Panel size="M" title="Ingresar">
          <div className="etf-login" ref={formRef}>
            {ubicacion.state?.aviso && !error && (
              <Alert feedback="informative" size="large" title={ubicacion.state.aviso} description="Para volver a operar, ingresá con tu usuario." closeIcon={false} />
            )}
            {error && <Alert feedback="error" size="large" title="No pudimos ingresar" description={textoDeError(error)} closeIcon={false} />}

            <div className="etf-login__campos">
              <Input
                label="Usuario"
                value={usuario}
                onChange={setUsuario}
                state={errores.usuario ? 'error' : 'default'}
                feedback={errores.usuario}
                placeholder="usuario"
                leadingIcon={<Icon name="person" />}
                inputProps={{ name: 'usuario', autoComplete: 'username', autoFocus: true, onKeyDown: alEnter, autoCapitalize: 'none', spellCheck: false }}
              />
              <Input
                label="Contraseña"
                value={clave}
                onChange={setClave}
                state={errores.clave ? 'error' : 'default'}
                feedback={errores.clave}
                placeholder="contraseña"
                leadingIcon={<Icon name="lock" />}
                inputProps={{ name: 'clave', type: ver ? 'text' : 'password', autoComplete: 'current-password', onKeyDown: alEnter }}
              />
              <Checkbox label="Mostrar contraseña" checked={ver} onChange={(e) => setVer(e.target.checked)} />
            </div>

            <Button type="primary" size="large" className="etf-login__ingresar" loading={cargando} onClick={ingresar}>
              Ingresar
            </Button>
          </div>

          {env.AUTH_MODE === 'mock' && (
            <section className="etf-login__prueba" aria-labelledby="usuarios-prueba">
              <div className="etf-login__prueba-encabezado">
                <h2 id="usuarios-prueba" className="etf-seccion__titulo">
                  Usuarios de prueba
                </h2>
                <p className="etf-nota">
                  Acceso temporal hasta integrar Okta. Contraseña de todos: <strong>{PASSWORD_MOCK}</strong>. Tocá una tarjeta para completar los campos.
                </p>
              </div>
              <div className="etf-login__tarjetas">
                {USUARIOS.map((u) => (
                  <Card
                    key={u.username}
                    size="S"
                    tag={<Tag color={COLOR_ROL[TAG_ROL(u)]} showIcon={false}>{TAG_ROL(u)}</Tag>}
                    title={u.resumen}
                    info={`${u.displayName} · ${u.username}`}
                    slot={u.prueba}
                    cardLabel={`Usar el usuario de prueba ${u.username}: ${u.resumen}`}
                    onClick={() => elegirPrueba(u)}
                  />
                ))}
              </div>
            </section>
          )}
        </Panel>
      </div>
    </AuthLayout>
  )
}
