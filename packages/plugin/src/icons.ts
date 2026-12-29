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
  CalendarOff,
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
  Edit3,
  Eraser,
  Ellipsis,
  Eye,
  FileText,
  Filter,
  FilterX,
  Flame,
  Folder,
  History,
  FolderInput,
  FolderTree,
  Globe,
  GripVertical,
  Group,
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
  Palette,
  Pause,
  Pencil,
  Pin,
  PinOff,
  Play,
  Plus,
  Repeat,
  Rocket,
  RotateCcw,
  RotateCwClock,
  Scissors,
  Search,
  SendHorizontal,
  Settings,
  SkipForward,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Square,
  SquareCheckBig,
  Star,
  StickyNote,
  Sun,
  Sunrise,
  Sunset,
  Tag,
  Target,
  TriangleAlert,
  Trophy,
  Timer,
  Trash2,
  TrendingUp,
  Undo2,
  Upload,
  WandSparkles,
  X,
  XCircle,
  Zap,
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

/**
 * "No folder": a crossed-out `folder`, from a fork of Lucide. Not in Lucide, so always added. Source:
 * https://github.com/cr7pt0gr4ph7/lucide/blob/db077a0df842821b1f01c7acb2dda87db943cc75/icons/folder-off.svg
 */
const FOLDER_OFF: IconNode = [
  ["path", { d: "m2 2 20 20" }],
  ["path", { d: "M2 7.656V18a2 2 0 0 0 2 2h10.344" }],
  ["path", { d: "M3.177 3.177A2 2 0 0 1 4 3h3.93a2 2 0 0 1 1.67.9l.81 1.2a2 2 0 0 0 1.69.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2" }],
];

/**
 * "No tag": a crossed-out `tag`, from a fork of Lucide. Not in Lucide, so always added. Source:
 * https://github.com/cr7pt0gr4ph7/lucide/blob/3c39e6e6fa642603e0388b53e19123dfc9d4839a/icons/tag-off.svg
 */
const TAG_OFF: IconNode = [
  ["path", { d: "m18 18-3.29 3.29a2.426 2.426 0 0 1-3.42 0l-8.704-8.704A2 2 0 0 1 2 11.172V4a2 2 0 0 1 .586-1.414" }],
  ["path", { d: "m2 2 20 20" }],
  ["path", { d: "M7.656 2h3.516a2 2 0 0 1 1.414.586l8.704 8.704a2.426 2.426 0 0 1 0 3.42l-.462.462" }],
];

/*
 * Alternative drawings of "no date", "no folder" and "no tag": crossed out from the top right to the bottom left, not
 * from the top left to the bottom right like Lucide's `-off` icons. Not in Lucide, so always added. No view draws them yet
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
  "calendar-off": CalendarOff,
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
  "folder-off": FOLDER_OFF,
  "folder-off-alt": FOLDER_OFF_ALT,
  "folder-open-off-alt": FOLDER_OPEN_OFF_ALT,
  "folder-tree": FolderTree,
  globe: Globe,
  "grip-vertical": GripVertical,
  group: Group,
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
  palette: Palette,
  pause: Pause,
  pencil: Pencil,
  pin: Pin,
  "pin-off": PinOff,
  play: Play,
  plus: Plus,
  repeat: Repeat,
  rocket: Rocket,
  "rotate-ccw": RotateCcw,
  "rotate-cw-clock": RotateCwClock,
  scissors: Scissors,
  search: Search,
  "send-horizontal": SendHorizontal,
  settings: Settings,
  "skip-forward": SkipForward,
  "source-link": SOURCE_LINK,
  sliders: Sliders,
  "sliders-horizontal": SlidersHorizontal,
  sparkles: Sparkles,
  square: Square,
  "square-check-big": SquareCheckBig,
  star: Star,
  "sticky-note": StickyNote,
  sun: Sun,
  sunrise: Sunrise,
  sunset: Sunset,
  tag: Tag,
  "tag-off": TAG_OFF,
  "tag-off-alt": TAG_OFF_ALT,
  target: Target,
  timer: Timer,
  "trash-2": Trash2,
  "trending-up": TrendingUp,
  "triangle-alert": TriangleAlert,
  trophy: Trophy,
  "undo-2": Undo2,
  upload: Upload,
  "wand-sparkles": WandSparkles,
  x: X,
  "x-circle": XCircle,
  zap: Zap,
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
