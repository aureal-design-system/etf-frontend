/**
 * MOCK: notificaciones derivadas de los datos (F09). Se elimina al integrar.
 *
 * No hay una lista fija: cada notificación sale de un evento de los datos
 * (PCF rechazado, orden diferida, autorización resuelta…) y respeta la
 * tabla «Qué recibe cada rol». Sólo aparecen los eventos que ya
 * ocurrieron a la hora simulada.
 *
 * «Requiere acción» (`requiereAccion`) sigue el MISMO criterio que el
 * Inicio: lo que el usuario tiene que hacer (las reglas de «Para hoy», F01)
 * y los eventos críticos (`danger`: caída, falla total, PCF rechazado), que
 * hay que revisar aunque ya no tengan arreglo — el Inicio los muestra como
 * banner (F09). El resto es informativo.
 *
 * `destino: null`: no hay una pantalla útil a la que ir (p. ej. el Emisor
 * no gestiona APs desde la plataforma, HU v2 R1): tocarla sólo la marca leída.
 *
 * TODO-BACKEND: origen, persistencia y estado leído. Polling o push a definir.
 */
import { aDate, fmtDiaCorto, fmtFecha, fmtFechaCorta, isoFechaHora } from '../../shared/format/format'
import { nombreEntidad } from '../data/entities'

const ULTIMO_EVENTO = (orden) => orden.derivada.historial[orden.derivada.historial.length - 1]?.at

/**
 * @param ctx { session, ahora, ordenes (en alcance, con `derivada`), pcfsHoy, autorizaciones, etfsAlcance }
 */
export function derivarNotificaciones(ctx) {
  const { session, ordenes, pcfsHoy, autorizaciones, etfsAlcance, ahora } = ctx
  const rol = session.activeRole
  const entidad = session.user.entityId
  const lista = []
  const ahoraIso = isoFechaHora(ahora)

  // — PCF rechazado o no publicado (HU-1.2, S6) —
  pcfsHoy.forEach(({ etfId, estado, pcf, fecha }) => {
    if (!etfsAlcance.includes(etfId)) return
    if (estado === 'RECHAZADO') {
      lista.push({
        id: `pcf-rechazado-${pcf.id}`,
        tipo: 'PCF',
        severidad: 'danger',
        // Crítico: también para el AP (su operatoria del ETF queda suspendida).
        requiereAccion: true,
        // Caja: «PCF inválido recibido para ARGEN» (capturas de Caja, 22/10/2026).
        titulo: rol === 'AP' ? `${etfId}: operatoria suspendida hoy` : rol === 'CAJA' ? `PCF inválido recibido para ${etfId}` : `PCF de ${etfId} rechazado`,
        texto:
          rol === 'AP'
            ? `${etfId} no tiene PCF válido hoy. No se pueden cargar órdenes de ese ETF.`
            : `${pcf.motivoRechazo} La operatoria de ${etfId} queda suspendida hoy.`,
        at: pcf.recibidoAt,
        destino: `/pcf/${etfId}`,
      })
    }
    if (estado === 'SIN_PCF' && ctx.pasoLimitePcf) {
      lista.push({
        id: `pcf-sin-${etfId}-${fecha}`,
        tipo: 'PCF',
        severidad: 'warning',
        requiereAccion: rol === 'EMISOR',
        titulo: `${etfId} sin PCF publicado`,
        texto: `No se recibió el PCF de ${etfId} antes de las 10:00. Mientras no haya un PCF válido no se pueden cargar órdenes.`,
        at: `${fecha}T10:00`,
        destino: `/pcf/${etfId}`,
      })
    }
    // Emisor: el PCF de su endpoint pasó la validación (capturas del Emisor, 20/10/2026).
    if (estado === 'VALIDO' && rol === 'EMISOR') {
      lista.push({
        id: `pcf-validado-${pcf.id}`,
        tipo: 'PCF',
        severidad: 'success',
        requiereAccion: false,
        titulo: `PCF de ${etfId} del ${fmtFechaCorta(fecha)} validado`,
        texto: 'Las órdenes de los AP quedan habilitadas con este PCF.',
        at: pcf.recibidoAt,
        destino: `/pcf/${etfId}`,
      })
    }
    if (estado === 'VALIDO' && pcf.distribucion === 'ERROR' && rol !== 'AP') {
      lista.push({
        id: `pcf-distribucion-${pcf.id}`,
        tipo: 'PCF',
        severidad: 'warning',
        requiereAccion: rol === 'EMISOR',
        titulo: `Error de distribución del PCF de ${etfId}`,
        texto: `${pcf.detalleDistribucion} El PCF es válido y se puede operar.`,
        at: pcf.recibidoAt,
        destino: `/pcf/${etfId}`,
      })
    }
  })

  // — Órdenes (HU-5.3, HU-5.4, HU-5.6) —
  ordenes.forEach((o) => {
    const d = o.derivada
    const ref = `#${o.id} de ${o.etfId}`
    const propia = o.apId === entidad
    // El último evento que YA ocurrió. El último del historial puede ser un
    // reintento programado (diferida, pendiente) y quedaría fuera del filtro
    // `at <= ahora` del final: al AP le faltaban «fondeá» y «diferida», que el
    // Inicio sí le pedía en «Para hoy».
    const at = o.derivada.historial.filter((h) => h.at && h.at <= ahoraIso).at(-1)?.at ?? ULTIMO_EVENTO(o)
    // Caja nombra la orden con su ETF entre paréntesis: «Orden CR-0099 caída (ARGBL)».
    const refCaja = `${o.id} (${o.etfId})`
    switch (d.estado) {
      case 'PENDIENTE_FONDEO':
        // Emisor: aviso informativo, sin acción (capturas del Emisor, 20/10/2026).
        if (rol === 'EMISOR') {
          lista.push({
            id: `orden-fondeo-${o.id}`,
            tipo: 'ORDEN',
            severidad: 'warning',
            requiereAccion: false,
            titulo: `Orden ${o.id} pendiente de fondeo`,
            texto: `${nombreEntidad(o.apId)} todavía no fondeó el cash component.`,
            at,
            destino: `/ordenes/${o.id}`,
          })
          return
        }
        lista.push({
          id: `orden-fondeo-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'warning',
          requiereAccion: rol === 'AP' && propia,
          titulo: `Orden ${ref} pendiente de fondeo`,
          texto: rol === 'AP' ? `Fondeá el cash component (${d.cash.texto}) antes de las 20:30 para liquidar.` : `${nombreEntidad(o.apId)} todavía no fondeó el cash component.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      case 'DIFERIDA':
        lista.push({
          id: `orden-diferida-${o.id}-${d.diferimiento.dia}`,
          tipo: 'ORDEN',
          severidad: 'warning',
          requiereAccion: rol === 'AP' && propia,
          titulo: rol === 'EMISOR' ? `Orden ${o.id} diferida: sin fondeo` : `Orden ${ref} diferida, día ${d.diferimiento.dia} de ${d.diferimiento.de}`,
          texto: `Si no se regulariza antes del ${fmtFecha(d.diferimiento.limite)}, la creación cae.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      case 'CAIDA':
        lista.push({
          id: `orden-caida-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'danger',
          // Crítico: se revisa (Caja la tiene además en «Para hoy»).
          requiereAccion: true,
          titulo: rol === 'EMISOR' ? `Orden ${o.id} caída: sin fondeo` : rol === 'CAJA' ? `Orden ${refCaja} caída` : `Orden ${ref} caída`,
          texto: `Superó los 5 días hábiles de diferimiento el ${fmtFechaCorta(d.diferimiento.limite)}.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      case 'FALLA_TOTAL':
        lista.push({
          id: `orden-falla-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'danger',
          requiereAccion: true,
          titulo: rol === 'CAJA' ? `Falla total en ${refCaja}` : rol === 'EMISOR' ? `Orden ${o.id}: falla total` : `Falla total en la orden ${ref}`,
          texto: 'No se emitieron unidades. Las instrucciones pendientes se cancelaron.',
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      // Caja: destrucción que espera las unidades ETF del AP («Orden RD-0103
      // pendiente de unidades», capturas de Caja, 22/10/2026).
      case 'PENDIENTE_VERIFICACION':
        if (rol !== 'CAJA' || o.tipo !== 'DESTRUCCION') break
        lista.push({
          id: `orden-unidades-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'info',
          requiereAccion: false,
          titulo: `Orden ${o.id} pendiente de unidades`,
          texto: `${nombreEntidad(o.apId)} todavía no entregó las unidades ETF de ${o.etfId}.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      case 'REPROGRAMADA':
        lista.push({
          id: `orden-reprogramada-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'warning',
          requiereAccion: (rol === 'EMISOR' && d.reprogramacion.parteFallida === 'Emisor') || (rol === 'AP' && propia && d.reprogramacion.parteFallida === 'AP'),
          titulo: `Destrucción ${ref} reprogramada para el ${fmtDiaCorto(d.reprogramacion.para)}`,
          texto: `Parte fallida: ${d.reprogramacion.parteFallida}.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      // Emisor y Caja: las liquidadas de la última semana (capturas del 20/10 y 22/10/2026).
      case 'LIQUIDADA':
      case 'CERRADA':
        if (rol === 'AP' || !at || ahora.getTime() - aDate(at).getTime() > 7 * 86400000) break
        lista.push({
          id: `orden-liquidada-${o.id}`,
          tipo: 'ORDEN',
          severidad: 'success',
          requiereAccion: false,
          // El título dice el estado en que la orden se abre: una liquidada que
          // ya pasó el post-ciclo está «Cerrada».
          titulo: `Orden ${o.id} ${d.estado === 'CERRADA' ? 'cerrada' : 'liquidada'}`,
          texto: d.estado === 'CERRADA' ? `${nombreEntidad(o.apId)} · ${o.etfId}. Liquidó y cerró el ciclo.` : `${nombreEntidad(o.apId)} · ${o.etfId}.`,
          at,
          destino: `/ordenes/${o.id}`,
        })
        break
      case 'REGISTRADA': {
        // F09: orden a 15 min de volverse vinculante (sólo el AP dueño).
        const falta = aDate(d.vinculanteAt).getTime() - ahora.getTime()
        if (rol === 'AP' && propia && falta > 0 && falta <= 15 * 60000) {
          lista.push({
            id: `orden-vence-${o.id}`,
            tipo: 'ORDEN',
            severidad: 'info',
            requiereAccion: true,
            titulo: `Tu orden ${ref} se vuelve vinculante en ${Math.ceil(falta / 60000)} min`,
            texto: 'Después de las 18:00 ya no se puede modificar ni cancelar.',
            at: ahoraIso,
            destino: `/ordenes/${o.id}`,
          })
        }
        break
      }
      default:
    }
  })

  // — Autorizaciones (HU-0.1, S7) —
  autorizaciones.forEach((a) => {
    const ap = nombreEntidad(a.entidadId)
    if (a.estado === 'PENDIENTE_CAJA' && rol === 'CAJA') {
      lista.push({
        id: `aut-solicitada-${a.id}`,
        tipo: 'AUTORIZACION',
        severidad: 'info',
        requiereAccion: true,
        titulo: `Autorización solicitada: ${ap} en ${a.etfId}`,
        texto: `${a.solicitadaPor} pidió autorizar a ${ap} como AP de ${a.etfId}.`,
        at: a.solicitadaAt,
        destino: '/autorizaciones',
      })
    }
    if ((a.estado === 'ACTIVA' || a.estado === 'RECHAZADA') && a.resueltaAt && a.resueltaAt >= '2026-10-01') {
      if (rol === 'EMISOR' && etfsAlcance.includes(a.etfId)) {
        lista.push({
          id: `aut-resuelta-${a.id}`,
          tipo: 'AUTORIZACION',
          severidad: a.estado === 'ACTIVA' ? 'success' : 'warning',
          // Sin «Gestión de APs» (HU v2 R1, OKTA): el Emisor no tiene nada que
          // hacer en la plataforma ni una pantalla a la que ir. Es un aviso.
          requiereAccion: false,
          titulo: a.estado === 'ACTIVA' ? `Caja aprobó a ${ap} en ${a.etfId}` : `Caja rechazó la autorización de ${ap} en ${a.etfId}`,
          texto: a.estado === 'ACTIVA' ? `${ap} ya puede operar ${a.etfId}.` : `Motivo: ${a.motivo}`,
          at: a.resueltaAt,
          destino: null,
        })
      }
      if (rol === 'AP' && a.entidadId === entidad) {
        lista.push({
          id: `aut-resuelta-ap-${a.id}`,
          tipo: 'AUTORIZACION',
          severidad: a.estado === 'ACTIVA' ? 'success' : 'warning',
          requiereAccion: false,
          titulo: a.estado === 'ACTIVA' ? `Ya podés operar ${a.etfId}` : `Caja rechazó tu autorización en ${a.etfId}`,
          texto: a.estado === 'ACTIVA' ? `Caja aprobó tu autorización como AP de ${a.etfId}.` : `Motivo: ${a.motivo}`,
          at: a.resueltaAt,
          // Rechazada: no hay nada que ver en la plataforma (el motivo está en el texto).
          destino: a.estado === 'ACTIVA' ? `/pcf/${a.etfId}` : null,
        })
      }
    }
  })

  return lista
    .filter((n) => n.at && n.at <= ahoraIso)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
}
