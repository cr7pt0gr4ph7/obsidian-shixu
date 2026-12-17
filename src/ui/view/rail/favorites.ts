// Sidebar favorites: pinned lists and tags
import { setIcon } from "obsidian";
import { tr } from "../../../i18n";
import type { ListInfo } from "../../../store";
import type { ShixuView } from "../../view";
import { anchorRailRow, buildRailGroupHead, isRailGroupCollapsed } from "./rail";
import { renderRailListItem } from "./lists";
import { renderRailTagItem } from "./tags";

/** Sidebar "My favorites": pinned lists first, then pinned tags, each in the order they were pinned */
export function buildRailFavorites(view: ShixuView, el: HTMLElement) {
  buildRailGroupHead(view, el, "favorites", tr("view.myFavorites"));
  if (isRailGroupCollapsed(view, "favorites")) return;
  const st = view.store.getSettings();
  const lists = (st.pinnedLists || [])
    .map((name) => view.store.lists.find((l) => l.name === name))
    .filter((l): l is ListInfo => !!l);
  const tagCounts = new Map(view.store.allTags().map((t) => [t.tag, t.count]));
  const tags = (st.pinnedTags || []).filter((tag) => tagCounts.has(tag));
  if (!lists.length && !tags.length) {
    el.createDiv("sx-rail-empty-tag").setText(tr("view.noFavoritesYet"));
    return;
  }
  for (const l of lists) renderRailListItem(view, el, l, l.name, 0, "favorites");
  for (const tag of tags) renderRailTagItem(view, el, tag, tag, tagCounts.get(tag) || 0, 0, undefined, "favorites");
}

/**
 * Pin button at the end of sidebar list / tag rows: pinned entries always show, displaying the "unpin" icon on hover;
 * unpinned entries show the "pin" icon only on hover; clicking toggles pinning to "My favorites"
 */
export function renderRailPinButton(view: ShixuView, row: HTMLElement, trail: HTMLElement, pinned: boolean, toggle: () => Promise<void>) {
  if (pinned) row.addClass("is-pinned");
  const btn = trail.createEl("button", {
    cls: "sx-rail-pin clickable-icon",
    title: pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"),
    attr: { "aria-pressed": String(pinned) },
  });
  // Pinned: normally shows the "pin" icon, switching to the "unpin" icon on hover; unpinned: shows the "pin" icon on hover
  setIcon(btn.createSpan("sx-rail-pin-idle"), "pin");
  if (pinned) setIcon(btn.createSpan("sx-rail-pin-hover"), "pin-off");
  btn.addEventListener("click", (ev) => {
    ev.stopPropagation();
    anchorRailRow(view, row);
    void toggle();
  });
}
