import pesos from '../../assets/flag/Flag-pesos.svg'
import usd from '../../assets/flag/Flag-usd.svg'
import cable from '../../assets/flag/Flag-cable.svg'
import euro from '../../assets/flag/Flag-euro.svg'
import yuan from '../../assets/flag/Flag-yuan.svg'

/**
 * Flag — AUREAL 3.0
 * La bandera de moneda del kit. La usa el type `flag` del Listbox
 * (complemento del spec de Dropdown / Listbox §2: «reutilizar el
 * componente Flag, no recrear las banderas») y el Input de moneda.
 *
 * Los assets son los exportados de Figma (`src/assets/flag/`). Son
 * **los mismos en claro y en oscuro**: una bandera no cambia de color con
 * el tema, así que —a diferencia de las ilustraciones, que se insertan en
 * línea para recolorearlas— van como `<img>`. Eso además aísla los
 * `clipPath` con id fijo que trae cada SVG: inlineados, dos banderas
 * iguales en la misma página compartirían id.
 *
 * Normalizado al importar los assets: los cinco viewBox se recortaron al
 * círculo (92×92). `Flag-usd.svg` venía de 97×93 con el círculo corrido
 * 4,5px, y en una caja cuadrada salía descentrado y más chico que las
 * demás.
 */
export const FLAGS = {
  pesos: { src: pesos, label: 'Pesos', code: 'ARS' },
  usd: { src: usd, label: 'Dólar', code: 'USD' },
  cable: { src: cable, label: 'Dólar cable', code: 'CCL' },
  euro: { src: euro, label: 'Euro', code: 'EUR' },
  yuan: { src: yuan, label: 'Yuan', code: 'CNY' },
}

export const FLAG_CURRENCIES = Object.keys(FLAGS)

export default function Flag({
  currency,
  /** 21px es el tamaño de la bandera en la fila del Listbox (spec §2). */
  size = 21,
  /** Nombre accesible. Sin él la bandera es decorativa (`alt=""`): casi
   *  siempre va al lado del nombre de la moneda, y leerla dos veces
   *  —«Pesos, Pesos»— no agrega nada. */
  label,
  className = '',
  ...rest
}) {
  const flag = FLAGS[currency]
  if (!flag) return null

  return (
    <img
      className={['flag', className].filter(Boolean).join(' ')}
      src={flag.src}
      alt={label ?? ''}
      width={size}
      height={size}
      draggable={false}
      {...rest}
    />
  )
}
