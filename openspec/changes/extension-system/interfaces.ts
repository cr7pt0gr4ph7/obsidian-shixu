// DRAFT: the interfaces of the extension system described in design.md. Types only: nothing imports this file yet.
// Callbacks are declared as methods, so that an extension with a narrower value type fits `ExtensionMap`.
import type { Menu } from "obsidian";
import type { ShixuApi, ShixuTask } from "../../../src/api";

// ---------- Shared types ----------

/** `YYYY-MM-DD` */
export type IsoDate = string;

/** `<plugin id>.<name>`, e.g. `my-plugin.effort`; built-in modules use `shixu.<name>`. Unique per extension point */
export type ExtensionId = `${string}.${string}`;

/** What every extension has */
export interface Extension {
  readonly id: ExtensionId;
}

/** A task as extensions see it: the API's plain copy with the values of the extension fields. Read-only */
export type ExtensionTask = Readonly<ShixuTask> & {
  /** Values by field id; a field the task doesn't have is missing */
  readonly fields: Readonly<Record<ExtensionId, unknown>>;
};

/** A label is a function where the interface language matters, because the language can change while Shixu runs */
export type Label = string | (() => string);

// ---------- The registry ----------

/**
 * The extension points. An interface rather than a type alias, so that a module can add its own point by declaration
 * merging, e.g. a statistics module adding `"stats-card"`
 */
export interface ExtensionMap {
  // Asked for
  "repeat-rule": RepeatRuleExtension;
  "task-field": TaskFieldExtension;
  "section": SectionExtension;
  "sidebar-item": SidebarItemExtension;
  "task-line": TaskLineExtension;
  // Recommended with them: without these, rules and fields can be read but not entered
  "quick-add": QuickAddExtension;
  "task-editor": TaskEditorExtension;
  "task-action": TaskActionExtension;
}

export type ExtensionPoint = keyof ExtensionMap;

/** `app.plugins.plugins.shixu.extensions` */
export interface ShixuExtensions {
  /** 0 while the interfaces may still change without notice */
  readonly version: 0;
  /** The plugin API, for changing tasks */
  readonly api: ShixuApi;
  /** Whether this version of Shixu has the extension point */
  supports(point: string): point is ExtensionPoint;
  /** Throws `ExtensionError` for a malformed extension or a taken id; takes effect at once */
  register<K extends ExtensionPoint>(point: K, extension: ExtensionMap[K]): Registration;
}

export interface Registration {
  /** Ask again for everything this extension shows, after its own data or settings changed */
  refresh(): void;
  /** Remove the extension; calling it again does nothing */
  unregister(): void;
}

export type ExtensionErrorCode = "unknown-point" | "duplicate-id" | "invalid";

export interface ExtensionError extends Error {
  readonly code: ExtensionErrorCode;
}

/** The side of the registry that Shixu's own code uses */
export interface ExtensionRegistry extends ShixuExtensions {
  /** The extensions of a point, sorted by `order` (where the point has one), then id: never by load order */
  all<K extends ExtensionPoint>(point: K): readonly ExtensionMap[K][];
  get<K extends ExtensionPoint>(point: K, id: string): ExtensionMap[K] | undefined;
  /** Run a callback of an extension; if it throws, log it once per extension and callback and return `fallback` */
  guard<T>(extension: Extension, callback: string, run: () => T, fallback: T): T;
  /** Called after extensions of the point were added, removed or refreshed; one call for all changes of a tick */
  onChange(point: ExtensionPoint, callback: () => void): () => void;
}

// ---------- Built-in modules ----------

/** A part of Shixu that ships in main.js, can be switched off in the settings and attaches only through the registry */
export interface ShixuModule {
  /** `shixu.<name>` */
  readonly id: ExtensionId;
  name(): string;
  description(): string;
  readonly enabledByDefault: boolean;
  /** Everything registered through `host` is removed when the module is switched off */
  load(host: ModuleHost): void;
}

export interface ModuleHost {
  readonly extensions: ShixuExtensions;
  /** Clean-up to run when the module is switched off */
  onUnload(callback: () => void): void;
}

// ---------- repeat-rule ----------

/** What a rule counts from */
export interface RepeatContext {
  /** The date (or, for a deadline-only task, the deadline) of the completed task; the completion day if it has none */
  readonly from: IsoDate;
  /** The day the task was completed, for rules such as "every week when done" */
  readonly completedOn: IsoDate;
  /** Occurrences up to and including this day are skipped, so a rule may start its calculation here */
  readonly after: IsoDate;
}

export interface Occurrence {
  readonly date: IsoDate;
  /** The rule text of the new task if it differs, e.g. one repetition fewer. Default: the text of the completed task */
  readonly rule?: string;
}

export interface RepeatRule {
  readonly kind: "known" | "custom" | "unknown";
  /**
   * The dates of the rule in ascending order, without `from` itself. May be endless; Shixu takes the first one after
   * `context.after`. No such date means that the rule has ended, and no new task is created
   */
  occurrences(context: RepeatContext): Iterable<Occurrence>;
  /** The rule in the interface language, e.g. "Every 2 weeks" */
  describe(): string;
}

export type RepeatUnit = "day" | "weekday" | "week" | "month" | "year";

/** `every [N] day|weekday|week|month|year[s]`, read by Shixu itself */
export interface KnownRepeatRule extends RepeatRule {
  readonly kind: "known";
  readonly unit: RepeatUnit;
  readonly interval: number;
}

/** A rule read by a `repeat-rule` extension */
export interface CustomRepeatRule extends RepeatRule {
  readonly kind: "custom";
  /** Id of the extension that read it */
  readonly provider: ExtensionId;
  /** The group of the "Recurring" board; default: "Custom" */
  readonly group?: RepeatUnit;
}

/** Text that nothing reads, e.g. because its extension is switched off. Never rewritten */
export interface UnknownRepeatRule extends RepeatRule {
  readonly kind: "unknown";
  readonly text: string;
  /** The known rule the text begins with (`every week on Monday`), which gives the dates; `null`: the next day */
  readonly fallback: KnownRepeatRule | null;
}

export type AnyRepeatRule = KnownRepeatRule | CustomRepeatRule | UnknownRepeatRule;

export interface RepeatRuleExtension<R extends CustomRepeatRule = CustomRepeatRule> extends Extension {
  /**
   * Read the whole text after `🔁`, up to the next attribute or tag; `null` if it is not a rule of this extension.
   * Must depend on the text alone: results are cached by text
   */
  parse(text: string): R | null;
  /** The text to write for a rule made by this extension (by an editor or quick add), which `parse` must read back */
  serialize(rule: R): string;
  /** Rules to offer in the repeat selectors, after the built-in ones */
  presets?(): readonly R[];
}

/** Replaces `nextOccurrence`, `humanRepeat` and `canonicalRepeat` of src/parser/dates.ts */
export interface RepeatRules {
  /** Known rules first, then the extensions, then `UnknownRepeatRule`: every text gives a rule */
  parse(text: string): AnyRepeatRule;
  serialize(rule: AnyRepeatRule): string;
  /** The first occurrence after `context.after`; `null` if the rule has ended */
  next(rule: AnyRepeatRule, context: RepeatContext): Occurrence | null;
}

// ---------- task-field ----------

/**
 * An attribute of the task line, written `[name::value]`. Shixu finds and writes the field; the extension only sees the
 * value. Values are treated as immutable and must survive `JSON.stringify`
 */
export interface TaskFieldExtension<T = unknown> extends Extension {
  /** The name in the file, e.g. `effort`; follows the rules for the field names in the settings */
  readonly name: string;
  /** Other names to read, never written */
  readonly aliases?: readonly string[];
  /** A second form to read, written when "Use emoji shorthands" is on */
  readonly shorthand?: { readonly emoji: string; readonly value: RegExp };
  /** For the settings and the activity log */
  readonly label: Label;
  /** Read the text of a value; `undefined` if it is not valid: the field then stays in the title */
  parse(text: string): T | undefined;
  /** The text to write, which `parse` must read back; `null` to write no field. No line breaks or unpaired brackets */
  serialize(value: T): string | null;
  /** Whether copies get the value. Default: both `true` */
  readonly keepOn?: {
    /** The next occurrence of a repeating task */
    readonly repeat?: boolean;
    /** Copy and paste */
    readonly copy?: boolean;
  };
}

/** How `TaskNode` keeps an extension field: `text` is written back as it was read until `value` is changed */
export interface StoredField {
  readonly text: string;
  readonly value: unknown;
}

// ---------- section and sidebar-item ----------

export type SidebarGroup = "tasks" | "notes" | "planning" | "insights";

/** An entry in the sidebar */
interface SidebarEntry extends Extension {
  readonly label: Label;
  /** A Lucide icon name or one added with Obsidian's `addIcon` */
  readonly icon: string;
  readonly group: SidebarGroup;
  /** Position among the extensions of the group, which come after the built-in entries. Default 0 */
  readonly order?: number;
  /** The number at the end of the entry; asked again after every change of the tasks */
  count?(): number | null;
}

/** An entry that runs something, e.g. opens a note or a view of another plugin */
export interface SidebarItemExtension extends SidebarEntry {
  onClick(event: MouseEvent): void;
  /** Add items to the entry's context menu */
  menu?(menu: Menu): void;
}

/** A section of the main view with its sidebar entry and a command "Open <label>" */
export interface SectionExtension extends SidebarEntry {
  /** Header controls that make sense here; the others are hidden. Default: none */
  readonly controls?: readonly ("search" | "filters" | "hide-completed" | "batch")[];
  /** Fill the empty element. Plain DOM, so any framework can be used */
  mount(el: HTMLElement, context: SectionContext): MountedSection;
}

export interface MountedSection {
  /** The tasks, the filters or the search changed */
  update?(): void;
  /** The section was left or the extension removed */
  destroy(): void;
}

export interface SectionContext {
  /** The top-level tasks that pass the current search, filters and context */
  tasks(): readonly ExtensionTask[];
  /** Show tasks with Shixu's own rows (menu, drag and drop, batch mode); replaces the tasks shown in `el` before */
  renderTasks(el: HTMLElement, tasks: readonly ExtensionTask[], options?: { date?: IsoDate }): void;
  /** Open a task in the detail drawer */
  openTask(task: ExtensionTask): void;
}

// ---------- task-line ----------

/** Something small shown in a task row. Described, not drawn: rows are many and are updated often */
export interface TaskLineItem {
  readonly text?: string;
  readonly icon?: string;
  readonly tooltip?: string;
  /** Colors from the theme. Default: `muted` */
  readonly tone?: "muted" | "accent" | "warning" | "error";
  readonly cls?: string;
  /** Makes the item a button */
  onClick?(event: MouseEvent): void;
}

export interface TaskLineExtension extends Extension {
  /** `after-title`: directly after the title; `end`: right-aligned, before the built-in date */
  readonly placement: "after-title" | "end";
  readonly order?: number;
  /** Must be fast and only read the task and the extension's own data; results are cached until either changes */
  render(task: ExtensionTask, context: TaskLineContext): TaskLineItem | readonly TaskLineItem[] | null;
}

export interface TaskLineContext {
  /** The day the row is shown for on the planning boards */
  readonly date?: IsoDate;
  readonly where: "main" | "today-panel";
}

// ---------- quick-add ----------

/** The attributes quick add can set. Anything set by the user in the form wins */
export interface QuickAddResult {
  date?: IsoDate;
  time?: string;
  /** Rule text as written after `🔁` */
  repeat?: string;
  fields?: Readonly<Record<ExtensionId, unknown>>;
}

export interface QuickAddExtension extends Extension {
  /**
   * Find this extension's words in the typed text. Runs before the built-in patterns, so that "every week on Monday" is
   * not taken apart. `from` and `to` are the offsets of the words to take out of the title
   */
  match(text: string, context: { today: IsoDate; languages: readonly string[] }): QuickAddMatch | null;
}

export interface QuickAddMatch {
  readonly from: number;
  readonly to: number;
  readonly result: QuickAddResult;
  /** Text of the chip in the preview */
  readonly preview: string;
}

// ---------- task-editor ----------

/** A labeled row in the detail drawer and the "New task" dialog */
export interface TaskEditorExtension<T = unknown> extends Extension {
  readonly label: Label;
  readonly order?: number;
  /** The extension field that is edited, or `repeat` for the editor of an extension's rules (value: rule text) */
  readonly edits: ExtensionId | "repeat";
  mount(el: HTMLElement, control: EditorControl<T>): MountedEditor<T>;
}

export interface EditorControl<T> {
  readonly value: T | null;
  /** Save a value; `null` removes it. One undo step in the drawer; kept until "Add" in the dialog */
  change(value: T | null): void;
}

export interface MountedEditor<T> {
  /** The value changed elsewhere, e.g. by undo */
  update(value: T | null): void;
  destroy(): void;
}

// ---------- task-action ----------

/** An entry in the task menu, for one task or for a batch selection, optionally also a command */
export interface TaskActionExtension extends Extension {
  readonly label: Label;
  readonly icon: string;
  readonly order?: number;
  /** Also add a command for the selected task. Default `false` */
  readonly command?: boolean;
  /** Whether to show the entry; `tasks` has more than one entry only in batch mode. Default: for a single task */
  available?(tasks: readonly ExtensionTask[]): boolean;
  run(tasks: readonly ExtensionTask[]): void | Promise<void>;
}
