<script lang="ts">
  import { tooltip } from "@quiet-tasks/ui-controls/attach";
  import { isCompletedStatus, isOpenStatus } from "#obsidian-plugin/statuses";
  // Month board ("My month"): compact completion heatmap calendar on the left and a continuously scrolling feed of the days on the right
  import { addDays, fmtDate, pad, parseDateOrToday, today, weekdayIndex } from "@quiet-tasks/utilities/dates";
  import { fmtMonthDay, weekdayShort } from "@quiet-tasks/task-views/dateLabels";
  import { tr } from "@quiet-tasks/i18n";
  import { isDayOffTask, lastPlannedDay, planDate, taskCoversDate } from "@quiet-tasks/task-parser/taskDates";
  import type { ListInfo, TaskNode, TaskHit } from "@quiet-tasks/task-parser/model";
  import type { QxViewContext } from "#obsidian-plugin/view/context.svelte.js";
  import { reportBoardTasks } from "#obsidian-plugin/view/searchMatches.svelte.js";
  import ColCount from "#obsidian-plugin/view/ColCount.svelte";
  import SectionAdd from "#obsidian-plugin/view/SectionAdd.svelte";
  import { openCardMenu } from "#obsidian-plugin/view/widgets";
  import { pasteFromClipboard } from "#obsidian-plugin/view/task/clipboard";
  import DayRows from "#obsidian-plugin/view/task/DayRows.svelte";
  import SelectAll from "#obsidian-plugin/view/task/SelectAll.svelte";
  import { batchHead } from "#obsidian-plugin/view/task/batchSelect";
  import BatchChip from "#obsidian-plugin/view/task/BatchChip.svelte";
  import { dateDropTarget } from "#obsidian-plugin/view/task/dragDrop";
  import { matchesQuery } from "#obsidian-plugin/view/filters";
  import { moveMonth } from "#obsidian-plugin/view/header/actions";
  import EventLine from "#obsidian-plugin/view/calendar/EventLine.svelte";
  import { boardEvents } from "#obsidian-plugin/view/calendar/events";

  // @tg: implements:: [[openspec:planning-boards#My month heatmap]] {reviewed: "fp:7c6b84937719"}
  // @tg: implements:: [[openspec:planning-boards#My month day stream]] {reviewed: "fp:7c6b84937719"}
  // @tg: implements:: [[openspec:planning-boards#Goal days in the heatmap]]
  let { ctx }: { ctx: QxViewContext } = $props();

  const weekdaysMin = tr("date.weekdaysMin", { returnObjects: true }) as unknown as string[];

  const y = $derived(ctx.monthCursor.getFullYear());
  const m = $derived(ctx.monthCursor.getMonth());
  const monthPrefix = $derived(`${y}-${pad(m + 1)}-`);

  // Keep the selected day within the month being shown
  const selected = $derived.by(() => {
    if (ctx.monthSelectedDate.startsWith(monthPrefix)) return ctx.monthSelectedDate;
    const todayStr = today();
    return todayStr.startsWith(monthPrefix) ? todayStr : `${monthPrefix}01`;
  });
  $effect.pre(() => {
    if (ctx.monthSelectedDate !== selected) ctx.monthSelectedDate = selected;
  });

  /** The one day a completed task counts for in the calendar and the badges: its completion date */
  const doneDay = (t: TaskNode) => t.completedAt || planDate(t);

  const data = $derived.by(() => {
    void ctx.rev;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const todayStr = today();
    // Group the month's tasks by date (completed and failed tasks under their planned days and their completion day)
    const byDay = new Map<string, TaskHit[]>();
    // Days with tasks that the search, the filters or the chosen context hide
    const hiddenDays = new Set<string>();
    const doneCountByDay = new Map<string, number>();
    // Completions toward the daily goal: as the heatmap counts them, without day-off tasks
    const goalCountByDay = new Map<string, number>();
    const goal = ctx.store.getSettings().dailyGoal || 0;
    const dayOffTag = ctx.store.dayOffTag();
    const openCountByDay = new Map<string, number>();
    /** Files a task under a day; returns false for one the search or a filter hides */
    const push = (ds: string, list: ListInfo, task: TaskNode, shown: boolean): boolean => {
      if (!shown) {
        hiddenDays.add(ds);
        return false;
      }
      if (!byDay.has(ds)) byDay.set(ds, []);
      byDay.get(ds)?.push({ list, task });
      return true;
    };
    /** Files a completed or failed task under its planned days and its completion day */
    const pushClosed = (list: ListInfo, t: TaskNode, shown: boolean) => {
      const days = new Set<string>();
      if (t.startDate && t.due && t.startDate < t.due) {
        for (let dd = 1; dd <= daysInMonth; dd++) if (taskCoversDate(t, `${monthPrefix}${pad(dd)}`)) days.add(`${monthPrefix}${pad(dd)}`);
      } else days.add(lastPlannedDay(t) ?? "");
      days.add(t.completedAt || "");
      for (const ds of days) if (ds.startsWith(monthPrefix)) push(ds, list, t, shown);
    };
    let monthDoneTotal = 0;
    for (const l of ctx.store.lists) {
      for (const t of l.tasks) {
        const shown = matchesQuery(ctx, t, l.name);
        if (isCompletedStatus(t.status)) {
          pushClosed(l, t, shown);
          const bucketDate = doneDay(t);
          if (!shown || !bucketDate?.startsWith(monthPrefix)) continue;
          doneCountByDay.set(bucketDate, (doneCountByDay.get(bucketDate) || 0) + 1);
          if (!isDayOffTask(t, dayOffTag)) goalCountByDay.set(bucketDate, (goalCountByDay.get(bucketDate) || 0) + 1);
          monthDoneTotal++;
        } else if (!isOpenStatus(t.status)) {
          pushClosed(l, t, shown);
        } else if (t.startDate && t.due && t.startDate < t.due) {
          for (let dd = 1; dd <= daysInMonth; dd++) {
            const ds = `${monthPrefix}${pad(dd)}`;
            if (ds >= t.startDate && ds <= t.due) {
              if (push(ds, l, t, shown) && !isDayOffTask(t, dayOffTag)) openCountByDay.set(ds, (openCountByDay.get(ds) || 0) + 1);
            }
          }
        } else {
          const bucketDate = lastPlannedDay(t);
          if (!bucketDate || !bucketDate.startsWith(monthPrefix)) continue;
          if (push(bucketDate, l, t, shown) && !isDayOffTask(t, dayOffTag)) openCountByDay.set(bucketDate, (openCountByDay.get(bucketDate) || 0) + 1);
        }
      }
    }
    let activeDays = 0;
    for (const c of doneCountByDay.values()) if (c > 0) activeDays++;

    const cells = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${monthPrefix}${pad(d)}`;
      const doneN = doneCountByDay.get(ds) || 0;
      const openN = openCountByDay.get(ds) || 0;
      const goalReached = goal > 0 && (goalCountByDay.get(ds) || 0) >= goal;
      cells.push({ d, ds, doneN, openN, goalReached, level: doneN === 0 ? 0 : doneN === 1 ? 1 : doneN === 2 ? 2 : doneN <= 4 ? 3 : 4 });
    }

    // Calendar events of the month: they add cards and lines to the stream, never anything to the calendar
    // @tg: implements:: [[openspec:calendar-events#Events in My month]]
    const events = ctx.monthOnlyDone ? new Map() : boardEvents(ctx, `${monthPrefix}01`, `${monthPrefix}${pad(daysInMonth)}`);
    // Feed: all dates this month with tasks + the selected day and the two days around it, keeping the context above and below continuous
    const selDateObj = parseDateOrToday(selected);
    const prevDs = fmtDate(addDays(selDateObj, -1));
    const nextDs = fmtDate(addDays(selDateObj, 1));
    const feed = cells
      .filter((c) => byDay.has(c.ds) || (events.get(c.ds)?.length ?? 0) > 0 || c.ds === selected || c.ds === prevDs || c.ds === nextDs)
      .map(({ ds }) => {
        const dObj = parseDateOrToday(ds);
        const raw = byDay.get(ds) || [];
        const rows = ctx.sortRows(ctx.monthOnlyDone ? raw.filter((r) => isCompletedStatus(r.task.status)) : raw);
        const doneN = rows.filter((r) => isCompletedStatus(r.task.status) && doneDay(r.task) === ds).length;
        const openN = rows.filter((r) => isOpenStatus(r.task.status) && !isDayOffTask(r.task, dayOffTag)).length;
        const noMatches = !rows.length && (raw.length > 0 || hiddenDays.has(ds));
        const dayEvents = events.get(ds) ?? [];
        const taskBadge =
          doneN > 0 ? tr("view.badgeDone", { doneN }) + (openN > 0 ? tr("view.badgeOpenSuffix", { openN }) : "") : openN > 0 ? tr("view.badgeOpen", { openN }) : rows.some((r) => !isOpenStatus(r.task.status)) ? tr("view.badgeDone", { doneN }) : "";
        const eventBadge = dayEvents.length ? tr("calendar.eventCount", { count: dayEvents.length }) : "";
        // @tg: implements:: [[openspec:planning-boards#My month day stream]]
        const badge = [taskBadge, eventBadge].filter(Boolean).join(" · ") || (noMatches ? tr("history.noMatches") : tr("view.free"));
        return {
          ds,
          title: `${fmtMonthDay(dObj)} ${weekdayShort(dObj.getDay())}${ds === todayStr ? tr("common.todaySuffix") : ""}`,
          rows,
          badge,
          emptyText: noMatches ? tr("history.noMatches") : tr("view.noTasksOnThisDay"),
          events: dayEvents,
        };
      });

    return {
      todayStr,
      goal,
      monthDoneTotal,
      activeDays,
      offset: weekdayIndex(new Date(y, m, 1)),
      cells,
      feed,
    };
  });

  // @tg: implements:: [[openspec:planning-boards#My month selection]] {reviewed: "fp:7c6b84937719"}
  function selectDay(ds: string) {
    ctx.monthSelectedDate = ds;
    ctx.needScrollMonthToSelected = true;
  }

  reportBoardTasks(() => ctx, () => data.feed.flatMap((d) => d.rows));
</script>

<div class="qx-month-split">
  <!-- Left: compact green heatmap calendar panel -->
  <div class="qx-hm-panel">
    <div class="qx-hm-summary">
      <div class="qx-hm-sum-left">
        <div class="qx-hm-stat">{tr("view.doneThisMonth", { monthDoneTotal: data.monthDoneTotal })}</div>
        <div class="qx-hm-stat-sub">{tr("view.activeDays", { count: data.activeDays })}</div>
      </div>
      <div class="qx-hm-mobile-nav">
        <button class="qx-hm-mnav-btn" onclick={() => moveMonth(ctx, -1)}>‹</button>
        <button class="qx-hm-mnav-btn" onclick={() => moveMonth(ctx, null)}>{tr("common.thisMonth")}</button>
        <button class="qx-hm-mnav-btn" onclick={() => moveMonth(ctx, 1)}>›</button>
      </div>
    </div>

    <div class="qx-hm-grid">
      {#each weekdaysMin as w, i (i)}<div class="qx-hm-wd">{w}</div>{/each}
      {#each { length: data.offset }, i (i)}<div class="qx-hm-cell is-blank"></div>{/each}
      {#each data.cells as c (c.ds)}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div
          class="qx-hm-cell hm-{c.level}"
          data-date={c.ds}
          class:is-today={c.ds === data.todayStr}
          class:is-selected={c.ds === selected}
          class:is-goal={c.goalReached}
          {@attach tooltip(tr("view.heatmapTooltip", { ds: c.ds, doneN: c.doneN, openN: c.openN }) + (c.goalReached ? tr("view.heatmapGoalSuffix") : ""))}
          onclick={() => selectDay(c.ds)}
          {@attach dateDropTarget(ctx, c.ds, undefined, { byCompletion: true })}
        >
          <span class="qx-hm-num">{c.d}</span>{#if c.openN > 0}<span class="qx-hm-open-dot"></span>{/if}{#if c.goalReached}<span class="qx-hm-goal-dot"></span>{/if}
        </div>
      {/each}
    </div>

    <div class="qx-hm-legend">
      <span>{tr("view.heatmapLess")}</span>
      {#each [0, 1, 2, 3, 4] as lv (lv)}<span class="qx-hm-leg-box hm-{lv}"></span>{/each}
      <span>{tr("view.heatmapMore")}</span>
      {#if data.goal > 0}<span class="qx-hm-leg-goal"><span class="qx-hm-leg-box"><span class="qx-hm-goal-dot"></span></span><span>{tr("view.heatmapGoalLegend")}</span></span>{/if}
    </div>
  </div>

  <!-- Right: continuously scrolling detail feed for the whole month (selected day centered, previous day above, next day below) -->
  <div class="qx-month-stream" data-scroll-key="month-stream:{y}-{m}">
    {#each data.feed as day (day.ds)}
      {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.ds })}
      {@const rowIds = day.rows.map((r) => r.task.id)}
      {@const onMenu = (ev: MouseEvent) => openCardMenu(ctx, ev, { onAdd, onPaste: () => void pasteFromClipboard(ctx, { card: { date: day.ds } }), rowIds })}
      <div
        class="qx-month-day-card"
        class:is-active-day={day.ds === selected}
        class:is-today={day.ds === data.todayStr}
        data-date={day.ds}
        {@attach dateDropTarget(ctx, day.ds, undefined, { byCompletion: true })}
      >
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div class="qx-day-card-head" oncontextmenu={onMenu} {@attach batchHead(ctx, () => rowIds)}>
          <SelectAll {ctx} ids={rowIds} />
          <span class="qx-day-card-title">{day.title}</span>
          <ColCount n={day.rows.length} text={day.badge} />
          <BatchChip {ctx} tasks={day.rows.map((r) => r.task)} />
          <SectionAdd title={tr("view.newTaskOn", { ds: day.ds })} {onAdd} onMore={onMenu} />
        </div>
        <EventLine {ctx} date={day.ds} events={day.events} />
        <div class="qx-day-card-body">
          <DayRows {ctx} rows={day.rows} contextDate={day.ds} emptyText={day.events.length ? "" : day.emptyText} />
        </div>
      </div>
    {/each}
  </div>
</div>
