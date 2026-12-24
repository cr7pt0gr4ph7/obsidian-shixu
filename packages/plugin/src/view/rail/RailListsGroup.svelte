<script lang="ts">
  // Sidebar "My lists": the lists, reorderable by dragging up and down in the manual order
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { openRailGroupMenu, promptNewList } from "./menus";
  import { isRailGroupCollapsed, isRailTree, RAIL_SORTS, railSort, setRailSort, toggleRailTree } from "./rail";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailLists from "./RailLists.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailSortButton from "./RailSortButton.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    return { tree: isRailTree(ctx, "lists"), sort: railSort(ctx, "lists"), collapsed: isRailGroupCollapsed(ctx, "lists") };
  });

</script>

<RailGroupHead {ctx} key="lists" label={tr("view.myLists")} onMenu={(at) => openRailGroupMenu(ctx, at, "lists")}>
  <div class="qx-rail-group-actions">
    <RailSearchToggle {ctx} key="lists" />
    <IconButton
      class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.tree }]}
      icon="folder-tree"
      tip={info.tree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
      placement="top"
      aria-pressed={info.tree}
      onclick={() => toggleRailTree(ctx, "lists")}
    />
    <RailSortButton sort={info.sort} sorts={RAIL_SORTS.lists.sorts} cls="qx-rail-list-sort" onchange={(s) => setRailSort(ctx, "lists", s)} />
    <IconButton class="qx-rail-plus" icon="plus" tip={tr("common.newList")} placement="top" onclick={() => promptNewList(ctx)} />
  </div>
</RailGroupHead>
{#if !info.collapsed}
  <RailSearchBox {ctx} key="lists" />
  <div class="qx-rail-lists"><RailLists {ctx} /></div>
{/if}
