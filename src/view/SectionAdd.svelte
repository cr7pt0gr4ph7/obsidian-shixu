<script lang="ts">
  /**
   * The "+" button of a section header. With `resetOrder` (day cards), an icon button for
   * "Reset manual order" is shown left of "+" while there are manually ordered tasks.
   * The header's right-click menu comes from openSectionMenu().
   */
  import { tr } from "../i18n";
  import { icon, tooltip } from "./attach";
  import type { ResetOrder } from "./widgets";

  let { title, onAdd, resetOrder }: { title: string; onAdd: () => void; resetOrder?: ResetOrder } = $props();

  function reset(ev: MouseEvent) {
    ev.stopPropagation();
    resetOrder?.onReset();
  }

  function add(ev: MouseEvent) {
    ev.stopPropagation();
    onAdd();
  }
</script>

{#if resetOrder?.enabled}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="sx-sec-add-btn sx-reset-order-btn" {@attach tooltip(tr("view.resetManualOrder"))} onclick={reset} {@attach icon("rotate-ccw")}></button>
{/if}
<!-- svelte-ignore a11y_consider_explicit_label -->
<button class="sx-sec-add-btn" {@attach tooltip(title)} onclick={add} {@attach icon("plus")}></button>
