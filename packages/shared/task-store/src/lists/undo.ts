// What deleting a list takes out of the settings, and putting it back when the deletion is undone. The file itself is
// kept as text in the undo step (see `TaskStore.deleteList` and `TaskStore.undo`).
import { findContext } from "#task-store/contexts";
import type { ListLayoutChoice, TaskStoreSettings } from "#task-store/settings";

/** What the settings held about a deleted list: a value it did not have is missing */
export interface DeletedListSettings {
  color?: string;
  icon?: string;
  layout?: ListLayoutChoice;
  /** The whole list order and pins before the deletion, for the list's place in them; missing if it was in neither */
  order?: string[];
  pinned?: string[];
  /** Names of the contexts whose default list it was */
  contexts?: string[];
}

/** Take a list out of the settings: its color, icon, place in the list order, pin and as a context's default list; returns what was taken */
// @tg: implements:: [[openspec:task-lists#Deleting lists]]
export function takeListSettings(s: TaskStoreSettings, name: string): DeletedListSettings {
  const taken: DeletedListSettings = {};
  if (s.listOrder?.includes(name)) taken.order = [...s.listOrder];
  if (s.pinnedLists?.includes(name)) taken.pinned = [...s.pinnedLists];
  if (s.listColors?.[name]) taken.color = s.listColors[name];
  if (s.listIcons?.[name]) taken.icon = s.listIcons[name];
  if (s.listLayouts?.[name]) taken.layout = s.listLayouts[name];
  const contexts = (s.contexts || []).filter((c) => c.defaultList === name);
  if (contexts.length) taken.contexts = contexts.map((c) => c.name);
  for (const c of contexts) delete c.defaultList;
  s.listOrder = (s.listOrder || []).filter((n) => n !== name);
  s.pinnedLists = (s.pinnedLists || []).filter((n) => n !== name);
  if (s.listColors) delete s.listColors[name];
  if (s.listIcons) delete s.listIcons[name];
  if (s.listLayouts) delete s.listLayouts[name];
  return taken;
}

/**
 * Put back what `takeListSettings` took of the list `name`, now for the list `as` (the same name, unless another list
 * has it by now)
 */
// @tg: implements:: [[openspec:task-lists#Undoing a list deletion]]
export function putBackListSettings(s: TaskStoreSettings, name: string, taken: DeletedListSettings, as: string) {
  if (taken.order) s.listOrder = insertBack(s.listOrder || [], taken.order, name, as);
  if (taken.pinned) s.pinnedLists = insertBack(s.pinnedLists || [], taken.pinned, name, as);
  for (const n of taken.contexts ?? []) {
    const c = findContext(s.contexts, n);
    // A default list chosen since then stays
    if (c && !c.defaultList) c.defaultList = as;
  }
  s.listColors = { ...(s.listColors || {}) };
  s.listIcons = { ...(s.listIcons || {}) };
  if (taken.color) s.listColors[as] = taken.color;
  else delete s.listColors[as];
  if (taken.icon) s.listIcons[as] = taken.icon;
  else delete s.listIcons[as];
  s.listLayouts = { ...(s.listLayouts || {}) };
  if (taken.layout) s.listLayouts[as] = taken.layout;
  else delete s.listLayouts[as];
}

/**
 * `names` with `as` where `name` was in `before`: right after the nearest name before it that is still there, else
 * right before the nearest one after it, else at the end. So it finds its place also after other names were added,
 * moved or removed since.
 */
export function insertBack(names: readonly string[], before: readonly string[], name: string, as: string): string[] {
  const out = names.filter((n) => n !== as);
  const at = before.indexOf(name);
  for (let i = at - 1; i >= 0; i--) {
    const j = out.indexOf(before[i]);
    if (j >= 0) return [...out.slice(0, j + 1), as, ...out.slice(j + 1)];
  }
  for (let i = at + 1; i < before.length; i++) {
    const j = out.indexOf(before[i]);
    if (j >= 0) return [...out.slice(0, j), as, ...out.slice(j)];
  }
  return [...out, as];
}

/** `path` if no file has it (`taken`: the paths in the vault, ignoring case), else `… 2.md`, `… 3.md` and so on */
export function freePath(path: string, taken: Iterable<string>): string {
  const have = new Set([...taken].map((p) => p.toLowerCase()));
  const base = path.replace(/\.md$/i, "");
  let out = path;
  for (let n = 2; have.has(out.toLowerCase()); n++) out = `${base} ${n}.md`;
  return out;
}
