import React from 'react'
import ReactDOM from 'react-dom/client'

// El design system primero (tokens → tipografía → componentes → pantallas):
// la cascada depende del orden. No reordenar.
import './styles/style.css'
import App from './App.jsx'
import { env } from './config/env'
import { authService } from './auth/authService'
import { cambiarTema } from './components/ui'

/*
 * Parámetros de entrada, antes de montar React (sin efectos en el render):
 *   ?tema=dark|light  → el tema con el que se abre (la documentación del
 *                       design system pasa el suyo al embeber la app).
 *   ?usuario=…&rol=…  → MOCK: entra directo con ese usuario de prueba. Se
 *                       elimina al integrar Okta.
 * Después se quitan de la URL: no quedan en el historial ni en los links.
 */
{
  const params = new URLSearchParams(window.location.search)
  const tema = params.get('tema')
  if (tema === 'dark' || tema === 'light') cambiarTema(tema)
  const usuario = params.get('usuario')
  if (usuario && env.USE_MOCKS) authService.ingresarComoPrueba(usuario, params.get('rol'))
  if (tema || usuario) {
    ;['tema', 'usuario', 'rol'].forEach((k) => params.delete(k))
    const query = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`)
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
