<script lang="ts">
  // Root component of the main view, mounted into the view's content element
  import type { Attachment } from "svelte/attachments";
  import { untrack } from "svelte";
  import type { ShixuViewContext } from "./context.svelte";
  import { renderView } from "./render";
  import Rail from "./rail/Rail.svelte";
  import RailResizer from "./rail/RailResizer.svelte";
  import { clampRailWidth } from "./rail/rail";
  import Header from "./header/Header.svelte";
  import FilterBar from "./header/FilterBar.svelte";
  import BatchBar from "./header/BatchBar.svelte";

  let { ctx }: { ctx: ShixuViewContext } = $props();

  $effect(() => {
    void ctx.rev;
    ctx.contentEl.style.setProperty("--sx-rail-width", `${clampRailWidth(ctx.store.getSettings().railWidth)}px`);
  });

  // Parts not yet converted to Svelte are rebuilt imperatively on every refresh
  const legacyBody: Attachment<HTMLElement> = (el) => {
    void ctx.rev;
    untrack(() => renderView(ctx, el));
  };
</script>

{#if ctx.mobileNavOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="sx-mobile-backdrop" onclick={() => (ctx.mobileNavOpen = false)}></div>
{/if}
<Rail {ctx} />
<RailResizer {ctx} />
<div class="sx-main">
  <Header {ctx} />
  <FilterBar {ctx} />
  <div class="sx-body" {@attach legacyBody}></div>
  {#if ctx.batchMode && ctx.section !== "memo" && ctx.section !== "stats"}
    <BatchBar {ctx} />
  {/if}
</div>
