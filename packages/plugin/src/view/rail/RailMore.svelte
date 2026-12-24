<script lang="ts">
  // The end of a sidebar entry: on hover its "More" button (⋯) replaces the count badge; both are stacked in one cell, so
  // the width stays the same
  import { tr } from "#obsidian-plugin/i18n";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";

  let { count, badgeId, onclick }: { count: number; /** Id of the badge, which is part of the entry's name */ badgeId: string; onclick: (ev: MouseEvent) => void } = $props();
</script>

<span class="qx-rail-slot">
  {#if count > 0}<span class="qx-rail-badge" id={badgeId}>{count}</span>{/if}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-rail-more clickable-icon" {@attach tooltip(tr("view.moreOptions"), { placement: "right" })} {onclick} {@attach icon("ellipsis")}></button>
</span>
