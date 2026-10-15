/**
 * Backdrop — AUREAL 3.0
 * Spec: componentes/backdrop-especificacion.md (Figma 19317:43341)
 *
 * La capa oscura detrás de Modal, Drawer y AvatarModal.
 *
 * §2: tres variantes documentadas — 25% con blur, 25% sin blur y 50% sin
 * blur. La combinación 50% + blur no existe en el archivo fuente; si
 * hace falta, hay que definirla con diseño. Por eso `blur` y `heavy` se
 * pueden combinar en el código pero no es una variante del kit.
 *
 * §5.4: el click cierra el overlay, que es el patrón estándar — el kit
 * no lo define. Los overlays críticos pueden no pasar `onClose`.
 */
export default function Backdrop({ opacity = 25, blur = false, onClose, className = '', ...rest }) {
  return (
    <div
      className={[
        'backdrop',
        opacity === 50 && 'backdrop--heavy',
        blur && 'backdrop--blur',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={onClose}
      {...rest}
    />
  )
}
