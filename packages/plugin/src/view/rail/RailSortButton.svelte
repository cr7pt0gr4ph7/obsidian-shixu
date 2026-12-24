<script lang="ts">
  // Sort toggle in the heading of a sidebar group: shows the current order, a click switches to the next one
  import { tr } from "#obsidian-plugin/i18n";
  import { nextSort, type RailSort } from "#obsidian-plugin/sidebar/sort";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";

  let { sort, sorts, cls, onchange }: { sort: RailSort; sorts: readonly RailSort[]; cls: string; onchange: (sort: RailSort) => void } = $props();

  const ICONS: Record<RailSort, { icon: string }> = { manual: { icon: "arrow-down-m" }, name: { icon: "arrow-down-a-z" }, count: { icon: "arrow-down-1-0" } };
  // The tooltip names the current order and the one a click switches to
  const tip = $derived.by(() => {
    if (sort === "manual") return tr("view.sortManual");
    if (sort === "name") return tr("view.sortName");
    return nextSort(sorts, sort) === "manual" ? tr("view.sortCount") : tr("view.sortCountToName");
  });
</script>

<!-- svelte-ignore a11y_consider_explicit_label -->
<button class="qx-rail-plus qx-rail-sort {cls}" data-sort={sort} {@attach tooltip(tip, { placement: "top" })} onclick={() => onchange(nextSort(sorts, sort))} {@attach icon(ICONS[sort].icon)}></button>
