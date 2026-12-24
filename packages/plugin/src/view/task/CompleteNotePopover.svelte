<script lang="ts">
  /**
   * Floating popover of the detail drawer's "Complete with note" and "Fail with note" menu entries: a text field for the
   * note, pills for the date and "Complete" (with `fail`, "Mark failed") and "Cancel". It is placed above the anchor (the
   * footer's "Complete" or "Failed" button). Enter commits and Shift+Enter starts a new line; on mobile, whose
   * keyboards have no Shift+Enter, Enter starts a new line. Ctrl/Cmd+Enter always commits. Escape, "Cancel" or a click
   * outside closes the popover.
   */
  import { Platform } from "obsidian";
  import { tr } from "@quiet-tasks/i18n";
  import { addDays, fmtDate, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { autoSize } from "@quiet-tasks/ui-controls/autoSize";
  import PillGroup from "@quiet-tasks/ui-controls/PillGroup.svelte";
  import { withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { placeAbove } from "@quiet-tasks/ui-controls/popover";

  // @tg: implements:: [[openspec:task-detail#Completing with a note]]
  let {
    anchor,
    fail = false,
    onCommit,
    onCancel,
  }: { anchor: HTMLElement; fail?: boolean; onCommit: (note: string, date: string) => void; onCancel: () => void } = $props();

  // Names the dialog by its visible label: Obsidian would show an aria-label as a tooltip over the whole popover
  const uid = $props.id();
  const now = today();
  const yesterday = fmtDate(addDays(parseDateOrToday(now), -1));
  let note = $state("");
  let date = $state(now);
  const selected = $derived(date === now ? 0 : date === yesterday ? 1 : 2);
  // The last pill names the date picked with it
  const pills = $derived([
    { label: tr("common.today") },
    { label: tr("date.yesterday") },
    { key: "date", label: selected === 2 ? humanDate(date, now) : tr("view.pickDate") },
  ]);
  let picker: HTMLInputElement;

  function onPill(i: number) {
    if (i === 0) date = now;
    else if (i === 1) date = yesterday;
    else openPicker();
  }

  /** Open the system date picker; the date changes only once one is picked */
  function openPicker() {
    picker.value = date;
    try {
      if (typeof picker.showPicker === "function") {
        picker.showPicker();
        return;
      }
    } catch {
      // showPicker can refuse (e.g. outside a user gesture); fall back to a click
    }
    picker.focus();
    picker.click();
  }

  function onPicked() {
    if (/^\d{4}-\d{2}-\d{2}$/.test(picker.value) && picker.value <= now) date = picker.value;
  }

  export function commit() {
    onCommit(note, date);
  }

  function onkeydown(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      onCancel();
    } else if (ev.key === "Enter") {
      // The view must not act on Enter; on a button it presses the button
      ev.stopPropagation();
      const mod = ev.ctrlKey || ev.metaKey;
      const plain = ev.target instanceof HTMLTextAreaElement && !ev.shiftKey && !ev.altKey && !Platform.isMobile;
      if (!mod && !plain) return;
      ev.preventDefault();
      commit();
    }
  }
</script>

<div
  class="qx-popover qx-completed-on qx-complete-note"
  role="dialog"
  tabindex="-1"
  aria-labelledby="{uid}-label"
  {onkeydown}
  {@attach placeAbove(anchor, () => onCancel())}
>
  <label class="qx-popover-label">
    <span id="{uid}-label">{fail ? tr("view.failureNote") : tr("view.completionNote")}</span>
    <textarea rows="1" placeholder={Platform.isMobile ? "" : tr("view.completionNoteHint")} bind:value={note} {@attach autoSize(34, 160, note)}></textarea>
  </label>
  <div class="qx-complete-note-dates">
    <PillGroup tip={withShortcut} {pills} {selected} onSelect={onPill} />
    <input class="qx-complete-note-picker" type="date" tabindex="-1" aria-hidden="true" max={now} bind:this={picker} onchange={onPicked} />
  </div>
  <div class="qx-popover-btns">
    <button class="qx-btn" onclick={onCancel}>{tr("common.cancel")}</button>
    <button class="qx-btn-primary" onclick={commit}>{fail ? tr("view.markFailed") : tr("common.complete")}</button>
  </div>
</div>
