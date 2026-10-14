import Tag from './Tag'
import Skeleton from './Skeleton'

/**
 * DataBox — AUREAL 3.0
 * Spec: componentes/data-box-especificacion.md (Figma 10128:2409)
 *
 * Muestra un valor numérico clave con un label flotante sobre el borde
 * superior. Es de solo lectura: §7.3 pide no darle interactividad de
 * click/hover sin confirmarlo con diseño, así que no la tiene.
 *
 * Reutiliza Tag para el indicador de variación (§7.1).
 *
 * ⚠️ El label flotante "corta" la línea del borde usando el color de
 * fondo del contenedor. Si el Data Box va sobre un fondo distinto de
 * blue-800, hay que pasarle ese color por `labelBackground` o el efecto
 * se rompe y queda un recuadro de color encima del borde (§7.2).
 *
 * §7.4: el formato del valor (separadores, decimales, moneda) no está
 * definido en el archivo fuente — se recibe ya formateado.
 */

/** §4: color de Tag por tipo de Data Box. */
const TAG_COLOR = {
  success: 'green',
  negative: 'red',
  warning: 'yellow',
  informative: 'light-blue',
}

export default function DataBox({
  type = 'default',
  label,
  value,
  /* Versión de carga: mantiene la caja y el borde del tipo, y cambia
     la etiqueta y el valor por Skeleton. */
  loading = false,
  tag,
  labelBackground,
  className = '',
  ...rest
}) {
  /* `default` es el único tipo sin Tag en Figma. Los otros cuatro lo
     traen siempre — el tipo define el color del borde Y el del Tag.

     Corregido: el layout ya no depende de si hay Tag. Verificado sobre
     los symbols, el valor va alineado a la izquierda en los 5 tipos
     (`Type=default` ubica su texto en x=8, no centrado), así que las
     clases `--with-tag`/`--default` que alternaban entre `center` y
     `space-between` desaparecieron. */
  const showTag = type !== 'default' && Boolean(tag)

  return (
    <div
      className={['databox', `databox--${type}`, className].filter(Boolean).join(' ')}
      style={labelBackground ? { '--databox-label-bg': labelBackground } : undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {label && (
        <span className="databox__label">{loading ? <Skeleton width="5rem" /> : label}</span>
      )}
      <span className="databox__value">
        {loading ? <Skeleton width="60%" height="1.5rem" /> : value}
      </span>
      {showTag && (
        <Tag color={TAG_COLOR[type]} showIcon={false}>
          {tag}
        </Tag>
      )}
    </div>
  )
}
