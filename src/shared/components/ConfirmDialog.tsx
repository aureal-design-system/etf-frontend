/**
 * ConfirmDialog — revisión antes de lo vinculante (README principio 5,
 * doc 02 §6): foco atrapado, Escape cierra y el foco vuelve al
 * disparador (los resuelve el `Modal` del kit).
 *
 * Reglas de la doc (doc 03 §8): un error de la acción NO cierra el
 * diálogo — lo muestra adentro con un `Alert` y conserva lo cargado.
 *
 * `tipo` de feedback (`warning` · `error` · `success`) sólo en size S
 * (spec del Modal §1); el resto usa `default`.
 */
import type { ReactNode } from 'react'
import { Alert, Modal } from '../ui'
import { textoDeError } from '../../core/http/errors'

export default function ConfirmDialog({
  titulo,
  subtitulo,
  size = 'S',
  tipo = 'default',
  confirmar,
  cancelar = 'Volver',
  destructivo = false,
  cargando = false,
  deshabilitado = false,
  error = null,
  onConfirmar,
  onCerrar,
  children,
}: {
  titulo: ReactNode
  subtitulo?: ReactNode
  size?: 'S' | 'M' | 'L'
  tipo?: string
  confirmar: string
  cancelar?: string
  destructivo?: boolean
  cargando?: boolean
  deshabilitado?: boolean
  error?: any
  onConfirmar: () => void
  onCerrar: () => void
  children?: ReactNode
}) {
  return (
    <Modal
      size={size}
      type={size === 'S' ? tipo : 'default'}
      title={titulo}
      subtitle={subtitulo}
      showIcon={false}
      primaryAction={confirmar}
      secondaryAction={cancelar}
      primaryType={destructivo ? 'error' : 'primary'}
      primaryLoading={cargando}
      primaryDisabled={deshabilitado}
      secondaryDisabled={cargando}
      onPrimary={onConfirmar}
      onSecondary={onCerrar}
      onClose={cargando ? () => {} : onCerrar}
      className="etf-dialogo"
    >
      <div className="etf-dialogo__cuerpo">
        {error && (
          <Alert feedback="error" size="large" title="No se pudo completar" description={textoDeError(error)} closeIcon={false} />
        )}
        {children}
      </div>
    </Modal>
  )
}
