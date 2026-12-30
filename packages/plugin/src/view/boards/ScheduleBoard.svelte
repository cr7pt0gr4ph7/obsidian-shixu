<script lang="ts">
  import { statusMark } from "#obsidian-plugin/view/task/statusMenu";
  import { isCompletedStatus, isFailedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  // Schedule board: hourly timeline (07:00–23:00) of timed tasks, with drop targets for each hour
  import { addDays, fmtDate, pad, parseDateOrToday, today } from "@quiet-tasks/utilities/dates";
  import { weekdayShort } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import { doneArea, doneIconHint } from "@quiet-tasks/task-views/today";
  import { listColorClass, listColorVar } from "@quiet-tasks/task-store/lists/appearance";
  import type { TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import TaskRow from "#obsidian-plugin/view/task/TaskRow.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import { openTaskMenu } from "#obsidian-plugin/view/task/row";
  import TaskCircle from "#obsidian-plugin/view/task/TaskCircle.svelte";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { blockDrag, blockDropZone, taskDrag, timelineDropTarget } from "#obsidian-plugin/view/task/dragDrop";
  import { matchesQuery } from "#obsidian-plugin/view/filters";
  import { icon, longPress, tooltip } from "@quiet-tasks/ui-controls/attach";
  import IconButton from "@quiet-tasks/ui-controls/IconButton.svelte";
  import { isCoarsePointer } from "@quiet-tasks/ui-controls/touch";
  import { dayOpenCount } from "@quiet-tasks/task-views/today";
  import { rowsForDay, sortDayRows } from "./days";
  import { boardEvents } from "#obsidian-plugin/view/calendar/events";
  import EventRow from "#obsidian-plugin/view/calendar/EventRow.svelte";
  import type { DayEvent } from "@quiet-tasks/calendar/days";
  import {
    applyTimetable,
    blockRange,
    computeTimetable,
    discardTimetable,
    fitButtonState,
    moveBlock,
    moveNotFitToNextDay,
    openBlockMenu,
    openTimetable,
    proposalSummary,
    removeBlock,
    type TimetableBlock,
  } from "./timetable";

  // @tg: implements:: [[openspec:planning-boards#Schedule timeline]] {reviewed: "fp:2b62e96564fc"}
  // @tg: implements:: [[openspec:planning-boards#Shelved tasks in the schedule]]
  // @tg: implements:: [[openspec:planning-boards#Current time in the schedule]] {reviewed: "fp:2b62e96564fc"}
  let { ctx }: { ctx: QxViewContext } = $props();

  type Row = TaskHit & { color: string; status: string; time: string | null; title: string; proposed: boolean };
  /** An event or a block of the preview in an hour row */
  type Item =
    | { kind: "event"; key: string; sort: string; row: Row }
    | { kind: "block"; key: string; sort: string; block: TimetableBlock; color: string; range: string }
    | { kind: "calendar"; key: string; sort: string; event: DayEvent };

  // Events and the blocks of an open preview by hour; an event with a proposed time is shown dashed
  // @tg: implements:: [[openspec:planning-boards#Events with a proposed time]]
  // @tg: implements:: [[openspec:planning-boards#Timetable preview]]
  const data = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const dateObj = addDays(parseDateOrToday(todayStr), ctx.scheduleOffset);
    const dStr = fmtDate(dateObj);
    const isToday = dStr === todayStr;
    const hideDone = ctx.hideDone();
    const proposal = computeTimetable(ctx);
    const allDay: TaskHit[] = [];
    const byHour = new Map<number, Item[]>();
    const clampHour = (h: number) => Math.max(7, Math.min(23, h));
    const push = (h: number, item: Item) => {
      if (!byHour.has(h)) byHour.set(h, []);
      byHour.get(h)?.push(item);
    };
    for (const { list: l, task: t } of rowsForDay(ctx, dStr, isToday)) {
      if (hideDone && !isOpenStatus(t.status)) continue;
      if (!matchesQuery(ctx, t, l.name)) continue;
      // While a preview plans a task again, its proposed time is shown only as its block
      if (t.time && !proposal?.planned.has(t.id)) {
        const h = clampHour(Number(t.time.split(":")[0]) || 9);
        const row = { list: l, task: t, color: ctx.store.colorOf(l.name), status: t.status, time: t.time, title: t.title, proposed: t.proposed };
        push(h, { kind: "event", key: t.id, sort: t.time, row });
      } else {
        allDay.push({ list: l, task: t });
      }
    }
    // Calendar events: all-day ones above the day's untimed tasks, timed ones in the row of their start hour
    // @tg: implements:: [[openspec:calendar-events#Events in Schedule]]
    const events = boardEvents(ctx, dStr, dStr).get(dStr) ?? [];
    const allDayEvents = events.filter((e) => e.hour === null);
    for (const e of events) if (e.hour !== null) push(clampHour(e.hour), { kind: "calendar", key: `cal:${e.key}`, sort: e.sort, event: e });
    for (const b of proposal?.blocks ?? []) {
      const range = blockRange(b);
      push(clampHour(Math.floor(b.start / 60)), { kind: "block", key: `block:${b.task.id}`, sort: range, block: b, color: ctx.store.colorOf(b.list.name), range });
    }
    const now = new Date();
    const hours = [];
    for (let h = 7; h <= 23; h++) {
      hours.push({
        h,
        label: `${pad(h)}:00`,
        isNow: isToday && h === now.getHours(),
        // Same time: the event first, so a meeting reads before the work planned at it
        items: (byHour.get(h) || []).sort((a, b) => a.sort.localeCompare(b.sort) || (a.kind === "calendar" ? -1 : b.kind === "calendar" ? 1 : 0)),
      });
    }
    return {
      dStr,
      title: `${dStr} ${weekdayShort(dateObj.getDay())}${isToday ? tr("common.todaySuffix") : ""}`,
      allDay: sortDayRows(ctx, allDay),
      allDayEvents,
      hours,
      nowTop: `${Math.round((now.getMinutes() / 60) * 100)}%`,
      proposal,
      fit: fitButtonState(ctx),
    };
  });

  // Click an empty slot to create an event at that time directly
  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
  function onSlotClick(ev: MouseEvent, hourStr: string) {
    if (ev.target !== ev.currentTarget) return;
    ctx.openContextAddModal({ dateStr: data.dStr, timeStr: hourStr });
  }

  function select(ev: MouseEvent, id: string) {
    ev.stopPropagation();
    ctx.selectedId = id;
  }

  // @tg: implements:: [[openspec:planning-boards#Task menu of a schedule event]] {reviewed: "fp:fdb3355b7c9a"}
  function openMenu(ev: MouseEvent, r: Row) {
    ev.preventDefault();
    ev.stopPropagation();
    openTaskMenu(ctx, ev, r.task, r.list);
  }

  // @tg: implements:: [[openspec:planning-boards#Schedule interactions]]
  function onEventKey(ev: KeyboardEvent, id: string) {
    if (ev.key === "Enter" && ev.target === ev.currentTarget) {
      ev.preventDefault();
      ctx.selectedId = id;
    }
  }

  const allDayIds = $derived(data.allDay.map((r) => r.task.id));

  function onAllDayMenu(ev: MouseEvent) {
    openCardMenu(ctx, ev, { rowIds: allDayIds });
  }

  function fitMyDay(ev: MouseEvent) {
    ev.stopPropagation();
    openTimetable(ctx);
  }

  // A tap on a block opens its menu on touch devices; with a mouse a click opens the task like an event
  // @tg: implements:: [[openspec:planning-boards#Adjusting the timetable preview]]
  function onBlockClick(ev: MouseEvent, b: TimetableBlock) {
    ev.stopPropagation();
    if (isCoarsePointer()) openBlockMenu(ctx, b, ev);
    else ctx.selectedId = b.task.id;
  }

  function onBlockMenu(ev: MouseEvent, b: TimetableBlock) {
    ev.stopPropagation();
    openBlockMenu(ctx, b, ev);
  }

  function onBlockRemove(ev: MouseEvent, id: string) {
    ev.stopPropagation();
    removeBlock(ctx, id);
  }

  reportBoardTasks(
    () => ctx,
    () => [...data.allDay, ...data.hours.flatMap((h) => h.items.flatMap((i) => (i.kind === "event" ? [i.row] : [])))]
  );
</script>

<div class="qx-timeline-wrap" data-scroll-key="schedule:timeline">
  <div class="qx-timeline-datebar"><span class="qx-timeline-date">{data.title}</span></div>

  {#if data.proposal}
    <!-- "Fit my day" preview: nothing is written until "Apply" -->
    <div class="qx-fit-bar" role="region" aria-label={tr("view.fitMyDay")}>
      <span class="qx-fit-summary">{proposalSummary(data.proposal)}</span>
      <span class="qx-fit-actions">
        <button class="qx-btn qx-btn-xs qx-fit-discard" onclick={() => discardTimetable(ctx)}>{tr("view.fitDiscard")}</button>
        <button class="qx-btn-primary qx-fit-apply" onclick={() => void applyTimetable(ctx)}>{tr("view.fitApply")}</button>
      </span>
    </div>
    {#if data.proposal.notFit.length}
      <div class="qx-fit-notfit">
        <div class="qx-fit-notfit-head">
          <span>{tr("view.didNotFit")}</span>
          <button class="qx-btn qx-btn-xs qx-fit-tomorrow" onclick={() => void moveNotFitToNextDay(ctx)}>{tr("view.fitMoveToTomorrow")}</button>
        </div>
        <ul class="qx-fit-notfit-list">
          {#each data.proposal.notFit as r (r.task.id)}
            <li class="qx-fit-notfit-item {listColorClass(ctx.store.colorOf(r.list.name))}" style:--qx-c={listColorVar(ctx.store.colorOf(r.list.name))}>{r.task.title}</li>
          {/each}
        </ul>
      </div>
    {/if}
  {/if}

  <!-- All-day / no specific time (dragged to an hour slot below a task gets the time, dropped here it loses it) -->
  <div class="qx-timeline-allday" {@attach timelineDropTarget(ctx, data.dStr, null, { schedule: true })}>
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="qx-timeline-allday-head" oncontextmenu={onAllDayMenu} {@attach batchHead(ctx, () => allDayIds)}>
      <SelectAll {ctx} ids={allDayIds} />
      <span>{tr("view.allDayNoTime")}</span><ColCount n={dayOpenCount(data.allDay, ctx.store.dayOffTag())} /><BatchChip {ctx} tasks={data.allDay.map((r) => r.task)} />
      <button
        class="qx-btn qx-btn-xs qx-fit-btn"
        class:is-disabled={!!data.fit.disabled}
        aria-disabled={!!data.fit.disabled}
        onclick={(ev) => (data.fit.disabled ? ev.stopPropagation() : fitMyDay(ev))}
        {@attach tooltip(data.fit.disabled ?? tr("view.fitMyDayDesc"))}
      >{data.fit.label}</button>
      <SectionAdd onMore={onAllDayMenu} />
    </div>
    {#if data.allDay.length || data.allDayEvents.length}
      <div class="qx-timeline-allday-body">
        {#each data.allDayEvents as e (e.key)}<EventRow {ctx} event={e} />{/each}
        {#each data.allDay as r (r.task.id)}
          <TaskRow {ctx} list={r.list} task={r.task} contextDate={data.dStr} />
        {/each}
      </div>
    {/if}
  </div>

  <div class="qx-timeline-grid">
    {#each data.hours as hour (hour.h)}
      <div class="qx-tl-row" class:is-now-hour={hour.isNow}>
        <div class="qx-tl-label">{hour.label}</div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="qx-tl-slot"
          data-hour={hour.h}
          {@attach timelineDropTarget(ctx, data.dStr, hour.h, { schedule: true })}
          {@attach data.proposal && blockDropZone(ctx, (taskId) => moveBlock(ctx, taskId, { hour: hour.h }))}
          onclick={(ev) => onSlotClick(ev, hour.label)}
        >
          {#if hour.isNow}<div class="qx-tl-nowline" style:top={data.nowTop}></div>{/if}
          {#each hour.items as item (item.key)}
            {#if item.kind === "event"}
              {@const r = item.row}
              <div
                class="qx-tl-event {listColorClass(r.color)}"
                style:--qx-c={listColorVar(r.color)}
                class:is-done={!isOpenStatus(r.status)}
                class:is-proposed={r.proposed}
                class:is-selected={ctx.selectedId === r.task.id}
                data-id={r.task.id}
                role="button"
                tabindex="0"
                onclick={(ev) => select(ev, r.task.id)}
                onkeydown={(ev) => onEventKey(ev, r.task.id)}
                oncontextmenu={(ev) => openMenu(ev, r)}
                {@attach longPress((pos) => openTaskMenu(ctx, pos, r.task, r.list))}
                {@attach taskDrag(ctx, r.task.id)}
                {@attach r.proposed && tooltip(tr("view.proposedTime"))}
              >
                <TaskCircle {ctx} id={r.task.id} status={r.status} color={r.color} area={doneArea(r.task, data.dStr)} hint={doneIconHint(r.task, data.dStr)} />
                <span class="qx-tl-time">{r.time || hour.label}</span>
                <span class="qx-tl-title">{r.title}</span>
                {#if r.task.shelved}<span class="qx-meta-shelved" {@attach tooltip(tr("view.shelved"))} {@attach icon("archive")}></span>{/if}
                <!-- svelte-ignore a11y_consider_explicit_label -->
                <button class="qx-tlb-more" {@attach tooltip(tr("view.moreOptions"))} onclick={(ev) => openMenu(ev, r)}></button>
              </div>
            {:else if item.kind === "calendar"}
              <EventRow {ctx} event={item.event} variant="slot" />
            {:else}
              {@const b = item.block}
              <!-- A proposed block of the preview: drag it (mouse) or use its menu; ✕ takes it out of the proposal -->
              <div
                class="qx-tl-event qx-tl-block {listColorClass(item.color)}"
                style:--qx-c={listColorVar(item.color)}
                data-task-id={b.task.id}
                onclick={(ev) => onBlockClick(ev, b)}
                {@attach blockDrag(b.task.id)}
              >
                <span class="qx-tl-time">{item.range}</span>
                <span class="qx-tl-title">{b.task.title}</span>
                <IconButton class="clickable-icon qx-tl-block-menu" icon="ellipsis" tip={tr("view.blockMenu")} onclick={(ev) => onBlockMenu(ev, b)} />
                <button class="clickable-icon qx-tl-block-remove" onclick={(ev) => onBlockRemove(ev, b.task.id)} {@attach tooltip(tr("view.blockRemove"))}>✕</button>
              </div>
            {/if}
          {/each}
        </div>
      </div>
    {/each}
  </div>
</div>
