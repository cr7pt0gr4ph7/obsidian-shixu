// DRAFT: the interfaces of the extension system. Not part of the build; `design.md` explains the choices.
import type { App, Component as ObsidianComponent, Menu, SettingDefinitionItem } from "obsidian";
import type { Component as SvelteComponent } from "svelte";
import type { CommandDef } from "../../../packages/plugin/src/commands";
import type { TaskStore } from "../../../packages/plugin/src/store";
import type { ListInfo, TaskNode, TaskStatus } from "../../../packages/task-parser/src/model";
import type { QxViewContext } from "../../../packages/plugin/src/view/context.svelte";
import type { TaskHost } from "../../../packages/plugin/src/view/host.svelte";

// ---------- Registry ----------

export type Dispose = () => void;

export interface Extension {
  /** Unique within its extension point. May be saved in settings, so it is never renamed */
  readonly id: string;
  /** Place among the extensions of the point (default 0); equal places are sorted by id */
  readonly order?: number;
}

/** Every extension point. A sub-plugin can add a point of its own with `declare module` */
export interface ExtensionMap {
  "task-field": TaskFieldExtension;
  "section": SectionExtension;
  "sidebar-group": SidebarGroupExtension;
  "task-row-item": TaskRowItemExtension;
  "header-item": HeaderItemExtension;
  "task-menu-item": TaskMenuItemExtension;
  "detail-section": DetailSectionExtension;
  "command": CommandExtension;
  "view-key": ViewKeyExtension;
  "settings-group": SettingsGroupExtension;
  "status-bar": StatusBarExtension;
  "task-lifecycle": TaskLifecycleExtension;
  "task-timer": TaskTimerExtension;
}

export type ExtensionKey = keyof ExtensionMap;

/** What the core reads: the published extensions */
export interface ExtensionReader {
  /** Sorted by `order`, then `id`. The same array until the point changes, so it can key a cache */
  all<K extends ExtensionKey>(key: K): readonly ExtensionMap[K][];
  get<K extends ExtensionKey>(key: K, id: string): ExtensionMap[K] | undefined;
  /** Called once per load or unload, with every point that changed */
  onChange(callback: (changed: ReadonlySet<ExtensionKey>) => void): Dispose;
}

// ---------- Sub-plugins ----------

export interface SubPlugin {
  readonly id: string;
  /** The switch in Settings → "Features" */
  readonly name: () => string;
  readonly description: () => string;
  /** Declares the extensions. Synchronous; if it throws, none of its extensions are published */
  setup(ctx: SubPluginContext): void;
}

export interface SubPluginContext {
  readonly app: App;
  readonly store: TaskStore;
  /** Published extensions. Without those that are loaded together with this sub-plugin until `onReady` */
  readonly extensions: ExtensionReader;
  /** Loaded and unloaded with the sub-plugin: `lifetime.registerEvent(…)`, `.registerInterval(…)`, `.register(…)` */
  readonly lifetime: ObsidianComponent;

  /** The result removes this one extension early; unloading removes all of them */
  register<K extends ExtensionKey>(key: K, extension: ExtensionMap[K]): Dispose;
  /** Runs after all extensions are published and the lists are loaded: start timers and restore state here */
  onReady(callback: () => void): void;
  /** Runs when the user switches the feature off, before it is unloaded; not when Obsidian or Quiet Tasks closes */
  onSwitchOff(callback: () => Promise<void> | void): void;
}

export interface SubPluginHost {
  readonly extensions: ExtensionReader;
  /** Sets up all of them, then publishes once. One that fails is reported and left out */
  load(plugins: readonly SubPlugin[]): void;
  /** The lists are loaded: runs the `onReady` callbacks, and from then on those of later loads at once */
  ready(): void;
  /** Runs its `onSwitchOff` callbacks, then removes its extensions and unloads its `lifetime` */
  switchOff(id: string): Promise<void>;
  /** Quiet Tasks is unloaded: removes everything without `onSwitchOff` */
  dispose(): void;
  /** Why a sub-plugin could not be loaded, for the settings */
  readonly failed: ReadonlyMap<string, Error>;
}

// ---------- Task fields ----------

/** Value type of each field; a sub-plugin adds its own with `declare module` */
export interface TaskFieldValues {
  estimate: number;
  spent: number;
}

/** When a task is copied, and the field has to say whether it goes along */
export type CopyReason = "clipboard" | "next-occurrence" | "next-occurrence-subtask" | "capture";

export interface TaskField<Id extends keyof TaskFieldValues> extends Extension {
  readonly id: Id;
  /** Built-in names, always read. The name that is written can be configured, as now */
  readonly names: { readonly en: string; readonly zh: string };
  /** The text after `::`, or null if it is not a value of this field: then the field stays in the title. Never a `{{…}}` placeholder, which the core keeps */
  parse(text: string): TaskFieldValues[Id] | null;
  /** The text after `::`, or null to write no field (e.g. for 0 minutes) */
  serialize(value: TaskFieldValues[Id]): string | null;
  /** For the value or its placeholder. Required, so that no copy forgets the field */
  readonly keepOn: Readonly<Record<CopyReason, boolean>>;
}

export type TaskFieldExtension = { [Id in keyof TaskFieldValues]: TaskField<Id> }[keyof TaskFieldValues];

/** New on `TaskNode`, as `fields`. Values are replaced, never changed in place */
export type TaskFieldEntries = {
  readonly [Id in keyof TaskFieldValues]?: {
    readonly value: TaskFieldValues[Id];
    /** The field as last read or written (`[estimate::2h]`), written when the extension is gone or fails */
    readonly text: string;
  };
};

// ---------- Sections and the sidebar ----------

/** What the header, the shortcuts and the batch bar find out today by comparing section names */
export interface SectionTraits {
  /** Shows task rows: search, filters and the task actions of the header apply */
  readonly tasks: boolean;
  readonly batch: boolean;
  readonly hideCompleted: boolean;
  /** Tasks can be moved with Alt+↑/↓ */
  readonly arrange: boolean;
  readonly paste: boolean;
  /** Can be chosen as "Default view" and is part of "Next section" and "Previous section" */
  readonly main: boolean;
  /** The detail drawer can be open over it */
  readonly detail: boolean;
  /** Going to it closes the drawer of the section before */
  readonly closesDetail: boolean;
}

export interface SectionExtension extends Extension {
  label(): string;
  readonly icon: string;
  /** The heading it stands under in the sidebar; "foot" for an icon button beside the gear, null for a section that is opened from elsewhere */
  readonly group: "tasks" | "notes" | "planning" | "insights" | "foot" | null;
  readonly traits: SectionTraits;
  readonly board: SvelteComponent<{ ctx: QxViewContext }>;
  /** CSS classes of the element around the board */
  readonly boardClass?: string;
  /** Buttons and search box at the right of the header */
  readonly headerActions?: SvelteComponent<{ ctx: QxViewContext }>;
  /** The number in the sidebar; null for none */
  count?(ctx: QxViewContext): number | null;
  /** Escape was pressed: true if it was used, e.g. to clear the section's own search */
  onEscape?(ctx: QxViewContext): boolean;
}

/** A collapsible group of the sidebar, such as "My favorites" or "Tags" */
export interface SidebarGroupExtension extends Extension {
  /** Draws the heading too, since its buttons share state with the content */
  readonly content: SvelteComponent<{ ctx: QxViewContext }>;
}

/** A bar right below the header, such as the focus chip. It renders nothing while it has nothing to show */
export interface HeaderItemExtension extends Extension {
  readonly content: SvelteComponent<{ ctx: QxViewContext }>;
}

// ---------- Tasks ----------

export interface TaskRowItemExtension extends Extension {
  /** `title`: directly after the title; `meta`: with the right-aligned details */
  readonly slot: "title" | "meta";
  /** Null for nothing. Runs for every visible row on every update: no I/O, no walking all tasks */
  render(task: TaskNode, row: TaskRowEnv): RowChip | readonly RowChip[] | null;
}

export interface TaskRowEnv {
  readonly host: TaskHost;
  readonly list: ListInfo;
  /** The day the row is shown for (`YYYY-MM-DD`), on boards with days */
  readonly date?: string;
  readonly depth: number;
}

export interface RowChip {
  readonly text?: string;
  readonly icon?: string;
  readonly tooltip?: string;
  readonly tone?: "normal" | "muted" | "warning";
  onClick?(ev: MouseEvent): void;
}

export interface TaskMenuItemExtension extends Extension {
  /** Items of a group stand together, between separators */
  readonly group: "status" | "date" | "move" | "relations" | "edit";
  /** Adds nothing where it does not apply. `tasks` has several entries for a batch selection */
  addTo(menu: Menu, tasks: readonly { task: TaskNode; list: ListInfo }[], host: TaskHost): void;
}

export interface DetailSectionExtension extends Extension {
  readonly content: SvelteComponent<{ ctx: TaskHost; list: ListInfo; task: TaskNode }>;
}

export interface TaskLifecycleExtension extends Extension {
  /** Before an open task is completed or failed: minutes to add to its spent time in the same undo step */
  closing?(task: TaskNode, status: Exclude<TaskStatus, " ">): number;
  /** Before tasks and their subtasks are deleted */
  removing?(ids: ReadonlySet<string>): void;
}

/** What the rows and "What now?" need to know of a timer */
export interface TaskTimerExtension extends Extension {
  /** The task of the running or paused session */
  activeTaskId(): string | null;
  start(taskId: string): Promise<void>;
  /** The time and buttons of the session, as "What now?" shows them */
  readonly controls: SvelteComponent<{ ctx: TaskHost }>;
}

// ---------- Commands, settings and the status bar ----------

/** `CommandDef` as it is. Ids never change, because Obsidian stores hotkeys by them */
export type CommandExtension = Extension & CommandDef;

/** A fixed key of the view, handled while no text field has the focus */
export interface ViewKeyExtension extends Extension {
  readonly key: string;
  /** False if it does not apply now: the key is then left to others */
  run(ctx: QxViewContext): boolean;
}

export interface SettingsGroupExtension extends Extension {
  items(): SettingDefinitionItem[];
}

export interface StatusBarExtension extends Extension {
  /** The first extension that returns something owns Quiet Tasks's one status bar item */
  show(): { text: string; tooltip: string; onClick(ev: MouseEvent): void; menu?(): Menu } | null;
}
