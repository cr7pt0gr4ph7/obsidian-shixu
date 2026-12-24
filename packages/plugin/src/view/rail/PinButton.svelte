<script lang="ts">
  /**
   * Pin button at the end of sidebar list / tag rows: pinned entries always show, displaying the "unpin" icon on hover;
   * unpinned entries show the "pin" icon only on hover; clicking toggles pinning to "My favorites"
   */
  import { tr } from "#obsidian-plugin/i18n";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { icon, tooltip } from "#obsidian-plugin/view/attach";
  import { anchorRailRow } from "./rail";

  let { ctx, pinned, row, toggle }: { ctx: QxViewContext; pinned: boolean; row: () => HTMLElement | null; toggle: () => Promise<void> } =
    $props();

  function onclick(ev: MouseEvent) {
    ev.stopPropagation();
    anchorRailRow(ctx, row());
    void toggle();
  }
</script>

<button
  class="qx-rail-pin clickable-icon"
  {@attach tooltip(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"), { placement: "top" })}
  aria-pressed={pinned}
  {onclick}
>
  <span class="qx-rail-pin-idle" {@attach icon("pin")}></span>
  {#if pinned}<span class="qx-rail-pin-hover" {@attach icon("pin-off")}></span>{/if}
</button>
