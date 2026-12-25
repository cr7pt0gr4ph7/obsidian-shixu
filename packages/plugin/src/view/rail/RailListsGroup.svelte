<script lang="ts">
  // Sidebar "My lists": the lists, reorderable by dragging up and down in the manual order
  import { tr } from "@quiet-tasks/i18n";
  import { MANUAL_SORTS, type RailSort } from "@quiet-tasks/task-views/sidebarSort";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { promptNewList } from "./menus";
  import { isRailGroupCollapsed } from "./rail";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailLists from "./RailLists.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailSortButton from "./RailSortButton.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    return { tree: st.listTreeView === true, sort: st.listSort ?? "manual", collapsed: isRailGroupCollapsed(ctx, "lists") };
  });

  async function toggleTree() {
    const st = ctx.store.getSettings();
    st.listTreeView = !st.listTreeView;
    await ctx.saveSettings();
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  async function setSort(sort: RailSort) {
    ctx.store.getSettings().listSort = sort;
    await ctx.saveSettings();
    ctx.refresh();
  }
</script>

<RailGroupHead {ctx} key="lists" label={tr("view.myLists")}>
  <div class="qx-rail-group-actions">
    <RailSearchToggle {ctx} key="lists" />
    <IconButton
      class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.tree }]}
      icon="folder-tree"
      tip={info.tree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
      placement="top"
      aria-pressed={info.tree}
      onclick={toggleTree}
    />
    <RailSortButton sort={info.sort} sorts={MANUAL_SORTS} cls="qx-rail-list-sort" onchange={setSort} />
    <IconButton class="qx-rail-plus" icon="plus" tip={tr("common.newList")} placement="top" onclick={() => promptNewList(ctx)} />
  </div>
</RailGroupHead>
{#if !info.collapsed}
  <RailSearchBox {ctx} key="lists" />
  <div class="qx-rail-lists"><RailLists {ctx} /></div>
{/if}
