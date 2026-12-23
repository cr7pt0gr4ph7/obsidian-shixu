<script lang="ts">
  // A tag entry in the sidebar: click to filter by that #tag, click again to clear; may have a collapse arrow (in tree mode when it has child tags)
  import { tr } from "../../i18n";
  import type { RailGroupKey } from "../../settings";
  import type { QxViewContext } from "../context.svelte";
  import { cutOffTooltip, icon, tooltip } from "../attach";
  import PinButton from "./PinButton.svelte";
  import { openTagMenu } from "./menus";
  import { favoriteDrag, tagDrop } from "./railDrag";
  import { reportNav } from "../hints/report";

  let {
    ctx,
    tag,
    label,
    count,
    depth,
    toggle,
    group = "tags",
  }: {
    ctx: QxViewContext;
    /** The tag, or null for a group row of a path that isn't used as a tag itself */
    tag: string | null;
    label: string;
    count: number;
    depth: number;
    /** Passed in tree mode: a collapse arrow if there are child tags, otherwise null (leaving an equal-width gap for alignment) */
    toggle?: { collapsed: boolean; onToggle: () => void } | null;
    /** The sidebar group it belongs to: the same tag may appear both in "My favorites" and in "Tags" */
    group?: RailGroupKey;
  } = $props();

  const uid = $props.id();
  let row: HTMLElement;
  const isOn = $derived(!!tag && ctx.activeTag === tag);
  const pinned = $derived.by(() => {
    void ctx.rev;
    return !!tag && ctx.store.isTagPinned(tag);
  });

  // @tg: implements:: [[openspec:main-view#Tag filter]] {reviewed: "fp:ffc52decb839"}
  // @tg: implements:: [[openspec:sidebar#Tag tree display#Collapse a tag group]]
  async function onclick() {
    // A group row has no tag of its own to filter by: a click anywhere on it collapses or expands the group, like a folder row
    if (!tag && toggle) {
      toggle.onToggle();
      return;
    }
    if (ctx.pendingMemoFlush) {
      await ctx.pendingMemoFlush();
      ctx.pendingMemoFlush = null;
    }
    ctx.activeTag = ctx.activeTag === tag ? null : tag;
    if (ctx.activeTag) reportNav(ctx, "tag", ctx.activeTag, group === "favorites" ? "favorites" : ctx.railSearch.tags.query ? "search" : "sidebar");
    // "Statistics" stays: the tag filters its figures
    if (ctx.activeTag && ctx.section === "memos") ctx.section = "all";
    ctx.mobileNavOpen = false;
    ctx.render();
  }

  function openMenu(ev: MouseEvent) {
    if (!tag) return;
    ev.preventDefault();
    ev.stopPropagation();
    openTagMenu(ctx, ev, tag);
  }

  function onToggle(ev: MouseEvent) {
    ev.stopPropagation();
    toggle?.onToggle();
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions, a11y_no_noninteractive_tabindex -->
<div
  bind:this={row}
  role={tag ? "link" : "button"}
  tabindex="0"
  aria-current={isOn ? "true" : undefined}
  aria-expanded={toggle ? !toggle.collapsed : undefined}
  aria-labelledby="{uid} {uid}-n"
  class="qx-rail-item qx-rail-tag-item"
  class:qx-rail-tag-group={!!toggle}
  class:is-active={isOn}
  class:qx-rail-has-more={!!tag}
  class:is-pinned={pinned}
  data-rail-key={tag ? `${group}:tag:${tag}` : undefined}
  {@attach tag && label !== tag ? tooltip(`#${tag}`, { placement: "right" }) : cutOffTooltip(tag ? `#${tag}` : label, { placement: "right" })}
  {onclick}
  oncontextmenu={tag ? openMenu : undefined}
  {@attach tag && tagDrop(ctx, tag)}
  {@attach tag && group === "favorites" && favoriteDrag(ctx, "tag", tag)}
>
  <div class="qx-rail-left" style:--qx-depth={String(depth)}>
    {#if toggle}
      <span class="qx-rail-tag-chevron" onclick={onToggle} {@attach icon(toggle.collapsed ? "chevron-right" : "chevron-down")}></span>
    {:else}
      <span class="qx-rail-hash">#</span>
    {/if}
    <span class="qx-rail-label" id={uid}>{label}</span>
  </div>
  {#if tag}
    <!-- On hover the "More" button (⋯) replaces the count badge; both are stacked in one cell so the width stays the same -->
    <span class="qx-rail-trail">
      <PinButton {ctx} {pinned} row={() => row} toggle={() => ctx.store.setTagPinned(tag, !pinned)} />
      <span class="qx-rail-slot">
        {#if count > 0}<span class="qx-rail-badge" id="{uid}-n">{count}</span>{/if}
        <!-- svelte-ignore a11y_consider_explicit_label -->
        <button class="qx-rail-more clickable-icon" {@attach tooltip(tr("view.moreOptions"), { placement: "right" })} onclick={openMenu} {@attach icon("ellipsis")}></button>
      </span>
    </span>
  {:else if count > 0}
    <span class="qx-rail-badge" id="{uid}-n">{count}</span>
  {/if}
</div>
