<script lang="ts">
  /**
   * The "+" button of a section header (without `onAdd`, only the `⋯` button). With `resetOrder` (day cards), an icon button for
   * "Reset manual order" is shown left of "+" while there are manually ordered tasks.
   * The header's right-click menu comes from openSectionMenu(); with `onMore`, a `⋯` button after "+" opens it.
   */
  import { tr } from "@quiet-tasks/i18n";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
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
  <IconButton class="qx-sec-add-btn qx-reset-order-btn" icon="rotate-ccw" tip={tr("view.resetManualOrder")} onclick={reset} />
{/if}
{#if onAdd}
  <IconButton class="qx-sec-add-btn" icon="plus" tip={title} onclick={add} />
{/if}
{#if onMore}
  <IconButton class="qx-sec-more-btn" icon="ellipsis" tip={tr("view.moreOptions")} onclick={onMore} />
{/if}
