<script lang="ts">
  // "All" board in list layout: one collapsible section per list
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import Empty from "../Empty.svelte";
  import ListSections from "./ListSections.svelte";
  import { emptyState } from "../filters";
  import { listRows, noPinnedLists, visibleLists } from "./lists";

  // @tg: implements:: [[openspec:list-boards#List layout]] {reviewed: "fp:cb9857b6d5b0"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const sections = $derived.by(() => {
    void ctx.rev;
    const filtering =
      !!ctx.activeChoice() || ctx.searching || ctx.filters.length > 0 || (ctx.quickFilter !== "all" && ctx.quickFilter !== "favorites");
    return visibleLists(ctx)
      .map((l) => {
        const rows = listRows(ctx, l);
        return { list: l, rows, open: rows.filter((r) => r.task.status === " ").length };
      })
      .filter((s) => !filtering || s.rows.length);
  });
  const empty = $derived.by(() => {
    void ctx.rev;
    return noPinnedLists(ctx);
  });
</script>

<div class="qx-stream-wrap" data-scroll-key="all:list">
  {#if empty}
    <Empty text={tr("view.noPinnedLists")} icon="pin" />
  {:else if !sections.length && ctx.store.lists.length}
    <Empty {...emptyState(ctx, tr("common.noTasks"))} />
  {/if}
  <ListSections {ctx} {sections} board="all" addRows />
  <OtherMatches {ctx} />
</div>
