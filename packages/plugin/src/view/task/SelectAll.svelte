<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  // Batch mode: card header checkbox that selects or deselects every task row the card shows
  import { tr } from "@quiet-tasks/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { allSelected, toggleAll } from "./batchSelect";

  // @tg: implements:: [[openspec:task-rows#Select all tasks of a card]]
  let {
    ctx,
    ids,
    showEmpty = false,
  }: {
    ctx: QxViewContext;
    ids: string[];
    /** Show a disabled checkbox while the card has no rows (matrix quadrants, where it stands in for the number) */
    showEmpty?: boolean;
  } = $props();

  const selected = $derived(ids.filter((id) => ctx.batchIds.has(id)).length);
  const all = $derived(allSelected(ctx, ids));
</script>

{#if ctx.batchMode && (ids.length || showEmpty)}
  <input
    class="qx-batch-all"
    type="checkbox"
    checked={all}
    indeterminate={selected > 0 && !all}
    disabled={!ids.length}
    {@attach tooltip(tr("view.selectAllInSection"))}
    onclick={(ev) => ev.stopPropagation()}
    onchange={() => toggleAll(ctx, ids, "checkbox")}
  />
{/if}
