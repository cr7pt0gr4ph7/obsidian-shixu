// Left navigation sidebar: helpers shared by its components (counts, collapsed groups, width, keeping an entry in place)
import { today } from "../../parser/dates";
import { DEFAULT_SETTINGS, RailGroupKey } from "../../settings";
import { isUnscheduled, planDate, taskCoversDate } from "../../store";
import type { Section } from "../sections";
import type { ShixuViewContext } from "../context.svelte";
import { waitingCount } from "../task/waiting";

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
 * Sets the sidebar's width (`--sx-rail-width`) on the sidebar element of the view `root`. It is set there, not on
 * the view, because changing an inherited custom property restyles every element below it: on the view that
 * was the whole board for every pointer move while the border is dragged.
 */
export function setRailWidth(root: HTMLElement, w: number) {
  root.querySelector<HTMLElement>(".sx-rail")?.style.setProperty("--sx-rail-width", `${w}px`);
}

export function isRailGroupCollapsed(ctx: ShixuViewContext, key: RailGroupKey): boolean {
  return !!ctx.store.getSettings().collapsedRailGroups?.[key];
}

/** Collapse or expand a sidebar group; the state is saved in the settings */
// @tg: implements:: [[openspec:sidebar#Collapsible groups]]
export async function setRailGroupCollapsed(ctx: ShixuViewContext, key: RailGroupKey, collapsed: boolean) {
  const st = ctx.store.getSettings();
  st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: collapsed };
  await ctx.saveSettings();
}

/**
 * Record the current screen position of an entry in the sidebar (subsequent redraws keep it in place).
 * Only recorded when the sidebar is currently scrollable (has a scrollbar); otherwise the entry moves naturally with the content.
 */
// @tg: implements:: [[openspec:sidebar#Stable position when favorites change]]
export function anchorRailRow(ctx: ShixuViewContext, row: HTMLElement | null) {
  const key = row?.dataset.railKey;
  const rail = row?.closest<HTMLElement>(".sx-rail");
  const scrollable = !!rail && rail.scrollHeight > rail.clientHeight;
  ctx.railAnchor = row && key && scrollable ? { key, top: row.getBoundingClientRect().top } : null;
}

/** After the height of "My favorites" changes, adjust the sidebar scroll so the recorded entry keeps its original screen position; if the entry no longer exists, keep the original scroll position */
// @tg: implements:: [[openspec:sidebar#Stable position when favorites change]]
export function applyRailAnchor(ctx: ShixuViewContext, rail: HTMLElement) {
  const anchor = ctx.railAnchor;
  if (!anchor) return;
  ctx.railAnchor = null;
  const row = Array.from(rail.querySelectorAll<HTMLElement>("[data-rail-key]")).find((r) => r.dataset.railKey === anchor.key);
  if (row) rail.scrollTop += row.getBoundingClientRect().top - anchor.top;
}

/** Returns the sidebar entry if the menu was triggered from one, otherwise (e.g. the menu of a board column header) null */
export function railRowOf(ev: MouseEvent): HTMLElement | null {
  const target = ev.target instanceof HTMLElement ? ev.target : null;
  const row = target?.closest<HTMLElement>("[data-rail-key]") || null;
  return row && row.closest(".sx-rail") ? row : null;
}

/** Match a name against the input in the sidebar search box (case-insensitive) */
// @tg: implements:: [[openspec:sidebar#Sidebar search results]]
export function railSearchMatches(ctx: ShixuViewContext, key: "lists" | "tags", name: string): boolean {
  const q = ctx.railSearch[key].query.toLowerCase();
  return !q || name.toLowerCase().includes(q);
}

/** Badge count of a section entry (open tasks), or null for none */
// @tg: implements:: [[openspec:sidebar#Section counts]] {reviewed: "fp:815eaecc68d0"}
// @tg: implements:: [[openspec:contexts#Counts in a chosen context]]
// @tg: implements:: [[openspec:task-dependencies#Actionable tasks]] {reviewed: "fp:e0bd02eb8519"}
export function sectionCount(ctx: ShixuViewContext, key: Section): number | null {
  const now = today();
  let n = 0;
  const each = (test: (t: import("../../store").TaskNode) => boolean) => {
    for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && ctx.inActiveContext(t) && test(t)) n++;
    return n;
  };
  switch (key) {
    case "all":
      return each(() => true);
    case "matrix":
      return each((t) => t.important || t.urgent);
    case "schedule":
      return each((t) => taskCoversDate(t, now) && !!t.time);
    case "unscheduled":
      return each(isUnscheduled);
    case "day":
      return each((t) => (taskCoversDate(t, now) || (planDate(t) ?? now) < now) && ctx.store.deps.isActionable(t));
    case "recurring":
      return each((t) => !!t.repeat);
    case "waiting":
      return waitingCount(ctx);
    case "memos":
      return ctx.store.memoFiles().length;
    case "goals":
      return ctx.store.activeGoals().length;
    case "deleted":
      // @tg: implements:: [[openspec:sidebar#Section counts]]
      return ctx.deletedEntries.length;
    default:
      return null;
  }
}
