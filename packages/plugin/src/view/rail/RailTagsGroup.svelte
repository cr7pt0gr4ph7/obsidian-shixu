<script lang="ts">
  // Sidebar "Tags": filter all tasks by #tag in one click
  import { tr } from "@quiet-tasks/i18n";
  import { TAG_SORTS, type RailSort } from "@quiet-tasks/task-views/sidebarSort";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { isRailGroupCollapsed } from "./rail";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailTags from "./RailTags.svelte";
  import RailSearchBox from "./RailSearchBox.svelte";
  import RailSearchToggle from "./RailSearchToggle.svelte";
  import RailSortButton from "./RailSortButton.svelte";

  let { ctx }: { ctx: QxViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    return { tree: st.tagTreeView === true, sort: st.tagSort ?? "count", collapsed: isRailGroupCollapsed(ctx, "tags") };
  });

  async function toggleTree() {
    const st = ctx.store.getSettings();
    st.tagTreeView = !st.tagTreeView;
    await ctx.saveSettings();
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:sidebar#List and tag sort order]]
  async function setSort(sort: RailSort) {
    ctx.store.getSettings().tagSort = sort;
    await ctx.saveSettings();
    ctx.refresh();
  }

  function clearTag() {
    ctx.filters = ctx.filters.filter((f) => f.kind !== "tag");
    ctx.mobileNavOpen = false;
    ctx.render();
  }
</script>

<RailGroupHead {ctx} key="tags" label={tr("common.tags")}>
  <div class="qx-rail-group-actions">
    <RailSearchToggle {ctx} key="tags" />
    <IconButton
      class={["qx-rail-plus qx-rail-tree-toggle", { "is-active": info.tree }]}
      icon="folder-tree"
      tip={info.tree ? tr("view.showListsFlat") : tr("view.showListsAsTree")}
      placement="top"
      aria-pressed={info.tree}
      onclick={toggleTree}
    />
    <RailSortButton sort={info.sort} sorts={TAG_SORTS} cls="qx-rail-tag-sort" onchange={setSort} />
  </div>
  {#if ctx.filters.some((f) => f.kind === "tag")}
    <IconButton class="qx-rail-tag-clear" icon="x" tip={tr("view.clearTagFilter")} placement="top" onclick={clearTag} />
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <RailSearchBox {ctx} key="tags" />
  <div class="qx-rail-tags"><RailTags {ctx} /></div>
{/if}
