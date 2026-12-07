/**
 * MOCK: entra directo con un usuario de prueba, sin pasar por el login.
 * Lo usa la documentación del design system para abrir cada pantalla con
 * el usuario que la puede ver (`?usuario=emisor.galicia&rol=EMISOR`).
 * `?usuario=ninguno` abre sin sesión (la pantalla de login).
 */
import type { Dependencies } from '../../app/providers/dependencies'
import type { Rol } from '../../domain/access/roles'
import { sesionStore } from '../auth/session'

export async function ingresarComoPrueba(deps: Dependencies, username: string, rol: Rol | null) {
  if (username === 'ninguno') {
    sesionStore.cerrar()
    return
  }
  try {
    const token = await deps.simulation.loginComo(username)
    const perfil = await deps.auth.me(token.token)
    sesionStore.abrir(token, perfil, rol)
  } catch {
    /* usuario inexistente: queda la sesión que hubiera */
  }
}
