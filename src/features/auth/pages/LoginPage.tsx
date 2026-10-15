/**
 * ETF Mercado Primario — Login · arquetipo formulario
 *
 * FUENTE
 *   Figma «ETF — Wireframes en alta», login (nodo 2050:6149), y
 *   F00-login-y-sesion.md (comportamiento).
 *
 * REQUERIMIENTO
 *   «Copiá este diseño de login para las pantallas de ETF… dejá el espacio
 *   para la imagen, todavía no está creada; el logo tampoco existe por el
 *   momento: poné ETF nada más.» + F00: «Permitir entrar a la plataforma
 *   con usuarios de prueba que representan cada rol…».
 *
 * FICHA
 *   Actor: cualquier usuario · Objetivo: ingresar · Entidad: sesión ·
 *   Acciones: primaria «Ingresar» · Links «¿Olvidaste la contraseña?» y
 *   «Usuarios de prueba» (sólo mock) · Estados: credenciales incorrectas,
 *   campos vacíos, «Cerraste sesión.».
 *
 * CHROME
 *   AuthLayout: imagen + panel de acceso (sin Header, Sidebar ni Footer).
 *
 * CONTENIDO (en el orden del diseño)
 *   «Bienvenido» + «Accedé con tu usuario y contraseña» → h1 + texto
 *   Usuario → Input con ícono person · Contraseña → Input con ícono lock
 *     (inputProps type=password)
 *   «Ingresar» → Button primary large, a todo el ancho
 *   «¿Olvidaste la contraseña?» → Link centrado → Modal S informative
 *   Usuarios de prueba → Link → Drawer con Cards S clickeables
 *   Error de credenciales / «Cerraste sesión.» → Alert large sobre el título
 *
 * TRAZABILIDAD
 *   «Contraseña de todos: etf2026» → texto del Drawer de usuarios de prueba
 *   «completa los campos y enfoca el botón Ingresar» → onClick de la Card
 *   «Usuario o contraseña incorrectos.» → Alert; se vacía sólo la contraseña y el foco va a ella
 *   «Enter envía. El foco inicial está en Usuario» → onKeyDown + autoFocus
 *   «Ya tiene sesión y entra a /login → /panel» → Navigate
 *   «Se oculta automáticamente si VITE_AUTH_MODE !== 'mock'» → env.AUTH_MODE
 *
 * SUPUESTOS
 *   - Los usuarios de prueba no están en el diseño: van en un Drawer que
 *     abre un Link bajo «¿Olvidaste la contraseña?», para no tocar la
 *     composición del panel ← F00 (login temporal).
 *   - «¿Olvidaste la contraseña?» abre un Modal S informativo: la
 *     recuperación la resuelve Okta y todavía no está integrado.
 *   - El botón en carga muestra el Spinner del kit (conserva el ancho) en
 *     lugar del texto «Ingresando…» ← spec del Button del kit.
 *
 * PENDIENTES ⚠️
 *   - «Mostrar contraseña» (F00 pide un botón accesible con aria-pressed)
 *     no está en el diseño ni en el kit: salió del formulario.
 *
 * PEDIDOS AL KIT ⚠️
 *   - Input con acción «mostrar / ocultar contraseña» (el ícono derecho
 *     del Input se anuncia siempre «Desplegar opciones»).
 */
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { Alert, Button, Card, Drawer, Input, Link, Modal, Tag } from '../../components/ui'
import Icon from '../../components/Icon'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../auth/AuthContext'
import { env } from '../../config/env'
// MOCK: los «Usuarios de prueba» son el login temporal mismo (F00); se eliminan con Okta.
import { USUARIOS, PASSWORD_MOCK } from '../../mocks/users'
import { textoDeError } from '../../services/errors'

const TAG_ROL = (u) => (u.username.startsWith('caja') ? 'Caja' : u.username.startsWith('emisor') ? 'Emisor' : u.username.startsWith('balanz') ? 'Multi-rol' : 'AP')
const COLOR_ROL = { Caja: 'purple', Emisor: 'blue', 'Multi-rol': 'orange', AP: 'teal' }

export default function LoginPage() {
  const { sesion, login } = useAuth()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const [params] = useSearchParams()
  const [usuario, setUsuario] = useState('')
  const [clave, setClave] = useState('')
  const [errores, setErrores] = useState({})
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [olvido, setOlvido] = useState(false)
  const [prueba, setPrueba] = useState(false)
  const formRef = useRef(null)
  const redirect = params.get('redirect') || '/panel'
  const conPrueba = env.AUTH_MODE === 'mock'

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
    setPrueba(false)
    enfocar('.etf-login__ingresar')
  }

  return (
    <AuthLayout>
      {/* Sin <form>: el Button del kit no fija `type` y adentro de un form
          sería submit (ingresaría dos veces). Enter lo maneja cada Input. */}
      <div className="etf-login" ref={formRef}>
        {ubicacion.state?.aviso && !error && (
          <Alert feedback="informative" size="large" title={ubicacion.state.aviso} description="Para volver a operar, ingresá con tu usuario." closeIcon={false} />
        )}
        {error && <Alert feedback="error" size="large" title="No pudimos ingresar" description={textoDeError(error)} closeIcon={false} />}

        <div className="etf-login__titulo">
          <h1>Bienvenido</h1>
          <p>Accedé con tu usuario y contraseña</p>
        </div>

        <div className="etf-login__campos">
          <Input
            label="Usuario"
            value={usuario}
            onChange={setUsuario}
            state={errores.usuario ? 'error' : 'default'}
            feedback={errores.usuario}
            placeholder="Usuario"
            leadingIcon={<Icon name="person" />}
            inputProps={{ name: 'usuario', autoComplete: 'username', autoFocus: true, onKeyDown: alEnter, autoCapitalize: 'none', spellCheck: false }}
          />
          <Input
            label="Contraseña"
            value={clave}
            onChange={setClave}
            state={errores.clave ? 'error' : 'default'}
            feedback={errores.clave}
            placeholder="Contraseña"
            leadingIcon={<Icon name="lock" />}
            inputProps={{ name: 'clave', type: 'password', autoComplete: 'current-password', onKeyDown: alEnter }}
          />
        </div>

        <Button type="primary" size="large" className="etf-login__ingresar" loading={cargando} onClick={ingresar}>
          Ingresar
        </Button>

        <div className="etf-login__links">
          <Link as="button" size="medium" onClick={() => setOlvido(true)}>
            ¿Olvidaste la contraseña?
          </Link>
          {conPrueba && (
            <Link as="button" size="medium" leadingIcon={<Icon name="group" />} onClick={() => setPrueba(true)}>
              Usuarios de prueba
            </Link>
          )}
        </div>
      </div>

      {olvido && (
        <Modal
          size="S"
          type="informative"
          title="Recuperar la contraseña"
          primaryAction="Entendido"
          onPrimary={() => setOlvido(false)}
          secondaryAction={conPrueba ? 'Ver usuarios de prueba' : undefined}
          onSecondary={() => {
            setOlvido(false)
            setPrueba(true)
          }}
          onClose={() => setOlvido(false)}
        >
          <p className="etf-dialogo__texto">
            La recuperación de la contraseña se hace desde el acceso único de BYMA (Okta), que todavía no está integrado.
            {conPrueba && ' Mientras tanto, ingresá con un usuario de prueba.'}
          </p>
        </Modal>
      )}

      {prueba && (
        <Drawer fixed title="Usuarios de prueba" onClose={() => setPrueba(false)} className="etf-login__drawer">
          <div className="etf-login__prueba">
            <p className="etf-nota">
              Acceso temporal hasta integrar Okta. Contraseña de todos: <strong>{PASSWORD_MOCK}</strong>. Elegí uno para completar los campos.
            </p>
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
        </Drawer>
      )}
    </AuthLayout>
  )
}
