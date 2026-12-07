/**
 * Tipos del kit AUREAL (shared/ui).
 *
 * El kit es JavaScript (es la copia del design system, se sincroniza tal
 * cual desde la documentación). Esta declaración le da a TypeScript la
 * superficie pública del kit sin tipar cada prop: los componentes reciben
 * props libres. Generado desde `index.js`; si el kit suma un export,
 * sumarlo acá.
 */
import type { ComponentType } from 'react'

type Componente = ComponentType<any>

export const Button: Componente
export const ButtonDropdown: Componente
export const CircularButton: Componente
export const FloatingButton: Componente
export const Link: Componente
export const DropdownIcon: Componente
export const ActionIcon: Componente
export const Badge: Componente
export const BADGE_STATES: any
export const Tag: Componente
export const TAG_COLORS: any
export const Toast: Componente
export const Spinner: Componente
export const Switch: Componente
export const TextSwitch: Componente
export const ThemeToggle: Componente
export const useTema: (...args: any[]) => any
export const cambiarTema: (...args: any[]) => any
export const alternarTema: (...args: any[]) => any
export const obtenerTema: (...args: any[]) => any
export const Tabs: Componente
export const Tooltip: Componente
export const TOOLTIP_DIRECTIONS: any
export const TooltipTrigger: Componente
export const Toggletip: Componente
export const Widget: Componente
export const Panel: Componente
export const ContextoPanel: any
export const Chip: Componente
export const ChipOutlined: Componente
export const FilterChip: Componente
export const ProfileChip: Componente
export const ChipCarrusel: Componente
export const DataBox: Componente
export const StatusSummary: Componente
export const STATUS_SUMMARY_STATES: any
export const StatusTracker: Componente
export const StatusTrackerStep: Componente
export const STATUS_TRACKER_STATES: any
export const ActionList: Componente
export const ActionListItem: Componente
export const ACTION_LIST_URGENCIES: any
export const Table: Componente
export const TableTH: Componente
export const TableTC: Componente
export const TableRow: Componente
export const TablePagination: Componente
export const TableFilters: Componente
export const ResultSummary: Componente
export const ColumnSettings: Componente
export const useTableState: (...args: any[]) => any
export const aNumero: any
export const aFecha: any
export const comparar: any
export const filtroActivo: any
export const normalizarColumna: any
export const procesarFilas: any
export const Pagination: Componente
export const paginasVisibles: (...args: any[]) => any
export const Alert: Componente
export const Message: Componente
export const Checkbox: Componente
export const Radiobutton: Componente
export const Slider: Componente
export const Input: Componente
export const ComboBox: Componente
export const Dropdown: Componente
export const Searchbar: Componente
export const TimePicker: Componente
export const DragAndDrop: Componente
export const Archive: Componente
export const Breadcrumb: Componente
export const Carrusel: Componente
export const Card: Componente
export const CardDefaultButtons: Componente
export const Accordion: Componente
export const Collapsible: Componente
export const AccessPanel: Componente
export const Divider: Componente
export const Backdrop: Componente
export const Modal: Componente
export const Drawer: Componente
export const DualPanel: Componente
export const FaqsPanel: Componente
export const NotificationModal: Componente
export const NotificationPanel: Componente
export const Calendar: Componente
export const CalendarPanel: Componente
export const DatePicker: Componente
export const DatePickerInput: Componente
/** Fija el «hoy» de todos los calendarios del kit (función, fecha fija, o nada para volver a la real). */
export function configurarHoy(fuente?: (() => Date) | Date | null): void
/** La fecha de hoy según el kit: la configurada con `configurarHoy` o la real. */
export function obtenerHoy(): Date
export const Header: Componente
export const SecondLevelMenu: Componente
export const Sidebar: Componente
export const NavigationBar: Componente
export const Footer: Componente
export const AvatarButton: Componente
export const AvatarModal: Componente
export const ProfileMenu: Componente
export const LoadingScreen: Componente
export const ErrorState: Componente
export const ERROR_ILLUSTRATIONS: any
export const EmptyState: Componente
export const EMPTY_ILLUSTRATIONS: any
export const Ilustracion: Componente
export const Skeleton: Componente
export const TextoRecortado: Componente
export const Listbox: Componente
export const Flag: Componente
export const FLAGS: any
export const FLAG_CURRENCIES: any
export const LogoTema: Componente
export const Popover: Componente

// Íconos del kit (icons.jsx).
export const CheckCircleIcon: Componente
export const ErrorIcon: Componente
export const InfoIcon: Componente
export const WarningIcon: Componente
export const CloseIcon: Componente
export const ChevronRightIcon: Componente
export const ChevronDownIcon: Componente
export const ChevronUpIcon: Componente
export const BankIcon: Componente
export const PlusIcon: Componente
export const ChevronLeftIcon: Componente
export const BookmarkIcon: Componente
export const DragIndicatorIcon: Componente
export const MoreVertIcon: Componente
export const TrashIcon: Componente
export const DashIcon: Componente
export const CheckIcon: Componente
export const PersonIcon: Componente
export const SearchIcon: Componente
export const EditIcon: Componente
export const CalendarIcon: Componente
export const HomeIcon: Componente
export const MonitorIcon: Componente
export const GestureIcon: Componente
export const DoubleChevronLeftIcon: Componente
export const DoubleChevronRightIcon: Componente
export const ExpandAllIcon: Componente
export const CollapseAllIcon: Componente
export const CopyIcon: Componente
export const FlagIcon: Componente
export const OpenInNewIcon: Componente
export const LogoutIcon: Componente
export const ModeIcon: Componente
export const ScheduleIcon: Componente
export const FilterIcon: Componente
export const ChevronUpBarIcon: Componente
export const NotificationIcon: Componente
export const HelpIcon: Componente
export const UploadIcon: Componente
export const FileIcon: Componente
export const PaymentsIcon: Componente
export const ManageAccountsIcon: Componente
export const SettingsIcon: Componente
export const RotateCwIcon: Componente
export const RotateCcwIcon: Componente
export const ArrowUpwardIcon: Componente
export const ArrowDownwardIcon: Componente
export const VisibilityIcon: Componente
export const DownloadIcon: Componente
export const TuneIcon: Componente
export const PauseIcon: Componente
export const PlayIcon: Componente
export const FEEDBACK_ICONS: Componente
export const FullscreenIcon: Componente
