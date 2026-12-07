/**
 * Slider — AUREAL 3.0
 * Spec: componentes/avatar-especificacion.md §5 (Figma 5515:6854)
 *
 * Se apoya en <input type="range">: drag, teclado y accesibilidad son
 * nativos. El relleno del track se dibuja con un gradiente hasta el
 * valor actual, que se pasa al CSS como --slider-progress.
 */
export default function Slider({
  label,
  value = 50,
  min = 0,
  max = 100,
  onChange,
  className = '',
  readOnly = false,
  ...rest
}) {
  const progress = ((value - min) / (max - min)) * 100

  return (
    <div className={['slider', className].filter(Boolean).join(' ')}>
      {label && <span className="slider__label">{label}</span>}
      <input
        type="range"
        className="slider__input"
        style={{
          '--slider-progress': `${progress}%`,
          // El atributo HTML `readonly` no tiene efecto sobre
          // input[type=range] (no está en la lista de tipos que lo
          // soportan), así que un thumb "de solo lectura" seguía siendo
          // arrastrable con mouse y teclado. Se bloquea la interacción
          // explícitamente para que las posiciones estáticas del kit
          // (0/25/50/75/100%) sean realmente estáticas.
          ...(readOnly ? { pointerEvents: 'none' } : null),
        }}
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange?.(Number(e.target.value))}
        aria-label={label}
        readOnly={readOnly}
        tabIndex={readOnly ? -1 : undefined}
        {...rest}
      />
    </div>
  )
}
