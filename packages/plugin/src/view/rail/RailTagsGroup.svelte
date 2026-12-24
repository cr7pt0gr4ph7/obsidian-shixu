<script lang="ts">
  // Sidebar "Tags": filter all tasks by #tag in one click
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { openRailGroupMenu } from "./menus";
  import { isRailGroupCollapsed, isRailTree, RAIL_SORTS, railSort, setRailSort, toggleRailTree } from "./rail";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailTags from "./RailTags.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailSortButton from "./RailSortButton.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    return { tree: isRailTree(ctx, "tags"), sort: railSort(ctx, "tags"), collapsed: isRailGroupCollapsed(ctx, "tags") };
  });

  function clearTag() {
    ctx.filters = ctx.filters.filter((f) => f.kind !== "tag");
    ctx.mobileNavOpen = false;
    ctx.render();
  }
</script>

<RailGroupHead {ctx} key="tags" label={tr("common.tags")} onMenu={(at) => openRailGroupMenu(ctx, at, "tags")}>
  <div class="qx-rail-group-actions">
    <RailSearchToggle {ctx} key="tags" />
    <IconButton
      class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.tree }]}
      icon="folder-tree"
      tip={info.tree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
      placement="top"
      aria-pressed={info.tree}
      onclick={() => toggleRailTree(ctx, "tags")}
    />
    <RailSortButton sort={info.sort} sorts={RAIL_SORTS.tags.sorts} cls="qx-rail-tag-sort" onchange={(s) => setRailSort(ctx, "tags", s)} />
  </div>
  {#if ctx.filters.some((f) => f.kind === "tag")}
    <IconButton class="qx-rail-tag-clear" icon="x" tip={tr("view.clearTagFilter")} placement="top" onclick={clearTag} />
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <RailSearchBox {ctx} key="tags" />
  <div class="qx-rail-tags"><RailTags {ctx} /></div>
{/if}
