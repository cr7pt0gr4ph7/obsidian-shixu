<script lang="ts">
  // Left navigation sidebar: sections, contexts, favorites, drag-sortable lists and tags, with collapsible groups
  import { untrack } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import { AddTaskModal } from "#obsidian-plugin/view/modals/addTask";
  import { SECTIONS, sectionEntry, type Section } from "#obsidian-plugin/view/sections";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, swipeClose } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { applyRailAnchor, isRailGroupCollapsed, sectionCount } from "./rail";
  import { railKeys } from "./keys";
  import { promptNewList } from "./menus";
  import { myDayDrop } from "./railDrag";
  import { MANUAL_SORTS, TAG_SORTS, type RailSort } from "@quiet-tasks/task-views/sidebarSort";
  import RailContexts from "./RailContexts.svelte";
  import RailFavorites from "./RailFavorites.svelte";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailLists from "./RailLists.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailSortButton from "./RailSortButton.svelte";
  import RailTags from "./RailTags.svelte";

  // @tg: implements:: [[openspec:sidebar#Sidebar header]] {reviewed: "fp:26bd1b2a137f"}
  let { ctx }: { ctx: QxViewContext } = $props();
  let railEl: HTMLElement;
  const uid = $props.id();

  const groups: { label: string; items: typeof SECTIONS }[] = [];
  for (const s of SECTIONS) {
    if (s.group === null) continue;
    const last = groups[groups.length - 1];
    if (last && last.label === s.group) last.items.push(s);
    else groups.push({ label: s.group, items: [s] });
  }

  /** The sections with an icon button at the bottom, left of the gear */
  const footSections = SECTIONS.filter((s) => s.group === null);

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    return {
      counts: new Map(SECTIONS.map((s) => [s.key, sectionCount(ctx, s.key)])),
      listTree: st.listTreeView === true,
      tagTree: st.tagTreeView === true,
      listSort: st.listSort ?? "manual",
      tagSort: st.tagSort ?? "count",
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

  // @tg: implements:: [[openspec:sidebar#Section entries and counts]] {reviewed: "fp:26bd1b2a137f"}
  async function openSection(key: Section) {
    if (ctx.pendingMemoFlush) await ctx.pendingMemoFlush();
    ctx.mobileNavOpen = false;
    ctx.setSection(key);
  }

  // @tg: implements:: [[openspec:sidebar#Activity button]]
  async function openFootSection(key: Section) {
    const wasDrawer = ctx.mobileNavOpen;
    await openSection(key);
    // The drawer of narrow views closed with the focus in it
    if (wasDrawer) ctx.contentEl.focus({ preventScroll: true });
  }

  async function toggleTree(kind: "listTreeView" | "tagTreeView") {
    const st = ctx.store.getSettings();
    st[kind] = !st[kind];
    await ctx.saveSettings();
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  async function setSort(kind: "listSort" | "tagSort", sort: RailSort) {
    ctx.store.getSettings()[kind] = sort;
    await ctx.saveSettings();
    ctx.refresh();
  }

  function clearTag() {
    ctx.filters = ctx.filters.filter((f) => f.kind !== "tag");
    ctx.mobileNavOpen = false;
    ctx.render();
  }

  // @tg: implements:: [[openspec:sidebar#Settings button]] {reviewed: "fp:26bd1b2a137f"}
  function openSettings() {
    ctx.mobileNavOpen = false;
    ctx.openSettings();
  }

  function closeDrawer() {
    ctx.mobileNavOpen = false;
  }
</script>

<div class="qx-rail" class:is-mobile-open={ctx.mobileNavOpen} bind:this={railEl} {@attach ctx.mobileNavOpen && swipeClose("left", closeDrawer)} {@attach railKeys(ctx)}>
  <div class="qx-logo">
    <span class="qx-logo-icon" {@attach icon("calendar-check")}></span>
    <span class="qx-logo-text">{tr("common.pluginName")}</span>
    <IconButton class="qx-logo-add" icon="plus" tip={tr("common.newTask")} onclick={addTask} />
  </div>

  {#each groups as g (g.label)}
    <div class="qx-rail-group">{g.label}</div>
    {#each g.items as s (s.key)}
      {@const cnt = info.counts.get(s.key)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <div class="qx-rail-item" class:is-active={ctx.section === s.key} role="link" tabindex="0" aria-current={ctx.section === s.key ? "page" : undefined} aria-labelledby="{uid}-{s.key} {uid}-{s.key}-n" onclick={() => openSection(s.key)} {@attach s.key === "day" && myDayDrop(ctx)}>
        <div class="qx-rail-left">
          <span class="qx-rail-icon" {@attach icon(s.icon)}></span>
          <span class="qx-rail-label" id="{uid}-{s.key}">{s.label}</span>
        </div>
        {#if cnt}<span class="qx-rail-badge" id="{uid}-{s.key}-n">{cnt}</span>{/if}
      </div>
    {/each}
  {/each}

  <!-- My contexts: choosing one narrows every board to the tasks with its tags -->
  <RailContexts {ctx} />

  <!-- My favorites: pinned lists (first) and pinned tags (after) -->
  <RailFavorites {ctx} />

  <!-- My lists (reorderable by dragging up and down in the manual order) -->
  <RailGroupHead {ctx} key="lists" label={tr("view.myLists")}>
    <div class="qx-rail-group-actions">
      <RailSearchToggle {ctx} key="lists" />
      <IconButton
        class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.listTree }]}
        icon="folder-tree"
        tip={info.listTree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
        placement="top"
        aria-pressed={info.listTree}
        onclick={() => toggleTree("listTreeView")}
      />
      <RailSortButton sort={info.listSort} sorts={MANUAL_SORTS} cls="qx-rail-list-sort" onchange={(s) => setSort("listSort", s)} />
      <IconButton class="qx-rail-plus" icon="plus" tip={tr("common.newList")} placement="top" onclick={() => promptNewList(ctx)} />
    </div>
  </RailGroupHead>
  {#if !info.listsCollapsed}
    <RailSearchBox {ctx} key="lists" />
    <div class="qx-rail-lists"><RailLists {ctx} /></div>
  {/if}

  <!-- Tags: filter all tasks by #tag in one click -->
  <RailGroupHead {ctx} key="tags" label={tr("common.tags")}>
    <div class="qx-rail-group-actions">
      <RailSearchToggle {ctx} key="tags" />
      <IconButton
        class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.tagTree }]}
        icon="folder-tree"
        tip={info.tagTree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
        placement="top"
        aria-pressed={info.tagTree}
        onclick={() => toggleTree("tagTreeView")}
      />
      <RailSortButton sort={info.tagSort} sorts={TAG_SORTS} cls="qx-rail-tag-sort" onchange={(s) => setSort("tagSort", s)} />
    </div>
    {#if ctx.filters.some((f) => f.kind === "tag")}
      <IconButton class="qx-rail-tag-clear" icon="x" tip={tr("view.clearTagFilter")} placement="top" onclick={clearTag} />
    {/if}
  </RailGroupHead>
  {#if !info.tagsCollapsed}
    <RailSearchBox {ctx} key="tags" />
    <div class="qx-rail-tags"><RailTags {ctx} /></div>
  {/if}

  <!-- "Activity" and the gear, which opens this plugin's settings page (sticky at the bottom, always visible however long the list is) -->
  <div class="qx-rail-spacer"></div>
  <div class="qx-rail-foot">
    {#each footSections as s (s.key)}
      <IconButton
        class={[`qx-rail-foot-btn qx-rail-${s.key}`, { "is-active": sectionEntry(ctx.section)?.key === s.key }]}
        icon={s.icon}
        tip={s.label}
        placement="top"
        aria-current={sectionEntry(ctx.section)?.key === s.key ? "page" : undefined}
        onclick={() => openFootSection(s.key)}
      />
    {/each}
    <IconButton class="qx-rail-foot-btn qx-rail-settings" icon="settings" tip={tr("view.openSettings")} placement="top" onclick={openSettings} />
  </div>
</div>
