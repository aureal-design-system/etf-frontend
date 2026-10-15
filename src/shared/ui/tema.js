import { useSyncExternalStore } from 'react'

/* ===================================================================
   TEMA — el modo claro / oscuro de toda la plataforma

   UNA sola fuente de verdad para el tema. La lee y la escribe cualquier
   control que lo cambie —el switch «Modo oscuro» del Profile Menu, el
   ThemeToggle «Oscuro | Claro»— y la aplica en un solo lugar:
   `data-theme` en `<html>`. Todos los componentes del kit resuelven sus
   tokens por ese atributo, así que cambiar el tema acá cambia todo.

   Antes cada control guardaba su propio estado: el toggle de la
   documentación tenía el suyo, el Profile Menu sólo recibía `darkMode`
   por props y nadie se lo conectaba. Prender uno no movía al otro.

   Es un store externo y no un Context a propósito: el Profile Menu vive
   adentro del Header de cualquier pantalla, y obligar a envolver la app
   en un Provider para que un switch funcione es una trampa. Con
   `useSyncExternalStore` cualquier componente se suscribe solo.

     · Default: oscuro (index.html ya arranca con data-theme="dark", sin
       parpadeo).
     · Se recuerda entre visitas (localStorage `aureal-theme`).
     · Se sincroniza entre pestañas (evento `storage`).
   =================================================================== */

const CLAVE = 'aureal-theme'
const TEMAS = ['dark', 'light']

function leerInicial() {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (TEMAS.includes(guardado)) return guardado
  } catch {
    /* storage bloqueado: se usa el del documento */
  }
  const delDocumento =
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme')
  return TEMAS.includes(delDocumento) ? delDocumento : 'dark'
}

function aplicar(tema) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-theme', tema)
  // Para que los controles nativos (scroll, inputs de fecha) acompañen.
  document.documentElement.style.colorScheme = tema
}

let actual = leerInicial()
const oyentes = new Set()
const avisar = () => oyentes.forEach((oyente) => oyente())

// Se aplica al cargar el módulo: las pantallas no montan el toggle de la
// documentación, y sin esto arrancaban siempre en oscuro aunque el
// usuario hubiera elegido claro.
aplicar(actual)

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== CLAVE || !TEMAS.includes(e.newValue) || e.newValue === actual) return
    actual = e.newValue
    aplicar(actual)
    avisar()
  })
}

/** El tema activo: 'dark' | 'light'. */
export function obtenerTema() {
  return actual
}

/** Cambia el tema de toda la plataforma. */
export function cambiarTema(tema) {
  if (!TEMAS.includes(tema) || tema === actual) return
  actual = tema
  aplicar(tema)
  try {
    localStorage.setItem(CLAVE, tema)
  } catch {
    /* storage bloqueado: el tema igual aplica en esta sesión */
  }
  avisar()
}

export function alternarTema() {
  cambiarTema(actual === 'dark' ? 'light' : 'dark')
}

export function suscribirTema(oyente) {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

/**
 * useTema — el tema activo y cómo cambiarlo, desde cualquier componente.
 *
 *   const { tema, oscuro, cambiarTema, alternarTema } = useTema()
 */
export function useTema() {
  const tema = useSyncExternalStore(suscribirTema, obtenerTema, () => 'dark')
  return { tema, oscuro: tema === 'dark', cambiarTema, alternarTema }
}
