import { useRef, useState } from 'react'
import Link from './Link'
import { FileIcon, UploadIcon } from './icons'

/**
 * DragAndDrop — AUREAL 3.0
 * Spec: componentes/drag-and-drop-especificacion.md (Figma 6191:9233)
 *
 * Zona de carga de archivos. Reutiliza Link (accent / small) para el CTA
 * interno (§6.1).
 *
 * §6.2: el archivo fuente solo captura los 3 estados visuales; la lógica
 * real de aceptación (dragenter/dragover/drop, validación de tipo y
 * tamaño) es de la implementación. Acá está el manejo de los eventos y
 * el estado visual; la validación se delega a `onFiles`, que recibe los
 * archivos crudos.
 *
 * §6.3: el estado hover se activa tanto por el mouse como por dragover.
 * Queda pendiente confirmar con diseño si dragover necesita un
 * tratamiento visual distinto.
 *
 * §6.4: no hay estado de "carga en progreso" ni de "éxito" documentado.
 * No se inventaron.
 */
export default function DragAndDrop({
  label = 'Descripción',
  error,
  onFiles,
  children,
  className = '',
}) {
  const [over, setOver] = useState(false)
  const inputRef = useRef(null)

  const handleDrop = (e) => {
    e.preventDefault()
    setOver(false)
    onFiles?.([...e.dataTransfer.files])
  }

  // El CTA de texto ("Subir un archivo desde tu dispositivo") no tenía
  // ningún handler: el click no hacía nada, ni abría un selector de
  // archivos. Se agrega un <input type="file"> oculto que el link
  // dispara, para que el click sea una alternativa real al drag.
  const handleBrowseClick = () => inputRef.current?.click()

  const handleFileInputChange = (e) => {
    onFiles?.([...e.target.files])
    // Permite volver a elegir el mismo archivo dos veces seguidas.
    e.target.value = ''
  }

  return (
    <div
      className={['dnd', over && 'dnd--over', error && 'dnd--error', className]
        .filter(Boolean)
        .join(' ')}
    >
      {label && <span className="dnd__label">{label}</span>}

      <div
        className="dnd__zone"
        onDragEnter={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={() => setOver(false)}
        onDrop={handleDrop}
      >
        <span className="dnd__heading">
          {/* Verificado en vivo (nodo 6191:7878, sin bloqueo de Code Connect):
              el glyph real es un documento con un "+" en la esquina
              (note_add/post_add), no la flecha de upload — esa flecha solo
              va en el ícono del Link, más abajo. El set de íconos de este
              proyecto no tiene ese glifo exacto; FileIcon es el más
              cercano disponible (documento), mucho más fiel que una flecha. */}
          <span className="dnd__icon" aria-hidden="true">
            <FileIcon />
          </span>
          Arrastrar y soltar
        </span>
        <Link
          type="accent"
          size="small"
          as="button"
          leadingIcon={<UploadIcon />}
          onClick={handleBrowseClick}
        >
          Subir un archivo desde tu dispositivo
        </Link>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="dnd__file-input"
          onChange={handleFileInputChange}
          hidden
        />
      </div>

      {/* §3.3: el mensaje va debajo del container, no adentro. */}
      {error && <span className="dnd__error">{error}</span>}

      {children && <div className="dnd__files">{children}</div>}
    </div>
  )
}
