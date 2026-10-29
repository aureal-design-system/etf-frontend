// Acciones
export { default as Button } from './Button'
export { default as ButtonDropdown } from './ButtonDropdown'
export { default as CircularButton } from './CircularButton'
export { default as FloatingButton } from './FloatingButton'
export { default as Link } from './Link'
export { default as DropdownIcon } from './DropdownIcon'
export { default as ActionIcon } from './ActionIcon'

// Datos y estado
export { default as Badge, BADGE_STATES } from './Badge'
export { default as Tag, TAG_COLORS } from './Tag'
export { default as Toast } from './Toast'
export { default as Spinner } from './Spinner'
export { default as Switch } from './Switch'
export { default as TextSwitch } from './TextSwitch'
export { default as ThemeToggle } from './ThemeToggle'
export { useTema, cambiarTema, alternarTema, obtenerTema } from './tema'
export { default as Tabs } from './Tabs'
export { default as Tooltip, TOOLTIP_DIRECTIONS } from './Tooltip'
export { default as TooltipTrigger } from './TooltipTrigger'
export { default as Toggletip } from './Toggletip'
export { default as Widget } from './Widget'
export { default as Panel, ContextoPanel } from './Panel'
export { default as Chip, ChipOutlined } from './Chip'
export { default as FilterChip } from './FilterChip'
export { default as ProfileChip } from './ProfileChip'
export { default as ChipCarrusel } from './ChipCarrusel'
export { default as DataBox } from './DataBox'
export { default as StatusSummary, STATUS_SUMMARY_STATES } from './StatusSummary'
export { default as StatusTracker, StatusTrackerStep, STATUS_TRACKER_STATES } from './StatusTracker'
export { default as ActionList, ActionListItem, ACTION_LIST_URGENCIES } from './ActionList'
export {
  default as Table,
  TableTH,
  TableTC,
  TableRow,
  TablePagination,
  TableFilters,
  ResultSummary,
  ColumnSettings,
  useTableState,
  aNumero,
  aFecha,
  comparar,
  filtroActivo,
  normalizarColumna,
  procesarFilas,
} from './Table'
export { default as Pagination, paginasVisibles } from './Pagination'
export { default as Alert } from './Alert'
export { default as Message } from './Message'

// Entradas
export { default as Checkbox } from './Checkbox'
export { default as Radiobutton } from './Radiobutton'
export { default as Slider } from './Slider'
export { default as Input } from './Input'
export { default as ComboBox } from './ComboBox'
export { default as Dropdown } from './Dropdown'
export { default as Searchbar } from './Searchbar'
export { default as TimePicker } from './TimePicker'
export { default as TimePickerPanel } from './TimePickerPanel'
export { default as DragAndDrop } from './DragAndDrop'
export { default as Archive } from './Archive'

// Navegación
export { default as Breadcrumb } from './Breadcrumb'
export { default as Carrusel } from './Carrusel'

// Contenedores
export { default as Card, CardDefaultButtons } from './Card'
export { default as Accordion } from './Accordion'
export { default as Collapsible } from './Collapsible'
export { default as AccessPanel } from './AccessPanel'
export { default as Divider } from './Divider'
export { default as Backdrop } from './Backdrop'
export { default as Modal } from './Modal'
export { default as Drawer } from './Drawer'
export { default as DualPanel } from './DualPanel'
export { default as FaqsPanel } from './FaqsPanel'
export { NotificationModal, NotificationPanel } from './Notifications'

// Fechas
export { default as Calendar } from './Calendar'
export { default as CalendarPanel } from './CalendarPanel'
export { default as DatePicker } from './DatePicker'
export { default as DatePickerInput } from './DatePickerInput'
// El «hoy» de todos los calendarios (por defecto, la fecha real).
export { configurarHoy, obtenerHoy } from './hoy'

// Layout y navegación de la plataforma
export { default as Header } from './Header'
export { default as SecondLevelMenu } from './SecondLevelMenu'
export { default as Sidebar } from './Sidebar'
export { default as NavigationBar } from './NavigationBar'
export { default as Footer } from './Footer'

// Perfil
export { AvatarButton, AvatarModal } from './Avatar'
export { default as ProfileMenu } from './ProfileMenu'

// Estados de pantalla
export { default as LoadingScreen } from './LoadingScreen'
export { default as ErrorState, ERROR_ILLUSTRATIONS } from './ErrorState'
export { default as EmptyState, EMPTY_ILLUSTRATIONS } from './EmptyState'
export { default as Ilustracion } from './Ilustracion'
export { default as Skeleton } from './Skeleton'
export { default as TextoRecortado } from './TextoRecortado'

// Compartidos
export { default as Listbox } from './Listbox'
export { default as Flag, FLAGS, FLAG_CURRENCIES } from './Flag'
export { default as LogoTema } from './LogoTema'
export { default as Popover } from './Popover'
export * from './icons'
