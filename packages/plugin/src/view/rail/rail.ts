// Left navigation sidebar: helpers shared by its components (counts, collapsed groups, width, keeping an entry in place)
import { flushSync } from "svelte";
import { today } from "@quiet-tasks/utilities/dates";
import { DEFAULT_SETTINGS } from "#obsidian-plugin/settings/index";
import { RailGroupKey } from "@quiet-tasks/task-store/settings";
import { isUnscheduled } from "@quiet-tasks/task-parser/taskDates";
import { dayOpenCount, rowsOnDay } from "@quiet-tasks/task-views/today";
import { MANUAL_SORTS, TAG_SORTS, type RailSort } from "@quiet-tasks/task-views/sidebarSort";
import type { ListInfo } from "@quiet-tasks/task-parser/model";
import type { Section } from "#obsidian-plugin/view/sections";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { waitingCount } from "#obsidian-plugin/view/task/waiting";
import { isOpenStatus } from "#obsidian-plugin/statuses";

const RAIL_MIN_WIDTH = 150;
const RAIL_MAX_WIDTH = 480;
export const RAIL_DEFAULT_WIDTH = 196;
/** Width of the handle at the left edge of the view that shows a hidden sidebar again */
export const RAIL_HANDLE_WIDTH = 12;

// @tg: implements:: [[openspec:sidebar#Resizable sidebar]]
export function clampRailWidth(w: unknown): number {
  const n = typeof w === "number" && isFinite(w) ? w : RAIL_DEFAULT_WIDTH;
  return Math.round(Math.min(RAIL_MAX_WIDTH, Math.max(RAIL_MIN_WIDTH, n)));
}

/**
 * Sets the sidebar's width (`--qx-rail-width`) on the sidebar element of the view `root`. It is set there, not on
 * the view, because changing an inherited custom property restyles every element below it: on the view that
 * was the whole board for every pointer move while the border is dragged.
 */
export function setRailWidth(root: HTMLElement, w: number) {
  root.querySelector<HTMLElement>(".qx-rail")?.style.setProperty("--qx-rail-width", `${w}px`);
}

export function isRailGroupCollapsed(ctx: QxViewContext, key: RailGroupKey): boolean {
  return !!ctx.store.getSettings().collapsedRailGroups?.[key];
}

/** Collapse or expand a sidebar group; the state is saved in the settings */
// @tg: implements:: [[openspec:sidebar#Collapsible groups]]
export async function setRailGroupCollapsed(ctx: QxViewContext, key: RailGroupKey, collapsed: boolean) {
  const st = ctx.store.getSettings();
  st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: collapsed };
  await ctx.saveSettings();
}

/** The sidebar groups with a sort order, each with the setting that keeps it, its orders and the one it starts with */
export const RAIL_SORTS = {
  contexts: { setting: "contextSort", sorts: MANUAL_SORTS, initial: "manual" },
  lists: { setting: "listSort", sorts: MANUAL_SORTS, initial: "manual" },
  tags: { setting: "tagSort", sorts: TAG_SORTS, initial: "count" },
} as const satisfies Partial<Record<RailGroupKey, { setting: string; sorts: readonly RailSort[]; initial: RailSort }>>;
export type SortedRailGroup = keyof typeof RAIL_SORTS;

/** The current order of a sidebar group */
export function railSort(ctx: QxViewContext, key: SortedRailGroup): RailSort {
  return ctx.store.getSettings()[RAIL_SORTS[key].setting] ?? RAIL_SORTS[key].initial;
}

/** Change the order of a sidebar group; it is saved in the settings */
// @tg: implements:: [[openspec:sidebar#List and tag sort order]]
// @tg: implements:: [[openspec:contexts#Context sort order]]
export async function setRailSort(ctx: QxViewContext, key: SortedRailGroup, sort: RailSort) {
  ctx.store.getSettings()[RAIL_SORTS[key].setting] = sort;
  await ctx.saveSettings();
  ctx.refresh();
}

// As `icon: "…"`, which the test of the bundled icons looks for
const RAIL_SORT_ICONS: Record<RailSort, { icon: string }> = { manual: { icon: "arrow-down-m" }, name: { icon: "arrow-down-a-z" }, count: { icon: "arrow-down-1-0" } };

/** Icon of a sort order, in the sort button and in the menu of the heading */
export function railSortIcon(sort: RailSort): string {
  return RAIL_SORT_ICONS[sort].icon;
}

const TREE_SETTINGS = { lists: "listTreeView", tags: "tagTreeView" } as const;

/** Whether "My lists" or "Tags" is shown as a tree */
export function isRailTree(ctx: QxViewContext, key: "lists" | "tags"): boolean {
  return ctx.store.getSettings()[TREE_SETTINGS[key]] === true;
}

/** Switch "My lists" or "Tags" between the tree and the flat display; saved in the settings */
// @tg: implements:: [[openspec:sidebar#List tree display]]
// @tg: implements:: [[openspec:sidebar#Tag tree display]] {confidence: partial}
export async function toggleRailTree(ctx: QxViewContext, key: "lists" | "tags") {
  ctx.store.getSettings()[TREE_SETTINGS[key]] = !isRailTree(ctx, key);
  await ctx.saveSettings();
  ctx.refresh();
}

/**
 * Record the current screen position of an entry in the sidebar (subsequent redraws keep it in place).
 * Only recorded when the sidebar is currently scrollable (has a scrollbar); otherwise the entry moves naturally with the content.
 */
// @tg: implements:: [[openspec:sidebar#Stable position when favorites change]]
export function anchorRailRow(ctx: QxViewContext, row: HTMLElement | null) {
  const key = row?.dataset.railKey;
  const rail = row?.closest<HTMLElement>(".qx-rail");
  const scrollable = !!rail && rail.scrollHeight > rail.clientHeight;
  ctx.railAnchor = row && key && scrollable ? { key, top: row.getBoundingClientRect().top } : null;
}

/** After the height of "My favorites" changes, adjust the sidebar scroll so the recorded entry keeps its original screen position; if the entry no longer exists, keep the original scroll position */
// @tg: implements:: [[openspec:sidebar#Stable position when favorites change]]
export function applyRailAnchor(ctx: QxViewContext, rail: HTMLElement) {
  const anchor = ctx.railAnchor;
  if (!anchor) return;
  ctx.railAnchor = null;
  const row = Array.from(rail.querySelectorAll<HTMLElement>("[data-rail-key]")).find((r) => r.dataset.railKey === anchor.key);
  if (row) rail.scrollTop += row.getBoundingClientRect().top - anchor.top;
}

/**
 * Scroll the sidebar so that the entry of a list is in sight, unless one of its entries ("My favorites", "My lists") already
 * is. If no entry is shown, "My lists" and the folders around the list are expanded first. Only the sidebar's own scroll
 * position changes: `scrollIntoView` would also scroll the elements around it. Does nothing while the sidebar is hidden or
 * a closed drawer, or while the search of "My lists" leaves the list out
 */
// @tg: implements:: [[openspec:sidebar#Opened list in sight]]
export function revealRailList(ctx: QxViewContext, name: string) {
  const rail = ctx.contentEl.querySelector<HTMLElement>(".qx-rail");
  if (!rail || (ctx.railDrawer && !ctx.mobileNavOpen)) return;
  const keys = [`favorites:list:${name}`, `lists:list:${name}`];
  const entries = () => Array.from(rail.querySelectorAll<HTMLElement>("[data-rail-key]")).filter((r) => keys.includes(r.dataset.railKey ?? ""));
  if (!entries().length && ctx.store.list(name) && railSearchMatches(ctx, "lists", name)) expandToList(ctx, name);
  const rows = entries().map((r) => r.getBoundingClientRect());
  // The row of buttons at the bottom stays in place and covers the entries below it
  const top = rail.getBoundingClientRect().top;
  const bottom = rail.querySelector(".qx-rail-foot")?.getBoundingClientRect().top ?? top + rail.clientHeight;
  if (!rows.length || rows.some((r) => r.top >= top && r.bottom <= bottom)) return;
  // The entry in "My lists" if there is one, in the middle
  const row = rows[rows.length - 1];
  rail.scrollTop += (row.top + row.bottom) / 2 - (top + bottom) / 2;
}

/** Expand "My lists" and, in tree display, the folders around a list, and update the sidebar at once */
function expandToList(ctx: QxViewContext, name: string) {
  if (isRailGroupCollapsed(ctx, "lists")) void setRailGroupCollapsed(ctx, "lists", false);
  if (isRailTree(ctx, "lists")) {
    const parts = name.split("/");
    for (let i = 1; i < parts.length; i++) ctx.collapsedListFolders.delete(parts.slice(0, i).join("/"));
  }
  ctx.render();
  flushSync();
}

/** Returns the sidebar entry if the menu was triggered from one, otherwise (e.g. the menu of a board column header) null */
export function railRowOf(ev: MouseEvent): HTMLElement | null {
  const target = ev.target instanceof HTMLElement ? ev.target : null;
  const row = target?.closest<HTMLElement>("[data-rail-key]") || null;
  return row && row.closest(".qx-rail") ? row : null;
}

/**
 * Match a name against the input in the sidebar search box (case-insensitive): it contains the text as typed, or, for
 * lists, the text read as a search finds the list (see `compileListQuery`)
 */
// @tg: implements:: [[openspec:sidebar#Sidebar search results]]
export function railSearchMatches(ctx: QxViewContext, key: "lists" | "tags", name: string): boolean {
  const q = ctx.railSearch[key].query.toLowerCase();
  if (!q || name.toLowerCase().includes(q)) return true;
  const list = key === "lists" ? ctx.store.list(name) : null;
  return !!list && !!ctx.railListQuery?.(list);
}

/**
 * Open the search box of "My lists" or "Tags" with a text and the focus in it, expanding a collapsed group. A hidden
 * sidebar is shown again, on phones its drawer opens
 */
// @tg: implements:: [[openspec:sidebar#Sidebar search]]
// @tg: implements:: [[openspec:main-view#Matching lists]] {confidence: partial}
export async function openRailSearch(ctx: QxViewContext, key: "lists" | "tags", query = "") {
  if (ctx.railDrawer) ctx.mobileNavOpen = true;
  else if (ctx.sidebarHidden()) await ctx.setSidebarHidden(false);
  ctx.railSearch[key].open = true;
  ctx.railSearch[key].query = query;
  if (isRailGroupCollapsed(ctx, key)) await setRailGroupCollapsed(ctx, key, false);
  ctx.render();
  flushSync();
  ctx.contentEl.querySelector<HTMLInputElement>(`.qx-rail-search[data-rail-search="${key}"] input`)?.focus();
}

/** Open top-level tasks of a list, inside the chosen context (the number its entry shows) */
export function listOpenCount(ctx: QxViewContext, list: ListInfo): number {
  return list.tasks.filter((t) => isOpenStatus(t.status) && ctx.inActiveContext(t)).length;
}

/** Badge count of a section entry (open tasks), or null for none */
// @tg: implements:: [[openspec:sidebar#Section counts]] {reviewed: "fp:815eaecc68d0"}
// @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
export function sectionCount(ctx: QxViewContext, key: Section): number | null {
  const now = today();
  let n = 0;
  const each = (test: (t: import("@quiet-tasks/task-parser/model").TaskNode) => boolean) => {
    for (const l of ctx.store.lists) for (const t of l.tasks) if (isOpenStatus(t.status) && ctx.inActiveContext(t) && test(t)) n++;
    return n;
  };
  /** The tasks of today in the chosen context, overdue ones included, as "Schedule" and "My day" show them */
  const todayRows = (skipShelved: boolean) =>
    rowsOnDay(ctx.store.lists, now, true, skipShelved, ctx.store.dayOffTag()).filter((r) => ctx.inActiveContext(r.task));
  switch (key) {
    case "all":
      return each(() => true);
    case "matrix":
      return each((t) => t.important || t.urgent);
    case "schedule":
      return todayRows(false).filter((r) => isOpenStatus(r.task.status) && r.task.time).length;
    case "unscheduled":
      return each(isUnscheduled);
    case "day":
      return dayOpenCount(todayRows(true), ctx.store.dayOffTag());
    case "recurring":
      return each((t) => !!t.repeat);
    case "waiting":
      return waitingCount(ctx);
    case "memos":
      return ctx.store.memoFiles().length;
    case "goals":
      return ctx.store.activeGoals().length;
    default:
      return null;
  }
}
