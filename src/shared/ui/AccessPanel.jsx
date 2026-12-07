import { useState } from 'react'
import ActionIcon from './ActionIcon'
import Badge from './Badge'
import Modal from './Modal'
import Skeleton from './Skeleton'
import TextoRecortado from './TextoRecortado'
import CircularButton from './CircularButton'
import { ChevronRightIcon, FileIcon, InfoIcon, OpenInNewIcon, RotateCcwIcon, WarningIcon } from './icons'

/**
 * AccessPanel — AUREAL 3.0
 * Spec: componentes/access-panel-especificacion.md (Figma 14871:1533)
 * Nodes verificados en vivo: contenedor 14871:1533, _AccessPanelAnimation
 * 9476:3319 (composición completa con Header+lista), _Item 9507:2376
 * (default/hover con la estructura interna exacta).
 *
 * Panel con lista scrolleable de avisos/comunicados de la plataforma.
 * Reutiliza Action Icon 20px (accent), Circular Button tertiary/medium,
 * Scrollbar y Badge system/XS en vez de reimplementarlos (§9.5).
 *
 * El Divider entre ítems se implementa como `border-block-end` del
 * propio ítem, no como componente hijo: en Figma está en `y=100`, o sea
 * es el borde inferior del ítem de 100px, no contenido que sume alto
 * (con el <Divider> como hijo cada fila medía 101px y las 10 acumulaban
 * 10px de deriva). Ver access-panel.css.
 *
 * Geometría verificada sobre `19409:87068` → `_AccessPanelAnimation`
 * (9532:2970): panel 544×678, header 94px, lista 500px con scroll,
 * ítems de 100px. Las tres sumas cierran exactas — ver el CSS.
 *
 * ⚠️ El node ID está agrupado junto a los componentes de Avatar en
 * Figma, pero el spec aclara que no tiene relación funcional con ese
 * sistema (§9.4).
 *
 * ── TEMA ───────────────────────────────────────────────────────────
 *
 * Figma trae el componente en claro (21509:12640) y en oscuro
 * (14871:1533): mismos nodos, misma geometría, sólo cambian los colores.
 * Los dos están implementados con los tokens del propio componente
 * (`access panel/background`, `/typography`, `/icon`, `/icon/accent`,
 * cada uno con su valor por modo), que siguen al tema del sistema
 * (`data-theme` en el `<html>`).
 *
 * `theme` fuerza uno para esta instancia sin tocar el tema global de la
 * plataforma — hace falta porque varias pantallas pintan superficies
 * oscuras con el tema claro activo. Como el tema va en un `data-theme`,
 * también alcanza con marcarlo en cualquier contenedor de arriba.
 *
 * El panel NO trae un selector de tema adentro: taparía el header, que es
 * parte del diseño, y haría pensar que cada componente del kit viene con
 * su propio switch. Para alternar los modos en una demo está `ThemeScope`
 * (src/components/docs/ThemeScope.jsx), que pone el control afuera del
 * preview. Ver access-panel.css y docs/Access Panel.md §7.
 *
 * §9.1: el Header es un `motion.div` en el archivo fuente — tiene una
 * animación de entrada que no quedó capturada en el análisis estático y
 * hay que extraerla de Figma antes de darla por completa. No se inventó.
 *
 * Corrección: la capa se llama "Ico-error" en Figma, pero el asset SVG
 * que contiene es el glifo de "info" (círculo con un punto y una barra),
 * relleno en #fdfdfd — no un ícono de error. Es un layer mal nombrado en
 * el archivo fuente, no una instrucción de color: antes se usaba
 * ErrorIcon en rojo, ahora InfoIcon en el color de texto primario.
 *
 * Corrección: en vivo (nodo 9476:3319, prop showButtons) apareció una
 * fila opcional de 3 Circular Button tertiary/medium (40px) en el
 * header, apagada por defecto en el propio archivo fuente. Los 3 íconos
 * del kit son "contract" (documento/contrato), "open in new" (enlace
 * externo) y un ícono de refresh/globo sin equivalente exacto en el set
 * de este proyecto — se usa RotateCcwIcon como reemplazo más cercano,
 * igual que otros placeholders de ícono ya documentados en el proyecto.
 * El comportamiento de click no está definido en el archivo fuente: se
 * expone como callbacks opcionales que no hacen nada si no se pasan.
 *
 * ── DETALLE, LECTURA Y ANIMACIÓN (checklist de conformidad v1.0) ──
 *
 *   · Al seleccionar un ítem —la fila o su chevron, con mouse o con
 *     Enter desde el teclado— se abre el DETALLE en un Modal XL: título,
 *     fecha y el contenido completo (`item.content`, o la descripción si
 *     no hay). El pie trae «Anterior» y «Siguiente», que recorren las
 *     comunicaciones sin volver a la lista; en los extremos se
 *     deshabilitan. `showDetail={false}` lo apaga para la pantalla que
 *     resuelve el detalle por su cuenta con `onItemClick`.
 *   · Abrir un ítem lo marca como leído: el punto teal desaparece. Se
 *     sigue la convención (el punto marca NO leído); el documento lo
 *     describe al revés en un lugar — inconsistencia 1 del checklist.
 *   · La fecha se muestra u oculta por ítem (`showDate: false`).
 *   · La entrada corre una sola vez, al montar: contenedor, encabezado e
 *     ítems escalonados (120ms + 40ms × índice, con tope en el 7.º), el
 *     punto de no leído junto con su ítem y la scrollbar al final.
 *     Re-renderizar, scrollear o volver a ver el panel no la repite.
 *
 * Antes el chevron de cada ítem no hacía nada: su `onClick` descartaba
 * los clicks que venían de `.action-icon`, que eran justamente los
 * suyos, y la fila también los descartaba.
 *
 * `item.statusIcon` — agregado (opcional, retrocompatible): `'info'`
 * (default, el glifo de siempre) o `'warning'`, un triángulo de
 * advertencia en el color de ícono warning del kit (`--alert-icon-warning`).
 * Lo pide el frame "Home BYMA POINT" (Figma `vY1RPJ43TeveHI887V9Zl7`, nodo
 * 6094:18201): el ítem "AVISO - Mantenimiento programado…" de InfoBYMA.
 * Sólo se muestra con `showStatusIcon`.
 */
export default function AccessPanel({
  title,
  description,
  items = [],
  /* Versión de carga: `loading` dibuja 4 ítems de Skeleton con la misma
     geometría (título, fecha, descripción y chevron) para que el panel no
     cambie de alto cuando llega la respuesta. */
  loading = false,
  onItemClick,
  /** El detalle en Modal XL al seleccionar un ítem. */
  showDetail = true,
  showHeaderActions = false,
  onContractClick,
  onOpenExternalClick,
  onRefreshClick,
  /* `auto` hereda el tema del ancestro más cercano que lo marque —el
     `<html>`, o el contenedor de una demo—; `light` y `dark` lo fuerzan
     para esta instancia sin tocar el global. */
  theme = 'auto',
  className = '',
  ...rest
}) {
  // Índice del ítem abierto en el detalle, o null.
  const [abierto, setAbierto] = useState(null)
  // Ítems ya abiertos en esta sesión: pierden el punto de no leído.
  const [leidos, setLeidos] = useState(() => new Set())
  const clave = (item, i) => `${item.title}-${i}`

  const abrir = (item, i) => {
    setLeidos((prev) => new Set(prev).add(clave(item, i)))
    onItemClick?.(item)
    if (showDetail) setAbierto(i)
  }

  const irA = (i) => {
    const item = items[i]
    if (!item) return
    setLeidos((prev) => new Set(prev).add(clave(item, i)))
    setAbierto(i)
  }

  const detalle = abierto !== null ? items[abierto] : null

  return (
    <>
    <div
      className={['access-panel', className].filter(Boolean).join(' ')}
      /* El tema va como `data-theme` y no sólo como clase: así lo heredan
         los componentes de adentro —el Scrollbar de la lista, sin ir más
         lejos— sin que el panel tenga que redeclarar sus tokens. */
      data-theme={theme === 'auto' ? undefined : theme}
      {...rest}
    >
      <header className="access-panel__header">
        <div className="access-panel__header-text">
          <h3 className="access-panel__title">{title}</h3>
          {description && <p className="access-panel__subtitle">{description}</p>}
        </div>
        {showHeaderActions && (
          <div className="access-panel__header-actions">
            <CircularButton type="tertiary" size="medium" icon={<FileIcon />} label="Ver contrato" onClick={onContractClick} />
            <CircularButton type="tertiary" size="medium" icon={<OpenInNewIcon />} label="Abrir en ventana nueva" onClick={onOpenExternalClick} />
            <CircularButton type="tertiary" size="medium" icon={<RotateCcwIcon />} label="Actualizar" onClick={onRefreshClick} />
          </div>
        )}
      </header>

      <div className="access-panel__list scrollbar" aria-busy={loading || undefined}>
        {loading &&
          Array.from({ length: 4 }, (_, i) => (
            <article className="access-panel__item" key={`cargando-${i}`}>
              <div className="access-panel__item-top">
                <h4 className="access-panel__item-title">
                  <Skeleton width="12rem" />
                </h4>
                <span className="access-panel__item-date">
                  <Skeleton width="7rem" />
                </span>
              </div>
              <div className="access-panel__item-bottom">
                <p className="access-panel__item-text">
                  <Skeleton lines={2} />
                </p>
                <Skeleton variant="circle" width="1.25rem" />
              </div>
            </article>
          ))}
        {!loading &&
          items.map((item, i) => (
          /* Toda la fila es el área de click, no sólo el chevron: es lo
             que espera quien la ve, y el objetivo de 20px del Action
             Icon es chico para el mouse. El Action Icon sigue siendo el
             control accesible —con su label y su foco—, así que esto es
             un blanco redundante, no el único.

             El escalonado de la entrada va en `--ap-orden`: 120ms + 40ms
             por índice, con tope en el 7.º (360ms) — del 8.º en adelante
             entran todos juntos con él. */
          <article
            className="access-panel__item"
            key={clave(item, i)}
            style={{ '--ap-orden': Math.min(i, 6) }}
            onClick={(e) => {
              /* El chevron abre por su cuenta y su click burbujea hasta
                 acá: sin esto la fila lo abriría dos veces. */
              if (e.target.closest?.('.action-icon')) return
              abrir(item, i)
            }}
          >
            {/* §5.4: el punto de no leído reutiliza Badge system/XS. */}
            {item.unread && !leidos.has(clave(item, i)) && (
              <span className="access-panel__unread">
                <Badge type="system" size="xs" state="teal" />
              </span>
            )}
            <div className="access-panel__item-top">
              {/* §5.1: la presencia del ícono es inconsistente en el
                  archivo fuente — se expone como prop opcional. */}
              {item.showStatusIcon && (
                <span
                  className={[
                    'access-panel__status-icon',
                    item.statusIcon === 'warning' && 'access-panel__status-icon--warning',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-hidden="true"
                >
                  {item.statusIcon === 'warning' ? <WarningIcon /> : <InfoIcon />}
                </span>
              )}
              {/* Una sola línea: un título de dos renglones empujaba la
                  fila y el alto de la lista dejaba de ser previsible. El
                  resto se lee en el tooltip, que sólo se monta si está
                  realmente cortado. */}
              <h4 className="access-panel__item-title">
                <TextoRecortado>{item.title}</TextoRecortado>
              </h4>
              {item.showDate !== false && (item.date || item.time) && (
                <span className="access-panel__item-date">
                  {[item.date, item.time].filter(Boolean).join(' - ')}
                </span>
              )}
            </div>
            <div className="access-panel__item-bottom">
              <p className="access-panel__item-text">{item.description}</p>
              {/* `actionIcon/accent/default` (#00b6b8) — el chevron del
                  ítem es accent, no base. Confirmado en
                  get_variable_defs sobre el nodo del panel. */}
              <ActionIcon
                type="accent"
                size={20}
                icon={<ChevronRightIcon />}
                label={`Ver detalle de ${item.title}`}
                aria-haspopup={showDetail ? 'dialog' : undefined}
                onClick={() => abrir(item, i)}
              />
            </div>
            </article>
          ))}
      </div>
    </div>

    {/* — Detalle — Modal XL contiguo a la lista: la lista queda detrás,
        y Anterior / Siguiente recorren las comunicaciones sin volver a
        ella. Cambiar de ítem anima SÓLO el cuerpo (motion.fast, ease
        standard): el modal no vuelve a entrar. */}
    {detalle && (
      <Modal
        size="XL"
        title={detalle.title}
        subtitle={[detalle.date, detalle.time].filter(Boolean).join(' - ') || undefined}
        secondaryAction="Anterior"
        primaryAction="Siguiente"
        secondaryDisabled={abierto === 0}
        primaryDisabled={abierto === items.length - 1}
        onSecondary={() => irA(abierto - 1)}
        onPrimary={() => irA(abierto + 1)}
        onClose={() => setAbierto(null)}
        className="access-panel-detalle"
      >
        <div className="access-panel-detalle__cuerpo" key={abierto}>
          {detalle.content ?? <p>{detalle.description}</p>}
        </div>
      </Modal>
    )}
    </>
  )
}
