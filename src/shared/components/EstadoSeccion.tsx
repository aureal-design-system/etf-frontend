/**
 * EstadoSeccion — carga, vacío y error dentro de una sección (doc 02 §7).
 * Compone `Skeleton`, `EmptyState` y `ErrorState` del kit en `size="M"`
 * (dentro de un Panel, `L` tiene min-height de 920 y lo infla).
 *
 * El error muestra qué falló en lenguaje de negocio + «Reintentar»; el
 * resto de la pantalla (menú, barra) sigue funcionando.
 */
import { EmptyState, ErrorState, Skeleton } from './ui'
import { MENSAJES_ERROR, textoDeError } from '../services/errors'

export function Cargando({ lineas = 4, label = 'Cargando' }) {
  return (
    <div className="etf-cargando" aria-busy="true" role="status" aria-label={label}>
      <Skeleton lines={lineas} />
    </div>
  )
}

export function ErrorSeccion({ error, titulo = 'No pudimos cargar la información.', onReintentar, secundaria, onSecundaria }) {
  const sinConexion = error?.code === 'ETF_NETWORK'
  return (
    <ErrorState
      size="M"
      illustrationType={sinConexion ? 'no internet' : error?.code === 'ETF_FORBIDDEN' ? 'no access' : error?.code === 'ETF_NOT_FOUND' ? 'error 404' : 'error 500'}
      title={titulo}
      description={textoDeError(error) || MENSAJES_ERROR.ETF_UNKNOWN.texto}
      primaryAction={onReintentar ? 'Reintentar' : undefined}
      onPrimary={onReintentar}
      secondaryAction={secundaria}
      onSecondary={onSecundaria}
    />
  )
}

export function Vacio({ titulo, descripcion, ilustracion = 'no data', accion, onAccion, secundaria, onSecundaria, size = 'M' }) {
  return (
    <EmptyState
      size={size}
      illustrationType={ilustracion}
      title={titulo}
      description={descripcion}
      primaryAction={accion}
      onPrimary={onAccion}
      secondaryAction={secundaria}
      onSecondary={onSecundaria}
    />
  )
}
