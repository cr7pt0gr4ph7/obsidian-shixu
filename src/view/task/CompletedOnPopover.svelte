<script lang="ts">
  /**
   * Floating popover of the detail drawer's "Completed on..." menu entry: a date field with "Complete" and "Cancel".
   * It is placed above the anchor (the footer's "Complete" button), positioned absolutely in the drawer's parent,
   * because the drawer's backdrop filter would make a fixed position relative to the drawer anyway.
   * Enter or "Complete" commits the date, Escape, "Cancel" or a click outside closes it.
   */
  import { tr } from "../../i18n";
  import { isImeEvent } from "../ime";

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
  let left = $state(0);
  let bottom = $state(0);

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

  /** Place the popover above the anchor inside its offset parent, and close it on a pointer press outside */
  function place(el: HTMLElement) {
    const parent = (el.offsetParent as HTMLElement | null) ?? el.parentElement;
    if (parent) {
      const p = parent.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const width = el.offsetWidth;
      left = Math.max(8, Math.min(a.left - p.left, p.width - width - 8));
      bottom = Math.max(8, p.bottom - a.top + 6);
    }
    el.querySelector<HTMLInputElement>("input")?.focus();
    const outside = (ev: PointerEvent) => {
      if (!el.contains(ev.target as Node)) onCancel();
    };
    document.addEventListener("pointerdown", outside, true);
    return () => document.removeEventListener("pointerdown", outside, true);
  }
</script>

<div
  class="sx-popover sx-completed-on"
  role="dialog"
  tabindex="-1"
  aria-label={tr("view.completedOnTitle")}
  style:left="{left}px"
  style:bottom="{bottom}px"
  {onkeydown}
  {@attach place}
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
