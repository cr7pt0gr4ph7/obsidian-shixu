// Lists and tags of the sidebar as filters: clicks with Shift or Ctrl/Cmd and the entries of their menus on phones and tablets
import { sameTag } from "@quiet-tasks/task-parser/text/tags";
import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
import { clickFilter, negateKey, type ViewFilter } from "#obsidian-plugin/view/filters";
import { isHistorySection } from "#obsidian-plugin/view/sections";

/** The filter a click adds to the active ones: hiding with Ctrl/Cmd, else showing with Shift; null for a plain click */
export function addedByClick(ev: MouseEvent, kind: "list" | "tag", value: string): ViewFilter | null {
  const negated = negateKey(ev);
  return negated || ev.shiftKey ? { kind, value, negated } : null;
}

/** Whether the boards are filtered to a list or tag ("shown") or hide it ("hidden") */
export function railFilterState(ctx: QxViewContext, kind: "list" | "tag", value: string): "shown" | "hidden" | null {
  const f = ctx.filters.find((f) => f.kind === kind && (kind === "tag" ? sameTag(f.value, value) : f.value === value));
  return f ? (f.negated ? "hidden" : "shown") : null;
}

/**
 * Add a list or tag to the active filters, or remove it if it is filtered for like this already, and show a board the
 * filters narrow. The page of a list counts as a filter for that list, which goes on in "All"
 */
// @tg: implements:: [[openspec:sidebar#Filtering from the sidebar]]
// @tg: implements:: [[decisions#A list page turns into a list filter]]
export function toggleRailFilter(ctx: QxViewContext, f: ViewFilter) {
  const page = f.kind === "list" && ctx.section === "single-list" ? ctx.activeListName : null;
  if (page && !f.negated) ctx.filters = [...ctx.filters.filter((g) => g.kind !== "list" || g.value !== page), { kind: "list", value: page, negated: false }];
  clickFilter(ctx, f, true);
  if (page || ctx.section === "memos" || ctx.section === "goals" || isHistorySection(ctx.section)) ctx.setSection("all");
  ctx.mobileNavOpen = false;
  ctx.render();
}
