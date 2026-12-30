// Lucide icons the plugin draws, bundled from the `lucide` package so they show on Obsidian versions whose own icon set
// lacks some of them (Obsidian ships its own, older or newer, copy of Lucide and renames icons now and then)
import { addIcon, getIcon, removeIcon } from "obsidian";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowDown10,
  ArrowDownAZ,
  ArrowUp,
  ArrowUpDown,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarArrowLeft,
  CalendarClock,
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  CalendarX,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  CircleHelp,
  CircleSlash,
  ClipboardPaste,
  Clock,
  Coffee,
  Columns,
  Compass,
  Copy,
  CopyPlus,
  DiagramFlowVertical,
  Edit3,
  Eraser,
  Ellipsis,
  Eye,
  FileText,
  Filter,
  FilterX,
  Flame,
  Folder,
  FunnelPlus,
  History,
  FolderInput,
  FolderOpen,
  FolderTree,
  Globe,
  GripVertical,
  Group,
  Hash,
  Heart,
  Home,
  Hourglass,
  Inbox,
  Infinity as InfinityIcon,
  Layers,
  Lock,
  LayoutGrid,
  Lightbulb,
  Link,
  LinkInterlocked,
  List,
  LayoutTemplate,
  ListPlus,
  ListTodo,
  MapPin,
  Maximize2,
  Menu,
  MessageCircleReply,
  MessageSquareText,
  Minimize2,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Rocket,
  RotateCcw,
  RotateCwClock,
  Scissors,
  Search,
  SendHorizontal,
  Settings,
  Shapes,
  SkipForward,
  Sliders,
  Sparkles,
  Square,
  SquareCheckBig,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Tags,
  Target,
  TriangleAlert,
  Trophy,
  Timer,
  Trash2,
  TrendingUp,
  Undo2,
  Ungroup,
  Upload,
  WandSparkles,
  X,
  XCircle,
  Zap,
  CarFront,
  HandTruck,
  GraduationCap,
  CreditCard,
  ShoppingCart,
  Plane,
  UserGroup,
  Wrench,
  Palette,
  Gamepad2,
  Dumbbell,
  Utensils,
  Leaf,
  Gift,
  PawPrint,
  Code,
  Basketball,
  Ship,
  Martini,
  Tent,
  Camera,
  Clapperboard,
  EighthNotes,
  Baby,
  Stethoscope,
  PiggyBank,
  Landmark,
  Scale,
  Mail,
  Package,
  FlaskConical,
  KeyRound,
  type IconNode,
} from "lucide";

/**
 * "Manual order" for the sort toggle of "My contexts", drawn for the plugin in the style of Lucide's sort icons: the
 * arrow of `arrow-down-a-z` with an M in the place of its A, and no Z. Not in Lucide, so always added
 */
const ARROW_DOWN_M: IconNode = [
  ["path", { d: "m3 16 4 4 4-4" }],
  ["path", { d: "M7 20V4" }],
  ["path", { d: "M14.5 10V4l3 4 3-4v6" }],
];

/*
 * "No date", "no folder" and "no tag": crossed out from the top right to the bottom left, not from the top left to the
 * bottom right like Lucide's `-off` icons. Not in Lucide, so always added. No view draws `folder-off-alt` yet
 */
const CALENDAR_OFF_ALT: IconNode = [
  ["path", { d: "M15.344 3H5a2 2 0 0 0-2 2v10.344" }],
  ["path", { d: "M20.414 3.586A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-1.414-.586" }],
  ["path", { d: "M21 9h-6" }],
  ["path", { d: "M22 2 2 22" }],
  ["path", { d: "M3 9h5.5" }],
  ["path", { d: "M8 2v3" }],
];

const FOLDER_OFF_ALT: IconNode = [
  ["path", { d: "M18 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4" }],
  ["path", { d: "M2 16.343V5a2 2 0 0 1 2-2h3.93a2 2 0 0 1 1.67.9l.81 1.2a2 2 0 0 0 1.69.9h.243" }],
  ["path", { d: "M22 2 2 22" }],
];

const FOLDER_OPEN_OFF_ALT: IconNode = [
  ["path", { d: "M14 10h6a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4" }],
  ["path", { d: "M18 6a2 2 0 0 1 2 2v2" }],
  ["path", { d: "M2 16.343V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9h.273" }],
  ["path", { d: "M22 2 2 22" }],
];

const TAG_OFF_ALT: IconNode = [
  ["path", { d: "m14.172 4.172-1.586-1.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l1.586 1.586" }],
  ["path", { d: "m17 7 4.29 4.29a2.426 2.426 0 0 1 0 3.42l-6.58 6.58a2.426 2.426 0 0 1-3.42 0L7 17" }],
  ["path", { d: "M22 2 2 22" }],
  ["circle", { cx: "7.5", cy: "7.5", r: ".5", fill: "currentColor" }],
];

/** `funnel-minus` as proposed to Lucide in https://github.com/lucide-icons/lucide/pull/5537: `funnel-plus` with a minus. Use Lucide's once it has it */
const FUNNEL_MINUS: IconNode = [
  ["path", { d: "M13.354 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14v6a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L16.921 10" }],
  ["path", { d: "M16 6h6" }],
];

/**
 * The icon of source links: Lucide's `redo-2` flipped vertically, an arrow that bends back down like `↪`. Not in
 * Lucide, so always added
 */
// @tg: implements:: [[openspec:task-links#Link types]]
export const SOURCE_LINK: IconNode = [
  ["path", { d: "m15 10 5 5-5 5" }],
  ["path", { d: "M20 15H9.5A5.5 5.5 0 0 1 4 9.5A5.5 5.5 0 0 1 9.5 4H13" }],
];

/**
 * Every icon the plugin names in `setIcon()`, the `icon` attachment, `MenuItem.setIcon()`, `addRibbonIcon()` and its
 * section, board and list icon tables, by the name the code uses. `test/icons.test.ts` checks that no name is missing
 */
// @tg: implements:: [[decisions#Bundled Lucide icons]] {reviewed: "fp:1c785e93b306"}
export const BUNDLED_ICONS: Record<string, IconNode> = {
  archive: Archive,
  "archive-restore": ArchiveRestore,
  "arrow-down": ArrowDown,
  "arrow-down-1-0": ArrowDown10,
  "arrow-down-a-z": ArrowDownAZ,
  "arrow-down-m": ARROW_DOWN_M,
  "arrow-up": ArrowUp,
  "arrow-up-down": ArrowUpDown,
  award: Award,
  "bar-chart-3": BarChart3,
  "book-open": BookOpen,
  briefcase: Briefcase,
  calendar: Calendar,
  "calendar-arrow-left": CalendarArrowLeft,
  "calendar-check": CalendarCheck,
  "calendar-clock": CalendarClock,
  "calendar-days": CalendarDays,
  "calendar-off-alt": CALENDAR_OFF_ALT,
  "calendar-plus": CalendarPlus,
  "calendar-range": CalendarRange,
  "calendar-x": CalendarX,
  check: Check,
  "check-circle-2": CheckCircle2,
  "check-square": CheckSquare,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  circle: Circle,
  "circle-dot": CircleDot,
  "help-circle": CircleHelp,
  "circle-slash": CircleSlash,
  "clipboard-paste": ClipboardPaste,
  clock: Clock,
  coffee: Coffee,
  columns: Columns,
  compass: Compass,
  copy: Copy,
  "copy-plus": CopyPlus,
  "diagram-flow-vertical": DiagramFlowVertical,
  "edit-3": Edit3,
  eraser: Eraser,
  ellipsis: Ellipsis,
  eye: Eye,
  "file-text": FileText,
  filter: Filter,
  "filter-x": FilterX,
  flame: Flame,
  folder: Folder,
  history: History,
  "folder-input": FolderInput,
  "folder-open": FolderOpen,
  "folder-off-alt": FOLDER_OFF_ALT,
  "folder-open-off-alt": FOLDER_OPEN_OFF_ALT,
  "folder-tree": FolderTree,
  "funnel-minus": FUNNEL_MINUS,
  "funnel-plus": FunnelPlus,
  globe: Globe,
  "grip-vertical": GripVertical,
  group: Group,
  hash: Hash,
  heart: Heart,
  home: Home,
  hourglass: Hourglass,
  inbox: Inbox,
  infinity: InfinityIcon,
  layers: Layers,
  "layout-grid": LayoutGrid,
  lightbulb: Lightbulb,
  link: Link,
  "link-interlocked": LinkInterlocked,
  list: List,
  "layout-template": LayoutTemplate,
  "list-plus": ListPlus,
  "list-todo": ListTodo,
  lock: Lock,
  "map-pin": MapPin,
  "maximize-2": Maximize2,
  menu: Menu,
  "message-circle-reply": MessageCircleReply,
  "message-square-text": MessageSquareText,
  "minimize-2": Minimize2,
  pause: Pause,
  pencil: Pencil,
  pin: Pin,
  "pin-off": PinOff,
  play: Play,
  plus: Plus,
  "refresh-cw": RefreshCw,
  repeat: Repeat,
  rocket: Rocket,
  "rotate-ccw": RotateCcw,
  "rotate-cw-clock": RotateCwClock,
  scissors: Scissors,
  search: Search,
  "send-horizontal": SendHorizontal,
  settings: Settings,
  shapes: Shapes,
  "skip-forward": SkipForward,
  "source-link": SOURCE_LINK,
  sliders: Sliders,
  sparkles: Sparkles,
  square: Square,
  "square-check-big": SquareCheckBig,
  star: Star,
  "sticky-note": StickyNote,
  sun: Sun,
  sunrise: Sunrise,
  sunset: Sunset,
  tag: Tag,
  tags: Tags,
  "tag-off-alt": TAG_OFF_ALT,
  target: Target,
  timer: Timer,
  "trash-2": Trash2,
  "trending-up": TrendingUp,
  "triangle-alert": TriangleAlert,
  trophy: Trophy,
  "undo-2": Undo2,
  ungroup: Ungroup,
  upload: Upload,
  "wand-sparkles": WandSparkles,
  x: X,
  "x-circle": XCircle,
  zap: Zap,
  "car-front": CarFront,
  "hand-truck": HandTruck,
  "graduation-cap": GraduationCap,
  "credit-card": CreditCard,
  "shopping-cart": ShoppingCart,
  plane: Plane,
  "user-group": UserGroup,
  wrench: Wrench,
  palette: Palette,
  "gamepad-2": Gamepad2,
  dumbbell: Dumbbell,
  utensils: Utensils,
  leaf: Leaf,
  gift: Gift,
  "paw-print": PawPrint,
  code: Code,
  basketball: Basketball,
  ship: Ship,
  martini: Martini,
  tent: Tent,
  camera: Camera,
  clapperboard: Clapperboard,
  "eighth-notes": EighthNotes,
  baby: Baby,
  stethoscope: Stethoscope,
  "piggy-bank": PiggyBank,
  landmark: Landmark,
  scale: Scale,
  mail: Mail,
  package: Package,
  "flask-conical": FlaskConical,
  "key-round": KeyRound,
};

const escapeAttr = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/**
 * The SVG for `addIcon()`. Obsidian draws added icons in a 100×100 view box, so the icon's 24×24 drawing is nested in
 * an `<svg>` that fills it. The stroke width is left to Obsidian's `.svg-icon` style (`--icon-stroke`), which the
 * nested drawing inherits in its own 24-unit coordinates, so it looks like Obsidian's built-in Lucide icons
 */
export function iconSvg(node: IconNode): string {
  const children = node
    .map(([tag, attrs]) => {
      const a = Object.entries(attrs)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => ` ${k}="${escapeAttr(v as string | number)}"`)
        .join("");
      return `<${tag}${a}/>`;
    })
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
    `stroke-linecap="round" stroke-linejoin="round">${children}</svg>`
  );
}

/** Adds every bundled icon that Obsidian doesn't know yet (`getIcon()` returns null); returns the ids it added */
// @tg: implements:: [[decisions#Bundled Lucide icons]]
export function registerMissingIcons(): string[] {
  const added: string[] = [];
  for (const [id, node] of Object.entries(BUNDLED_ICONS)) {
    if (getIcon(id)) continue;
    addIcon(id, iconSvg(node));
    added.push(id);
  }
  return added;
}

/** Removes the icons `registerMissingIcons()` added, on unload, so Obsidian's own icon set is left as it was */
export function unregisterIcons(ids: readonly string[]) {
  for (const id of ids) removeIcon(id);
}
