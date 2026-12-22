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
  import { dayOrderIds, dayResetOrder, plannedMinutes, rowsForDay, sortDayRows, visibleShelvedRows } from "./days";
  import { formatDuration } from "../../duration";
  import ShelfCard from "./ShelfCard.svelte";

  // @tg: implements:: [[openspec:planning-boards#My day]] {reviewed: "fp:c93bcee09629"}
  let { ctx }: { ctx: ShixuViewContext } = $props();

  const days = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const base = addDays(parseDateOrToday(todayStr), ctx.planOffset);
    const hideDone = ctx.hideDone();
    const out = [];
    for (let i = 0; i < ctx.daySpan(); i++) {
      const dateObj = addDays(base, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;
      const all = rowsForDay(ctx, d, isToday, true).filter((r) => matchesQuery(ctx, r.task, r.list.name, false));
      const done = all.filter((r) => r.task.status === "x").length;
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
        open: all.filter((r) => r.task.status === " ").length,
        planned: plannedMinutes(rowsForDay(ctx, d, isToday, true)),
        done,
        total: all.length,
        pct: all.length ? Math.round((done / all.length) * 100) : 0,
        doneRows: ctx.sortRows(all.filter((r) => r.task.status === "x" || r.task.status === "-")),
        rows: sortDayRows(ctx, all.filter((r) => !hideDone || r.task.status === " ")),
      });
    }
    return out;
  });

  // @tg: implements:: [[openspec:planning-boards#Day cards]] {reviewed: "fp:c93bcee09629"}
  function toggleCollapsed(d: string) {
    const key = `day:${d}`;
    if (ctx.collapsedGroups.has(key)) ctx.collapsedGroups.delete(key);
    else ctx.collapsedGroups.add(key);
  }

  // @tg: implements:: [[openspec:planning-boards#Day progress]] {reviewed: "fp:c93bcee09629"}
  function toggleProgress() {
    ctx.dayProgressExpanded = !ctx.dayProgressExpanded;
  }

  function onProgressKey(ev: KeyboardEvent) {
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      toggleProgress();
    }
  }

  reportBoardTasks(() => ctx, () => [...days.flatMap((d) => [...d.rows, ...d.doneRows]), ...visibleShelvedRows(ctx)]);
</script>

<div class="sx-stream-wrap" data-scroll-key="day:stack">
  {#each days as day (day.d)}
    {@const collapsed = day.i > 0 && ctx.collapsedGroups.has(`day:${day.d}`)}
    {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.d })}
    {@const onMenu = (ev: MouseEvent) => openSectionMenu(ev, onAdd, day.resetOrder, () => void pasteFromClipboard(ctx, { card: { date: day.d } }))}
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
        <BatchChip {ctx} tasks={[...day.rows, ...day.doneRows].map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskOn", { d: day.d })} {onAdd} resetOrder={day.resetOrder} onMore={onMenu} />
      </div>

      {#if day.i === 0 && day.total > 0}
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
          {#snippet addRow()}<AddRow {ctx} cardKey="day:{day.d}" date={day.d} />{/snippet}
          <DayRows {ctx} rows={day.rows} contextDate={day.d} dayIds={day.dayIds} emptyText={tr("common.noTasks")} addRow={ctx.batchMode ? undefined : addRow} />
        </div>
      {/if}
    </div>
  {/each}
  <ShelfCard {ctx} />
  <OtherMatches {ctx} />
</div>
