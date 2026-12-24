// The list dashboard: a Bases file (`.base`) over the list files of the task folder, built from the list figures that
// "Write list figures to frontmatter" keeps in their frontmatter. Created once on request; the plugin never changes it.
import { App, TFile, normalizePath } from "obsidian";
import { tr } from "@quiet-tasks/i18n";
import { isRootFolder } from "@quiet-tasks/task-store/lists/folders";
import { parentFolder } from "@quiet-tasks/utilities/paths";

/** A YAML double-quoted scalar (JSON strings are valid YAML) */
const quote = (value: string) => JSON.stringify(value);

/**
 * The text of the dashboard file for the task folder `folder`: the Markdown files of the folder and its subfolders, a
 * formula "overdue" (next date before today, so it needs no file change when the day changes), column names in the
 * interface language, a table "Lists" of all lists and cards "Active" of the lists with open tasks, by next date.
 * Expressions write `note["tasks-open"]`: Bases reads `note.tasks-open` as a subtraction there.
 */
// @tg: implements:: [[openspec:list-figures#List dashboard]]
export function listDashboardBase(folder: string): string {
  const filters = [`file.ext == "md"`];
  if (!isRootFolder(folder)) filters.unshift(`file.inFolder(${quote(normalizePath(folder))})`);
  const columns: [string, string][] = [
    ["file.name", tr("dashboard.list")],
    ["note.tasks-open", tr("dashboard.open")],
    ["note.tasks-done", tr("dashboard.done")],
    ["note.tasks-progress", tr("dashboard.progress")],
    ["note.tasks-next-due", tr("dashboard.nextDue")],
    ["formula.overdue", tr("dashboard.overdue")],
    ["note.tasks-last-done", tr("dashboard.lastDone")],
  ];
  const order = columns.map(([key]) => `      - ${key}`).join("\n");
  return [
    "filters:",
    "  and:",
    ...filters.map((f) => `    - ${quote(f)}`),
    "formulas:",
    `  overdue: ${quote('if(note["tasks-next-due"], date(note["tasks-next-due"]) < today(), false)')}`,
    "properties:",
    ...columns.flatMap(([key, name]) => [`  ${key}:`, `    displayName: ${quote(name)}`]),
    "views:",
    "  - type: table",
    `    name: ${quote(tr("dashboard.tableView"))}`,
    "    order:",
    order,
    "    sort:",
    "      - property: file.name",
    "        direction: ASC",
    "  - type: cards",
    `    name: ${quote(tr("dashboard.cardsView"))}`,
    "    filters:",
    "      and:",
    `        - ${quote('note["tasks-open"] > 0')}`,
    "    order:",
    order,
    "    sort:",
    "      - property: note.tasks-next-due",
    "        direction: ASC",
    "",
  ].join("\n");
}

/** The path the user entered for the dashboard, with `.base` appended when it has no such extension */
export function dashboardPath(input: string): string {
  const path = normalizePath(input.trim());
  return path.toLowerCase().endsWith(".base") ? path : `${path}.base`;
}

/**
 * Create the dashboard file at `path` for the task folder `folder`, with missing parent folders, and open it. A file
 * that already exists at the path is left unchanged and opened. Returns whether a file was created.
 */
// @tg: implements:: [[openspec:list-figures#List dashboard]]
export async function createListDashboard(app: App, path: string, folder: string): Promise<{ created: boolean; file: TFile | null }> {
  const existing = app.vault.getAbstractFileByPath(path);
  if (existing) {
    const file = existing instanceof TFile ? existing : null;
    if (file) await app.workspace.getLeaf(false).openFile(file);
    return { created: false, file };
  }
  const dir = parentFolder(path);
  if (dir && !app.vault.getAbstractFileByPath(dir)) await app.vault.createFolder(dir).catch(() => {});
  const file = await app.vault.create(path, listDashboardBase(folder));
  await app.workspace.getLeaf(false).openFile(file);
  return { created: true, file };
}
