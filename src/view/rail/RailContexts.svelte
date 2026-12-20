<script lang="ts">
  // Sidebar "My contexts": named sets of tags; clicking one chooses it, which narrows every board to its tasks
  import { tr } from "../../i18n";
  import { inContext } from "../../contexts";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { openContextDialog } from "./menus";
  import { isRailGroupCollapsed } from "./rail";
  import RailContextItem from "./RailContextItem.svelte";
  import RailGroupHead from "./RailGroupHead.svelte";

  // @tg: implements:: [[openspec:contexts#My contexts group]] {reviewed: "fp:0718bc489d79"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const info = $derived.by(() => {
    void ctx.rev;
    const st = ctx.store.getSettings();
    // Each context counts its own open top-level tasks, whichever context is chosen
    const items = (st.contexts || []).map((c) => {
      let open = 0;
      for (const l of ctx.store.lists) for (const t of l.tasks) if (t.status === " " && inContext(t, c)) open++;
      return { name: c.name, color: c.color, icon: c.icon, open };
    });
    return { items, active: ctx.activeContext()?.name ?? null, collapsed: isRailGroupCollapsed(ctx, "contexts") };
  });

  // @tg: implements:: [[openspec:contexts#Choosing a context]] {reviewed: "fp:0718bc489d79"}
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
  {#if info.active}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="sx-rail-tag-clear" {@attach tooltip(tr("view.clearContext"), { placement: "top" })} onclick={clear} {@attach icon("x")}></button>
  {/if}
</RailGroupHead>
{#if !info.collapsed}
  <div class="sx-rail-contexts">
    {#if !info.items.length}
      <div class="sx-rail-empty-context">{tr("view.noContextsYet")}</div>
    {:else}
      {#each info.items as c (c.name)}
        <RailContextItem {ctx} name={c.name} color={c.color} iconId={c.icon} count={c.open} active={info.active === c.name} />
      {/each}
    {/if}
  </div>
{/if}
