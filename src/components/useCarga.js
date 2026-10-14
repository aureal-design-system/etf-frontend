/**
 * useCarga — pide datos a `etfApi` y resuelve los estados de pantalla
 * (doc 02 §7): carga (sólo la primera vez), error recuperable y recarga
 * sin perder lo que ya se ve.
 *
 * `vivo`: vuelve a pedir cuando cambian los datos de la demo o cuando se
 * mueve la hora simulada. `cadaMs`: refresco periódico (F06: 30 s en el
 * detalle; F07: 15 s en el monitor). TODO-BACKEND: polling o push.
 *
 * Descarta las respuestas viejas: si se pidió dos veces seguidas, gana la
 * última.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { env } from '../config/env'
import { clock } from '../services/clock'
// MOCK: con mocks, los datos de la demo avisan cuando cambian (refresco en vivo).
import { store } from '../mocks/store'

export default function useCarga(pedir, deps = [], { vivo = false, cadaMs = 0, activo = true } = {}) {
  const [estado, setEstado] = useState({ datos: undefined, error: null, cargando: activo, actualizando: false, clave: null })
  const pedido = useRef(0)
  const pedirRef = useRef(pedir)
  pedirRef.current = pedir
  // Los datos son de UNOS parámetros: si cambiaron (otro ETF, otra orden),
  // lo anterior no se muestra ni un render — sería el dato de otra cosa.
  const clave = JSON.stringify(deps)
  const claveRef = useRef(clave)
  claveRef.current = clave

  const cargar = useCallback(
    (silencioso = false) => {
      const n = ++pedido.current
      const claveDelPedido = claveRef.current
      setEstado((e) => ({
        ...e,
        error: silencioso ? e.error : null,
        cargando: e.datos === undefined && !silencioso,
        actualizando: e.datos !== undefined,
      }))
      return Promise.resolve()
        .then(() => pedirRef.current())
        .then(
          (datos) => n === pedido.current && setEstado({ datos, error: null, cargando: false, actualizando: false, clave: claveDelPedido }),
          (error) => n === pedido.current && setEstado((e) => ({ ...e, error, cargando: false, actualizando: false, clave: claveDelPedido })),
        )
    },
    [],
  )

  useEffect(() => {
    if (!activo) return
    setEstado({ datos: undefined, error: null, cargando: true, actualizando: false, clave: null })
    cargar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activo, ...deps])

  useEffect(() => {
    if (!vivo || !activo || !env.USE_MOCKS) return undefined
    const a = store.subscribe(() => cargar(true))
    const b = clock.subscribe(() => cargar(true))
    return () => {
      a()
      b()
    }
  }, [vivo, activo, cargar])

  useEffect(() => {
    if (!cadaMs || !activo) return undefined
    const id = setInterval(() => cargar(true), cadaMs)
    return () => clearInterval(id)
  }, [cadaMs, activo, cargar])

  // Entre que `activo` pasa a true y corre el efecto que pide, todavía no
  // hay datos: eso también es «cargando» (si no, la pantalla lee `undefined`).
  const vigente = estado.clave === clave
  const datos = vigente ? estado.datos : undefined
  const error = vigente ? estado.error : null
  const cargando = estado.cargando || (activo && datos === undefined && !error)
  return {
    datos,
    error,
    cargando,
    actualizando: estado.actualizando,
    recargar: () => cargar(false),
    setDatos: (d) => setEstado((e) => ({ ...e, datos: d, clave })),
  }
}
