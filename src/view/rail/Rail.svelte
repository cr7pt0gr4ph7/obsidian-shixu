<script lang="ts">
  // Left navigation sidebar: sections, favorites, drag-sortable lists and tags, with collapsible groups
  import { untrack } from "svelte";
  import { tr } from "../../i18n";
  import { AddTaskModal } from "../modals/addTask";
  import { SECTIONS, type Section } from "../sections";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, swipeClose } from "../attach";
  import { applyRailAnchor, isRailGroupCollapsed, sectionCount } from "./rail";
  import { promptNewList } from "./menus";
  import RailFavorites from "./RailFavorites.svelte";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailLists from "./RailLists.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailTags from "./RailTags.svelte";

  // @tg: implements:: [[openspec:sidebar#Sidebar header]]
  let { ctx }: { ctx: ShixuViewContext } = $props();
  let railEl: HTMLElement;

  const groups: { label: string; items: typeof SECTIONS }[] = [];
  for (const s of SECTIONS) {
    const last = groups[groups.length - 1];
    if (last && last.label === s.group) last.items.push(s);
    else groups.push({ label: s.group, items: [s] });
  }

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    return {
      counts: new Map(SECTIONS.map((s) => [s.key, sectionCount(ctx, s.key)])),
      listTree: st.listTreeView === true,
      tagTree: st.tagTreeView === true,
      listsCollapsed: isRailGroupCollapsed(ctx, "lists"),
      tagsCollapsed: isRailGroupCollapsed(ctx, "tags"),
    };
  });

  // Keep the entry recorded by anchorRailRow at its screen position after the sidebar changed
  $effect(() => {
    void ctx.rev;
    untrack(() => applyRailAnchor(ctx, railEl));
  });

  function addTask() {
    new AddTaskModal(ctx.app, ctx.store, {
      defaultList: ctx.activeListName || ctx.lastAddList,
      onDone: (l) => (ctx.lastAddList = l),
    }).open();
  }

  // @tg: implements:: [[openspec:sidebar#Section entries and counts]]
  async function openSection(key: Section) {
    if (ctx.pendingMemoFlush) {
      await ctx.pendingMemoFlush();
      ctx.pendingMemoFlush = null;
    }
    ctx.mobileNavOpen = false;
    ctx.setSection(key);
  }

  async function toggleTree(kind: "listTreeView" | "tagTreeView") {
    const st = ctx.store.getSettings();
    st[kind] = !st[kind];
    await ctx.saveSettings();
    ctx.refresh();
  }

  function clearTag() {
    ctx.filters = ctx.filters.filter((f) => f.kind !== "tag");
    ctx.mobileNavOpen = false;
    ctx.render();
  }

  // @tg: implements:: [[openspec:sidebar#Settings button]]
  function openSettings() {
    ctx.mobileNavOpen = false;
    ctx.openSettings();
  }

  function closeDrawer() {
    ctx.mobileNavOpen = false;
  }
</script>

<div class="sx-rail" class:is-mobile-open={ctx.mobileNavOpen} bind:this={railEl} {@attach ctx.mobileNavOpen && swipeClose("left", closeDrawer)}>
  <div class="sx-logo">
    <span class="sx-logo-icon" {@attach icon("calendar-check")}></span>
    <span class="sx-logo-text">{tr("common.shixu")}</span>
    <button class="sx-logo-add" aria-label={tr("common.newTask")} onclick={addTask} {@attach icon("plus")}></button>
  </div>

  {#each groups as g (g.label)}
    <div class="sx-rail-group">{g.label}</div>
    {#each g.items as s (s.key)}
      {@const cnt = info.counts.get(s.key)}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="sx-rail-item" class:is-active={ctx.section === s.key} onclick={() => openSection(s.key)}>
        <div class="sx-rail-left">
          <span class="sx-rail-icon" {@attach icon(s.icon)}></span>
          <span class="sx-rail-label">{s.label}</span>
        </div>
        {#if cnt}<span class="sx-rail-badge">{cnt}</span>{/if}
      </div>
    {/each}
  {/each}

  <!-- My favorites: pinned lists (first) and pinned tags (after) -->
  <RailFavorites {ctx} />

  <!-- My lists (freely reorderable by dragging up and down) -->
  <RailGroupHead {ctx} key="lists" label={tr("view.myLists")}>
    <div class="sx-rail-group-actions">
      <RailSearchToggle {ctx} key="lists" />
      <button
        class="sx-rail-plus sx-rail-tree-toggle"
        class:is-active={info.listTree}
        aria-label={info.listTree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
        aria-pressed={info.listTree}
        onclick={() => toggleTree("listTreeView")}
        {@attach icon("folder-tree")}
      ></button>
      <button class="sx-rail-plus" aria-label={tr("common.newList")} onclick={() => promptNewList(ctx)} {@attach icon("plus")}></button>
    </div>
  </RailGroupHead>
  {#if !info.listsCollapsed}
    <RailSearchBox {ctx} key="lists" />
    <div class="sx-rail-lists"><RailLists {ctx} /></div>
  {/if}

  <!-- Tags: filter all tasks by #tag in one click -->
  <RailGroupHead {ctx} key="tags" label={tr("common.tags")}>
    <div class="sx-rail-group-actions">
      <RailSearchToggle {ctx} key="tags" />
      <button
        class="sx-rail-plus sx-rail-tree-toggle"
        class:is-active={info.tagTree}
        aria-label={info.tagTree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
        aria-pressed={info.tagTree}
        onclick={() => toggleTree("tagTreeView")}
        {@attach icon("folder-tree")}
      ></button>
    </div>
    {#if ctx.filters.some((f) => f.kind === "tag")}
      <button class="sx-rail-tag-clear" aria-label={tr("view.clearTagFilter")} onclick={clearTag} {@attach icon("x")}></button>
    {/if}
  </RailGroupHead>
  {#if !info.tagsCollapsed}
    <RailSearchBox {ctx} key="tags" />
    <div class="sx-rail-tags"><RailTags {ctx} /></div>
  {/if}

  <!-- Gear at the bottom: opens this plugin's settings page (sticky at the bottom, always visible however long the list is) -->
  <div class="sx-rail-spacer"></div>
  <div class="sx-rail-foot">
    <button class="sx-rail-settings" aria-label={tr("view.openSettings")} onclick={openSettings} {@attach icon("settings")}></button>
  </div>
</div>
