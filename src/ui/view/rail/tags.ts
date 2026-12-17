// Sidebar tags: flat or nested tag tree with counts and a tag context menu
import { Menu, setIcon } from "obsidian";
import { tr } from "../../../i18n";
import type { RailGroupKey } from "../../../settings";
import type { ShixuViewContext } from "../context";
import { anchorRailRow, railRowOf } from "./rail";
import { railSearchMatches, renderRailNoMatch } from "./search";
import { renderRailPinButton } from "./favorites";

/** "Tags": shown flat or as a tree, filtered by the input in the search box */
export function renderRailTags(ctx: ShixuViewContext, el: HTMLElement, allTags: { tag: string; count: number }[]) {
  if (!allTags.length) {
    el.createDiv("sx-rail-empty-tag").setText(tr("view.noTagsYetTypeTagIn"));
    return;
  }
  const treeOn = ctx.store.getSettings().tagTreeView === true;
  const matched = allTags.filter((t) => railSearchMatches(ctx, "tags", t.tag));
  if (!matched.length) {
    renderRailNoMatch(ctx, el, tr("view.noMatchingTags"));
    return;
  }
  if (treeOn) {
    // In tree mode, keep the parent tags of matches so they still appear at their original level
    const tags = ctx.railSearch.tags.query
      ? allTags.filter((t) => matched.some((m) => m.tag === t.tag || m.tag.startsWith(t.tag.replace(/\/+$/, "") + "/")))
      : allTags;
    renderRailTagTree(ctx, el, tags);
  } else {
    for (const item of matched) {
      renderRailTagItem(ctx, el, item.tag, item.tag, item.count, 0);
    }
  }
}

/**
 * Tree display of "Tags": layered by #parent/child path.
 * Within one level, tags without children come first and groups with children after (consistent with the list tree), each keeping the tags' original order.
 * Parents that only appear as a path and aren't used themselves are shown as group rows; clicking collapses / expands them.
 */
function renderRailTagTree(ctx: ShixuViewContext, el: HTMLElement, allTags: { tag: string; count: number }[]) {
  interface TagNode {
    path: string;
    name: string;
    /** The original tag and incomplete count when this path itself is used as a tag, otherwise null (pure group) */
    tag: string | null;
    count: number | null;
    children: Map<string, TagNode>;
  }
  const root: TagNode = { path: "", name: "", tag: null, count: null, children: new Map() };
  for (const { tag, count } of allTags) {
    let node = root;
    for (const seg of tag.split("/")) {
      if (!seg) continue;
      let child = node.children.get(seg);
      if (!child) {
        child = { path: node.path ? `${node.path}/${seg}` : seg, name: seg, tag: null, count: null, children: new Map() };
        node.children.set(seg, child);
      }
      node = child;
    }
    // When forms like "a/" or "a//b" equal the normalized path, keep the original tag that appeared first (with more incomplete tasks)
    if (node !== root && node.tag === null) {
      node.tag = tag;
      node.count = count;
    }
  }

  const renderNode = (node: TagNode, depth: number) => {
    const kids = [...node.children.values()];
    const leaves = kids.filter((c) => !c.children.size);
    const groups = kids.filter((c) => c.children.size);
    for (const child of [...leaves, ...groups]) {
      if (!child.children.size) {
        renderRailTagItem(ctx, el, child.tag!, child.name, child.count || 0, depth, null);
        continue;
      }
      const collapsed = !ctx.railSearch.tags.query && ctx.collapsedTagGroups.has(child.path);
      const onToggle = () => {
        if (collapsed) ctx.collapsedTagGroups.delete(child.path);
        else ctx.collapsedTagGroups.add(child.path);
        ctx.render();
      };
      renderRailTagItem(ctx, el, child.tag, child.name, child.count || 0, depth, { collapsed, onToggle });
      if (!collapsed) renderNode(child, depth + 1);
    }
  };
  renderNode(root, 0);
}

/** A tag entry in the sidebar: click to filter by that #tag, click again to clear; may have a collapse arrow (in tree mode when it has child tags) */
export function renderRailTagItem(ctx: ShixuViewContext, 
  el: HTMLElement,
  tag: string,
  label: string,
  count: number,
  depth: number,
  /** Passed in tree mode: a collapse arrow if there are child tags, otherwise null (leaving an equal-width gap for alignment) */
  toggle?: { collapsed: boolean; onToggle: () => void } | null,
  /** The sidebar group it belongs to: the same tag may appear both in "My favorites" and in "Tags" */
  group: RailGroupKey = "tags"
) {
  const isOn = tag && ctx.activeTag === tag;
  const row = el.createDiv("sx-rail-item sx-rail-tag-item" + (toggle ? " sx-rail-tag-group" : "") + (isOn ? " is-active" : ""));
  if (tag) row.dataset.railKey = `${group}:tag:${tag}`;
  if (label !== tag) row.title = `#${tag}`;
  const left = row.createDiv("sx-rail-left");
  left.style.setProperty("--sx-depth", String(depth));
  if (toggle) {
    const chev = left.createSpan("sx-rail-tag-chevron");
    setIcon(chev, toggle.collapsed ? "chevron-right" : "chevron-down");
    chev.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggle.onToggle();
    });
  } else {
    left.createSpan("sx-rail-hash").setText("#");
  }
  left.createSpan("sx-rail-label").setText(label);
  if (tag) {
    // On hover the "More" button (⋯) replaces the incomplete count badge, consistent with lists
    row.addClass("sx-rail-has-more");
    const trail = row.createSpan("sx-rail-trail");
    const tagPinned = ctx.store.isTagPinned(tag);
    renderRailPinButton(ctx, row, trail, tagPinned, () => ctx.store.setTagPinned(tag, !tagPinned));
    // The badge and the "More" button are stacked in the same cell, so the width stays the same when hovering toggles them, avoiding layout jumps
    const slot = trail.createSpan("sx-rail-slot");
    if (count > 0) slot.createSpan("sx-rail-badge").setText(String(count));
    const moreBtn = slot.createEl("button", { cls: "sx-rail-more clickable-icon" });
    setIcon(moreBtn, "ellipsis");
    moreBtn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openTagMenu(ctx, ev, tag);
    });
    row.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
      openTagMenu(ctx, ev, tag);
    });
  } else if (count > 0) {
    row.createSpan("sx-rail-badge").setText(String(count));
  }
  row.addEventListener("click", () => {
    void (async () => {
      if (ctx.pendingMemoFlush) {
        await ctx.pendingMemoFlush();
        ctx.pendingMemoFlush = null;
      }
      ctx.activeTag = ctx.activeTag === tag ? null : tag;
      if (ctx.activeTag && (ctx.section === "memo" || ctx.section === "stats")) {
        ctx.section = "list";
      }
      ctx.mobileNavOpen = false;
      ctx.render();
    })();
  });
}

function openTagMenu(ctx: ShixuViewContext, ev: MouseEvent, tag: string) {
  const menu = new Menu();
  const railRow = railRowOf(ctx, ev);
  const pinned = ctx.store.isTagPinned(tag);
  menu.addItem((m) =>
    m
      .setTitle(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"))
      .setIcon(pinned ? "pin-off" : "pin")
      .onClick(() => {
        anchorRailRow(ctx, railRow);
        void ctx.store.setTagPinned(tag, !pinned);
      })
  );
  menu.showAtMouseEvent(ev);
}
