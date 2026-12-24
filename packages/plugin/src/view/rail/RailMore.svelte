<script lang="ts">
  // The end of a sidebar entry: on hover its "More" button (⋯) replaces the count badge; both are stacked in one cell, so
  // the width stays the same
  import { tr } from "@quiet-tasks/i18n";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";

  let { count, badgeId, onclick }: { count: number; /** Id of the badge, which is part of the entry's name */ badgeId: string; onclick: (ev: MouseEvent) => void } = $props();
</script>

<span class="qx-rail-slot">
  {#if count > 0}<span class="qx-rail-badge" id={badgeId}>{count}</span>{/if}
  <IconButton class="qx-rail-more clickable-icon" icon="ellipsis" tip={tr("view.moreOptions")} placement="right" {onclick} />
</span>
