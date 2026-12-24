<script lang="ts">
  // Sidebar "My contexts": named sets of tags, then "Unassigned"; clicking one chooses it, which narrows every board to its tasks
  import { tr } from "#obsidian-plugin/i18n";
  import { CONTEXT_SORTS, contextTagsLabel, inNoContext } from "#obsidian-plugin/features/contexts/contexts";
  import type { RailSort } from "#obsidian-plugin/sidebar/sort";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { openContextDialog } from "./menus";
  import { isRailGroupCollapsed } from "./rail";
  import RailContextItem from "./RailContextItem.svelte";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailSortButton from "./RailSortButton.svelte";
  import RailUnassignedItem from "./RailUnassignedItem.svelte";

  // @tg: implements:: [[openspec:contexts#My contexts group]] {reviewed: "fp:77eea2c7dfe9"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    const contexts = st.contexts || [];
    // Each entry counts its own open top-level tasks, whatever is chosen
    const items = ctx.orderedContexts().map(({ context: c, open }) => ({ name: c.name, color: c.color, icon: c.icon, tip: contextTagsLabel(c), open }));
    const choice = ctx.activeChoice();
    return {
      items,
      sort: st.contextSort ?? "manual",
      unassigned: ctx.countOpen((t) => inNoContext(t, contexts)),
      active: choice?.kind === "context" ? choice.name : null,
      unassignedActive: choice?.kind === "unassigned",
      anyActive: !!choice,
      collapsed: isRailGroupCollapsed(ctx, "contexts"),
    };
  });

  // @tg: implements:: [[openspec:contexts#Context sort order]]
  async function setSort(sort: RailSort) {
    ctx.store.getSettings().contextSort = sort;
    await ctx.saveSettings();
    ctx.refresh();
  }

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:b5d12695e2e3"}
  function clear() {
    ctx.mobileNavOpen = false;
    void ctx.setActiveContext(null);
  }
</script>

<RailGroupHead {ctx} key="contexts" label={tr("view.myContexts")}>
  <div class="qx-rail-group-actions">
    {#if info.items.length}
      <RailSortButton sort={info.sort} sorts={CONTEXT_SORTS} cls="qx-rail-context-sort" onchange={setSort} />
    {/if}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="qx-rail-plus" {@attach tooltip(tr("view.newContext"), { placement: "top" })} onclick={() => openContextDialog(ctx, null)} {@attach icon("plus")}></button>
  </div>
  {#if info.anyActive}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="qx-rail-tag-clear" {@attach tooltip(tr("view.clearContext"), { placement: "top" })} onclick={clear} {@attach icon("x")}></button>
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <div class="qx-rail-contexts">
    {#if !info.items.length}
      <div class="qx-rail-empty-context">{tr("view.noContextsYet")}</div>
    {:else}
      {#each info.items as c, i (c.name)}
        <RailContextItem {ctx} name={c.name} color={c.color} iconId={c.icon} tip={c.tip} count={c.open} active={info.active === c.name} index={i} draggable={info.sort === "manual"} />
      {/each}
      <RailUnassignedItem {ctx} count={info.unassigned} active={info.unassignedActive} />
    {/if}
  </div>
{/if}
