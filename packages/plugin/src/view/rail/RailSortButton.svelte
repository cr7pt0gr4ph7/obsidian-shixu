<script lang="ts">
  // Sort toggle in the heading of a sidebar group: shows the current order, a click switches to the next one
  import { tr } from "@quiet-tasks/i18n";
  import { nextSort, type RailSort } from "@quiet-tasks/task-views/sidebarSort";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { railSortIcon } from "./rail";

  let { sort, sorts, cls, onchange }: { sort: RailSort; sorts: readonly RailSort[]; cls: string; onchange: (sort: RailSort) => void } = $props();

  // The tooltip names the current order and the one a click switches to
  const tip = $derived.by(() => {
    if (sort === "manual") return tr("view.sortManual");
    if (sort === "name") return tr("view.sortName");
    return nextSort(sorts, sort) === "manual" ? tr("view.sortCount") : tr("view.sortCountToName");
  });
</script>

<IconButton class="qx-rail-plus qx-rail-sort {cls}" icon={railSortIcon(sort)} {tip} placement="top" data-sort={sort} onclick={() => onchange(nextSort(sorts, sort))} />
