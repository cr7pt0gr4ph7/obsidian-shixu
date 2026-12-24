<script lang="ts">
  /**
   * The "+" button of a section header (without `onAdd`, only the `⋯` button). With `resetOrder` (day cards), an icon button for
   * "Reset manual order" is shown left of "+" while there are manually ordered tasks.
   * The header's right-click menu comes from openSectionMenu(); with `onMore`, a `⋯` button after "+" opens it.
   */
  import { tr } from "@quiet-tasks/i18n";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import type { ResetOrder } from "./widgets";

  // @tg: implements:: [[openspec:main-view#Menu buttons for context menus]]
  let { title, onAdd, resetOrder, onMore }: { title?: string; onAdd?: () => void; resetOrder?: ResetOrder; onMore?: (ev: MouseEvent) => void } = $props();

  function reset(ev: MouseEvent) {
    ev.stopPropagation();
    resetOrder?.onReset();
  }

  function add(ev: MouseEvent) {
    ev.stopPropagation();
    onAdd?.();
  }
</script>

{#if resetOrder?.enabled}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-sec-add-btn qx-reset-order-btn" {@attach tooltip(tr("view.resetManualOrder"))} onclick={reset} {@attach icon("rotate-ccw")}></button>
{/if}
{#if onAdd}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-sec-add-btn" {@attach tooltip(title)} onclick={add} {@attach icon("plus")}></button>
{/if}
{#if onMore}
  <!-- svelte-ignore a11y_consider_explicit_label -->
  <button class="qx-sec-more-btn" {@attach tooltip(tr("view.moreOptions"))} onclick={onMore} {@attach icon("ellipsis")}></button>
{/if}
