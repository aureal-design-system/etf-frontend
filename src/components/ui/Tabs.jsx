import { useState } from 'react'

/**
 * Tabs — AUREAL 3.0
 * Spec: componentes/tabs-especificacion.md · docs/Tabs.md
 * Figma: `Tabs`, nodo 1660:3973 (4 symbols de 148×54)
 *
 * Pestañas de navegación entre vistas. El component set define UN tab
 * (no el grupo) en sus 4 estados: `default`, `hover`, `active`,
 * `disabled`. En código, `hover` es el `:hover` de CSS y `active` es la
 * pestaña seleccionada — o sea `aria-selected`, no `:active`.
 *
 * El grupo (`<Tabs>`) es una decisión de implementación: Figma solo
 * documenta el tab suelto. Se sigue el patrón ARIA de tablist/tab, con
 * navegación por flechas, que es lo que espera un lector de pantalla
 * para este componente.
 *
 * `panels` es opcional: si se pasa, cada tab controla su panel con
 * `aria-controls`; si no, `Tabs` funciona como una barra de navegación
 * pura y quien lo use decide qué renderizar con `onChange`.
 */
export default function Tabs({
  items = [],
  value,
  defaultValue,
  onChange,
  label,
  className = '',
  ...rest
}) {
  const primera = items.find((i) => !i.disabled)?.id ?? items[0]?.id
  const [interno, setInterno] = useState(defaultValue ?? primera)
  const activo = value ?? interno

  const seleccionar = (item) => {
    if (item.disabled) return
    setInterno(item.id)
    onChange?.(item.id)
  }

  /* Navegación por flechas: patrón ARIA de tablist. Salta los tabs
     deshabilitados y da la vuelta en los extremos. */
  const alTeclado = (e, i) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const habilitados = items.filter((it) => !it.disabled)
    if (!habilitados.length) return
    const actual = habilitados.findIndex((it) => it.id === items[i].id)
    const siguiente = habilitados[(actual + dir + habilitados.length) % habilitados.length]
    seleccionar(siguiente)
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={['tabs', className].filter(Boolean).join(' ')}
      {...rest}
    >
      {items.map((item, i) => {
        const esActivo = item.id === activo
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={esActivo}
            aria-controls={item.panelId}
            /* Solo el tab activo entra en el orden de tabulación: dentro
               del tablist se navega con flechas. */
            tabIndex={esActivo ? 0 : -1}
            disabled={item.disabled}
            className="tabs__tab"
            onClick={() => seleccionar(item)}
            onKeyDown={(e) => alTeclado(e, i)}
          >
            <span className="tabs__label">{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}
