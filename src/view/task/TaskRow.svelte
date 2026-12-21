<script lang="ts">
  // Task row: checkbox, title, meta chips, subtasks and context menu
  import { Platform } from "obsidian";
  import { flushSync } from "svelte";
  import { tr } from "../../i18n";
  import { isImeEvent } from "../ime";
  import { platformChoiceApplies } from "../../settings";
  import { listColorClass, listColorVar, type ListInfo, type TaskNode } from "../../store";
  import type { ShixuViewContext } from "../context.svelte";
  import { icon, tooltip } from "../attach";
  import LinkedText from "../LinkedText.svelte";
  import { dayReorderTarget, subtaskArea, subtaskDropTarget, taskDrag } from "./dragDrop";
  import { batchClick, batchMods, enterBatchWith, inCheckboxArea } from "./batchSelect";
  import { clickFilter, negateKey, type ViewFilter } from "../filters";
  import { openTaskMenu, taskMeta } from "./row";
  import { goalChips } from "../goalChips";
  import { isPopping, toggleFromCircle } from "./checkPop";
  import TaskRow from "./TaskRow.svelte";
  import BatchChip from "./BatchChip.svelte";

  // @tg: implements:: [[openspec:task-rows#Row content]] {reviewed: "fp:13045faabf44"}
  let {
    ctx,
    list,
    task,
    depth = 0,
    inlineDropList,
    contextDate,
    dayIds,
  }: {
    ctx: ShixuViewContext;
    list: ListInfo;
    task: TaskNode;
    depth?: number;
    /** List whose tasks can be reordered by dropping onto this row */
    inlineDropList?: string;
    /** The day the row is shown for */
    contextDate?: string;
    /** Tasks of the day card this row is in, in display order (drag to reorder) */
    dayIds?: string[];
  } = $props();

  // The store changes tasks in place: copy the fields on every update so the row follows them
  const t = $derived.by(() => {
    void ctx.rev;
    return { ...task, tags: [...(task.tags || [])], note: [...task.note], goals: [...(task.goals || [])], children: [...task.children] };
  });
  // One chip per goal link of the line, after the tags
  const goals = $derived.by(() => {
    void ctx.rev;
    return t.goals.length ? goalChips(ctx.store, t, list) : [];
  });
  const color = $derived.by(() => {
    void ctx.rev;
    return ctx.store.colorOf(list.name);
  });
  const meta = $derived(taskMeta(t, contextDate));
  const open = $derived(t.status === " ");
  const popping = $derived(isPopping(t.id));
  const pr = $derived((t.important ? 2 : 0) + (t.urgent ? 1 : 0));
  // In batch mode every row, subtasks included, shows a checkbox
  const batchRow = $derived(ctx.batchMode);
  // Whether a checked batch checkbox is filled with the list color ("batchCheckboxListColor" on this device)
  // @tg: implements:: [[openspec:settings#Customizations]] {confidence: partial}
  const batchFill = $derived.by(() => {
    void ctx.rev;
    return platformChoiceApplies(ctx.store.getSettings().batchCheckboxListColor, Platform.isMobile);
  });
  // In batch mode only the batch selection is highlighted, not the task open in the detail drawer
  const selected = $derived(ctx.batchMode ? ctx.batchIds.has(t.id) : t.id === ctx.selectedId);
  const doneChildren = $derived(t.children.filter((c) => c.status !== " "));
  const openChildren = $derived(t.children.filter((c) => c.status === " "));
  const expanded = $derived(ctx.expanded.has(t.id));
  const showDoneSubs = $derived(!!ctx.query || ctx.expandedDoneSubs.has(t.id));
  // The planning boards mix tasks of all lists: their rows name the list after the tags. The header's tags and
  // lists buttons hide either.
  // @tg: implements:: [[openspec:task-rows#Tag and list visibility]] {reviewed: "fp:13045faabf44"}
  const showTags = $derived.by(() => {
    void ctx.rev;
    return ctx.showRowTags();
  });
  const showList = $derived.by(() => {
    void ctx.rev;
    return depth === 0 && (ctx.section === "day" || ctx.section === "week" || ctx.section === "month") && ctx.showRowLists();
  });
  const tags = $derived(showTags ? t.tags : []);
  const hasMeta = $derived(
    t.note.length > 0 || !open || tags.length > 0 || goals.length > 0 || showList || !!meta.repeat || !!meta.date || meta.postponed > 0
  );

  let editing = $state(false);
  /** The row of the task "Move to new task" just created: its title is an empty field with the parent's title as placeholder */
  const draft = $derived(ctx.newTaskDraft?.id === t.id ? ctx.newTaskDraft : null);

  let rowEl: HTMLElement;

  // @tg: implements:: [[openspec:task-rows#Batch mode]] {reviewed: "fp:fea0e259cd9d"}
  // @tg: implements:: [[openspec:task-rows#Batch range selection]] {reviewed: "fp:fea0e259cd9d"}
  // @tg: implements:: [[openspec:task-rows#Batch selection of subtasks]] {reviewed: "fp:fea0e259cd9d"}
  function toggleBatch(ev: MouseEvent, checkbox = false) {
    batchClick(ctx, t.id, rowEl, batchMods(ev, checkbox));
  }

  // In batch mode a click in the square area around the checkbox counts as a click on the checkbox: it always
  // toggles, even with the "Click selects only one task in batch mode" setting
  function onLineClick(ev: MouseEvent) {
    if (batchRow) {
      const lineEl = rowEl.querySelector<HTMLElement>(":scope > .sx-task-line");
      const box = lineEl?.querySelector<HTMLElement>(":scope > .sx-batch-chk");
      toggleBatch(ev, !!lineEl && !!box && inCheckboxArea(lineEl, box, ev.clientX, ev.clientY));
      return;
    }
    if (ev.shiftKey && !ctx.batchMode) {
      enterBatchWith(ctx, t.id, rowEl, batchMods(ev));
      return;
    }
    ctx.selectedId = t.id;
  }

  // Shift+click on a row selects rows (entering batch mode if needed), not text
  function onLineMouseDown(ev: MouseEvent) {
    if (ev.shiftKey) ev.preventDefault();
  }

  // The row's frame (its selection border and the space around its subtasks) belongs to the row: a click on the
  // frame itself, not on anything inside it, acts like a click on the row's line
  // @tg: implements:: [[openspec:task-rows#Row frame]] {reviewed: "fp:13045faabf44"}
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
    toggleBatch(ev, true);
    box.checked = ctx.batchIds.has(t.id);
  }

  // @tg: implements:: [[openspec:task-rows#Task menu]] {reviewed: "fp:13045faabf44"}
  // @tg: implements:: [[openspec:main-view#Menu buttons for context menus]]
  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openTaskMenu(ctx, ev, task, list);
  }

  // @tg: implements:: [[openspec:task-rows#Row actions]] {reviewed: "fp:ef7a36d42aea"}
  function toggleDone(ev: MouseEvent) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, t.id, rowEl);
  }

  // @tg: implements:: [[openspec:main-view#List filter]] {reviewed: "fp:13045faabf44"}
  // @tg: implements:: [[openspec:main-view#Filtering from a task row]] {reviewed: "fp:13045faabf44"}
  function filterBy(ev: MouseEvent, kind: ViewFilter["kind"], value: string) {
    ev.stopPropagation();
    clickFilter(ctx, { kind, value, negated: negateKey(ev) }, ev.shiftKey);
  }

  // @tg: implements:: [[openspec:main-view#Goal filter]] {reviewed: "fp:5103400a62b9"}
  function filterByGoal(ev: MouseEvent, name: string | undefined) {
    ev.stopPropagation();
    if (name) clickFilter(ctx, { kind: "goal", value: name, negated: negateKey(ev) }, ev.shiftKey);
  }

  // Shift+click adds a filter: don't select text
  function onFilterMouseDown(ev: MouseEvent) {
    if (ev.shiftKey) ev.preventDefault();
  }

  // Ctrl may have been pressed while another window had the focus: take it from the pointer
  function trackNegate(ev: MouseEvent) {
    ctx.negateHeld = negateKey(ev);
  }

  // @tg: implements:: [[openspec:task-rows#Subtasks in rows]] {reviewed: "fp:ef7a36d42aea"}
  function toggleExpanded(ev: MouseEvent) {
    ev.stopPropagation();
    if (ctx.expanded.has(t.id)) ctx.expanded.delete(t.id);
    else ctx.expanded.add(t.id);
  }

  function toggleDoneSubs(ev: MouseEvent) {
    ev.stopPropagation();
    if (ctx.expandedDoneSubs.has(t.id)) ctx.expandedDoneSubs.delete(t.id);
    else ctx.expandedDoneSubs.add(t.id);
  }

  // Inline title editing (double-click the title)
  // @tg: implements:: [[openspec:task-rows#Row actions]] {reviewed: "fp:fd705dc4c2fd"}
  function startEdit(ev: MouseEvent) {
    if (ctx.batchMode) return;
    ev.stopPropagation();
    editing = true;
  }

  let committed = false;
  async function commitEdit(input: HTMLInputElement, save: boolean) {
    if (committed) return;
    committed = true;
    const v = input.value.trim();
    editing = false;
    if (save && v && v !== task.title) await ctx.store.update(t.id, { title: v });
  }

  function editInput(el: HTMLInputElement) {
    committed = false;
    el.focus();
    el.select();
  }

  function onEditKey(ev: KeyboardEvent) {
    if (isImeEvent(ev)) return;
    const input = ev.currentTarget as HTMLInputElement;
    if (ev.key === "Enter") void commitEdit(input, true);
    else if (ev.key === "Escape") void commitEdit(input, false);
  }

  // "Move to new task": Enter or leaving the field keeps the new task, Escape cancels the move
  // @tg: implements:: [[openspec:task-rows#Moving a subtask to a new task]]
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
    if (next?.classList.contains("sx-newtask-input")) return;
    void ctx.finishNewTaskDraft(true, (ev.currentTarget as HTMLInputElement).value);
  }

  // Mobile long-press (500ms) opens the menu (replacing right-click; cancelled if the finger moves more than 10px, never interfering with vertical swiping)
  let lpTimer: number | null = null;
  let lpX = 0;
  let lpY = 0;
  let lpFired = false;
  function cancelLongPress() {
    if (lpTimer !== null) {
      window.clearTimeout(lpTimer);
      lpTimer = null;
    }
  }
  // @tg: implements:: [[openspec:mobile#Touch gestures]] {reviewed: "fp:ef7a36d42aea"}
  function ontouchstart(ev: TouchEvent) {
    if (ev.touches.length !== 1) return;
    lpFired = false;
    lpX = ev.touches[0].clientX;
    lpY = ev.touches[0].clientY;
    lpTimer = window.setTimeout(() => {
      lpTimer = null;
      lpFired = true;
      try {
        if ("vibrate" in navigator && typeof navigator.vibrate === "function") navigator.vibrate(15);
      } catch (e) {
        console.debug(e);
      }
      openTaskMenu(ctx, { x: lpX, y: lpY }, task, list);
    }, 500);
  }
  function ontouchmove(ev: TouchEvent) {
    if (lpTimer === null || !ev.touches.length) return;
    if (Math.hypot(ev.touches[0].clientX - lpX, ev.touches[0].clientY - lpY) > 10) cancelLongPress();
  }
  function ontouchend(ev: TouchEvent) {
    cancelLongPress();
    if (lpFired) ev.preventDefault();
  }
</script>

<!-- A goal chip filters the boards to its goal like a tag chip; a chip of an unknown goal doesn't -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
{#snippet goalChipList()}{#each goals as g (g.key)}<span
      class="sx-task-goal"
      class:is-dim={g.dim}
      class:is-negating={ctx.negateHeld && !!g.goal}
      {@attach tooltip(g.tip ?? tr(ctx.negateHeld ? "goals.filterNotTip" : "goals.filterTip", { goal: g.name }))}
      onmouseenter={trackNegate}
      onmousedown={onFilterMouseDown}
      onclick={(ev) => filterByGoal(ev, g.goal?.name)}>◎ {g.name}</span
    >{/each}{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
  class="sx-task {depth > 0 ? `sx-is-subtask sx-depth-${Math.min(depth, 4)}` : ''} {pr && open ? `sx-p${pr}` : ''}"
  class:is-done={!open}
  class:is-fail={t.status === "-"}
  class:is-selected={selected}
  class:is-cut={ctx.cutIds.has(t.id)}
  data-id={t.id}
  bind:this={rowEl}
  onclick={onFrameClick}
  onmousedown={onFrameMouseDown}
  {@attach expanded && subtaskArea(ctx, t.id)}
  {@attach taskDrag(ctx, t.id, depth === 0 ? inlineDropList : undefined)}
  {@attach depth === 0 && contextDate && dayIds?.includes(t.id) && dayReorderTarget(ctx, t.id, dayIds, contextDate)}
  {@attach subtaskDropTarget(ctx, t.id, depth > 0)}
>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="sx-task-line"
    onclick={onLineClick}
    onmousedown={onLineMouseDown}
    oncontextmenu={openMenu}
    {ontouchstart}
    {ontouchmove}
    {ontouchend}
    ontouchcancel={cancelLongPress}
  >
    {#if batchRow}
      <input
        class="sx-batch-chk {listColorClass(color)}"
        class:sx-list-fill={batchFill}
        style:--sx-c={listColorVar(color)}
        type="checkbox"
        checked={ctx.batchIds.has(t.id)}
        onclick={onBatchCheckboxClick}
      />
    {:else}
      <button class="sx-circle {listColorClass(color)}" class:is-popping={popping} style:--sx-c={listColorVar(color)} onclick={toggleDone} oncontextmenu={openMenu}>{t.status === "x" || popping ? "✓" : t.status === "-" ? "✕" : ""}</button>
    {/if}

    <div class="sx-task-text">
      <div class="sx-task-title">
        {#if draft}
          <input
            class="sx-inline-edit sx-newtask-input"
            type="text"
            value=""
            placeholder={draft.placeholder}
            {@attach tooltip(tr("view.newTaskTitle"))}
            onclick={(ev) => ev.stopPropagation()}
            onkeydown={onDraftKey}
            onblur={onDraftBlur}
          />
        {:else if editing}
          <input
            class="sx-inline-edit"
            type="text"
            value={t.title}
            onclick={(ev) => ev.stopPropagation()}
            onkeydown={onEditKey}
            onblur={(ev) => void commitEdit(ev.currentTarget, true)}
            {@attach editInput}
          />
        {:else}
          <span class="sx-title-text" ondblclick={startEdit}
            >{#if t.title.includes("[[")}<LinkedText text={t.title} onOpenLink={(link) => ctx.openWikiLink(link)} />{:else}{t.title}{/if}</span
          >
        {/if}
        {#if t.children.length}
          <!-- The subtask count and the chevron are one button right after the title, highlighted together on hover -->
          <button
            class="sx-chevron"
            class:is-open={expanded}
            {@attach tooltip(expanded ? tr("common.collapse") : tr("common.expand"))}
            onclick={toggleExpanded}
            ><span class="sx-task-prog">{doneChildren.length}/{t.children.length}</span><span
              class="sx-chevron-icon"
              {@attach icon(expanded ? "chevron-down" : "chevron-right")}
            ></span></button
          >
          <BatchChip {ctx} tasks={t.children} />
        {/if}
      </div>
    </div>

    <!-- Symmetric single-row layout: all secondary info is right-aligned, so all task rows have exactly the same height -->
    {#if hasMeta}
      <!-- No whitespace between the parts: they are inline -->
      <div class="sx-task-meta">
        {#if t.note.length}<span class="sx-meta-note-ic" {@attach tooltip(t.note.join("\n"))} {@attach icon("sticky-note")}></span>{/if}{#if open}{#each tags as tg (tg)}<span
              class="sx-task-tag"
              class:is-negating={ctx.negateHeld}
              {@attach tooltip(tr(ctx.negateHeld ? "view.filterByNotTagTip" : "view.filterByTagTip", { tag: tg }))}
              onmouseenter={trackNegate}
              onmousedown={onFilterMouseDown}
              onclick={(ev) => filterBy(ev, "tag", tg)}>#{tg}</span
            >{/each}{@render goalChipList()}{#if showList}<span
              class="sx-task-list"
              class:is-negating={ctx.negateHeld}
              {@attach tooltip(tr(ctx.negateHeld ? "view.filterByNotListTip" : "view.filterByListTip", { list: list.name }))}
              onmouseenter={trackNegate}
              onmousedown={onFilterMouseDown}
              onclick={(ev) => filterBy(ev, "list", list.name)}>{list.name}</span
            >{/if}{#if meta.repeat}<span class="sx-meta-rep">{meta.repeat}</span>{/if}{#if meta.date}<span class={meta.date.cls}
              >{meta.date.text}</span
            >{/if}{#if meta.postponed > 0}<span class="sx-meta-od">{tr("view.postponedDays", { count: meta.postponed })}</span>{/if}{:else}{@render goalChipList()}<span
            >{meta.completed}</span
          >{/if}
      </div>
    {/if}

    <!-- Shown on hover or focus as an overlay at the right end, so the row's layout does not change. Its icon is a
         CSS mask rather than setIcon(), to keep the setup per row cheap -->
    {#if !editing && !draft}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="sx-task-more" {@attach tooltip(tr("view.moreOptions"))} onclick={openMenu}></button>
    {/if}
  </div>

  {#if expanded}
    {#each openChildren as c (c.id)}
      <TaskRow {ctx} {list} task={c} depth={depth + 1} {contextDate} />
    {/each}
    {#if doneChildren.length}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="sx-sub-done-toggle sx-depth-{Math.min(depth + 1, 4)}" onclick={toggleDoneSubs}>
        <span class="sx-done-chev" {@attach icon(showDoneSubs ? "chevron-down" : "chevron-right")}></span>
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
