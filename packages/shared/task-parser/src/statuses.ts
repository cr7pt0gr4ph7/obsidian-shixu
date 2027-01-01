// Task statuses: the boxes of task lines (`- [/]`), what each status means to the plugin (its type), and the
// statuses the user defined on the "Task statuses" page. Like the field names, the list is module state that the
// plugin sets from the settings before it reads any list file.

/** What a status means to the plugin; "unknown" is the type of a box that no status defines */
export type StatusType = "open" | "in-progress" | "waiting" | "completed" | "failed" | "non-task" | "other" | "unknown";

/** The types a status can be given, in the order the settings page offers them */
export const STATUS_TYPES: readonly Exclude<StatusType, "unknown">[] = ["open", "in-progress", "waiting", "completed", "failed", "non-task", "other"];

/** The box of a task line: one character between `[` and `]` (" " for `[ ]` and for a line without a box) */
export type TaskStatus = string;

/** A status as saved in the settings */
export interface TaskStatusDef {
  /** Unique, e.g. `in-progress`; the plugin API names statuses by it */
  id: string;
  /** The boxes it is read from, one character each; the first is the one written */
  boxes: string[];
  /** The name of an Obsidian icon, SVG text, or "" for none */
  symbol: string;
  /** The label the user typed; unset for a built-in status, whose label follows the interface language */
  label?: string;
  type: Exclude<StatusType, "unknown">;
}

/** The IDs of the statuses a new installation has, which have translated labels */
export const BUILTIN_STATUS_IDS = ["open", "in-progress", "waiting", "scheduled", "unclear", "completed", "failed"] as const;

/** The statuses that cannot be deleted and keep their types */
export const FIXED_STATUS_IDS: readonly string[] = ["open", "completed", "failed"];

// @tg: implements:: [[openspec:task-statuses#Default statuses]]
export const DEFAULT_TASK_STATUSES: readonly TaskStatusDef[] = [
  { id: "open", boxes: [" "], symbol: "", type: "open" },
  { id: "in-progress", boxes: ["/"], symbol: "play", type: "in-progress" },
  { id: "waiting", boxes: ["&"], symbol: "hourglass", type: "waiting" },
  { id: "scheduled", boxes: ["<"], symbol: "calendar-clock", type: "open" },
  { id: "unclear", boxes: ["?"], symbol: "help-circle", type: "open" },
  { id: "completed", boxes: ["x", "X"], symbol: "check", type: "completed" },
  { id: "failed", boxes: ["-"], symbol: "x", type: "failed" },
];

/** A fresh copy of the default statuses, for new settings */
export function defaultTaskStatuses(): TaskStatusDef[] {
  return DEFAULT_TASK_STATUSES.map((s) => ({ ...s, boxes: [...s.boxes] }));
}

let statuses: TaskStatusDef[] = defaultTaskStatuses();
let byBox = new Map<string, TaskStatusDef>();
let byId = new Map<string, TaskStatusDef>();
index();

function index() {
  byBox = new Map();
  byId = new Map();
  for (const s of statuses) {
    if (byId.has(s.id)) continue;
    byId.set(s.id, s);
    for (const b of s.boxes) if (!byBox.has(b)) byBox.set(b, s);
  }
}

/**
 * Saved statuses made valid: without malformed entries, duplicate IDs and boxes another status already has; the
 * statuses `open`, `completed` and `failed` are always there, with their types. Nothing saved: the defaults
 */
export function normalizeTaskStatuses(saved: unknown): TaskStatusDef[] {
  if (!Array.isArray(saved) || !saved.length) return defaultTaskStatuses();
  const out: TaskStatusDef[] = [];
  const ids = new Set<string>();
  const boxes = new Set<string>();
  for (const raw of saved as Partial<TaskStatusDef>[]) {
    if (!raw || typeof raw !== "object" || typeof raw.id !== "string" || !raw.id.trim() || ids.has(raw.id)) continue;
    const fixed = DEFAULT_TASK_STATUSES.find((d) => d.id === raw.id && FIXED_STATUS_IDS.includes(d.id));
    const type = fixed ? fixed.type : STATUS_TYPES.includes(raw.type as never) ? raw.type! : "open";
    const own = (Array.isArray(raw.boxes) ? raw.boxes : []).filter((b): b is string => typeof b === "string" && isBoxChar(b) && !boxes.has(b));
    const list = [...new Set(own)];
    if (!list.length && fixed) list.push(...fixed.boxes.filter((b) => !boxes.has(b)));
    if (!list.length) continue;
    const s: TaskStatusDef = { id: raw.id, boxes: list, symbol: typeof raw.symbol === "string" ? raw.symbol : "", type };
    if (typeof raw.label === "string" && raw.label.trim()) s.label = raw.label;
    out.push(s);
    ids.add(s.id);
    list.forEach((b) => boxes.add(b));
  }
  for (const d of DEFAULT_TASK_STATUSES) {
    if (!FIXED_STATUS_IDS.includes(d.id) || ids.has(d.id)) continue;
    const free = d.boxes.filter((b) => !boxes.has(b));
    if (!free.length) continue;
    out.push({ ...d, boxes: free });
    free.forEach((b) => boxes.add(b));
  }
  return out;
}

/** Whether `ch` can be a box: exactly one character (a code point), not a bracket or a line break */
export function isBoxChar(ch: string): boolean {
  return [...ch].length === 1 && !/[[\]\r\n\t]/.test(ch);
}

/** Use these statuses from now on (the settings' list, normalized) */
export function setTaskStatuses(list: TaskStatusDef[]) {
  statuses = list;
  index();
}

/** The statuses in the order of the "Task statuses" page */
export function getTaskStatuses(): readonly TaskStatusDef[] {
  return statuses;
}

/** The status a box belongs to, or undefined for an unknown box */
export function statusOfBox(box: TaskStatus): TaskStatusDef | undefined {
  return byBox.get(box);
}

export function statusById(id: string): TaskStatusDef | undefined {
  return byId.get(id);
}

/** The box a task is written with when it is read with `box`: the first box of its status, or the box itself if unknown */
export function canonicalBox(box: TaskStatus): TaskStatus {
  return byBox.get(box)?.boxes[0] ?? box;
}

// @tg: implements:: [[openspec:task-statuses#Status types]]
export function statusTypeOf(box: TaskStatus): StatusType {
  return byBox.get(box)?.type ?? "unknown";
}

/** Whether a task with this box counts as open: types Open, In progress, Waiting/Blocked, Other and Unknown */
export function isOpenStatus(box: TaskStatus | null | undefined): boolean {
  if (box == null) return false;
  const type = statusTypeOf(box);
  return type !== "completed" && type !== "failed" && type !== "non-task";
}

/** Whether a task with this box can be overdue and auto-postponed: it counts as open and its type is not Other */
// @tg: implements:: [[openspec:task-statuses#Tasks of the type Other]]
export function isDueStatus(box: TaskStatus | null | undefined): boolean {
  return isOpenStatus(box) && statusTypeOf(box!) !== "other";
}

export function isCompletedStatus(box: TaskStatus | null | undefined): boolean {
  return box != null && statusTypeOf(box) === "completed";
}

export function isFailedStatus(box: TaskStatus | null | undefined): boolean {
  return box != null && statusTypeOf(box) === "failed";
}

export function isNonTaskStatus(box: TaskStatus | null | undefined): boolean {
  return box != null && statusTypeOf(box) === "non-task";
}

/** The first status of a type, in the order of the "Task statuses" page */
export function firstStatusOfType(type: StatusType): TaskStatusDef | undefined {
  return statuses.find((s) => s.type === type);
}

/** The box of the status `open` (`[ ]`), which reopened tasks and new tasks get */
export function openBox(): TaskStatus {
  return byId.get("open")?.boxes[0] ?? " ";
}

/** The box of the first status of the type Completed (`[x]`), which completing a task sets */
export function completedBox(): TaskStatus {
  return firstStatusOfType("completed")?.boxes[0] ?? "x";
}

/** The box of the first status of the type Failed (`[-]`), which failing a task sets */
export function failedBox(): TaskStatus {
  return firstStatusOfType("failed")?.boxes[0] ?? "-";
}

/** The first box of the first status of a type, or undefined if no status has it */
export function boxOfType(type: StatusType): TaskStatus | undefined {
  if (type === "completed") return completedBox();
  if (type === "failed") return failedBox();
  if (type === "open") return openBox();
  return firstStatusOfType(type)?.boxes[0];
}

/** The API's ID for a box: its status's ID, or "unknown" */
export function statusIdOfBox(box: TaskStatus): string {
  return byBox.get(box)?.id ?? "unknown";
}

/** Sort weight of a status type among open tasks in "Priority first": in progress first, waiting last */
// @tg: implements:: [[openspec:task-statuses#Status types in Priority first]]
export function smartStatusRank(box: TaskStatus): number {
  const type = statusTypeOf(box);
  return type === "in-progress" ? 0 : type === "waiting" ? 2 : 1;
}

/**
 * The box a task gets when it starts or stops waiting for someone in the plugin: the first status of the type
 * Waiting/Blocked for an open task without one, `open` for a task whose status has that type; null to keep its box
 */
// @tg: implements:: [[openspec:waiting-for#Waiting status from the waiting actions]]
export function waitingStatusChange(box: TaskStatus, waiting: boolean): TaskStatus | null {
  const type = statusTypeOf(box);
  if (waiting) {
    if (!isOpenStatus(box) || type === "waiting") return null;
    return firstStatusOfType("waiting")?.boxes[0] ?? null;
  }
  return type === "waiting" ? openBox() : null;
}

/** The boxes as the settings page shows them: separated by spaces, the space box as `␣` */
export function formatBoxes(boxes: readonly string[]): string {
  return boxes.map((b) => (b === " " ? "␣" : b)).join(" ");
}

/** Boxes typed on the settings page (see `formatBoxes`); null if one of them is not exactly one character */
export function parseBoxes(text: string): string[] | null {
  const parts = text.split(/\s+/).filter(Boolean).map((p) => (p === "␣" ? " " : p));
  return parts.every(isBoxChar) ? [...new Set(parts)] : null;
}

/**
 * Why the status at `i` of `list` cannot become `next`: the locale key of the notice, or null if it can. IDs must be
 * non-empty and unique, a status needs at least one box, and no box may belong to another status
 */
// @tg: implements:: [[openspec:task-statuses#Task statuses page]]
export function statusProblem(list: readonly TaskStatusDef[], i: number, next: TaskStatusDef): "settings.statusIdInvalid" | "settings.statusBoxesInvalid" | "settings.statusBoxTaken" | null {
  if (!next.id.trim() || /\s/.test(next.id) || list.some((s, k) => k !== i && s.id === next.id)) return "settings.statusIdInvalid";
  if (!next.boxes.length || !next.boxes.every(isBoxChar)) return "settings.statusBoxesInvalid";
  if (list.some((s, k) => k !== i && s.boxes.some((b) => next.boxes.includes(b)))) return "settings.statusBoxTaken";
  return null;
}
