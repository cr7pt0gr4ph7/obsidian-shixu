<script lang="ts">
  import { tooltip } from "../attach";
  // Batch mode: card header checkbox that selects or deselects every task row the card shows
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";

  // @tg: implements:: [[openspec:task-rows#Select all tasks of a card]]
  let {
    ctx,
    ids,
    showEmpty = false,
  }: {
    ctx: ShixuViewContext;
    ids: string[];
    /** Show a disabled checkbox while the card has no rows (matrix quadrants, where it stands in for the number) */
    showEmpty?: boolean;
  } = $props();

  const selected = $derived(ids.filter((id) => ctx.batchIds.has(id)).length);
  const all = $derived(ids.length > 0 && selected === ids.length);

  function toggle() {
    const sel = ctx.batchSelectionForEdit();
    if (all) for (const id of ids) sel.delete(id);
    else for (const id of ids) sel.add(id);
  }
</script>

{#if ctx.batchMode && (ids.length || showEmpty)}
  <input
    class="sx-batch-all"
    type="checkbox"
    checked={all}
    indeterminate={selected > 0 && !all}
    disabled={!ids.length}
    {@attach tooltip(tr("view.selectAllInSection"))}
    onclick={(ev) => ev.stopPropagation()}
    onchange={toggle}
  />
{/if}
