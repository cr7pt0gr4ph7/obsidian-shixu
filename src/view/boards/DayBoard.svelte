<script lang="ts">
  // Day board ("My day"): stacked focus feed of one or more upcoming days, with the day's progress and manual task order
  import { addDays, diffDays, fmtDate, fmtMonthDay, parseDateOrToday, today, weekdayShort } from "../../parser/dates";
  import { tr } from "../../i18n";
  import type { ShixuViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import { icon, tooltip } from "../attach";
  import AddRow from "../AddRow.svelte";
  import ColCount from "../ColCount.svelte";
  import SectionAdd from "../SectionAdd.svelte";
  import { openSectionMenu } from "../widgets";
  import { pasteFromClipboard } from "../task/clipboard";
  import DayRows from "../task/DayRows.svelte";
  import SelectAll from "../task/SelectAll.svelte";
  import BatchChip from "../task/BatchChip.svelte";
  import { dateDropTarget, dayBodyDrop, orderedBody } from "../task/dragDrop";
  import { matchesQuery } from "../filters";
  import { dayCompleteCount, dayOrderIds, dayResetOrder, plannedMinutes, rowsForDay, sortDayRows, visibleShelvedRows } from "./days";
  import { formatDuration } from "../../duration";
  import { dayCounts } from "../../today";
  import ShelfCard from "./ShelfCard.svelte";
  import { completionsByDay, streakFrom, streakRules } from "../../stats";
  import { untrack } from "svelte";
  import TimelineBoard from "./TimelineBoard.svelte";
  import EventLine from "../calendar/EventLine.svelte";
  import { boardEvents } from "../calendar/events";

  // @tg: implements:: [[openspec:planning-boards#My day]] {reviewed: "fp:c93bcee09629"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  /** Figures of today that look at the whole day, whatever the search, filters, chosen context or "Hide completed" */
  const todayInfo = $derived.by(() => {
    void ctx.rev;
    const d = today();
    const settings = ctx.store.getSettings();
    const completions = completionsByDay(ctx.store);
    const doneToday = completions.get(d) || 0;
    return {
      d,
      complete: settings.showDayComplete !== false ? dayCompleteCount(ctx, d) : 0,
      streakAtRisk: settings.streakReminder !== false && !doneToday ? streakAtRisk(d, completions) : 0,
      goal: settings.dailyGoal || 0,
      doneToday,
    };
  });

  /**
   * The streak that a completion today would keep, from 18:00 on: at least 3 days, and today is not a rest day or a day
   * off and cannot be bridged by "Allow one missed day a week"; 0 otherwise
   */
  // @tg: implements:: [[openspec:planning-boards#Streak at risk]]
  function streakAtRisk(d: string, completions: Map<string, number>): number {
    void ctx.clock;
    if (new Date().getHours() < 18) return 0;
    const rules = streakRules(ctx.store, (day) => (completions.get(day) || 0) > 0, completions.keys());
    if (rules.isRest(d)) return 0;
    const run = streakFrom(d, rules);
    if (run.streak < 3 || (rules.bridge && !run.bridgeUsedThisWeek)) return 0;
    return run.streak;
  }

  /**
   * Draw the check mark of "Day complete" only when today turns complete while "My day" is shown: not when the board
   * opens on a complete day, not a second time on the same date and not when the system asks for reduced motion
   */
  // @tg: implements:: [[openspec:planning-boards#Day complete]]
  let drawCheck = $state(false);
  let seenComplete: { d: string; complete: boolean } | null = null;
  $effect(() => {
    const { d, complete } = todayInfo;
    untrack(() => {
      const was = seenComplete;
      seenComplete = { d, complete: complete > 0 };
      if (!complete) {
        drawCheck = false;
        return;
      }
      if (ctx.dayCompleteSeen === d) return;
      ctx.dayCompleteSeen = d;
      const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
      drawCheck = was !== null && was.d === d && !was.complete && !reduced;
    });
  });

  // @tg: implements:: [[openspec:planning-boards#Daily goal ring]]
  function goalLabel(done: number, goal: number): string {
    return done >= goal ? tr("common.dailyGoalReached") : tr("common.dailyGoalProgress", { done, goal });
  }

  const days = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), ctx.planOffset);
    const hideDone = ctx.hideDone();
    const dayOffTag = ctx.store.dayOffTag();
    const out = [];
    // @tg: implements:: [[openspec:calendar-events#Events in day cards]]
    const events = boardEvents(ctx, fmtDate(base), fmtDate(addDays(base, ctx.daySpan() - 1)));
    for (let i = 0; i < ctx.daySpan(); i++) {
      const dateObj = addDays(base, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;
      const all = rowsForDay(ctx, d, isToday, true).filter((r) => matchesQuery(ctx, r.task, r.list.name, false));
      // Failed tasks and open multi-day tasks that continue after the day are left out of the total; day-off tasks too
      const counts = dayCounts(all, d, dayOffTag);
      const done = counts.done;
      const total = done + counts.openEnds;
      const dist = diffDays(todayStr, d);
      const rel = isToday ? tr("common.today") : dist === 1 ? tr("common.tomorrow") : dist === 2 ? tr("common.in2Days") : "";
      const dayDate = `${fmtMonthDay(dateObj)} ${weekdayShort(dateObj.getDay())}`;
      out.push({
        i,
        d,
        isToday,
        title: rel ? `${rel} · ${dayDate}` : dayDate,
        dayIds: dayOrderIds(ctx, d, isToday, true),
        resetOrder: dayResetOrder(ctx, d, isToday, true),
        open: counts.openEnds + counts.openContinues,
        planned: plannedMinutes(rowsForDay(ctx, d, isToday, true)),
        done,
        total,
        hasProgress: done + counts.failed + counts.openEnds + counts.openContinues > 0,
        pct: total ? Math.round((done / total) * 100) : 0,
        doneRows: ctx.sortRows(all.filter((r) => r.task.status === "x" || r.task.status === "-")),
        rows: sortDayRows(ctx, all.filter((r) => !hideDone || r.task.status === " ")),
        events: events.get(d) ?? [],
      });
    }
    return out;
  });

  // The board layout shows the same days as a timeline (see "Planning board layouts")
  // @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
  const timeline = $derived.by(() => {
    void ctx.rev;
    return ctx.planBoard();
  });

  // @tg: implements:: [[openspec:planning-boards#Day cards]] {reviewed: "fp:c93bcee09629"}
  function toggleCollapsed(d: string) {
    const key = `day:${d}`;
    if (ctx.collapsedGroups.has(key)) ctx.collapsedGroups.delete(key);
    else ctx.collapsedGroups.add(key);
  }

  // @tg: implements:: [[openspec:planning-boards#Day progress bar]]
  function toggleProgress() {
    ctx.dayProgressExpanded = !ctx.dayProgressExpanded;
  }

  function onProgressKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggleProgress();
    }
  }

  // Completed tasks count as shown by the first card's done list only while it is open: "Matches in other views" lists them otherwise
  // @tg: implements:: [[openspec:main-view#Matches in other views]]
  const doneListOpen = $derived(!timeline && ctx.dayProgressExpanded);
  reportBoardTasks(() => ctx, () => [...days.flatMap((d) => (d.i === 0 && doneListOpen ? [...d.rows, ...d.doneRows] : d.rows)), ...visibleShelvedRows(ctx)]);
</script>

{#if timeline}
  <TimelineBoard {ctx} {days} />
{:else}
<div class="sx-stream-wrap" data-scroll-key="day:stack">
  {#each days as day (day.d)}
    {@const collapsed = day.i > 0 && ctx.collapsedGroups.has(`day:${day.d}`)}
    {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.d })}
    {@const onMenu = (ev: MouseEvent) => openSectionMenu(ev, onAdd, day.resetOrder, () => void pasteFromClipboard(ctx, { card: { date: day.d } }))}
    {@const risk = day.isToday ? todayInfo.streakAtRisk : 0}
    {@const complete = day.isToday ? todayInfo.complete : 0}
    <div class="sx-day-card" class:is-today={day.isToday} class:is-primary-day={day.i === 0} data-date={day.d} {@attach dateDropTarget(ctx, day.d, day.dayIds)}>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div
        class="sx-day-card-head"
        class:is-clickable={day.i > 0}
        onclick={day.i > 0 ? () => toggleCollapsed(day.d) : undefined}
        oncontextmenu={onMenu}
      >
        <SelectAll {ctx} ids={day.rows.map((r) => r.task.id)} />
        {#if day.i > 0}<span class="sx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>{/if}
        <span class="sx-day-card-title">{day.title}</span>
        <ColCount n={day.open} />
        {#if day.planned}<span class="sx-day-planned">{tr("view.plannedTime", { time: formatDuration(day.planned) })}</span>{/if}
        {#if day.isToday && todayInfo.goal > 0}
          {@const reached = todayInfo.doneToday >= todayInfo.goal}
          <span class="sx-goal-ring" class:is-reached={reached} role="img" {@attach tooltip(goalLabel(todayInfo.doneToday, todayInfo.goal))}
            ><svg viewBox="0 0 20 20" aria-hidden="true"
              ><circle class="sx-goal-ring-track" cx="10" cy="10" r="8" /><circle
                class="sx-goal-ring-fill"
                cx="10"
                cy="10"
                r="8"
                pathLength="100"
                stroke-dasharray="{Math.round(Math.min(1, todayInfo.doneToday / todayInfo.goal) * 100)} 100"
              />{#if reached}<path class="sx-goal-ring-check" d="M6.5 10.2l2.4 2.4 4.6-4.8" />{/if}</svg
            ></span
          >
        {/if}
        <BatchChip {ctx} tasks={[...day.rows, ...day.doneRows].map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskOn", { d: day.d })} {onAdd} resetOrder={day.resetOrder} onMore={onMenu} />
      </div>

      {#if !collapsed}<EventLine {ctx} date={day.d} events={day.events} />{/if}

      {#if day.i === 0 && day.hasProgress}
        <div
          class="sx-day-progress is-clickable"
          class:is-expanded={ctx.dayProgressExpanded}
          role="button"
          tabindex="0"
          aria-expanded={ctx.dayProgressExpanded}
          {@attach tooltip(`${day.title} · ${tr("common.tasksCompleted", { done: day.done, count: day.total, pct: day.pct })}`)}
          onclick={toggleProgress}
          onkeydown={onProgressKey}
        >
          <div class="sx-day-progress-bar"><div class="sx-day-progress-fill" style:width="{day.pct}%"></div></div>
          <span class="sx-day-progress-text">{day.done}/{day.total} ({day.pct}%)</span>
        </div>
        <div class="sx-day-done-list" class:is-hidden={!ctx.dayProgressExpanded}>
          {#each day.doneRows as r (r.task.id)}
            {@const failed = r.task.status === "-"}
            <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
            <div
              class="sx-day-done-item"
              class:is-fail={failed}
              class:is-selected={r.task.id === ctx.selectedId}
              onclick={(ev) => {
                ev.stopPropagation();
                ctx.selectedId = r.task.id;
              }}
            >
              <span class="sx-day-done-ic" {@attach icon(failed ? "x" : "check")}></span>
              <span class="sx-day-done-title">{r.task.title}</span>
              <span class="sx-day-done-list-name">{r.list.name}</span>
            </div>
          {:else}
            <div class="sx-day-done-empty">{tr("common.noCompletedTasks")}</div>
          {/each}
        </div>
      {/if}

      {#if !collapsed}
        <div class="sx-day-card-body" {@attach orderedBody(ctx, dayBodyDrop(ctx, day.d, day.dayIds))}>
          {#if risk}<div class="sx-day-streak-risk"><span class="sx-day-streak-risk-ic" {@attach icon("flame")}></span><span>{tr("common.streakAtRisk", { count: risk })}</span></div>{/if}
          {#if complete}<div class="sx-day-complete"
              ><svg class="sx-day-complete-check" class:is-drawing={drawCheck} viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" pathLength="1" /></svg
              ><span class="sx-day-complete-text">{tr("common.dayComplete", { count: complete })}</span></div
            >{/if}
          {#snippet addRow()}<AddRow {ctx} cardKey="day:{day.d}" date={day.d} />{/snippet}
          <DayRows
            {ctx}
            rows={day.rows}
            contextDate={day.d}
            dayIds={day.dayIds}
            emptyText={complete ? "" : tr("common.noTasks")}
            addRow={ctx.batchMode ? undefined : addRow}
          />
        </div>
      {/if}
    </div>
  {/each}
  <ShelfCard {ctx} />
  <OtherMatches {ctx} />
</div>
{/if}
