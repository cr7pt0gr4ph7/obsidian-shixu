<script lang="ts">
  // A goal's card in the "Goals" section: name, period and time left, progress bar and figures, neglected mark,
  // end-of-period actions, next tasks and repeating tasks
  import { humanRepeat, today } from "../../parser/dates";
  import { tr } from "../../i18n";
  import { periodEnded, periodLabel, timeLeft, type Goal } from "../../features/goals/goals";
  import type { GoalFigures, WorkItem } from "../../features/goals/goalStats";
  import { listColorClass, listColorVar } from "../../lists/appearance";
  import type { QxViewContext } from "../context.svelte";
  import { icon, longPress, tooltip } from "../attach";
  import { isPopping, toggleFromCircle } from "../task/checkPop";
  import { goalDrop, taskDrag } from "../task/dragDrop";
  import { openTaskMenu, taskMeta } from "../task/row";
  import { extendGoal, newTaskForGoal, openGoalMenu, openGoalNote, setGoalState } from "./actions";

  // @tg: implements:: [[openspec:goals#Goal card]]
  let { ctx, goal, figures, past = false }: { ctx: QxViewContext; goal: Goal; figures: GoalFigures; past?: boolean } = $props();

  /** The first open tasks shown before "Show N more" */
  const NEXT_TASKS = 3;
  let showAll = $state(false);

  const now = $derived.by(() => {
    void ctx.rev;
    return today();
  });
  const period = $derived(periodLabel(goal));
  const left = $derived(past ? null : timeLeft(goal, now));
  const ended = $derived(!past && periodEnded(goal, now));
  const percent = $derived(Math.round(figures.ratio * 100));
  const shown = $derived(showAll ? figures.open : figures.open.slice(0, NEXT_TASKS));
  const lists = $derived.by(() => {
    void ctx.rev;
    return ctx.store.lists.filter((l) => ctx.store.listGoals(l.name).includes(goal)).map((l) => ({ name: l.name, color: ctx.store.colorOf(l.name), icon: ctx.store.iconOf(l.name) }));
  });

  function openMenu(ev: MouseEvent) {
    ev.preventDefault();
    ev.stopPropagation();
    openGoalMenu(ctx, ev, goal);
  }

  // @tg: implements:: [[openspec:goals#Next tasks of a goal]]
  function openItem(item: WorkItem) {
    ctx.selectedId = (item.parent ?? item.task).id;
  }

  function complete(ev: MouseEvent, item: WorkItem) {
    ev.stopPropagation();
    void toggleFromCircle(ctx, item.task.id, (ev.currentTarget as HTMLElement).closest<HTMLElement>(".qx-goal-task") ?? undefined);
  }

  // The rows have the task's menu; the goal's is on the rest of the card
  // @tg: implements:: [[openspec:goals#Next tasks of a goal]]
  function openItemMenu(ev: MouseEvent, item: WorkItem) {
    ev.preventDefault();
    ev.stopPropagation();
    openTaskMenu(ctx, ev, item.task, item.list);
  }

  // @tg: implements:: [[openspec:goals#Open a goal's tasks]]
  function openTasks() {
    ctx.filters = [{ kind: "goal", value: goal.name, negated: false }];
    ctx.setSection("all");
  }

  // @tg: implements:: [[openspec:goals#Linked lists on the goal card]]
  function openList(name: string) {
    ctx.activeListName = name;
    ctx.setSection("single-list");
  }

  // A long press (500 ms) opens the goal menu on touch devices, except on a task row, which has its own; moving the finger cancels it
  // @tg: implements:: [[openspec:goals#Goals section on phones]]
  let lpTimer: number | null = null;
  let lpX = 0;
  let lpY = 0;
  function cancelLongPress() {
    if (lpTimer !== null) window.clearTimeout(lpTimer);
    lpTimer = null;
  }
  function ontouchstart(ev: TouchEvent) {
    if (ev.touches.length !== 1 || (ev.target as HTMLElement).closest(".qx-goal-task")) return;
    lpX = ev.touches[0].clientX;
    lpY = ev.touches[0].clientY;
    lpTimer = window.setTimeout(() => {
      lpTimer = null;
      openGoalMenu(ctx, { x: lpX, y: lpY }, goal);
    }, 500);
  }
  function ontouchmove(ev: TouchEvent) {
    if (lpTimer !== null && ev.touches.length && Math.hypot(ev.touches[0].clientX - lpX, ev.touches[0].clientY - lpY) > 10) cancelLongPress();
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="qx-goal-card"
  class:is-past={past}
  data-goal={goal.name}
  oncontextmenu={openMenu}
  {@attach !past && goalDrop(ctx, goal)}
  {ontouchstart}
  {ontouchmove}
  ontouchend={cancelLongPress}
  ontouchcancel={cancelLongPress}
>
  <div class="qx-goal-head">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <span class="qx-goal-name" role="link" tabindex="0" {@attach tooltip(tr("goals.openNote"))} onclick={() => openGoalNote(ctx, goal)}>{goal.name}</span>
    {#if past}<span class="qx-goal-state">{goal.state === "reached" ? tr("goals.reached") : tr("goals.dropped")}</span>{/if}
    <span class="qx-goal-when">
      {#if period}<span class="qx-goal-period">{period}</span>{/if}{#if left}<span class="qx-goal-left" class:is-ended={left.ended}>{left.text}</span>{/if}
    </span>
    {#if !past}
      <!-- svelte-ignore a11y_consider_explicit_label -->
      <button class="qx-goal-add clickable-icon" {@attach tooltip(tr("common.newTask"))} onclick={() => newTaskForGoal(ctx, goal)} {@attach icon("plus")}></button>
    {/if}
    <!-- svelte-ignore a11y_consider_explicit_label -->
    <button class="qx-goal-more clickable-icon" {@attach tooltip(tr("view.moreOptions"))} onclick={openMenu} {@attach icon("ellipsis")}></button>
  </div>

  {#if figures.neglected && !past}
    <div class="qx-goal-neglected"><span class="qx-goal-neglected-ic" {@attach icon("triangle-alert")}></span>{figures.neglected}</div>
  {/if}

  <div class="qx-goal-progress">
    <div class="qx-goal-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <div class="qx-goal-fill" style:width="{percent}%"></div>
    </div>
    <button class="qx-goal-figures" {@attach tooltip(tr("goals.showTasks"))} onclick={openTasks}>{figures.text}</button>
  </div>

  {#if lists.length}
    <div class="qx-goal-lists">
      {#each lists as l (l.name)}
        <button class="qx-goal-list" onclick={() => openList(l.name)}
          ><span class="qx-list-ic qx-list-ic-sm {listColorClass(l.color)}" style:--qx-c={listColorVar(l.color)} {@attach icon(l.icon)}></span><span
            class="qx-goal-list-name">{l.name}</span
          ></button
        >
      {/each}
    </div>
  {/if}

  {#if ended && goal.state === "active"}
    <div class="qx-goal-end-actions">
      <button class="qx-btn qx-btn-xs" onclick={() => setGoalState(ctx, goal, "reached")}>{tr("goals.reached")}</button>
      <button class="qx-btn qx-btn-xs" onclick={() => setGoalState(ctx, goal, "dropped")}>{tr("goals.dropped")}</button>
      <button class="qx-btn qx-btn-xs" onclick={() => extendGoal(ctx, goal)}>{tr("goals.extend")}</button>
    </div>
  {/if}

  {#if !past}
    {#if shown.length}
      <div class="qx-goal-tasks">
        {#each shown as item (item.task.id)}
          {@const meta = taskMeta(item.task)}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div
            class="qx-task qx-goal-task"
            data-id={item.task.id}
            oncontextmenu={(ev) => openItemMenu(ev, item)}
            {@attach taskDrag(ctx, item.task.id)}
            {@attach longPress((pos) => openTaskMenu(ctx, pos, item.task, item.list))}
          >
            <div class="qx-task-line" onclick={() => openItem(item)}>
              <button
                class="qx-circle {listColorClass(ctx.store.colorOf(item.list.name))}"
                class:is-popping={isPopping(item.task.id)}
                style:--qx-c={listColorVar(ctx.store.colorOf(item.list.name))}
                aria-label={tr("common.complete")}
                onclick={(ev) => complete(ev, item)}
              >{isPopping(item.task.id) ? "✓" : ""}</button>
              <div class="qx-task-text"><div class="qx-task-title"><span class="qx-title-text">{item.task.title}</span></div></div>
              <div class="qx-task-meta">
                {#if meta.date}<span class={meta.date.cls}>{meta.date.text}</span>{/if}<span class="qx-task-list">{item.list.name}</span>
              </div>
              <!-- svelte-ignore a11y_consider_explicit_label -->
              <button class="qx-task-more" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => openItemMenu(ev, item)}></button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
    {#if figures.open.length > NEXT_TASKS}
      <button class="qx-goal-more-tasks" onclick={() => (showAll = !showAll)}
        >{showAll ? tr("goals.showFewer") : tr("goals.showMore", { count: figures.open.length - NEXT_TASKS })}</button
      >
    {/if}
    {#each figures.repeating as item (item.task.id)}
      <div class="qx-goal-repeat">↻ {item.task.title} ({humanRepeat(item.task.repeat)})</div>
    {/each}
  {/if}
</div>
