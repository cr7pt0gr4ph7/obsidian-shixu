// What follows when lists get other names, because one was renamed or a folder above them was
import type { TaskStoreSettings } from "#task-store/settings";
import { uniq } from "@quiet-tasks/utilities/text";

/** `path` once the folder `from` is called `to`: changed if it is that folder or lies in it. For the vault paths of files and for folders */
export function movedPath(path: string, from: string, to: string): string {
  return path === from ? to : movedList(path, from, to);
}

/** The name of the list `name` once the folder `from` is called `to`. A list can have the same name as a folder beside it: it stays */
export function movedList(name: string, from: string, to: string): string {
  return name.startsWith(from + "/") ? to + name.slice(from.length) : name;
}

/** Give everything the settings hold about lists (color, icon, layout, place in the order, pin, default list of a context) to their new names */
// @tg: implements:: [[openspec:task-lists#Renaming lists]]
// @tg: implements:: [[openspec:task-lists#Renaming folders]]
// @tg: implements:: [[openspec:contexts#Default list of a context]]
export function renameListsInSettings(s: TaskStoreSettings, rename: (name: string) => string) {
  for (const values of [s.listColors, s.listIcons, s.listLayouts] as (Record<string, unknown> | undefined)[]) {
    for (const [name, value] of Object.entries(values ?? {})) {
      const to = rename(name);
      if (to === name) continue;
      delete values![name];
      values![to] = value;
    }
  }
  s.listOrder = uniq((s.listOrder || []).map(rename));
  s.pinnedLists = uniq((s.pinnedLists || []).map(rename));
  for (const c of s.contexts || []) if (c.defaultList) c.defaultList = rename(c.defaultList);
}

/** The settings that are the path of a folder or file, which can lie in a folder of lists */
const PATH_SETTINGS = ["memoFolder", "goalFolder", "templateFolder", "focusLogFile", "deletedTasksFile", "activityLogFile"] as const;

export type PathSettings = Pick<TaskStoreSettings, (typeof PATH_SETTINGS)[number]>;

/** The path settings as they are now */
export function pathSettings(s: TaskStoreSettings): PathSettings {
  return Object.fromEntries(PATH_SETTINGS.map((key) => [key, s[key]])) as PathSettings;
}

/** Let the path settings follow a folder from the vault path `from` to `to` */
// @tg: implements:: [[openspec:task-lists#Renaming folders]]
export function movePathSettings(s: TaskStoreSettings, normalize: (path: string) => string, from: string, to: string) {
  for (const key of PATH_SETTINGS) {
    const path = s[key] && normalize(s[key]);
    if (path && movedPath(path, from, to) !== path) s[key] = movedPath(path, from, to);
  }
}
