<script lang="ts">
  // Sidebar "My contexts": named sets of tags, then "Unassigned"; clicking one chooses it, which narrows every board to its tasks; Shift and Ctrl/Cmd add and exclude others
  import { tr } from "@quiet-tasks/i18n";
  import { contextTagsLabel, inNoContext, sameContextChoice, type ContextChoice } from "@quiet-tasks/task-views/contexts";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { openContextDialog, openRailGroupMenu } from "./menus";
  import { isRailGroupCollapsed, RAIL_SORTS, railSort, setRailSort } from "./rail";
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
    const chosen = ctx.chosenContexts();
    const state = (c: ContextChoice) => {
      const f = chosen.find((o) => sameContextChoice(o, c));
      return { active: f?.negated === false, negated: f?.negated === true };
    };
    // Each entry counts its own open top-level tasks, whatever is chosen
    const items = ctx.orderedContexts().map(({ context: c, open }) => ({ name: c.name, color: c.color, icon: c.icon, tip: contextTagsLabel(c), open, ...state({ kind: "context", name: c.name }) }));
    return {
      items,
      sort: railSort(ctx, "contexts"),
      unassigned: ctx.countOpen((t) => inNoContext(t, contexts)),
      unassignedState: state({ kind: "unassigned" }),
      anyActive: chosen.length > 0,
      collapsed: isRailGroupCollapsed(ctx, "contexts"),
    };
  });

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:b5d12695e2e3"}
  function clear() {
    ctx.mobileNavOpen = false;
    void ctx.setChosenContexts([]);
  }
</script>

<RailGroupHead {ctx} key="contexts" label={tr("view.myContexts")} onMenu={(at) => openRailGroupMenu(ctx, at, "contexts")}>
  <div class="qx-rail-group-actions">
    {#if info.items.length}
      <RailSortButton sort={info.sort} sorts={RAIL_SORTS.contexts.sorts} cls="qx-rail-context-sort" onchange={(s) => setRailSort(ctx, "contexts", s)} />
    {/if}
    <IconButton class="qx-rail-plus" icon="plus" tip={tr("view.newContext")} placement="top" onclick={() => openContextDialog(ctx, null)} />
  </div>
  {#if info.anyActive}
    <IconButton class="qx-rail-tag-clear" icon="x" tip={tr("view.clearContext")} placement="top" onclick={clear} />
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <div class="qx-rail-contexts">
    {#if !info.items.length}
      <div class="qx-rail-empty-context">{tr("view.noContextsYet")}</div>
    {:else}
      {#each info.items as c, i (c.name)}
        <RailContextItem {ctx} name={c.name} color={c.color} iconId={c.icon} tip={c.tip} count={c.open} active={c.active} negated={c.negated} index={i} draggable={info.sort === "manual"} />
      {/each}
      <RailUnassignedItem {ctx} count={info.unassigned} {...info.unassignedState} />
    {/if}
  </div>
{/if}
