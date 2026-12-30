<script lang="ts">
  import { completedBox, openBox } from "#obsidian-plugin/statuses";
  /**
   * The "Add task" line of a card or column: muted text with a plus icon at rest (one static element, no listeners
   * of its own besides the click), a text field in place while used. Enter adds a task with the card's defaults and
   * keeps the field open for the next one. Only one field is open at a time (`ctx.addRowKey`); text left in a field
   * stays there as a draft (`ctx.addRowDrafts`) until the board is left.
   * With `parentId` it is the "Add subtask" line of a task's expanded subtasks: like the subtask input of the detail
   * drawer it takes no defaults, offers no templates and has no hand-over to the "New task" dialog.
   * Shift+Enter and Ctrl/Cmd+Enter add too, then switch: from a new task to its subtasks, and from subtasks back to tasks.
   * The empty field names these keys after its placeholder while it has the focus.
   */
  import { Notice } from "obsidian";
  import { flushSync } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import { today } from "@quiet-tasks/utilities/dates";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { parseSmartInput } from "@quiet-tasks/task-parser/quickAdd/quickAdd";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { TaskHost } from "./host.svelte";
  import { icon, tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import SmartPreview from "#obsidian-plugin/view/controls/SmartPreview.svelte";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
  import { shortcutKeys, withShortcut } from "@quiet-tasks/ui-obsidian/shortcuts";
  import { ListSuggest } from "#obsidian-plugin/view/suggest/list";
  import { TemplateSuggest } from "#obsidian-plugin/view/suggest/template";
  import { taskFromTemplate, type TaskTemplate } from "@quiet-tasks/task-templates/templates";
  import { hintEvents } from "#obsidian-plugin/features/hints/index";
  import { onInlineFieldKey, tabIndentsHere } from "./inlineKeys";
  import NewTaskRow from "./NewTaskRow.svelte";
  import { placeholderProblems } from "./templates";
  import { suggester } from "@quiet-tasks/ui-obsidian/suggest/picker";

  // @tg: implements:: [[openspec:inline-add-row#Add task line]] {reviewed: "fp:ce9ed52ac16e"}
  let {
    ctx,
    cardKey,
    list,
    date,
    parentId,
  }: {
    ctx: TaskHost;
    /** Identifies the card, e.g. `list:Home`, `day:2026-12-18` or, for the subtasks of a task, `sub:qx_1` */
    cardKey: string;
    /** The list of a list section, the single list or a kanban column: tasks go there and no list chip is shown */
    list?: string;
    /** The day of a day card: tasks get this date unless the text names another one */
    date?: string;
    /** The task whose subtasks the line belongs to: what is added becomes its last subtask */
    parentId?: string;
  } = $props();

  const uid = $props.id();
  // A task can be shown in several cards at once (a multi-day task), and only one of its lines opens; they share the draft
  const rowKey = $derived(parentId ? `${cardKey}:${uid}` : cardKey);
  const label = $derived(tr(parentId ? "view.addSubtask" : "view.addTask"));
  const open = $derived(ctx.addRowKey === rowKey);
  // The text is shown with the live preview of quick-add parsing below the field (`SmartPreview`)
  // @tg: implements:: [[openspec:inline-add-row#Live preview in the field]] {reviewed: "fp:ce9ed52ac16e"}
  const text = $derived(ctx.addRowDrafts.get(cardKey) ?? "");
  /** The chips switched off, kept like the text */
  const off = $derived(ctx.addRowOff(cardKey));
  let inputEl: HTMLInputElement | undefined = $state();
  let rowEl: HTMLElement | undefined = $state();
  let submitting = false;
  /** Whether the text field itself has the focus, not its chip or buttons */
  let focused = $state(false);
  /** Whether the "Add subtask" field can go back to tasks: not on boards without "Add task" lines */
  let canSwitch = $state(true);

  function setText(v: string) {
    if (v) ctx.addRowDrafts.set(cardKey, v);
    else ctx.addRowDrafts.delete(cardKey);
  }

  /** The text was used or is not wanted: forget it and the chips switched off */
  function discardText() {
    setText("");
    off.clear();
    ctx.unparkAddRow(cardKey);
  }

  // ---------- List chip (day cards) ----------

  /** The list picked in the chip of this card, while it exists */
  let picked: string | null = $state(null);

  // @tg: implements:: [[openspec:inline-add-row#List chip]] {reviewed: "fp:ce9ed52ac16e"}
  // @tg: implements:: [[openspec:inline-add-row#Defaults from the card]] {reviewed: "fp:ce9ed52ac16e"}
  const targetList = $derived.by(() => {
    void ctx.rev;
    if (list) return list;
    const name = picked ?? ctx.defaultList();
    return (name && ctx.store.list(name) ? name : ctx.store.lists[0]?.name) ?? null;
  });
  const chipColor = $derived.by(() => {
    void ctx.rev;
    return targetList ? ctx.store.colorOf(targetList) : null;
  });

  const chipInput = suggester((el) => new ListSuggest(ctx.app, el, ctx.store, {
      current: () => targetList ?? "",
      onPick: (name) => {
        picked = name;
        ctx.lastAddList = name;
        inputEl?.focus();
      },
      // Also when the list already shown is picked
      afterSelect: () => inputEl?.focus(),
    }));

  // ---------- Adding ----------

  // @tg: implements:: [[openspec:inline-add-row#Adding a task]] {reviewed: "fp:ce9ed52ac16e"}
  // @tg: implements:: [[openspec:inline-add-row#Adding a task as done]] {reviewed: "fp:ce9ed52ac16e"}
  // @tg: implements:: [[openspec:inline-add-row#Focus and scroll after adding]] {reviewed: "fp:ce9ed52ac16e"}
  // @tg: implements:: [[openspec:inline-add-row#Add subtask line]]
  // @tg: implements:: [[openspec:inline-add-row#Switching between tasks and subtasks]]
  async function submit(done: boolean, switchLevel = false) {
    if (submitting) return;
    const v = text.trim();
    const target = targetList;
    // All subtasks are added: the empty field goes back to tasks as well
    if (!v && parentId && switchLevel) ctx.openTaskRow(parentId, rowEl);
    if (!v || !target) return;
    submitting = true;
    let added: string | null = null;
    try {
      // The new row above the field and the count tell enough: no notice, as in the detail drawer
      if (parentId) {
        added = await ctx.store.addTask(target, v, parentId, { status: done ? completedBox() : openBox(), partsOff: off });
        if (!added) return;
        hintEvents.trigger("addRow.subtaskAdded", { tabIndents: tabIndentsHere(ctx.store.getSettings()) });
      } else {
        const parsedDue = parseSmartInput(v, undefined, off).due;
        // The store merges these with what the text says: a typed date or tag takes precedence or is added
        const tag = ctx.defaultTag();
        added = await ctx.store.addTask(target, v, undefined, {
          due: date ?? (done ? today() : null),
          tags: tag ? [tag] : undefined,
          status: done ? completedBox() : openBox(),
          partsOff: off,
        });
        if (!added) return;
        let msg = done ? tr("modal.addedCompletedTaskTo", { listName: target }) : tr("modal.addedTo", { listName: target });
        // The task is not shown in this day card: say where it went
        if (date && parsedDue && parsedDue !== date) msg = tr("view.noticeWithDate", { notice: msg, date: humanDate(parsedDue) });
        new Notice(msg);
        ctx.lastAddList = target;
      }
      discardText();
    } finally {
      submitting = false;
    }
    // Not if the user went elsewhere in the meantime
    if (switchLevel && ctx.addRowKey === rowKey && (parentId ? ctx.openTaskRow(parentId, rowEl) : ctx.openSubtaskRow(added, rowKey, rowEl))) return;
    // The row of the new task may have pushed the field out of view
    flushSync();
    if (ctx.addRowKey === rowKey && inputEl) {
      if (document.activeElement !== inputEl) inputEl.focus();
      inputEl.scrollIntoView({ block: "nearest" });
    }
  }

  // ---------- Templates ----------

  let templateSuggest: TemplateSuggest | null = null;
  const titleInput = suggester((el) => new TemplateSuggest(ctx.app, el, ctx.store, (tpl) => void addFromTemplate(tpl)), (s) => (templateSuggest = s));

  /** Add the template's task with its subtasks at once, with the card's day as the given day and its tag */
  // @tg: implements:: [[openspec:inline-add-row#Templates in the field]]
  async function addFromTemplate(tpl: TaskTemplate) {
    const target = targetList;
    if (!target || submitting) return;
    submitting = true;
    try {
      const problems = placeholderProblems();
      const node = taskFromTemplate(tpl.task, date ?? null, { list: target, created: ctx.store.createdDate(), weekStartsOn: ctx.store.getSettings().weekStartsOn, onProblem: problems.onProblem });
      const tag = ctx.defaultTag();
      if (!(await ctx.store.addTemplateTask(target, node, tag ? [tag] : []))) return;
      new Notice(tr("modal.addedTo", { listName: target }));
      problems.show();
      ctx.lastAddList = target;
      discardText();
      if (inputEl) inputEl.value = "";
    } finally {
      submitting = false;
    }
    flushSync();
    if (ctx.addRowKey === rowKey && inputEl && document.activeElement !== inputEl) inputEl.focus();
  }

  // @tg: implements:: [[openspec:inline-add-row#Handing over to the dialog]] {reviewed: "fp:ce9ed52ac16e"}
  function handOver() {
    const title = text.trim();
    const defaultList = targetList;
    const partsOff = [...off];
    close(true);
    ctx.openAddModal({ dateStr: date, defaultList, title, partsOff });
  }

  /** Close the field (discard: also drop its text) and give the focus back to the view, so its shortcuts keep working */
  function close(discard: boolean) {
    if (discard) discardText();
    if (ctx.addRowKey === rowKey) ctx.addRowKey = null;
    flushSync();
    ctx.contentEl.focus({ preventScroll: true });
  }

  // ---------- Keys ----------

  // @tg: implements:: [[openspec:inline-add-row#Input method editors in the field]] {reviewed: "fp:ce9ed52ac16e"}
  // @tg: implements:: [[openspec:inline-add-row#Leaving the field]] {reviewed: "fp:ce9ed52ac16e"}
  function onKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || onInlineFieldKey(ctx, ev)) return;
    // Enter and Escape belong to the template suggestions while they are open
    if ((ev.key === "Enter" || ev.key === "Escape") && (templateSuggest?.consumes(ev) || ev.defaultPrevented) && !ev.ctrlKey && !ev.metaKey) return;
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      close(true);
      return;
    }
    if (ev.key !== "Enter") return;
    const withMod = ev.ctrlKey || ev.metaKey;
    // Already handled by the view's Scope (Ctrl/Cmd+Enter is claimed there before Obsidian's keymap takes it)
    if (withMod && ev.defaultPrevented) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.altKey && !withMod && !ev.shiftKey) {
      if (!parentId) handOver();
    }
    // Shift+Enter or Ctrl/Cmd+Enter switches, both together add as done
    else if (!ev.altKey) void submit(withMod && ev.shiftKey, withMod !== ev.shiftKey);
  }

  // Ctrl/Cmd(+Shift)+Enter reaches the field through the view's Scope while the field has the focus
  // @tg: implements:: [[openspec:inline-add-row#Add task line on phones]] {reviewed: "fp:ce9ed52ac16e"}
  function onFocus() {
    focused = true;
    canSwitch = !parentId || ctx.taskRowKey(parentId, rowEl) !== null;
    ctx.addRowSubmit = (done) => void submit(done, !done);
    ctx.addRowHandOver = parentId ? null : handOver;
    ctx.addRowMove = (move) => rowEl && inputEl && !submitting && ctx.carryAddRow(move, rowEl, inputEl);
    // On phones the on-screen keyboard slides in over the lower half of the view
    if (isCoarsePointer()) window.setTimeout(() => inputEl?.scrollIntoView({ block: "center" }), 300);
  }

  /** The focus left the field, its chip and its buttons: an empty field turns back into the line, text stays as a draft */
  function onFocusOut() {
    window.setTimeout(() => {
      // Still inside, or picking a list in the chip's suggestions (they are outside the row)
      if (!rowEl || rowEl.contains(document.activeElement) || rowEl.querySelector(".is-suggesting")) return;
      if (document.activeElement !== inputEl) {
        ctx.addRowSubmit = null;
        ctx.addRowHandOver = null;
        ctx.addRowMove = null;
      }
      if (!text.trim() && ctx.addRowKey === rowKey) ctx.addRowKey = null;
    });
  }

  /** Escape in the list chip, once its suggestions are closed, leaves the field like Escape in the field does */
  function onChipKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || ev.key !== "Escape" || ev.defaultPrevented || (ev.currentTarget as HTMLElement).classList.contains("is-suggesting")) return;
    ev.preventDefault();
    ev.stopPropagation();
    close(true);
  }

  /** Buttons of the field keep the focus in the input (and the on-screen keyboard open) */
  // @tg: implements:: [[openspec:inline-add-row#Add task line on phones]]
  function keepFocus(ev: Event) {
    ev.preventDefault();
  }

  /**
   * Inside a draggable task row, selecting text with the mouse would drag the row: the input takes the drag instead and
   * cancels it, which leaves the selection to the browser
   */
  function cancelDrag(ev: DragEvent) {
    if (!parentId) return;
    ev.preventDefault();
    ev.stopPropagation();
  }

  /**
   * The keys of the empty, focused field, shown after its placeholder: the parts at odd places are keys (`**` in the translation).
   * A native placeholder can't show them in bold. Touch devices have the send button instead.
   */
  // @tg: implements:: [[openspec:inline-add-row#Keys in the placeholder]]
  const hint = $derived.by(() => {
    if (isCoarsePointer()) return null;
    const keys = { enter: "↵", shift: "shift ↵", mod: `${shortcutKeys("Mod").toLowerCase()} ↵` };
    const text = parentId ? (canSwitch ? tr("view.addSubtaskKeys", keys) : tr("view.addSubtaskKeysOnly", keys)) : tr("view.addTaskKeys", keys);
    return text.split("**");
  });

  const showHint = $derived(!!hint && focused && !text);

  const tips = $derived({
    // The whole hint, for narrow cards that cut it off
    field: hint ? `${label} · ${hint.join("")}` : label,
    // The Today panel has no Shift+N, which opens no "Add subtask" line either
    line: withShortcut(label, !parentId && ctx.hasAddRowKey() ? "Shift+N" : null),
    expand: withShortcut(tr("view.openInNewTask"), "Alt+Enter"),
    send: withShortcut(label, "Enter"),
  });
</script>

{#if !parentId}
  {#each ctx.newTasks.filter((n) => n.key === cardKey) as n (n.id)}
    <NewTaskRow {ctx} id={n.id} />
  {/each}
{/if}
{#if open}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div class="qx-addrow is-open" class:qx-addrow-sub={!!parentId} data-card={rowKey} bind:this={rowEl} onfocusout={onFocusOut}>
    <div class="qx-addrow-box">
      <span class="qx-quickadd-ic" {@attach icon("plus")}></span>
      <div class="qx-addrow-field" class:has-hint={showHint}>
        <input
          class="qx-addrow-input"
          type="text"
          placeholder={label}
          {@attach tooltip(tips.field, { placement: "top" })}
          value={text}
          oninput={(ev) => setText(ev.currentTarget.value)}
          onkeydown={onKey}
          onfocus={onFocus}
          onblur={() => (focused = false)}
          draggable={parentId ? true : undefined}
          ondragstart={cancelDrag}
          bind:this={inputEl}
          {@attach !parentId && titleInput}
        />
        {#if hint && showHint}
          <span class="qx-addrow-hint" aria-hidden="true">{label} · {#each hint as part, i}{#if i % 2}<b>{part}</b>{:else}{part}{/if}{/each}</span>
        {/if}
      </div>
      {#if !list && targetList}
        <input
          class="qx-addrow-list {listColorClass(chipColor)}"
          style:--qx-c={listColorVar(chipColor)}
          type="text"
          {@attach tooltip(tr("view.changeList"), { placement: "top" })}
          value={targetList}
          size={Math.max(2, Math.min(targetList.length, 16))}
          onkeydown={onChipKey}
          {@attach chipInput}
        />
      {/if}
      <IconButton class="qx-addrow-btn qx-addrow-send clickable-icon" icon="send-horizontal" tip={tips.send} placement="top" onmousedown={keepFocus} onclick={() => void submit(false)} />
      {#if !parentId}
        <IconButton class="qx-addrow-btn qx-addrow-expand clickable-icon" icon="maximize-2" tip={tips.expand} placement="top" onmousedown={keepFocus} onclick={handOver} />
      {/if}
    </div>
    <SmartPreview {text} store={ctx.store} list={targetList} {off} />
  </div>
{:else}
  <button class="qx-addrow" class:qx-addrow-sub={!!parentId} data-card={rowKey} {@attach tooltip(tips.line)} onclick={() => ctx.openAddRow(rowKey)}>
    <span class="qx-addrow-ic" {@attach icon("plus")}></span><span class="qx-addrow-label">{label}</span>
  </button>
{/if}
