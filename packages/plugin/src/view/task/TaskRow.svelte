<script lang="ts">
  // Task row: checkbox, title, meta chips, subtasks and context menu
  import { Platform } from "obsidian";
  import { flushSync } from "svelte";
  import { tr } from "@quiet-tasks/i18n";
  import { isImeEvent } from "@quiet-tasks/ui-controls/ime";
  import { platformChoiceApplies } from "@quiet-tasks/ui-obsidian/platform";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { ListInfo, TaskNode } from "@quiet-tasks/task-parser/model";
  import type { TaskHost, RowDrop } from "#obsidian-plugin/view/host.svelte.js";
  import { lastPlannedDay } from "@quiet-tasks/task-parser/taskDates";
  import { humanDate } from "@quiet-tasks/task-views/dateLabels";
  import { doneArea, doneIconHint } from "@quiet-tasks/task-views/today";
  import { chevron, description, icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import { describeLink } from "@quiet-tasks/task-parser/text/links";
  import { type TaskLinkType } from "@quiet-tasks/task-parser/taskLinks";
  import { LINK_TYPES } from "#obsidian-plugin/features/links/linkTypes";
  import LinkedText from "#obsidian-plugin/view/LinkedText.svelte";
  import type { ViewFilter } from "#obsidian-plugin/view/filters";
  import { isFailedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  import { SvelteSet } from "svelte/reactivity";
  import type { QuickAddPart } from "@quiet-tasks/task-parser/quickAdd/parts";
  import SmartPreview from "#obsidian-plugin/view/controls/SmartPreview.svelte";
  import { openStatusMenu, statusMark } from "./statusMenu";
  import { openTaskMenu, taskMeta } from "./row";
  import { openListNameMenu } from "./listNameMenu";
  import { openTagChipMenu } from "./tagMenu";
  import { goalChips } from "#obsidian-plugin/view/goalChips";
  import { isPopping, toggleFromCircle } from "./checkPop";
  import TaskRow from "./TaskRow.svelte";
  import AddRow from "#obsidian-plugin/view/AddRow.svelte";
  import { isWaiting } from "@quiet-tasks/task-store/blockers/waiting";
  import { waitingLabel } from "./waiting";
  import BatchChip from "./BatchChip.svelte";
  import { rowSwipeable } from "./swipe";
  import { onInlineFieldKey } from "#obsidian-plugin/view/inlineKeys";
  import { openUnlessDoubleClick } from "./titleClick";
  import { entersBatch } from "./batchSelect";
  import { hintEvents } from "#obsidian-plugin/features/hints/index";
  import { toggleIn } from "@quiet-tasks/utilities/collections";

  // @tg: implements:: [[openspec:task-rows#Row content]] {reviewed: "fp:60624bb9ea8c"}
  let {
    ctx,
    list,
    task,
    depth = 0,
    inlineDropList,
    contextDate,
    dayIds,
    parentTitle,
  }: {
    ctx: TaskHost;
    list: ListInfo;
    task: TaskNode;
    depth?: number;
    /** List whose tasks can be reordered by dropping onto this row (true: the row's own list) */
    inlineDropList?: string | true | RowDrop;
    /** The day the row is shown for */
    contextDate?: string;
    /** Tasks of the day card this row is in, in display order (drag to reorder) */
    dayIds?: string[];
    /** Title of the task's parent, shown in the meta of a subtask listed on its own (the "Waiting for" board) */
    parentTitle?: string;
  } = $props();

  // The store changes tasks in place: copy the fields on every update so the row follows them
  const t = $derived.by(() => {
    void ctx.rev;
    return { ...task, tags: [...(task.tags || [])], note: [...task.note], goals: [...(task.goals || [])], links: [...task.links], children: [...task.children] };
  });
  // One chip per goal link of the line, after the tags
  const goals = $derived.by(() => {
    void ctx.rev;
    return t.goals.length ? goalChips(ctx.store, t, list) : [];
  });
  // One icon per type of link the task has, naming the links of that type
  // @tg: implements:: [[openspec:task-links#Link icon on rows]]
  const linkMarks = $derived(
    (Object.keys(LINK_TYPES) as TaskLinkType[]).flatMap((type) => {
      const own = t.links.filter((l) => l.type === type);
      return own.length ? [{ type, icon: LINK_TYPES[type].icon, tip: own.map((l) => describeLink(l.target).label).join("\n") }] : [];
    })
  );
  const color = $derived.by(() => {
    void ctx.rev;
    return ctx.store.colorOf(list.name);
  });
  const meta = $derived.by(() => {
    void ctx.rev;
    const m = taskMeta(t, contextDate, ctx.store.getSettings().deadlineWarnDays ?? 2);
    // The header's dates button hides everything about when an open task is planned or due
    // @tg: implements:: [[openspec:task-rows#Date visibility]]
    return ctx.showRowDates() ? m : { ...m, date: null, deadline: null, postponed: 0 };
  });
  const open = $derived(isOpenStatus(t.status));
  const popping = $derived(isPopping(t.id));
  const pr = $derived((t.important ? 2 : 0) + (t.urgent ? 1 : 0));
  // In batch mode every row, subtasks included, shows a checkbox
  const batchRow = $derived(ctx.isBatchMode());
  // In batch mode only the batch selection is highlighted, not the task open in the detail drawer
  const selected = $derived(ctx.isBatchMode() ? ctx.inBatch(t.id) : t.id === ctx.selectedId);
  // The focused task's row and its top-level task's row are marked at the circle (no running time: only the chip ticks)
  // @tg: implements:: [[openspec:task-rows#Focus marker on rows]]
  const focused = $derived(ctx.focusIds.has(t.id));
  const doneChildren = $derived(t.children.filter((c) => !isOpenStatus(c.status)));
  const openChildren = $derived(t.children.filter((c) => isOpenStatus(c.status)));
  const expanded = $derived(ctx.expanded.has(t.id));
  // Ctrl/Cmd+Enter in an "Add task" field goes on to the new task's subtasks: it shows the "Add subtask" line, while its
  // field is open or holds a draft, although it has none yet
  // @tg: implements:: [[openspec:inline-add-row#Switching between tasks and subtasks]]
  const enteringSubtasks = $derived(expanded && (!!ctx.addRowKey?.startsWith(`sub:${t.id}:`) || ctx.addRowDrafts.has(`sub:${t.id}`)));
  // A search opens the completed subtasks. Closing them then lasts until the search changes, and leaves the state the
  // row has without a search as it is
  let showDoneSubs = $derived(!!ctx.rowQuery() || ctx.expandedDoneSubs.has(t.id));
  // Boards that mix tasks of all lists, and the Today panel: their rows name the list after the tags. The
  // header's tags and lists buttons hide either.
  // @tg: implements:: [[openspec:task-rows#Tag and list visibility]] {reviewed: "fp:60624bb9ea8c"}
  const showTags = $derived.by(() => {
    void ctx.rev;
    return ctx.showRowTags();
  });
  const showList = $derived.by(() => {
    void ctx.rev;
    return depth === 0 && ctx.showListName();
  });
  // @tg: implements:: [[openspec:task-rows#Hidden tags on rows]]
  const tags = $derived(showTags ? ctx.withoutHiddenTags(t.tags, (tag) => tag) : []);
  /** Whether a click on a tag or list name sets a filter (not in the Today panel) */
  const filters = $derived(ctx.tagsClickable());
  // The lock of a blocked task with the titles of its open blockers, and the hourglass of a waiting task
  // @tg: implements:: [[openspec:task-dependencies#Lock mark on blocked rows]] {reviewed: "fp:e24298354cff"}
  // @tg: implements:: [[openspec:waiting-for#Waiting mark on rows]] {reviewed: "fp:e24298354cff"}
  const lockTip = $derived.by(() => {
    void ctx.rev;
    if (!isOpenStatus(task.status) || !ctx.store.deps.isBlocked(task)) return null;
    return tr("view.blockedByTip", { titles: ctx.store.deps.openBlockers(task).map((b) => b.label).join(tr("common.listSeparator")) });
  });
  const waitingText = $derived.by(() => {
    void ctx.rev;
    return isWaiting(task) ? waitingLabel(ctx, task, list) : null;
  });
  /** The area of the shown day a closed task is in, and the tooltip of its circle there */
  // @tg: implements:: [[openspec:planning-boards#Completed tasks of a day]]
  const area = $derived(depth === 0 && contextDate ? doneArea(t, contextDate) : null);
  const circleHint = $derived(depth === 0 && contextDate ? doneIconHint(t, contextDate) : null);
  const circleAction = $derived(open ? tr("common.complete") : tr("common.reopen"));
  const showShelved = $derived(depth === 0 && t.shelved && ctx.marksShelved());
  const hasMeta = $derived(
    showShelved ||
      t.note.length > 0 ||
      linkMarks.length > 0 ||
      !open ||
      tags.length > 0 ||
      goals.length > 0 ||
      showList ||
      !!meta.repeat ||
      !!meta.date ||
      !!meta.deadline ||
      meta.postponed > 0 ||
      !!meta.time ||
      !!lockTip ||
      !!waitingText ||
      !!parentTitle
  );

  // Dragging rows (in batch mode: the batch selection), where the host allows it
  const drag = $derived(ctx.rowDrag());
  /** The row gives dropped top-level tasks their place itself: a list row, or an open task of a day card */
  const placesTopLevel = $derived(depth === 0 && (!!inlineDropList || !!(contextDate && dayIds?.includes(t.id))));

  let rowEl: HTMLElement;
  /** The title field while the title is edited in this row (a task over several days has several) */
  const edit = $derived(ctx.titleEdit?.id === t.id && ctx.titleEdit.row === rowEl ? ctx.titleEdit : null);
  /** The row of the task "Move to new task" just created: its title is an empty field with the parent's title as placeholder */
  const draft = $derived(ctx.newTaskDraft?.id === t.id ? ctx.newTaskDraft : null);

  let lineEl: HTMLElement;

  // @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:60624bb9ea8c"}
  // @tg: implements:: [[openspec:task-rows#Batch range selection]] {reviewed: "fp:60624bb9ea8c"}
  // @tg: implements:: [[openspec:task-rows#Batch selection of subtasks]] {reviewed: "fp:60624bb9ea8c"}
  // A click selects the task (the detail drawer) or, in batch mode or with Shift or Ctrl in the Quiet Tasks view, toggles it in the
  // batch selection; the Today panel opens the details dialog (see the row host)
  function onLineClick(ev: MouseEvent) {
    ctx.rowClick(t.id, rowEl, ev);
  }

  // Shift+click on a row selects rows (entering batch mode if needed), not text
  function onLineMouseDown(ev: MouseEvent) {
    if (ev.shiftKey && ctx.tagsClickable()) ev.preventDefault();
  }

  // The row's frame (its selection border and the space around its subtasks) belongs to the row: a click on the
  // frame itself, not on anything inside it, acts like a click on the row's line
  // @tg: implements:: [[openspec:task-rows#Row frame]] {reviewed: "fp:60624bb9ea8c"}
  function onFrameClick(ev: MouseEvent) {
    if (ev.target === ev.currentTarget) onLineClick(ev);
  }

  function onFrameMouseDown(ev: MouseEvent) {
    if (ev.target === ev.currentTarget) onLineMouseDown(ev);
  }

  // The checkbox toggles itself before `change`, which carries no modifier keys: handle the click instead and show
  // the resulting state, which for a Shift+click can differ from the toggled one
  function onBatchCheckboxClick(ev: MouseEvent) {
    ev.stopPropagation();
    const box = ev.currentTarget as HTMLInputElement;
    ctx.batchCheckboxClick(t.id, rowEl, ev);
    box.checked = ctx.inBatch(t.id);
  }

  // @tg: implements:: [[openspec:task-rows#Task menu]] {reviewed: "fp:60624bb9ea8c"}
  // @tg: implements:: [[openspec:main-view#Menu buttons for context menus]] {reviewed: "fp:976503f9b81c"}
  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openTaskMenu(ctx, ev, task, list);
  }

  // @tg: implements:: [[openspec:task-rows#List name menu]]
  function openListMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openListNameMenu(ctx, ev, list, { task, contextDate });
  }

  // @tg: implements:: [[openspec:task-rows#Tag menu]]
  function openTagMenu(ev: MouseEvent, tag: string) {
    ev.preventDefault();
    ev.stopPropagation();
    openTagChipMenu(ctx, ev, tag, task);
  }

  // @tg: implements:: [[openspec:task-rows#Row actions]] {reviewed: "fp:60624bb9ea8c"}
  // Completing by the circle where a swipe would do is reported for the swipe hint
  // @tg: implements:: [[openspec:usage-hints#Swipe hint]] {confidence: partial}
  function toggleDone(ev: MouseEvent) {
    ev.stopPropagation();
    // The click that ends holding the circle opened the status menu: it doesn't toggle
    if (circleHeld) {
      circleHeld = false;
      return;
    }
    if (isOpenStatus(task.status)) hintEvents.trigger("row.circleCompleted", { taskId: t.id, swipeable: rowSwipeable(ctx, lineEl) });
    void toggleFromCircle(ctx, t.id, rowEl);
  }

  // @tg: implements:: [[openspec:main-view#List filter]] {reviewed: "fp:60624bb9ea8c"}
  // @tg: implements:: [[openspec:main-view#Filtering from a task row]] {reviewed: "fp:60624bb9ea8c"}
  function filterBy(ev: MouseEvent, kind: ViewFilter["kind"], value: string) {
    ev.stopPropagation();
    ctx.filterBy(ev, kind, value);
  }

  // @tg: implements:: [[openspec:main-view#Goal filter]] {reviewed: "fp:976503f9b81c"}
  function filterByGoal(ev: MouseEvent, name: string | undefined) {
    ev.stopPropagation();
    if (name) ctx.filterBy(ev, "goal", name);
  }

  // Shift+click adds a filter: don't select text
  function onFilterMouseDown(ev: MouseEvent) {
    if (ev.shiftKey) ev.preventDefault();
  }

  // Ctrl may have been pressed while another window had the focus: take it from the pointer
  function trackNegate(ev: MouseEvent) {
    ctx.trackNegate(ev);
  }

  // @tg: implements:: [[openspec:task-rows#Subtasks in rows]] {reviewed: "fp:60624bb9ea8c"}
  function toggleExpanded(ev: MouseEvent) {
    ev.stopPropagation();
    toggleIn(ctx.expanded, t.id);
  }

  function toggleDoneSubs(ev: MouseEvent) {
    ev.stopPropagation();
    if (ctx.rowQuery()) showDoneSubs = !showDoneSubs;
    else toggleIn(ctx.expandedDoneSubs, t.id);
  }

  /** The title was last pressed by touch, where a tap always opens the details (a mouse connected to a phone is no touch) */
  let touched = false;
  function onTitlePointerDown(ev: PointerEvent) {
    touched = ev.pointerType === "touch";
  }

  /** Whether a double-click on the title edits it ("doubleClickEditsTitle" on this device) */
  function doubleClickEdits(): boolean {
    return !touched && !ctx.isBatchMode() && platformChoiceApplies(ctx.store.getSettings().doubleClickEditsTitle, Platform.isMobile);
  }

  // A click on the title opens the details once no second click can follow, which would edit the title. Clicks that
  // select rows, and clicks made by code (`detail` 0), act at once like clicks on the rest of the line.
  // @tg: implements:: [[openspec:task-rows#Editing a title by double-click]]
  // @tg: implements:: [[openspec:settings#Working with tasks]] {confidence: partial}
  function onTitleClick(ev: MouseEvent) {
    if (ev.detail === 0 || entersBatch(ev) || !doubleClickEdits()) return;
    ev.stopPropagation();
    // Selecting the task covers nothing: no need to wait
    if (ctx.clickSelectsOnly()) {
      if (ev.detail === 1) ctx.rowClick(t.id, rowEl, ev);
    } else if (ev.detail === 1) openUnlessDoubleClick(ev.currentTarget as HTMLElement, () => ctx.rowClick(t.id, rowEl, ev));
  }

  // Inline title editing (double-click the title)
  // @tg: implements:: [[openspec:task-rows#Row actions]]
  // @tg: implements:: [[openspec:task-rows#Editing a title by double-click]]
  // @tg: implements:: [[openspec:task-rows#Quick add in a row's title field]]
  function startEdit(ev: MouseEvent) {
    if (!doubleClickEdits()) return;
    ev.stopPropagation();
    ctx.titleEdit = { id: t.id, row: rowEl, text: t.title, off: new SvelteSet<QuickAddPart>(), moving: false };
  }

  /** Not if the field is gone already: removing it blurs it */
  function commitEdit(input: HTMLInputElement, save: boolean) {
    if (ctx.titleEdit?.row.contains(input)) void ctx.finishTitleEdit(save ? input.value : null);
  }

  function editInput(el: HTMLInputElement) {
    el.focus();
    el.select();
  }

  function onEditKey(ev: KeyboardEvent) {
    if (isImeEvent(ev) || onInlineFieldKey(ctx, ev)) return;
    const input = ev.currentTarget as HTMLInputElement;
    if (ev.key === "Enter") commitEdit(input, true);
    else if (ev.key === "Escape") commitEdit(input, false);
  }

  // "Move to new task": Enter or leaving the field keeps the new task, Escape cancels the move
  // @tg: implements:: [[openspec:task-rows#Moving a subtask to a new task]] {reviewed: "fp:60624bb9ea8c"}
  function onDraftKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    const input = ev.currentTarget as HTMLInputElement;
    if (ev.key !== "Enter" && ev.key !== "Escape") return;
    ev.preventDefault();
    ev.stopPropagation();
    void ctx.finishNewTaskDraft(ev.key === "Enter", input.value);
    // The field is gone: give the focus back to the view, so its shortcuts keep working
    flushSync();
    ctx.contentEl.focus({ preventScroll: true });
  }

  function onDraftBlur(ev: FocusEvent) {
    // Already finished by a key (the field is removed, which blurs it), or another row of the same task has the field
    if (ctx.newTaskDraft?.id !== t.id) return;
    const next = ev.relatedTarget as HTMLElement | null;
    if (next?.classList.contains("qx-newtask-input")) return;
    void ctx.finishNewTaskDraft(true, (ev.currentTarget as HTMLInputElement).value);
  }

  // The status menu: holding the mouse button on the circle for half a second, a long press on it or a right-click
  // @tg: implements:: [[openspec:task-statuses#Status menu]]
  let holdTimer: number | null = null;
  /** The mouse button was held on the circle: the click that ends the hold doesn't toggle the task */
  let circleHeld = false;
  function openStatusMenuAt(ev: MouseEvent | { x: number; y: number }) {
    if ("preventDefault" in ev) {
      ev.preventDefault();
      ev.stopPropagation();
    }
    openStatusMenu(ctx, ev, [t.id]);
  }
  function onCircleMouseDown(ev: MouseEvent) {
    if (ev.button !== 0) return;
    circleHeld = false;
    cancelCircleHold();
    const at = { x: ev.clientX, y: ev.clientY };
    holdTimer = window.setTimeout(() => {
      holdTimer = null;
      circleHeld = true;
      openStatusMenuAt(at);
    }, 500);
  }
  function cancelCircleHold() {
    if (holdTimer !== null) {
      window.clearTimeout(holdTimer);
      holdTimer = null;
    }
  }
</script>

<!-- A goal chip filters the boards to its goal like a tag chip; a chip of an unknown goal doesn't -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
{#snippet goalChipList()}{#each goals as g (g.key)}<span
      class="qx-task-goal"
      class:is-dim={g.dim}
      class:is-static={!filters}
      class:is-negating={filters && ctx.negating() && !!g.goal}
      {@attach (g.tip || filters) && tooltip(g.tip ?? tr(ctx.negating() ? "goals.filterNotTip" : "goals.filterTip", { goal: g.name }))}
      onmouseenter={filters ? trackNegate : undefined}
      onmousedown={filters ? onFilterMouseDown : undefined}
      onclick={filters ? (ev) => filterByGoal(ev, g.goal?.name) : undefined}>◎ {g.name}</span
    >{/each}{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="qx-task {depth > 0 ? `qx-is-subtask qx-depth-${Math.min(depth, 4)}` : ''} {pr && open ? `qx-p${pr}` : ''}"
  class:is-done={!open}
  class:is-fail={isFailedStatus(t.status)}
  class:is-selected={selected}
  class:is-cut={ctx.isCut(t.id)}
  class:is-highlighted={ctx.highlightedId === t.id}
  data-id={t.id}
  bind:this={rowEl}
  onclick={onFrameClick}
  onmousedown={onFrameMouseDown}
  {@attach drag && expanded && drag.subtaskArea(t.id)}
  {@attach drag && drag.task(t.id, depth > 0 ? undefined : inlineDropList === true ? list.name : inlineDropList)}
  {@attach drag && depth === 0 && contextDate && dayIds?.includes(t.id) && drag.dayReorder(t.id, dayIds, contextDate)}
  {@attach drag && drag.subtaskDrop(t.id, depth > 0 || !!parentTitle, placesTopLevel)}
  {@attach drag && depth === 0 && drag.dropHints(t.id, placesTopLevel)}
>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="qx-task-line"
    bind:this={lineEl}
    onclick={onLineClick}
    onmousedown={onLineMouseDown}
    oncontextmenu={openMenu}
    {@attach longPress((pos) => openTaskMenu(ctx, pos, task, list))}
  >
    {#if batchRow}
      <input
        class="qx-batch-chk {listColorClass(color)}"
        style:--qx-c={listColorVar(color)}
        type="checkbox"
        checked={ctx.inBatch(t.id)}
        onclick={onBatchCheckboxClick}
      />
    {:else}
      <button
        class="qx-circle {listColorClass(color)}"
        class:is-popping={popping}
        class:is-focused={focused}
        style:--qx-c={listColorVar(color)}
        aria-label={circleHint ?? circleAction}
        {@attach description(circleHint && circleAction)}
        data-status={t.status}
        {@attach statusMark(t.status, popping, area)}
        onclick={toggleDone}
        oncontextmenu={openStatusMenuAt}
        onmousedown={onCircleMouseDown}
        onmouseup={cancelCircleHold}
        onmouseleave={cancelCircleHold}
        {@attach longPress((pos) => openStatusMenuAt(pos))}></button>
    {/if}

    <div class="qx-task-text">
      <div class="qx-task-title">
        {#if draft}
          <input
            class="qx-inline-edit qx-newtask-input"
            type="text"
            value=""
            placeholder={draft.placeholder}
            oninput={(ev) => (draft.text = ev.currentTarget.value)}
            {@attach tooltip(tr("view.newTaskTitle"))}
            onclick={(ev) => ev.stopPropagation()}
            onkeydown={onDraftKey}
            onblur={onDraftBlur}
          />
        {:else if edit}
          <input
            class="qx-inline-edit"
            type="text"
            value={edit.text}
            oninput={(ev) => edit && (edit.text = ev.currentTarget.value)}
            onclick={(ev) => ev.stopPropagation()}
            onkeydown={onEditKey}
            onblur={(ev) => commitEdit(ev.currentTarget, true)}
            {@attach editInput}
          />
        {:else}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <span class="qx-title-text" onpointerdown={onTitlePointerDown} onclick={onTitleClick} ondblclick={startEdit}
            >{#if t.title.includes("[[")}<LinkedText text={t.title} onOpenLink={(link) => ctx.openWikiLink(link)} />{:else}{t.title}{/if}</span
          >
        {/if}
        {#if t.children.length}
          <!-- The subtask count and the chevron are one button right after the title, highlighted together on hover -->
          <button
            class="qx-chevron"
            class:is-open={expanded}
            {@attach tooltip(expanded ? tr("common.collapse") : tr("common.expand"))}
            onclick={toggleExpanded}
            ><span class="qx-task-prog">{doneChildren.length}/{t.children.length}</span><span
              class="qx-chevron-icon"
              {@attach chevron(expanded)}
            ></span></button
          >
          <BatchChip {ctx} tasks={t.children} />
        {/if}
        {#if draft}
          <SmartPreview text={draft.text} store={ctx.store} list={list.name} edited={{ id: t.id, from: "" }} off={draft.off} />
        {:else if edit}
          <SmartPreview text={edit.text} store={ctx.store} list={list.name} edited={{ id: t.id, from: t.title }} off={edit.off} />
        {/if}
      </div>
    </div>

    <!-- Symmetric single-row layout: all secondary info is right-aligned, so all task rows have exactly the same height -->
    {#if hasMeta}
      <!-- No whitespace between the parts: they are inline -->
      <div class="qx-task-meta">
        {#if showShelved}<span class="qx-meta-shelved" {@attach tooltip(tr("view.shelved"))} {@attach icon("archive")}></span>{/if}{#if lockTip}<span class="qx-meta-lock" {@attach tooltip(lockTip)} {@attach icon("lock")}></span>{/if}{#if waitingText}<span
            class="qx-meta-waiting"><span class="qx-meta-waiting-ic" {@attach icon("hourglass")}></span>{waitingText}</span
          >{/if}{#if parentTitle}<span class="qx-meta-parent">{parentTitle}</span>{/if}{#if t.note.length}<span class="qx-meta-note-ic" {@attach tooltip(t.note.join("\n"))} {@attach icon("sticky-note")}></span>{/if}{#each linkMarks as l (l.type)}<span
              class="qx-meta-link-ic"
              {@attach tooltip(l.tip)}
              {@attach icon(l.icon)}
            ></span>{/each}{#if open}{#each tags as tg (tg)}<span
              class="qx-task-tag"
              class:is-static={!filters}
              class:is-negating={filters && ctx.negating()}
              {@attach filters && tooltip(tr(ctx.negating() ? "view.filterByNotTagTip" : "view.filterByTagTip", { tag: tg }))}
              onmouseenter={filters ? trackNegate : undefined}
              onmousedown={filters ? onFilterMouseDown : undefined}
              onclick={filters ? (ev) => filterBy(ev, "tag", tg) : undefined}
              oncontextmenu={(ev) => openTagMenu(ev, tg)}
              {@attach longPress((pos) => openTagChipMenu(ctx, pos, tg, task))}>#{tg}</span
            >{/each}{@render goalChipList()}{#if showList}<span
              class="qx-task-list"
              class:is-static={!filters}
              class:is-negating={filters && ctx.negating()}
              {@attach filters && tooltip(tr(ctx.negating() ? "view.filterByNotListTip" : "view.filterByListTip", { list: list.name }))}
              onmouseenter={filters ? trackNegate : undefined}
              onmousedown={filters ? onFilterMouseDown : undefined}
              onclick={filters ? (ev) => filterBy(ev, "list", list.name) : undefined}
              oncontextmenu={openListMenu}
              {@attach longPress((pos) => openListNameMenu(ctx, pos, list, { task, contextDate }))}>{list.name}</span
            >{/if}{#if meta.repeat}<span class="qx-meta-rep">{meta.repeat}</span>{/if}{#if meta.date}<span class={meta.date.cls}
              >{meta.date.text}</span
            >{/if}{#if meta.deadline}<span
              class="qx-meta-deadline"
              class:is-warn={meta.deadline.state === "warn"}
              class:is-overdue={meta.deadline.state === "overdue"}
              {@attach tooltip(meta.deadline.tip)}>{meta.deadline.text}</span
            >{/if}{#if meta.postponed > 0}<span class="qx-meta-od">{tr("view.postponedDays", { count: meta.postponed })}</span>{/if}{:else}{@render goalChipList()}<span
            >{meta.completed}</span
          >{#if area === "earlier"}<span class="qx-meta-planned">{tr("view.plannedOn", { date: humanDate(lastPlannedDay(t) ?? "") })}</span>{/if}{/if}{#if meta.time}<span class="qx-meta-time" class:is-over={meta.time.over} {@attach tooltip(tr("view.timeTooltip"))}>{meta.time.text}</span>{/if}
      </div>
    {/if}

    <!-- Shown on hover or focus as an overlay at the right end, so the row's layout does not change. Its icon is a
         CSS mask rather than setIcon(), to keep the setup per row cheap -->
    {#if !edit && !draft}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="qx-task-more" {@attach tooltip(tr("view.moreOptions"))} onclick={openMenu}></button>
    {/if}
  </div>

  {#if expanded}
    {#each openChildren as c (c.id)}
      <TaskRow {ctx} {list} task={c} depth={depth + 1} {contextDate} />
    {/each}
    <!-- Not in batch mode, like the "Add task" lines -->
    {#if (t.children.length || enteringSubtasks) && !batchRow}
      <div class="qx-sub-addrow qx-depth-{Math.min(depth + 1, 4)}"><AddRow {ctx} cardKey="sub:{t.id}" list={list.name} parentId={t.id} /></div>
    {/if}
    {#if doneChildren.length}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="qx-sub-done-toggle qx-depth-{Math.min(depth + 1, 4)}" onclick={toggleDoneSubs}>
        <span class="qx-done-chev" {@attach chevron(showDoneSubs)}></span>
        <span>{tr("common.completedSubtasks", { n: doneChildren.length })}</span>
      </div>
      {#if showDoneSubs}
        {#each doneChildren as c (c.id)}
          <TaskRow {ctx} {list} task={c} depth={depth + 1} {contextDate} />
        {/each}
      {/if}
    {/if}
  {/if}
</div>
