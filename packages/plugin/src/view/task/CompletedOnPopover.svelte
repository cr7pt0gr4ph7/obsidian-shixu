<script lang="ts">
  /**
   * Floating popover of the detail drawer's "Completed on..." and "Failed on..." menu entries: a date field with
   * "Complete" (with `fail`, "Mark failed") and "Cancel". It is placed above the anchor (the footer's "Complete" or
   * "Failed" button), see placeAbove. Enter or the first button commits the date, Escape, "Cancel" or a click
   * outside closes it.
   */
  import { tr } from "@quiet-tasks/i18n";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { placeAbove } from "@quiet-tasks/ui-controls/popover";

  // @tg: implements:: [[openspec:task-detail#Completing on another day]]
  let {
    anchor,
    fail = false,
    initial,
    max,
    onCommit,
    onCancel,
  }: { anchor: HTMLElement; fail?: boolean; initial: string; max: string; onCommit: (date: string) => void; onCancel: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
  const title = $derived(fail ? tr("view.failedOnTitle") : tr("view.completedOnTitle"));
  const valid = $derived(/^\d{4}-\d{2}-\d{2}$/.test(value) && value <= max);

  function commit() {
    if (valid) onCommit(value);
  }

  function onkeydown(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      onCancel();
    } else if (ev.key === "Enter" && !ev.shiftKey && !ev.altKey) {
      ev.preventDefault();
      ev.stopPropagation();
      commit();
    }
  }
</script>

<div
  class="qx-popover qx-completed-on"
  role="dialog"
  tabindex="-1"
  aria-label={title}
  {onkeydown}
  {@attach placeAbove(anchor, () => onCancel())}
>
  <label class="qx-popover-label">
    <span>{title}</span>
    <input class="qx-field-date" type="date" {max} bind:value aria-invalid={!valid} />
  </label>
  <div class="qx-popover-btns">
    <button class="qx-btn" onclick={onCancel}>{tr("common.cancel")}</button>
    <button class="qx-btn-primary" disabled={!valid} onclick={commit}>{fail ? tr("view.markFailed") : tr("common.complete")}</button>
  </div>
</div>
