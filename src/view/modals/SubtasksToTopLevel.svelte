<script lang="ts">
  // Asks before a dragged batch selection turns subtasks into top-level tasks: lists them, offers to go ahead or cancel,
  // and "Do not ask in the future"
  import { tr } from "../../i18n";
  import { withShortcut } from "../shortcuts";

  /** Up to this many subtasks are listed in full; longer lists show the first SHORT_LIST and "and N more" */
  const FULL_LIST = 7;
  const SHORT_LIST = 5;

  // @tg: implements:: [[openspec:task-rows#Dragging a batch selection]]
  let {
    subtasks,
    onAnswer,
  }: {
    /** The subtasks that would become top-level tasks, with the title of their current parent */
    subtasks: { title: string; parent: string }[];
    /** Called once with the answer; `dontAsk`: the checkbox is checked */
    onAnswer: (ok: boolean, dontAsk: boolean) => void;
  } = $props();

  let showAll = $state(false);
  let dontAsk = $state(false);
  const shown = $derived(showAll || subtasks.length <= FULL_LIST ? subtasks : subtasks.slice(0, SHORT_LIST));
  const hidden = $derived(subtasks.length - shown.length);

  function focusOnMount(el: HTMLElement) {
    const timer = window.setTimeout(() => el.focus(), 30);
    return () => window.clearTimeout(timer);
  }
</script>

<div class="sx-modal-msg">{tr("modal.subtasksToTopLevelMessage", { count: subtasks.length })}</div>
<ul class="sx-subtask-list">
  {#each shown as s, i (i)}
    <li><span class="sx-subtask-list-title">{s.title}</span> <span class="sx-subtask-list-parent">{tr("modal.subtaskOf", { parent: s.parent })}</span></li>
  {/each}
  {#if hidden > 0}
    <li><button class="sx-subtask-list-more" onclick={() => (showAll = true)}>{tr("modal.andMore", { count: hidden })}</button></li>
  {/if}
</ul>
<label class="sx-modal-check"><input type="checkbox" bind:checked={dontAsk} />{tr("modal.doNotAskAgain")}</label>
<div class="sx-modal-btns">
  <button class="sx-btn" aria-label={withShortcut(tr("common.cancel"), "Esc")} data-tooltip-position="top" onclick={() => onAnswer(false, false)}>{tr("common.cancel")}</button>
  <button
    class="sx-btn-primary"
    aria-label={withShortcut(tr("modal.subtasksToTopLevelConfirm"), "Enter")}
    data-tooltip-position="top"
    onclick={() => onAnswer(true, dontAsk)}
    {@attach focusOnMount}>{tr("modal.subtasksToTopLevelConfirm")}</button
  >
</div>
