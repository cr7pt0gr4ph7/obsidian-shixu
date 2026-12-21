<script lang="ts">
  // Sidebar "My contexts": named sets of tags, then "Unassigned"; clicking one chooses it, which narrows every board to its tasks
  import { tr } from "../../i18n";
  import { contextTagsLabel, inContext, inNoContext } from "../../contexts";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { openContextDialog } from "./menus";
  import { isRailGroupCollapsed } from "./rail";
  import RailContextItem from "./RailContextItem.svelte";
  import RailGroupHead from "./RailGroupHead.svelte";
  import RailUnassignedItem from "./RailUnassignedItem.svelte";

  // @tg: implements:: [[openspec:contexts#My contexts group]] {reviewed: "fp:77eea2c7dfe9"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    const contexts = st.contexts || [];
    // Each entry counts its own open top-level tasks, whatever is chosen
    const count = (test: (t: import("../../store").TaskNode) => boolean) => {
      let open = 0;
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && test(t)) open++;
      return open;
    };
    const items = contexts.map((c) => ({ name: c.name, color: c.color, icon: c.icon, tip: contextTagsLabel(c), open: count((t) => inContext(t, c)) }));
    const choice = ctx.activeChoice();
    return {
      items,
      unassigned: count((t) => inNoContext(t, contexts)),
      active: choice?.kind === "context" ? choice.name : null,
      unassignedActive: choice?.kind === "unassigned",
      anyActive: !!choice,
      collapsed: isRailGroupCollapsed(ctx, "contexts"),
    };
  });

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:0aea057736cd"}
  function clear() {
    ctx.mobileNavOpen = false;
    void ctx.setActiveContext(null);
  }
</script>

<RailGroupHead {ctx} key="contexts" label={tr("view.myContexts")}>
  <div class="sx-rail-group-actions">
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="sx-rail-plus" {@attach tooltip(tr("view.newContext"), { placement: "top" })} onclick={() => openContextDialog(ctx, null)} {@attach icon("plus")}></button>
  </div>
  {#if info.anyActive}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="sx-rail-tag-clear" {@attach tooltip(tr("view.clearContext"), { placement: "top" })} onclick={clear} {@attach icon("x")}></button>
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <div class="sx-rail-contexts">
    {#if !info.items.length}
      <div class="sx-rail-empty-context">{tr("view.noContextsYet")}</div>
    {:else}
      {#each info.items as c, i (c.name)}
        <RailContextItem {ctx} name={c.name} color={c.color} iconId={c.icon} tip={c.tip} count={c.open} active={info.active === c.name} index={i} />
      {/each}
      <RailUnassignedItem {ctx} count={info.unassigned} active={info.unassignedActive} />
    {/if}
  </div>
{/if}
