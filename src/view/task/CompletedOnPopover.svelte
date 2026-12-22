<script lang="ts">
  /**
   * Floating popover of the detail drawer's "Completed on..." menu entry: a date field with "Complete" and "Cancel".
   * It is placed above the anchor (the footer's "Complete" button), see completePopover.ts.
   * Enter or "Complete" commits the date, Escape, "Cancel" or a click outside closes it.
   */
  import { tr } from "../../i18n";
  import { isImeEvent } from "../ime";
  import { placeAbove } from "./completePopover";

  // @tg: implements:: [[openspec:task-detail#Completing on another day]]
  let {
    anchor,
    initial,
    max,
    onCommit,
    onCancel,
  }: { anchor: HTMLElement; initial: string; max: string; onCommit: (date: string) => void; onCancel: () => void } = $props();

  // svelte-ignore state_referenced_locally
  let value = $state(initial);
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
  class="sx-popover sx-completed-on"
  role="dialog"
  tabindex="-1"
  aria-label={tr("view.completedOnTitle")}
  {onkeydown}
  {@attach placeAbove(anchor, () => onCancel())}
>
  <label class="sx-popover-label">
    <span>{tr("view.completedOnTitle")}</span>
    <input class="sx-field-date" type="date" {max} bind:value aria-invalid={!valid} />
  </label>
  <div class="sx-popover-btns">
    <button class="sx-btn" onclick={onCancel}>{tr("common.cancel")}</button>
    <button class="sx-btn-primary" disabled={!valid} onclick={commit}>{tr("common.complete")}</button>
  </div>
</div>
