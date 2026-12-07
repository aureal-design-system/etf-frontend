import { useCallback, useEffect, useRef, useState } from 'react'
import ActionIcon from './ActionIcon'
import Backdrop from './Backdrop'
import Button from './Button'
import Divider from './Divider'
import Link from './Link'
import Slider from './Slider'
import useOverlayEffects from './useOverlayEffects'
import useSalida from './useSalida'
import { ChevronDownIcon, CloseIcon, DashIcon, PersonIcon, PlusIcon, RotateCcwIcon, RotateCwIcon } from './icons'
import sinAvatar from '../../assets/avatar/sin-avatar.svg'
import avatar1 from '../../assets/avatar/avatar1.svg'
import avatar2 from '../../assets/avatar/avatar2.svg'
import avatar3 from '../../assets/avatar/avatar3.svg'
import avatar4 from '../../assets/avatar/avatar4.svg'
import avatar5 from '../../assets/avatar/avatar5.svg'
import avatar6 from '../../assets/avatar/avatar6.svg'
import avatar7 from '../../assets/avatar/avatar7.svg'
import avatar8 from '../../assets/avatar/avatar8.svg'
import avatar9 from '../../assets/avatar/avatar9.svg'

/**
 * Sistema Avatar — AUREAL 3.0
 * Spec: componentes/avatar-especificacion.md
 * Nodes: AvatarButton 5535:7960 · AvatarModal 5530:3634
 * Ver también: docs/Avatar.md
 *
 * AvatarButton es el trigger de 40px del header; AvatarModal es el flujo
 * de 3 pasos (§8.1: un único modal con estado interno, no tres modales).
 *
 * Componentes internos de este archivo (ninguno tiene export propio —
 * viven acá porque solo tienen sentido dentro del flujo del Avatar):
 *   - AvatarButton         → trigger de 40px, exportado, usado en Header.
 *   - AVATARES             → los 9 avatares predefinidos, con su asset (línea ~76).
 *   - AvatarModal           → el modal de 3 pasos, exportado:
 *       · step="select"    → avatar-grid (9 opciones) + Divider + avatar-selector
 *                             (slot "Elegí tu foto" con <input type="file"> oculto).
 *       · step="selected"  → igual, con la miniatura de la foto ya elegida en el slot.
 *       · step="edit"      → avatar-crop (máscara + 4 corner-guides) + controles de
 *                             rotación (RotateCcwIcon/RotateCwIcon) + 2 Slider (Zoom, Nivelar).
 *
 * §2.1: el border-radius de 72.025px del archivo fuente es un artefacto
 * de exportación de Figma. Se usa el token de radio completo.
 *
 * §8.5 y §6: el recorte es real, sin librería externa. La foto se
 * posiciona con una única matriz CSS —`translate(pan) rotate(θ)
 * scale(k)`— y al guardar se reproduce esa misma matriz sobre un
 * `<canvas>` de 280px recortado en círculo, que es el diámetro de la
 * máscara. O sea: lo que se ve dentro del círculo es exactamente lo que
 * se guarda. `onSave` recibe un data URL PNG ya recortado, no la foto
 * original. Las cuatro operaciones del flujo están implementadas:
 *
 *   · subir      → <input type="file"> real (JPG/PNG/BMP, 1MB).
 *   · arrastrar  → pointer events sobre la máscara, con límite para que
 *                  la foto nunca deje un hueco dentro del círculo.
 *   · zoom       → dos Action Icon (± un paso de 10) y el Slider, los
 *                  tres sobre el mismo valor: 0→1x, 100→3x.
 *   · rotar      → ±90° con los dos botones, más "Nivelar" para el
 *                  ajuste fino (−45°…+45°). Se suman en un solo ángulo.
 *
 * Corrección de funcionamiento: `AvatarButton` en `Header.jsx` no tenía
 * `onClick` ni estado — el click no abría nada. Se agregó la prop
 * `floating` acá (Backdrop + `useOverlayEffects`, mismo patrón que Modal
 * y Drawer: Escape, foco atrapado, scroll bloqueado, foco devuelto al
 * botón al cerrar) para que `Header` pueda abrir un AvatarModal real
 * como overlay centrado en pantalla. Con `floating={false}` (default, el
 * uso de esta página de documentación) el modal se sigue embebiendo en
 * el flujo de la página, sin overlay ni backdrop.
 */
export function AvatarButton({ image, active = false, label = 'Tu perfil', className = '', ...rest }) {
  return (
    <button
      type="button"
      className={['avatar-btn', active && 'avatar-btn--active', className].filter(Boolean).join(' ')}
      aria-label={label}
      {...rest}
    >
      <img className="avatar-btn__image" src={image || sinAvatar} alt="" />
    </button>
  )
}

/**
 * §4: los 9 avatares predefinidos, ya exportados como asset individual
 * (src/assets/avatar/avatar1.svg … avatar9.svg, §8.4 avisa que la
 * cantidad real la define producto).
 */
const AVATARES = [
  { nombre: 'Tendencia', src: avatar1 },
  { nombre: 'Acuerdo', src: avatar2 },
  { nombre: 'Global', src: avatar3 },
  { nombre: 'Banco', src: avatar4 },
  { nombre: 'Velas', src: avatar5 },
  { nombre: 'Balanza', src: avatar6 },
  { nombre: 'Campana', src: avatar7 },
  { nombre: 'Torta', src: avatar8 },
  { nombre: 'Calculadora', src: avatar9 },
]

/* Diámetro del círculo de recorte, en px: el `radial-gradient` de la
   máscara usa `circle 8.75rem` = 140px de radio (ver avatar.css). */
const DIAMETRO = 280

const TIPOS_VALIDOS = ['image/jpeg', 'image/png', 'image/bmp']
const TAMANO_MAXIMO = 1024 * 1024 // 1 MB

export function AvatarModal({
  step: initialStep = 'select',
  /* Foto inicial. En el uso real la pone el <input type="file">; sirve
     para mostrar el paso de edición ya cargado (documentación). */
  photo = null,
  onClose,
  onSave,
  floating = false,
  backdrop = true,
  className = '',
  ...rest
}) {
  const [step, setStep] = useState(initialStep)
  const [picked, setPicked] = useState(null)
  const [foto, setFoto] = useState(photo)
  const [zoom, setZoom] = useState(0)
  const [nivel, setNivel] = useState(50)
  // Los botones de rotar no tenían handler ni estado: el click no hacía
  // nada. Se acumula en grados y se envuelve con módulo 360 para que
  // 350° + 20° dé 10°, no 370° (mismo criterio que pide la auditoría).
  const [rotacion, setRotacion] = useState(0)
  // Desplazamiento de la foto dentro del círculo, en px de pantalla.
  const [pan, setPan] = useState({ x: 0, y: 0 })
  // Tamaño natural de la foto; hace falta para la escala base y para el
  // canvas de exportación.
  const [medida, setMedida] = useState(null)
  const [arrastrando, setArrastrando] = useState(false)
  const fileInputRef = useRef(null)
  const panelRef = useRef(null)
  const imagenRef = useRef(null)
  const arrastreRef = useRef(null)

  const isEdit = step === 'edit'

  /* Validación del archivo (checklist: JPG, PNG o BMP, máximo 1MB). El
     `accept` del input sólo filtra el diálogo del sistema operativo —se
     puede elegir «Todos los archivos»— y no cubre lo que llega arrastrado,
     así que se valida acá. El error se muestra junto a los requisitos y
     se anuncia (`role="alert"`). */
  const [error, setError] = useState(null)
  // Mientras la foto elegida se decodifica, Guardar espera.
  const [procesando, setProcesando] = useState(false)
  const [soltando, setSoltando] = useState(false)
  const hayFoto = Boolean(foto)
  const seleccionValida = hayFoto || Boolean(picked)
  const rotar = (delta) => setRotacion((r) => (r + delta + 360) % 360)

  /* Escala base: la mínima que hace que la foto cubra el círculo entero,
     para que nunca quede un hueco. El Slider multiplica sobre eso. */
  const escalaBase = medida ? Math.max(DIAMETRO / medida.ancho, DIAMETRO / medida.alto) : 1
  const factorZoom = 1 + (zoom / 100) * 2 // 0 → 1x, 100 → 3x
  const escala = escalaBase * factorZoom
  // "Nivelar" es el ajuste fino: el centro del slider es 0°.
  const anguloFino = (nivel - 50) * 0.9 // −45°…+45°
  const angulo = rotacion + anguloFino

  /* Cuánto se puede arrastrar sin descubrir el círculo. Con la foto
     rotada, el lado útil es el de la caja alineada al eje, así que se
     usa el menor de los dos semiejes proyectados. */
  const limitePan = () => {
    if (!medida) return { x: 0, y: 0 }
    const rad = (angulo * Math.PI) / 180
    const c = Math.abs(Math.cos(rad))
    const s = Math.abs(Math.sin(rad))
    const w = medida.ancho * escala
    const h = medida.alto * escala
    return {
      x: Math.max(0, (w * c + h * s - DIAMETRO) / 2),
      y: Math.max(0, (w * s + h * c - DIAMETRO) / 2),
    }
  }

  const acotar = useCallback((p) => {
    const lim = limitePan()
    return {
      x: Math.min(lim.x, Math.max(-lim.x, p.x)),
      y: Math.min(lim.y, Math.max(-lim.y, p.y)),
    }
  })

  // Al cambiar el zoom o el ángulo, el límite cambia: hay que reacotar.
  useEffect(() => {
    if (medida) setPan((p) => acotar(p))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, rotacion, nivel, medida])

  const onPointerDown = (e) => {
    if (!foto) return
    arrastreRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y }
    e.currentTarget.setPointerCapture(e.pointerId)
    setArrastrando(true)
  }
  const onPointerMove = (e) => {
    if (!arrastreRef.current) return
    setPan(acotar({ x: e.clientX - arrastreRef.current.x, y: e.clientY - arrastreRef.current.y }))
  }
  const soltar = () => {
    arrastreRef.current = null
    setArrastrando(false)
  }

  const cambiarZoom = (delta) => setZoom((z) => Math.min(100, Math.max(0, z + delta)))

  /* Reproduce la matriz CSS sobre un canvas del tamaño del círculo y
     devuelve el PNG recortado. El orden importa: en CSS,
     `translate(...) rotate(...) scale(...)` aplica scale primero, así que
     acá se encadena en el mismo orden. */
  const recortar = () => {
    const img = imagenRef.current
    if (!img || !medida) return null
    const lienzo = document.createElement('canvas')
    lienzo.width = DIAMETRO
    lienzo.height = DIAMETRO
    const ctx = lienzo.getContext('2d')
    ctx.beginPath()
    ctx.arc(DIAMETRO / 2, DIAMETRO / 2, DIAMETRO / 2, 0, Math.PI * 2)
    ctx.clip()
    ctx.translate(DIAMETRO / 2 + pan.x, DIAMETRO / 2 + pan.y)
    ctx.rotate((angulo * Math.PI) / 180)
    ctx.scale(escala, escala)
    ctx.drawImage(img, -medida.ancho / 2, -medida.alto / 2)
    try {
      return lienzo.toDataURL('image/png')
    } catch {
      // Una foto de otro origen marca el canvas como "tainted". Es un
      // caso de la documentación, no del uso real (ahí la imagen viene
      // de un File del usuario), así que se guarda la foto sin recortar.
      return foto
    }
  }

  // Igual que Modal/Drawer: mientras `floating` (uso real, disparado
  // desde AvatarButton) cierra con Escape, atrapa el foco, bloquea el
  // scroll del body y devuelve el foco al botón al cerrarse. En la
  // página de documentación (`floating={false}`, embebido en el flujo
  // para mostrar los 3 pasos uno debajo del otro) el hook queda inerte.
  // Mismo modal estándar del DS: entra y sale con los tiempos del Modal.
  const { saliendo, cerrar } = useSalida(onClose, floating ? 200 : 0)
  useOverlayEffects(panelRef, cerrar, floating)

  // "Elegí tu foto" y el slot de la izquierda describían formatos y
  // tamaño máximo pero no abrían ningún selector de archivos real: el
  // click no hacía nada. Se agrega un <input type="file"> oculto, en la
  // misma línea que ya se corrigió en Drag and Drop.
  const abrirSelector = () => fileInputRef.current?.click()

  const cargarArchivo = (file) => {
    if (!file) return
    const tipoValido = TIPOS_VALIDOS.includes(file.type) || /\.(jpe?g|png|bmp)$/i.test(file.name)
    if (!tipoValido) {
      setError('El archivo tiene que ser JPG, PNG o BMP.')
      return
    }
    if (file.size > TAMANO_MAXIMO) {
      setError(`La imagen pesa ${(file.size / 1048576).toFixed(1).replace('.', ',')} MB: el máximo es 1 MB.`)
      return
    }
    setError(null)
    setProcesando(true)
    setFoto(URL.createObjectURL(file))
    setStep('selected')
  }

  const onFotoElegida = (e) => {
    cargarArchivo(e.target.files?.[0])
    e.target.value = ''
  }

  // Arrastrar y soltar sobre el área de carga.
  const alArrastrar = (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return
    e.preventDefault()
    setSoltando(true)
  }
  const alSoltar = (e) => {
    e.preventDefault()
    setSoltando(false)
    cargarArchivo(e.dataTransfer?.files?.[0])
  }

  const panel = (
    <div
      className={[
        'avatar-modal',
        isEdit && 'avatar-modal--edit',
        floating && 'avatar-modal--floating',
        saliendo && 'avatar-modal--saliendo',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="dialog"
      aria-modal={floating}
      aria-label={isEdit ? 'Ajustar la imagen' : 'Elegí tu avatar'}
      tabIndex={-1}
      ref={panelRef}
      {...rest}
    >
      <header className="avatar-modal__header">
        <h3 className="avatar-modal__title">{isEdit ? 'Ajustar la imagen' : 'Elegí tu avatar'}</h3>
        <ActionIcon size={20} icon={<CloseIcon />} label="Cerrar" onClick={cerrar} />
      </header>

      <div className="avatar-modal__body">
        {isEdit ? (
          <>
            <div
              className={['avatar-crop', arrastrando && 'avatar-crop--arrastrando']
                .filter(Boolean)
                .join(' ')}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={soltar}
              onPointerCancel={soltar}
            >
              {foto && (
                <img
                  ref={imagenRef}
                  className="avatar-crop__image"
                  src={foto}
                  alt=""
                  draggable={false}
                  onLoad={(e) =>
                    setMedida({
                      ancho: e.currentTarget.naturalWidth,
                      alto: e.currentTarget.naturalHeight,
                    })
                  }
                  style={{
                    /* El -50% centra la foto en el círculo; el resto es
                       la misma matriz que reproduce el canvas. */
                    transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) rotate(${angulo}deg) scale(${escala})`,
                  }}
                />
              )}
              <div className="avatar-crop__mask" />
              <span className="avatar-crop__corner avatar-crop__corner--tl" />
              <span className="avatar-crop__corner avatar-crop__corner--tr" />
              <span className="avatar-crop__corner avatar-crop__corner--bl" />
              <span className="avatar-crop__corner avatar-crop__corner--br" />
            </div>
            <div className="avatar-modal__rotate">
              <ActionIcon
                size={24}
                icon={<RotateCcwIcon />}
                label="Rotar 90° a la izquierda"
                onClick={() => rotar(-90)}
              />
              <ActionIcon
                size={24}
                icon={<RotateCwIcon />}
                label="Rotar 90° a la derecha"
                onClick={() => rotar(90)}
              />
            </div>
            <div className="avatar-modal__zoom">
              <ActionIcon
                size={20}
                icon={<DashIcon />}
                label="Alejar"
                disabled={zoom === 0}
                onClick={() => cambiarZoom(-10)}
              />
              <Slider label="Zoom" value={zoom} onChange={setZoom} />
              <ActionIcon
                size={20}
                icon={<PlusIcon />}
                label="Acercar"
                disabled={zoom === 100}
                onClick={() => cambiarZoom(10)}
              />
            </div>
            <Slider label="Nivelar" value={nivel} onChange={setNivel} />
          </>
        ) : (
          <>
            <div className="avatar-grid">
              {AVATARES.map((avatar) => (
                <button
                  type="button"
                  key={avatar.nombre}
                  className="avatar-grid__option"
                  aria-pressed={picked === avatar}
                  aria-label={avatar.nombre}
                  onClick={() => setPicked(avatar)}
                >
                  <img className="avatar-grid__image" src={avatar.src} alt="" />
                </button>
              ))}
            </div>
            <Divider />
            <div className="avatar-selector">
              <button
                type="button"
                className={['avatar-selector__slot', soltando && 'avatar-selector__slot--soltando']
                  .filter(Boolean)
                  .join(' ')}
                aria-label={hayFoto ? 'Ajustar la foto' : 'Elegí tu foto'}
                aria-busy={procesando || undefined}
                onClick={() => (step === 'selected' ? setStep('edit') : abrirSelector())}
                onDragOver={alArrastrar}
                onDragEnter={alArrastrar}
                onDragLeave={() => setSoltando(false)}
                onDrop={alSoltar}
              >
                {foto ? (
                  <img
                    className="avatar-selector__preview"
                    src={foto}
                    alt=""
                    onLoad={() => setProcesando(false)}
                    onError={() => {
                      setProcesando(false)
                      setFoto(null)
                      setStep('select')
                      setError('No se pudo leer la imagen. Probá con otro archivo.')
                    }}
                  />
                ) : step === 'selected' ? (
                  <PersonIcon />
                ) : (
                  <PlusIcon />
                )}
              </button>
              <span className="avatar-selector__text">
                {/* Corregido: agregado el ícono chevron-down (16px) que
                    precede al texto — confirmado en vivo (nodo 5530:3634,
                    prop `leftIcon16Px` del Link real, siempre presente en
                    los 3 pasos). Antes solo se mostraba el texto. */}
                <Link
                  type="accent"
                  size="small"
                  as="button"
                  leadingIcon={<ChevronDownIcon width={16} height={16} />}
                  onClick={abrirSelector}
                >
                  Elegí tu foto
                </Link>
                <span className="avatar-selector__formats">Formatos válidos: JPG, PNG, BMP</span>
                <span className="avatar-selector__formats">Tamaño máximo: 1MB</span>
                {error && (
                  <span className="avatar-selector__error" role="alert">
                    {error}
                  </span>
                )}
              </span>
            </div>
          </>
        )}
      </div>

      {/* §8.2: el spec no distingue el comportamiento de "Guardar" entre
          pasos (el texto es el mismo). Se corrige la funcionalidad: antes
          "Guardar" solo cerraba el modal sin devolver ningún dato — la
          foto propia recortada o el avatar predefinido elegido se
          perdían. Ahora se propagan a `onSave` (prioridad a la foto
          propia sobre el avatar de la grilla, ya que es el paso más
          avanzado del flujo) para que quien use el modal pueda aplicar
          la selección real. */}
      {/* Fuera de los pasos: «Cambiar» lo abre también desde la edición. */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/bmp"
        hidden
        onChange={onFotoElegida}
      />

      <footer className="avatar-modal__footer">
        {/* Con una foto cargada, el botón de la izquierda pasa a «Cambiar»
            (elegir otra); sin foto es «Cancelar». Guardar sólo se habilita
            con una selección válida —un avatar de la grilla o una foto ya
            procesada—: no se puede guardar sin ver el resultado. */}
        {hayFoto ? (
          <Button type="secondary" size="small" onClick={abrirSelector}>
            Cambiar
          </Button>
        ) : (
          <Button type="secondary" size="small" onClick={cerrar}>
            Cancelar
          </Button>
        )}
        <Button
          type="primary"
          size="small"
          disabled={!seleccionValida || procesando}
          onClick={() => {
            /* En el paso de edición se guarda el recorte real, no la
               foto original: es lo que se ve dentro del círculo. */
            onSave?.((isEdit && recortar()) || foto || picked?.src || null)
            cerrar()
          }}
        >
          Guardar
        </Button>
      </footer>
    </div>
  )

  if (!floating) return panel

  return (
    <>
      {backdrop && (
        <Backdrop opacity={50} onClose={cerrar} className={saliendo ? 'backdrop--saliendo' : ''} />
      )}
      {panel}
    </>
  )
}
