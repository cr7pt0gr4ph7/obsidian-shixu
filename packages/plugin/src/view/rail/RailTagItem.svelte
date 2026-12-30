<script lang="ts">
  // A tag entry in the sidebar: click to filter by that #tag, click again to clear; may have a collapse arrow (in tree mode when it has child tags)
  import { sameTag } from "@quiet-tasks/task-parser/text/tags";
  import type { RailGroupKey } from "@quiet-tasks/task-store/settings";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { chevron, cutOffTooltip, tooltip } from "@quiet-tasks/ui-controls/attach";
  import PinButton from "./PinButton.svelte";
  import RailMore from "./RailMore.svelte";
  import { openTagMenu } from "./menus";
  import { favoriteDrag, tagDrop } from "./railDrag";
  import { reportNav } from "#obsidian-plugin/view/hints/report";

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
  const isOn = $derived(!!tag && !!ctx.activeTag && sameTag(ctx.activeTag, tag));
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
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.activeTag = isOn ? null : tag;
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
  {@attach tag && label !== tag ? tooltip(`#${tag}`, { placement: "right" }) : cutOffTooltip(tag ? `#${tag}` : label, { label: ".qx-rail-label", placement: "right" })}
  {onclick}
  oncontextmenu={tag ? openMenu : undefined}
  {@attach tag && tagDrop(ctx, tag)}
  {@attach tag && group === "favorites" && favoriteDrag(ctx, "tag", tag)}
>
  <div class="qx-rail-left" style:--qx-depth={String(depth)}>
    {#if toggle}
      <span class="qx-rail-tag-chevron" onclick={onToggle} {@attach chevron(!toggle.collapsed)}></span>
    {:else}
      <span class="qx-rail-hash">#</span>
    {/if}
    <span class="qx-rail-label" id={uid}>{label}</span>
  </div>
  {#if tag}
    <span class="qx-rail-trail">
      <PinButton {ctx} {pinned} row={() => row} toggle={() => ctx.store.setTagPinned(tag, !pinned)} />
      <RailMore {count} badgeId="{uid}-n" onclick={openMenu} />
    </span>
  {:else if count > 0}
    <span class="qx-rail-badge" id="{uid}-n">{count}</span>
  {/if}
</div>
