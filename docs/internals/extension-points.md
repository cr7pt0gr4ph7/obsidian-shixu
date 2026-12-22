# Extension points and sub-plugins

> **Status: proposal.** Nothing here is implemented. The TypeScript blocks form one draft that
> type-checks against the current code; names and details are open.

A **sub-plugin** is a feature of Shixu (the focus timer, goals, "Memos") that is bundled with the
plugin but plugged into it from outside: the core does not import it. It adds **extensions** to
**extension points**, e.g. a field to the task line or a chip to the task row.

Goals: features can be split out, switched off and removed at runtime, and the order in which they
load never matters. Not a goal for now: loading code at runtime, or opening the points to other
Obsidian plugins. Only the public API ([`src/api.ts`](../../src/api.ts)) carries a promise of
stability.

## Rules

1. **Collect, then commit.** `setup()` only declares. The host runs the setup of all sub-plugins,
   then publishes all their extensions at once. No setup can see whether another one ran before it.
2. **Order is data.** Readers get extensions sorted by `order`, then `id`; never by registration.
   Where several could claim the same text, a rule on the text decides (the longest match), not the
   first to ask.
3. **Ids are unique per point.** No order-independent winner exists for a duplicate, so it is an
   error, and a test that loads all bundled sub-plugins catches it. Ids are saved in settings and
   must never be renamed.
4. **Look up, don't hold.** Code reads a point when it needs it. An extension object is never
   stored in a task, in the settings or in a file; only its id or its text is.
5. **The core owns the delimiters, extensions own the meaning.** Where a value in a task line starts
   and ends never depends on which sub-plugins are loaded. See [Unloading](#unloading).
6. **Everything registered is undone by the host.** A sub-plugin has no teardown code of its own
   for extensions, events, intervals or commands.

## The registry and the host

`register(key, extension)` is offered on the context passed to `setup()`, not globally, so that the
host knows whose extension it is and can remove it again.

```ts
import type { App, Component as ObsidianComponent, Menu, SettingDefinitionItem } from "obsidian";
import type { Component as SvelteComponent } from "svelte";
import type { CommandDef } from "../commands";
import type { ListInfo, TaskNode, TaskStatus, TaskStore } from "../store";
import type { TaskHost } from "../view/host.svelte";
import type { ShixuViewContext } from "../view/context.svelte";

export type Dispose = () => void;

export interface Extension {
  /** Unique within its extension point; saved in settings, so never renamed */
  readonly id: string;
  /** Place among the extensions of the point (default 0); equal places are sorted by id */
  readonly order?: number;
}

/** Every extension point. A sub-plugin can add its own point with `declare module` */
export interface ExtensionMap {
  // First set
  "repeat-rule": RepeatRuleExtension;
  "task-field": TaskFieldExtension;
  "section": SectionExtension;
  "sidebar-group": SidebarGroupExtension;
  "task-row-item": TaskRowItemExtension;
  // Further candidates
  "task-menu-item": TaskMenuItemExtension;
  "detail-section": DetailSectionExtension;
  "task-lifecycle": TaskLifecycleExtension;
  "command": CommandExtension;
  "settings-group": SettingsGroupExtension;
  "quick-add-rule": QuickAddRuleExtension;
  "query-field": QueryFieldExtension;
  "status-bar": StatusBarExtension;
  "stats-card": StatsCardExtension;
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

export interface SubPlugin {
  readonly id: string;
  /** Interface texts, added under the sub-plugin's id and removed with it */
  readonly texts?: { en: Record<string, unknown>; zh: Record<string, unknown> };
  /** Declares the extensions. Synchronous; if it throws, none of its extensions are published */
  setup(ctx: SubPluginContext): void;
}

export interface SubPluginContext {
  readonly app: App;
  readonly store: TaskStore;
  /** Published extensions; empty during `setup()`, use it from `onReady` or later */
  readonly extensions: ExtensionReader;
  /** The sub-plugin's own part of data.json, kept while it is unloaded */
  readonly settings: SubPluginSettings;
  /** Loaded and unloaded with the sub-plugin: `lifetime.registerEvent(…)`, `.registerInterval(…)`, `.register(…)` */
  readonly lifetime: ObsidianComponent;

  /** The result removes this one extension early; unloading removes all of them */
  register<K extends ExtensionKey>(key: K, extension: ExtensionMap[K]): Dispose;
  /** Runs after all extensions are published: start timers and restore state here */
  onReady(callback: () => void): void;
}

export interface SubPluginSettings {
  get<T>(key: string, fallback: T): T;
  set(key: string, value: unknown): Promise<void>;
}

export interface SubPluginHost extends ExtensionReader {
  /** Sets up all of them, then publishes once. One that fails is reported and left out */
  load(plugins: readonly SubPlugin[]): Promise<void>;
  unload(id: string): Promise<void>;
}
```

- **At start**, `onload()` calls `host.load(SUB_PLUGINS)` before the first read of the lists. `SUB_PLUGINS`
  is a plain array of imports.
- **Views follow** a change through the existing `ctx.refresh()`: everything that already depends on
  `ctx.rev` is computed again.
- **A dependency on another sub-plugin** is a lookup that may find nothing (`extensions.get(…)`),
  never an import or a declared load order.

## Repeat rules

A task keeps its rule as text (`TaskNode.repeat`), as now. A `RepeatRule` is what that text means
at the moment, so unloading a provider changes the meaning but not the data.

```ts
/** `YYYY-MM-DD` */
export type IsoDate = string;

export interface RepeatRule {
  /** The text written after `🔁` */
  readonly text: string;
  /** What the dates count from: the task's date, or the day it was completed ("when done") */
  readonly anchor: "date" | "completion";
  /** The dates after `after`, ascending, counted from `anchor`. May be endless; ends when the rule does */
  occurrences(anchor: IsoDate, after: IsoDate): Iterable<IsoDate>;
  /** The name in the interface language: "Every 2 weeks" */
  label(): string;
}

/** A rule some provider understands */
export interface KnownRepeatRule extends RepeatRule {
  readonly kind: "known";
  /** The id of the extension that read it */
  readonly provider: string;
}

/** Any text not read to its end: shown verbatim, repeats by the known rule it starts with, else on the next day */
export interface CustomRepeatRule extends RepeatRule {
  readonly kind: "custom";
}

export interface RepeatRuleExtension extends Extension {
  /** The rule at the start of `text` and how much of it was read, or null */
  parse(text: string): { rule: KnownRepeatRule; length: number } | null;
  /** Rules to offer in "New task" and the detail drawer */
  choices?(date: IsoDate | null): KnownRepeatRule[];
}

/** What the core uses, built on the extensions */
export interface RepeatRules {
  /** Never fails: text no provider reads becomes a `CustomRepeatRule` */
  parse(rule: string): KnownRepeatRule | CustomRepeatRule;
  /** The first date after `today`, or null when the rule has ended */
  next(rule: string, date: IsoDate | null, today: IsoDate): IsoDate | null;
}
```

- **The longest match wins**, so `every month on the 15th` goes to the provider that reads all of it
  and not to the standard one, which reads `every month`.
- **No `serialize`.** `rule.text` is the written form. A separate function would need a provider to be
  loaded in order to save a file.
- **`occurrences` counts from the anchor**, not from the previous date: January 31 monthly gives
  February 28, then March 31. The arguments also remove today's limit of 1,000 steps.
- `nextOccurrence`, `humanRepeat` and `canonicalRepeat` in `src/parser/dates.ts` become the
  provider `standard`. Each of them has its own copy of the same regular expression today.

## Task fields

An extension never sees the task line. The core finds `[name::value]` and hands over the value, so
fields cannot take each other's text and the order in which they are read does not matter.

```ts
/** Value type of each field; a sub-plugin adds its own with `declare module` */
export interface TaskFieldValues {
  estimate: number;
  spent: number;
}

/** When a task is copied, and the field has to say whether it goes along */
export type CopyReason = "clipboard" | "next-occurrence" | "next-occurrence-subtask" | "move-to-new-task";

export interface TaskField<Id extends keyof TaskFieldValues> extends Extension {
  readonly id: Id;
  /** Built-in names, always read. The name that is written can be configured, as now */
  readonly names: { en: string; zh: string };
  /** The text after `::`, or null if it is not a value of this field: then it stays in the title */
  parse(text: string): TaskFieldValues[Id] | null;
  /** The text after `::`, or null to write no field (e.g. for 0 minutes) */
  serialize(value: TaskFieldValues[Id]): string | null;
  /** The value of a line with the field twice; default: the first one, and the other stays in the title */
  combine?(a: TaskFieldValues[Id], b: TaskFieldValues[Id]): TaskFieldValues[Id];
  /** Required, so that no copy forgets the field */
  readonly keepOn: Readonly<Record<CopyReason, boolean>>;
}

export type TaskFieldExtension = { [Id in keyof TaskFieldValues]: TaskField<Id> }[keyof TaskFieldValues];

/** New on `TaskNode`, as `fields`. Values are replaced, never changed in place */
export type TaskFieldEntries = {
  readonly [Id in keyof TaskFieldValues]?: {
    readonly value: TaskFieldValues[Id];
    /** The field as last read or written (`[estimate::2h]`), used when the extension is gone */
    readonly text: string;
  };
};
```

- **Place in the line:** after `[order::N]` and before the completion date, sorted by `order`. That is
  where the time fields are now.
- **`keepOn`** replaces the hand-written lists of properties in `spawnNextRepeatIfNeeded`,
  `moveToNewTask` and `copyForClipboard`, which every new field has to be added to today.
- **Dates, status, tags, priority, `order` and the block id stay in the core.** Too much depends on them.
- **Emoji forms** (`🎯[[Ship v2]]`) are left out of the first version. They only matter once goals or
  blockers move out.

## Sections and the sidebar

```ts
/** What the header, the shortcuts and the batch bar ask about a section today by comparing its name */
export interface SectionTraits {
  /** Shows tasks: search, filters, "New task" and the detail drawer apply */
  readonly tasks: boolean;
  readonly batch: boolean;
  readonly hideCompleted: boolean;
  /** Tasks can be pasted and moved with Alt+↑/↓ */
  readonly arrangeable: boolean;
  /** Layouts of the layout switch; none: no switch */
  readonly layouts?: readonly ("list" | "board")[];
}

export interface SectionExtension extends Extension {
  label(): string;
  readonly icon: string;
  /** The heading it stands under in the sidebar */
  readonly group: "tasks" | "notes" | "planning" | "insights";
  readonly traits: SectionTraits;
  readonly board: SvelteComponent<{ ctx: ShixuViewContext }>;
  readonly boardClass?: string;
  /** Buttons at the right of the header */
  readonly headerActions?: SvelteComponent<{ ctx: ShixuViewContext }>;
  /** The number in the sidebar; null for none */
  count?(ctx: ShixuViewContext): number | null;
}

/** A collapsible block of the sidebar, such as "My favorites" or "Tags" */
export interface SidebarGroupExtension extends Extension {
  label(): string;
  readonly content: SvelteComponent<{ ctx: ShixuViewContext }>;
  readonly headActions?: SvelteComponent<{ ctx: ShixuViewContext }>;
}
```

- **The traits are the real work.** More than 75 lines in `src/` compare the section with a name. A new
  section only works once those ask for a trait instead.
- **When the open section goes away**, the view shows "My day". A saved "Default view" stays in the
  settings and applies again when the section returns.
- **Own panes** (like the Today panel) are not a point yet: Obsidian's public API can register a view
  type but not remove a single one before the whole plugin unloads. If one is needed, the core
  registers a shell view that shows the extension or a "not available" text.

## Task rows

```ts
export interface TaskRowItemExtension extends Extension {
  /** `title`: directly after the title; `meta`: with the right-aligned details */
  readonly slot: "title" | "meta";
  /** Null for nothing. Runs for every visible row on every update: no I/O, no walking all tasks */
  render(task: TaskNode, row: TaskRowEnv): RowChip | readonly RowChip[] | null;
}

export interface TaskRowEnv {
  readonly host: TaskHost;
  readonly list: ListInfo;
  /** The day the row is shown for, on boards with days */
  readonly date?: IsoDate;
  readonly depth: number;
}

export interface RowChip {
  readonly text?: string;
  readonly icon?: string;
  readonly tooltip?: string;
  readonly tone?: "normal" | "muted" | "warning";
  onClick?(ev: MouseEvent): void;
}
```

A chip is data, not a component: rows are the hot path, all rows must stay one line high, and the core
keeps the control over markup, keyboard and touch behavior. The built-in chips (lock, waiting, tags,
goals, list, repeat, date, time) get fixed `order` values in steps of 100, so there is room between them.

## Further candidates

Sorted by how much they help to split a feature out:

| Point | Used by | Today |
| --- | --- | --- |
| `task-menu-item` | Focus, goals, blockers, waiting | Hard-coded in `singleTaskMenu` and `batchTaskMenu` |
| `detail-section` | Focus, goals, dependencies | Hard-coded in `TaskDetail.svelte` |
| `task-lifecycle` | Focus | `store.onClose` and `store.onRemove`, which take one listener only |
| `command` | Every feature | Already a table (`COMMANDS`) |
| `settings-group` | Every feature | One file, `settings-view.ts` |
| `quick-add-rule` | Repeat rules, estimates (`~2h`) | A sequence of replacements in `parseSmartInput` |
| `query-field` | Every task field | Closed list in `query/parse.ts` and `query/match.ts` |
| `status-bar` | Focus, today's progress | `updateStatusBar` knows both |
| `stats-card` | Focus, goals | Hard-coded in `StatsBoard.svelte` |

Possible later: report sections, usage hints, quick filters, list figures. **Not** recommended: sort
modes, drag and drop, undo and the reading of list files. They are the core, and every one of them
would need rules for how extensions combine.

```ts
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
  /** Before a task is completed or failed: field values to save in the same undo step */
  closing?(task: TaskNode, status: Exclude<TaskStatus, " ">): Partial<TaskFieldValues> | void;
  /** Before tasks and their subtasks are deleted */
  removing?(ids: ReadonlySet<string>): void;
}

/** `CommandDef` as it is; ids stay as they are, because hotkeys are stored by them */
export type CommandExtension = Extension & CommandDef;

export interface SettingsGroupExtension extends Extension {
  label(): string;
  /** Obsidian 1.13 and later; the core renders the same items itself in older versions */
  items(settings: SubPluginSettings): SettingDefinitionItem[];
}

export interface QuickAddRuleExtension extends Extension {
  /** Everything it recognizes in the text as typed. Of overlapping matches the longest wins, then the leftmost */
  find(text: string, env: { today: IsoDate; languages: readonly string[] }): readonly QuickAddMatch[];
}

export interface QuickAddMatch {
  readonly start: number;
  readonly end: number;
  readonly set: Partial<Pick<TaskNode, "due" | "time" | "repeat" | "important" | "urgent">>;
  readonly fields?: Partial<TaskFieldValues>;
}

export interface QueryFieldExtension extends Extension {
  /** `id` is the operator: `estimate:>2h`. Null for a value it does not take */
  compile(value: string, today: IsoDate): ((task: TaskNode) => boolean) | null;
}

export interface StatusBarExtension extends Extension {
  /** The first extension that returns something owns the one status bar item */
  show(): { text: string; tooltip: string; onClick(): void; menu?(): Menu } | null;
}

export interface StatsCardExtension extends Extension {
  readonly content: SvelteComponent<{ ctx: ShixuViewContext }>;
}
```

- **`closing` returns values instead of changing the task**, and a sub-plugin returns only its own
  fields. The results therefore cannot conflict, and the order of the calls does not matter.
- **`query-field`** needs one new node in the query tree, `{ type: "field"; name; value }`. With the
  extension unloaded, the term becomes an `unknown-field` problem and keeps its text.

## Unloading

Switching a feature off must not damage files, even if tasks are edited while it is off.

| What | While the sub-plugin is unloaded |
| --- | --- |
| A field in a file | Stays in the title as `[estimate::2h]`, like any unknown field today, and is read again later |
| A field of a task in memory | Written from `text`, so an edit made during the switch cannot lose it |
| A repeat rule | Its text is kept; the task repeats by the standard rule it starts with, else on the next day |
| Settings | Kept in data.json |
| A saved section or search | Kept; shown as "My day" or as a problem |

After `task-field` changes, the store reads the lists again, as `applyFieldFormat` does today when a
field name changes. Undo is not affected: its steps hold the text of the files.

Rule 5 exists because the reader breaks it in two places, which would turn unloading into damage:

1. **Text after a standard rule moves into the title.** `- [ ] Rent 📅 2026-12-15 🔁 every month on the 15th`
   is read as the title `Rent on the 15th` with the rule `every month`, and is saved that way. The Tasks
   plugin writes such rules, so this **affects files today**, without any sub-plugin. Proposed: `on …` and
   `when …` after a standard rule always belong to the rule's text, whether or not a provider reads them.
2. **A custom rule swallows unknown emoji markers.** `🔁 每天 🧭 x` is read as the rule `每天 🧭 x`. Proposed:
   the core keeps one fixed list of markers that end a rule, including those of unloaded sub-plugins.

## Example

```ts
export const focusTime: SubPlugin = {
  id: "focus-time",
  setup(ctx) {
    ctx.register("task-field", {
      id: "estimate",
      order: 100,
      names: { en: "estimate", zh: "预计" },
      parse: (text) => (/^\s*\d+m\s*$/.test(text) ? parseInt(text, 10) : null),
      serialize: (minutes) => (minutes > 0 ? `${minutes}m` : null),
      keepOn: { clipboard: true, "next-occurrence": true, "next-occurrence-subtask": true, "move-to-new-task": false },
    });
    ctx.register("task-row-item", {
      id: "estimate",
      slot: "meta",
      order: 900,
      render(task) {
        const minutes = (task as TaskNode & { fields?: TaskFieldEntries }).fields?.estimate?.value;
        return minutes ? { text: `${minutes}m`, icon: "timer" } : null;
      },
    });
  },
};
```

## Suggested steps

Each step can be merged on its own and changes nothing visible, except the fix in step 1.

1. Fix the two delimiter problems above.
2. Registry and host, with `repeat-rule` as the first point: small, pure and well covered by tests.
3. `task-row-item`, `task-menu-item`, `detail-section`, `command`, `settings-group`: move existing code
   behind them.
4. `task-field` and `task-lifecycle`, then **move the focus timer out** as the first real sub-plugin. It
   needs nearly every point, so it shows early whether the interfaces are right.
5. `section`, after the comparisons of section names became traits. "Memos" is the natural first one.

Two tests hold the main promises for every sub-plugin, present and future:

- **Load order:** loading the bundled sub-plugins in different orders gives the same published lists and
  the same text for all fixture files.
- **Unloading:** for each sub-plugin, read the fixtures with it, unload it, edit and save, load it again:
  every field and rule still has its value.

## Open questions

1. **Who may switch sub-plugins off?** The draft allows users to, with a toggle per feature. If it is
   only about code structure, the settings part gets smaller, but the unloading rules stay.
2. **Should repeat rules follow the Tasks plugin's grammar** (`every week on Monday, Thursday`, `when done`)?
   The draft assumes so for `anchor` and for the fix in step 1.
