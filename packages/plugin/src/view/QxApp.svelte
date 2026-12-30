<script lang="ts">
  // Root component of the main view, mounted into the view's content element
  import type { QxViewContext } from "./context.svelte";
  import Rail from "./rail/Rail.svelte";
  import RailResizer from "./rail/RailResizer.svelte";
  import { clampRailWidth, setRailWidth } from "./rail/rail";
  import Header from "./header/Header.svelte";
  import FocusChip from "./header/FocusChip.svelte";
  import BatchBar from "./header/BatchBar.svelte";
  import Body from "./Body.svelte";
  import HintHost from "./hints/HintHost.svelte";
  import RailHandle from "./rail/RailHandle.svelte";
  import { isHistorySection } from "./sections";
  import WhatNow from "./whatnow/WhatNow.svelte";
  import EventDetails from "./calendar/EventDetails.svelte";

  // @tg: implements:: [[openspec:main-view#Stable scroll and focus]] {reviewed: "fp:f20a29e83632"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const sidebarShown = $derived.by(() => {
    void ctx.rev;
    return ctx.sidebarShown();
  });

  // Sections without selectable task rows show no batch bar; their batch selections in other views are kept
  // @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:50d2b50238ee"}
  const noBatch = $derived.by(() => {
    void ctx.rev;
    return ctx.section === "memos" || ctx.section === "stats" || ctx.section === "goals" || isHistorySection(ctx.section) || ctx.planBoard();
  });

  // The batch details belong to the selection of the view they were opened in: they close with it
  // @tg: implements:: [[openspec:task-detail#Batch details panel]]
  $effect(() => {
    if (ctx.batchDetail && (noBatch || ctx.batchDetail.view !== ctx.batchViewKey())) ctx.batchDetail = null;
  });

  $effect(() => {
    void ctx.rev;
    void sidebarShown;
    setRailWidth(ctx.contentEl, clampRailWidth(ctx.store.getSettings().railWidth));
  });

  // Usage hints about the view: not while a dialog covers the view
  const hintCanShow = () => !document.querySelector(".modal-container") && !ctx.whatNow;
  // The "Batch" button is in the `⋯` menu from the third collapse step of the header on (see header/fit.ts)
  const hintEnv = () => ({ moreMenu: !!ctx.contentEl.querySelector(".qx-header.qx-cmp-more") });
</script>

{#if ctx.mobileNavOpen}
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="qx-mobile-backdrop" onclick={() => (ctx.mobileNavOpen = false)}></div>
{/if}
{#if sidebarShown}
  <Rail {ctx} />
  <RailResizer {ctx} />
{:else}
  <RailHandle {ctx} />
{/if}
<div class="qx-main">
  <Header {ctx} />
  <FocusChip {ctx} />
  <Body {ctx} />
  <!-- Above the batch bar, so a card never covers it -->
  <HintHost placement="view" root={() => ctx.contentEl} canShow={hintCanShow} env={hintEnv} />
  <EventDetails {ctx} />
  {#if ctx.batchMode && !noBatch && !ctx.batchDetail}
    <BatchBar {ctx} />
  {/if}
</div>
<!-- "What now?": a layer over the sidebar, the header and the board, which stay as they were below it -->
{#if ctx.whatNow}
  <WhatNow {ctx} />
{/if}
