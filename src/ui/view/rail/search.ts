// Sidebar search: filter boxes for the lists and tags groups
import { setIcon } from "obsidian";
import { tr } from "../../../i18n";
import { DEFAULT_SETTINGS } from "../../../settings";
import type { ShixuViewContext } from "../context";
import { isRailGroupCollapsed } from "./rail";
import { renderRailLists } from "./lists";
import { renderRailTags } from "./tags";
import { buildSearchBox } from "../header/header";

/** Search button in the "My lists" / "Tags" header: expands or collapses the search box below it (collapsing clears the filter) */
export function buildRailSearchToggle(ctx: ShixuViewContext, parent: HTMLElement, key: "lists" | "tags") {
  const state = ctx.railSearch[key];
  const collapsed = isRailGroupCollapsed(ctx, key);
  // While the group is collapsed, the search box isn't shown and the button isn't shown as open
  const shown = state.open && !collapsed;
  const btn = parent.createEl("button", {
    cls: "sx-rail-plus sx-rail-search-toggle" + (shown ? " is-active" : ""),
    title: tr("view.search"),
    attr: { "aria-pressed": String(shown) },
  });
  setIcon(btn, "search");
  btn.addEventListener("click", () => {
    void (async () => {
      state.open = !shown;
      state.query = "";
      // When opening search on a collapsed group, expand the group first
      if (state.open && collapsed) {
        const st = ctx.store.getSettings();
        st.collapsedRailGroups = { ...DEFAULT_SETTINGS.collapsedRailGroups, ...st.collapsedRailGroups, [key]: false };
        await ctx.saveSettings();
      }
      ctx.render();
      if (state.open) {
        ctx.contentEl.querySelector<HTMLInputElement>(`.sx-rail-search[data-rail-search="${key}"] input`)?.focus();
      }
    })();
  });
}

/** Sidebar search box: typing only redraws the corresponding lists / tags area, keeping the input focused */
export function buildRailSearchBox(ctx: ShixuViewContext, parent: HTMLElement, key: "lists" | "tags", target: () => HTMLElement) {
  const state = ctx.railSearch[key];
  if (!state.open) return;
  const rerender = () => {
    const wrap = target();
    wrap.empty();
    if (key === "lists") renderRailLists(ctx, wrap);
    else renderRailTags(ctx, wrap, ctx.store.allTags());
  };
  const { wrap, input } = buildSearchBox(ctx, parent, state.query, (val) => {
    state.query = val;
    rerender();
  });
  wrap.addClass("sx-rail-search");
  wrap.dataset.railSearch = key;
  input.placeholder = key === "lists" ? tr("view.searchLists") : tr("view.searchTags");
  input.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation();
    state.open = false;
    state.query = "";
    ctx.render();
  });
}

/** Match a name against the input in the sidebar search box (case-insensitive) */
export function railSearchMatches(ctx: ShixuViewContext, key: "lists" | "tags", name: string): boolean {
  const q = ctx.railSearch[key].query.toLowerCase();
  return !q || name.toLowerCase().includes(q);
}

/**
 * Placeholder row when the sidebar search has no results: same row structure and height as a regular entry,
 * so when it replaces the last entry, the content below doesn't jump up or down.
 * The empty .sx-rail-trail is as tall as the button area on the right of regular entries (if that area has a minimum height, the placeholder row matches it)
 */
export function renderRailNoMatch(ctx: ShixuViewContext, el: HTMLElement, text: string) {
  const row = el.createDiv("sx-rail-item sx-rail-no-match");
  row.createDiv("sx-rail-left").createSpan("sx-rail-label").setText(text);
  row.createSpan("sx-rail-trail");
}

/** If the sidebar search box had focus before a full redraw, remember its position so typing can continue after the redraw */
export function captureRailSearchFocus(ctx: ShixuViewContext): { key: string; start: number | null; end: number | null } | null {
  const active = document.activeElement;
  if (!(active instanceof HTMLInputElement) || !ctx.contentEl.contains(active)) return null;
  const key = active.closest<HTMLElement>(".sx-rail-search")?.dataset.railSearch;
  return key ? { key, start: active.selectionStart, end: active.selectionEnd } : null;
}

export function restoreRailSearchFocus(ctx: ShixuViewContext, snap: ReturnType<typeof captureRailSearchFocus>) {
  if (!snap) return;
  const input = ctx.contentEl.querySelector<HTMLInputElement>(`.sx-rail-search[data-rail-search="${snap.key}"] input`);
  if (!input) return;
  input.focus();
  if (snap.start !== null && snap.end !== null) input.setSelectionRange(snap.start, snap.end);
}
