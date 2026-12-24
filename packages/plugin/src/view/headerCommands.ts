// The plugin's commands whose hotkeys the tooltips of the header name
/** The plugin's id (manifest.json): Obsidian keeps a command's hotkeys under `<plugin id>:<command id>` */
export const PLUGIN_ID = "quiet-tasks";

/**
 * The commands whose hotkeys the header's tooltips name: "+", search, "Undo", "Batch", "Hide completed", the layout
 * switch, the "Report" button of "My day" and the "What now?" button
 */
export const HEADER_COMMANDS = [
  "view-new-task",
  "search-tasks",
  "view-undo",
  "view-toggle-batch-mode",
  "view-toggle-hide-completed",
  "view-switch-layout",
  "copy-daily-report",
  "open-what-now",
] as const;
export type HeaderCommand = (typeof HEADER_COMMANDS)[number];

/** The id under which Obsidian knows a command of the plugin */
export function fullCommandId(command: HeaderCommand): string {
  return `${PLUGIN_ID}:${command}`;
}
