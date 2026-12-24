// The interfaces of the extension system: extension points, extensions and sub-plugins. A feature is a sub-plugin that
// registers extensions; the core reads them from the registry when it needs them
import type { App, Component as ObsidianComponent } from "obsidian";
import type { Component as SvelteComponent } from "svelte";
import type { TaskStore } from "#obsidian-plugin/store";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import type { Section } from "#obsidian-plugin/view/sections";

export type Dispose = () => void;

export interface Extension {
  /** Unique within its extension point. May be saved in settings, so it is never renamed */
  readonly id: string;
  /** Place among the extensions of the point (default 0); equal places are sorted by id */
  readonly order?: number;
}

/** Every extension point, with the type of its extensions */
export interface ExtensionMap {
  section: SectionExtension;
  "sidebar-group": SidebarGroupExtension;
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
  /** Its name in the interface */
  readonly name: () => string;
  /** Declares the extensions. If it throws, none of its extensions are published */
  setup(ctx: SubPluginContext): void;
}

export interface SubPluginContext {
  readonly app: App;
  readonly store: TaskStore;
  /** Published extensions. Without those that are loaded together with this sub-plugin until `onReady` */
  readonly extensions: ExtensionReader;
  /** Unloaded with the sub-plugin: `lifetime.registerEvent(…)`, `.registerInterval(…)`, `.register(…)` */
  readonly lifetime: ObsidianComponent;

  /** Only during `setup()`. The result removes this one extension early; unloading removes all of them */
  register<K extends ExtensionKey>(key: K, extension: ExtensionMap[K]): Dispose;
  /** Runs after all extensions are published and the lists are loaded: start timers and restore state here */
  onReady(callback: () => void): void;
  /** Runs when the user switches the feature off, before it is unloaded; not when Obsidian or Quiet Tasks closes */
  onSwitchOff(callback: () => Promise<void> | void): void;
}

// ---------- Sections and the sidebar ----------

/** What the header, the shortcuts and the batch bar need to know of a section */
export interface SectionTraits {
  /** Shows task rows: the search, the filters and the batch bar apply */
  readonly tasks: boolean;
  /** Has the "Batch" button */
  readonly batch: boolean;
  /** Has the "Hide completed" button */
  readonly hideCompleted: boolean;
  /** Alt+↑/↓ move its top-level tasks */
  readonly arrange: boolean;
  /** Tasks can be pasted */
  readonly paste: boolean;
  /** Can be the "Default view" and is part of "Next section" and "Previous section" */
  readonly main: boolean;
  /** The detail drawer can be shown */
  readonly detail: boolean;
  /** Choosing the section closes an open detail drawer */
  readonly closesDetail: boolean;
}

/** The headings of the sidebar that sections stand under, in their order */
export const SECTION_GROUPS = ["tasks", "notes", "planning", "insights"] as const;
export type SectionGroup = (typeof SECTION_GROUPS)[number];

export interface SectionExtension extends Extension {
  readonly id: Section;
  label(): string;
  readonly icon: string;
  /** The heading it stands under in the sidebar; "foot": an icon button at the bottom, left of the gear; null: not in the sidebar */
  readonly group: SectionGroup | "foot" | null;
  readonly traits: SectionTraits;
  readonly board: SvelteComponent<{ ctx: QxViewContext }>;
  /** Classes of the scrolling element around the board */
  readonly boardClass?: string;
  /** The number in the sidebar; null for none */
  count?(ctx: QxViewContext): number | null;
  /** Escape with nothing else to close: true if the section used it, e.g. to clear a search of its own */
  onEscape?(ctx: QxViewContext): boolean;
}

/** A group of the sidebar below the sections, such as "My favorites" or "Tags". It draws its own heading */
export interface SidebarGroupExtension extends Extension {
  readonly content: SvelteComponent<{ ctx: QxViewContext }>;
}
