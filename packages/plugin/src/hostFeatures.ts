// What the program that runs the plugin supports beyond files and Obsidian's interface parts. Obsidian supports all of
// it and configures nothing; another host says what it supports, and the plugin leaves out the rest

/** The features a host may lack, each with what it needs of the host */
export const HOST_FEATURES = [
  /** Adding tasks from a note, and dropping tasks on one: the note editor with its menus, and the file menu */
  "noteEditor",
  /** Opening a note or a list file: `workspace.openLinkText()` and `leaf.openFile()` */
  "openNotes",
  /** `obsidian://quiet-tasks` links: a handler for the address */
  "obsidianLinks",
  /** The list dashboard: a program that shows Bases files */
  "bases",
  /** `plugin.api` and `plugin.queries`: other plugins or scripts that call them */
  "pluginApi",
  /** Connected apps: a server on this computer. Phones lack it in Obsidian too */
  "externalApps",
  /** Calendar feeds: requests to any address, and a cache in the plugin's folder */
  "calendars",
  /** Today's progress and the focus timer in the status bar. Phones lack it in Obsidian too */
  "statusBar",
  /** The Today panel: sidebars beside the view, or the drawers of a phone */
  "sidebars",
  /** Files the user can get at: their paths, how tasks are written to them, figures in list files, backups of the settings */
  "vaultFiles",
  /** A system notification when a focus session or break ends, for which a web page asks for the permission */
  "notifications",
] as const;

export type HostFeature = (typeof HOST_FEATURES)[number];

let supported: ReadonlySet<HostFeature> = new Set(HOST_FEATURES);

/**
 * Says what the host supports: only the features named, so one that is added later stays out until the host names it.
 * A host other than Obsidian calls it once, before it creates the plugin; without it, every feature is there
 */
// @tg: implements:: [[openspec:host-features#Features of the host]]
// @tg: implements:: [[decisions#Host names the features it supports]]
export function setHostFeatures(features: Iterable<HostFeature>) {
  supported = new Set(features);
}

/** Whether the host supports a feature. If not, nothing of it is shown, registered or started; its settings stay saved */
// @tg: implements:: [[openspec:host-features#Features of the host]]
export function hostSupports(feature: HostFeature): boolean {
  return supported.has(feature);
}
