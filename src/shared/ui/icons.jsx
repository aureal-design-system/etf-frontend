/**
 * Íconos del sistema.
 *
 * ⚠️ Placeholders. Las especificaciones (alert §8, breadcrumb §7.2) indican
 * que los SVG reales deben exportarse desde Figma con `download_assets` —
 * no se pueden reconstruir por especificación textual. Estos trazos son
 * stand-ins con la geometría correcta (24px / 16px de contenedor) para que
 * el layout sea fiel; reemplazar el `path` cuando lleguen los assets.
 */

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
  width: '100%',
  height: '100%',
}

export const CheckCircleIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8 12 2.5 2.5L16 9.5" />
  </svg>
)

export const ErrorIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m9 9 6 6M15 9l-6 6" />
  </svg>
)

export const InfoIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 7.75v.5" />
  </svg>
)

export const WarningIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 4 2.5 20h19L12 4Z" />
    <path d="M12 10v4.5M12 17.5v.5" />
  </svg>
)

export const CloseIcon = (p) => (
  <svg {...base} viewBox="0 0 18 18" {...p}>
    <path d="m4 4 10 10M14 4 4 14" />
  </svg>
)

export const ChevronRightIcon = (p) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <path d="m9 5 7 7-7 7" />
  </svg>
)

export const ChevronDownIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m5 9 7 7 7-7" />
  </svg>
)

export const ChevronUpIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m5 15 7-7 7 7" />
  </svg>
)

export const BankIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M3 10 12 4l9 6M5 10v10h14V10M9 20v-6h6v6" />
  </svg>
)

export const PlusIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)

export const ChevronLeftIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m15 5-7 7 7 7" />
  </svg>
)

export const BookmarkIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M6 4h12v16l-6-4.5L6 20V4Z" />
  </svg>
)

export const DragIndicatorIcon = (p) => (
  <svg {...base} viewBox="0 0 24 24" strokeWidth={2.5} {...p}>
    <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
  </svg>
)

/** El corte de la Pagination: asset real de Figma (`Icon` 20px de
 *  `Pagination` 3267:35275, I3626:27448;1640:13643), con relleno en
 *  `currentColor` en lugar del #FDFDFD fijo para que siga el tema. */
export const MoreHorizIcon = (p) => (
  <svg viewBox="0 0 20 20" fill="none" aria-hidden focusable={false} width="100%" height="100%" {...p}>
    <path
      fill="currentColor"
      d="M3.6507 11.6508C3.19673 11.6508 2.80815 11.4891 2.48496 11.1657C2.16159 10.8425 1.9999 10.454 1.9999 10C1.9999 9.54603 2.16159 9.15745 2.48496 8.83426C2.80815 8.51089 3.19673 8.3492 3.6507 8.3492C4.10467 8.3492 4.49334 8.51089 4.81672 8.83426C5.13991 9.15745 5.3015 9.54603 5.3015 10C5.3015 10.454 5.13991 10.8425 4.81672 11.1657C4.49334 11.4891 4.10467 11.6508 3.6507 11.6508ZM9.99995 11.6508C9.54598 11.6508 9.1574 11.4891 8.83421 11.1657C8.51084 10.8425 8.34915 10.454 8.34915 10C8.34915 9.54603 8.51084 9.15745 8.83421 8.83426C9.1574 8.51089 9.54598 8.3492 9.99995 8.3492C10.4539 8.3492 10.8425 8.51089 11.1657 8.83426C11.4891 9.15745 11.6508 9.54603 11.6508 10C11.6508 10.454 11.4891 10.8425 11.1657 11.1657C10.8425 11.4891 10.4539 11.6508 9.99995 11.6508ZM16.3492 11.6508C15.8952 11.6508 15.5066 11.4891 15.1832 11.1657C14.86 10.8425 14.6984 10.454 14.6984 10C14.6984 9.54603 14.86 9.15745 15.1832 8.83426C15.5066 8.51089 15.8952 8.3492 16.3492 8.3492C16.8032 8.3492 17.1917 8.51089 17.5149 8.83426C17.8383 9.15745 18 9.54603 18 10C18 10.454 17.8383 10.8425 17.5149 11.1657C17.1917 11.4891 16.8032 11.6508 16.3492 11.6508Z"
    />
  </svg>
)

export const MoreVertIcon = (p) => (
  <svg {...base} viewBox="0 0 24 24" strokeWidth={2.5} {...p}>
    <path d="M12 5h.01M12 12h.01M12 19h.01" />
  </svg>
)

export const TrashIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 7h16M10 4h4M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </svg>
)

/** check_indeterminate_small — guión de la paginación del carrusel. */
export const DashIcon = (p) => (
  <svg {...base} viewBox="0 0 24 24" strokeWidth={3} {...p}>
    <path d="M6 12h12" />
  </svg>
)

export const CheckIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
)

export const PersonIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" />
  </svg>
)

export const SearchIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="11" cy="11" r="6" />
    <path d="m15.5 15.5 4 4" />
  </svg>
)

export const EditIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 20h4L19 9l-4-4L4 16v4Z" />
  </svg>
)

export const CalendarIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M9 3v4M15 3v4" />
  </svg>
)

export const HomeIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 11 12 4l8 7v9H4v-9Z" />
    <path d="M10 20v-5h4v5" />
  </svg>
)

/** monitor — pantalla de escritorio, usado como ícono de "Sistemas". */
export const MonitorIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </svg>
)

/** gesture — mano/trámite, usado como ícono de "Trámites". */
export const GestureIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 14V9a1.5 1.5 0 0 1 3 0v4" />
    <path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V12" />
    <path d="M10 11.5V7a1.5 1.5 0 0 1 3 0v5" />
    <path d="M13 12v-1.5a1.5 1.5 0 0 1 3 0V16a5 5 0 0 1-5 5h-1a5 5 0 0 1-4.3-2.5L4 14.5" />
  </svg>
)

export const DoubleChevronLeftIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m11 5-6 7 6 7M19 5l-6 7 6 7" />
  </svg>
)

export const DoubleChevronRightIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m13 5 6 7-6 7M5 5l6 7-6 7" />
  </svg>
)

/** expand_all — dos chevrons divergentes. */
export const ExpandAllIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m8 10 4-4 4 4M8 14l4 4 4-4" />
  </svg>
)

/** collapse_all — dos chevrons convergentes. */
export const CollapseAllIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m8 7 4 4 4-4M8 17l4-4 4 4" />
  </svg>
)

/** content_copy — copiar al portapapeles. */
export const CopyIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a1 1 0 0 1 1-1h9" />
  </svg>
)

/** Bandera de moneda del tipo de opción `flag` del Listbox. */
export const FlagIcon = (p) => (
  <svg {...base} viewBox="0 0 24 24" {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 9h18M3 15h18" />
  </svg>
)

/** open_in_new — abrir en una vista completa. */
export const OpenInNewIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M14 4h6v6M20 4l-8 8" />
    <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
)

export const LogoutIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h9" />
  </svg>
)

/** mode — medio sol / media luna, el toggle de tema. */
export const ModeIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 2v2M12 20v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M2 12h2M20 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
  </svg>
)

export const ScheduleIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3.5 2" />
  </svg>
)

export const FilterIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 6h16M7 12h10M10 18h4" />
  </svg>
)

export const ChevronUpBarIcon = (p) => (
  <svg {...base} {...p}>
    <path d="m6 14 6-6 6 6" />
  </svg>
)

export const NotificationIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M18 15v-5a6 6 0 1 0-12 0v5l-2 3h16l-2-3Z" />
    <path d="M10 21h4" />
  </svg>
)

export const HelpIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M9.5 9.5a2.5 2.5 0 1 1 3.2 2.4c-.5.2-.7.6-.7 1.1v.5M12 16.5v.5" />
  </svg>
)

export const UploadIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 16V4M7 9l5-5 5 5M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
  </svg>
)

/** contract — documento con líneas de texto. */
export const FileIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7l-4-4Z" />
    <path d="M14 3v4h4M9 12h6M9 16h4" />
  </svg>
)

/** payments — billete con la moneda al medio. Placeholder, igual que el
 *  resto de este archivo: el trazo real hay que exportarlo de Figma. */
export const PaymentsIcon = (p) => (
  <svg {...base} {...p}>
    <rect x="2" y="6" width="20" height="12" rx="2" />
    <circle cx="12" cy="12" r="2.5" />
    <path d="M6 12h.01M18 12h.01" />
  </svg>
)

/** manage_accounts — persona con el engranaje de configuración. Placeholder. */
export const ManageAccountsIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3 20c0-3.3 3.1-5.5 7-5.5" />
    <circle cx="17.5" cy="16.5" r="2" />
    <path d="M17.5 12.5v1.2M17.5 19.3v1.2M13.9 14.4l1 .6M20.1 18.5l1 .6M13.9 18.6l1-.6M20.1 14.5l1-.6" />
  </svg>
)

/** settings — engranaje. Placeholder. */
export const SettingsIcon = (p) => (
  <svg {...base} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.2M12 18.8V21M4.2 7.5l1.9 1.1M17.9 15.4l1.9 1.1M4.2 16.5l1.9-1.1M17.9 8.6l1.9-1.1" />
  </svg>
)

export const RotateCwIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M20 8a8 8 0 1 0-2.5 9" />
    <path d="M20 3v5h-5" />
  </svg>
)

export const RotateCcwIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 8a8 8 0 1 1 2.5 9" />
    <path d="M4 3v5h5" />
  </svg>
)

/* — Ordenamiento de columnas — Table System, Figma 20000:59570.
   `arrow_upward` / `arrow_downward` de Material Symbols: son los dos
   únicos glifos que el TableTH usa como indicador de orden. */

/** arrow_upward — orden ascendente. */
export const ArrowUpwardIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </svg>
)

/** arrow_downward — orden descendente, y el glifo de "esta columna ordena". */
export const ArrowDownwardIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 5v14M19 12l-7 7-7-7" />
  </svg>
)

/** visibility — la acción de fila "ver detalle". */
export const VisibilityIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

/** download — exportar el contenido de la tabla. Es el espejo de UploadIcon. */
export const DownloadIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M12 4v12M7 11l5 5 5-5M4 20h16" />
  </svg>
)

/** tune — configurar columnas/filtros. Los tres sliders de Material Symbols. */
export const TuneIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h10M18 18h2" />
    <circle cx="16" cy="6" r="2" />
    <circle cx="10" cy="12" r="2" />
    <circle cx="16" cy="18" r="2" />
  </svg>
)

/** pause — pausar una configuración sin cancelarla. */
export const PauseIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M9 5v14M15 5v14" />
  </svg>
)

/** play_arrow — reactivar lo pausado. Va relleno: el triángulo con sólo
 *  trazo se lee como un chevron, no como un play. */
export const PlayIcon = (p) => (
  <svg {...base} fill="currentColor" {...p}>
    <path d="M8 5.5v13l11-6.5-11-6.5Z" />
  </svg>
)

/** Ícono líder por tipo de feedback — Alert spec §8. */
export const FEEDBACK_ICONS = {
  success: CheckCircleIcon,
  error: ErrorIcon,
  informative: InfoIcon,
  warning: WarningIcon,
}

/** open_in_full — expandir la vista previa a pantalla completa. */
export const FullscreenIcon = (p) => (
  <svg {...base} {...p}>
    <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
  </svg>
)
