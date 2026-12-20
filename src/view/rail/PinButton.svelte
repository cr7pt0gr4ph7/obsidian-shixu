<script lang="ts">
  /**
   * Pin button at the end of sidebar list / tag rows: pinned entries always show, displaying the "unpin" icon on hover;
   * unpinned entries show the "pin" icon only on hover; clicking toggles pinning to "My favorites"
   */
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import { anchorRailRow } from "./rail";

  let { ctx, pinned, row, toggle }: { ctx: ShixuViewContext; pinned: boolean; row: () => HTMLElement | null; toggle: () => Promise<void> } =
    $props();

  function onclick(ev: MouseEvent) {
    ev.stopPropagation();
    anchorRailRow(ctx, row());
    void toggle();
  }
</script>

<button
  class="sx-rail-pin clickable-icon"
  {@attach tooltip(pinned ? tr("view.unpinFromFavorites") : tr("view.pinToFavorites"), { placement: "right" })}
  aria-pressed={pinned}
  {onclick}
>
  <span class="sx-rail-pin-idle" {@attach icon("pin")}></span>
  {#if pinned}<span class="sx-rail-pin-hover" {@attach icon("pin-off")}></span>{/if}
</button>
