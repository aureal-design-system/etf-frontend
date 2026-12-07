/**
 * MOCK: controles de simulación (`/__sim/*`). No existen en el backend:
 * los usa el botón «Hora simulada» del Header y el login temporal.
 *
 *   GET  /__sim/estado              fallas activas, atajos de hora, escenarios y
 *                                   `avisos` (si ya se eligió un horario o un evento)
 *   POST /__sim/clock               { accion: 'set' | 'avanzar' | 'reiniciar', valor?, minutos? }
 *   POST /__sim/reset               datos y hora al inicio
 *   POST /__sim/fallas              { carga?: boolean, accion?: boolean }
 *   POST /__sim/orders/:id/escenario { escenario }
 *   POST /__sim/pcf/escenario       { escenario } PCF de hoy de ARGBL
 *   GET  /__sim/usuarios            usuarios de prueba (login temporal)
 *   POST /__sim/login-como          { username } → token (la documentación
 *                                   del design system abre cada pantalla así)
 */
import { http } from 'msw'
import { PASSWORD_MOCK, USUARIOS } from '../data/users'
import { ESCENARIOS_PCF } from '../data/pcf'
import { ahoraIso, db, usuarioPorUsername } from '../db'
import { ESCENARIOS } from '../engine/liquidacion'
import { noEncontrado } from '../http/errors'
import { relojSimulado, ATAJOS_RELOJ } from '../http/reloj'
import { api, ruta } from '../http/ruta'
import { emitirToken } from '../http/session'

const publico = { ms: 0, publico: true }

export const simulationHandlers = [
  http.get(api('/__sim/estado'), ruta(() => ({ fallas: db.get().fallas, atajos: ATAJOS_RELOJ, escenarios: ESCENARIOS, escenariosPcf: ESCENARIOS_PCF, escenarioPcf: db.get().escenarioPcf.id, avisos: db.get().avisos === true }), publico)),
  http.post(
    api('/__sim/clock'),
    ruta(({ body }) => {
      if (body.accion === 'set') relojSimulado.set(body.valor)
      else if (body.accion === 'avanzar') relojSimulado.avanzar(Number(body.minutos) || 0)
      else relojSimulado.reiniciar()
      // Elegir un horario prende las alertas de estado; volver al inicio las apaga.
      db.mutar((s) => {
        s.avisos = body.accion !== 'reiniciar'
      })
      return { ahora: relojSimulado.now().getTime() }
    }, publico),
  ),
  http.post(
    api('/__sim/reset'),
    ruta(() => {
      db.reiniciar()
      relojSimulado.reiniciar()
    }, publico),
  ),
  http.post(
    api('/__sim/fallas'),
    ruta(({ body }) => {
      db.mutar((s) => {
        if (typeof body.carga === 'boolean') s.fallas.carga = body.carga
        if (typeof body.accion === 'boolean') s.fallas.accion = body.accion
      })
      return db.get().fallas
    }, publico),
  ),
  http.post(
    api('/__sim/orders/:id/escenario'),
    ruta(({ params, body }) => {
      db.mutar((s) => {
        const o = s.ordenes.find((x) => x.id === params.id)
        if (o) o.escenario = body.escenario
      })
    }, publico),
  ),
  http.post(
    api('/__sim/pcf/escenario'),
    ruta(({ body }) => {
      if (!ESCENARIOS_PCF.some((e) => e.id === body.escenario)) throw noEncontrado(`No existe el escenario ${body.escenario}.`)
      db.mutar((s) => {
        s.escenarioPcf = { id: body.escenario, elegidoAt: ahoraIso() }
        s.avisos = true
      })
    }, publico),
  ),
  http.get(
    api('/__sim/usuarios'),
    ruta(
      () => ({
        password: PASSWORD_MOCK,
        usuarios: USUARIOS.map(({ username, displayName, resumen, prueba }) => ({ username, displayName, resumen, prueba })),
      }),
      publico,
    ),
  ),
  http.post(
    api('/__sim/login-como'),
    ruta(({ body }) => {
      if (!usuarioPorUsername(body.username)) throw noEncontrado(`No existe el usuario de prueba ${body.username}.`)
      return emitirToken(body.username)
    }, publico),
  ),
]
