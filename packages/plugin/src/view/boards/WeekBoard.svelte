<script lang="ts">
  // Week board ("My week"): clean single-column vertical layout of the week's days (instead of 7 mostly empty columns)
  import { addDays, fmtDate, fmtMonthDay, today, weekdayShort } from "../../parser/dates";
  import { tr } from "../../i18n";
  import type { QxViewContext } from "../context.svelte";
  import { reportBoardTasks } from "../searchMatches.svelte";
  import OtherMatches from "../OtherMatches.svelte";
  import { icon } from "../attach";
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
  import { dayOrderIds, dayResetOrder, plannedMinutes, rowsForDay, shownMonday, sortDayRows, visibleShelvedRows } from "./days";
  import { formatDuration } from "../../parser/duration";
  import { dayOpenCount } from "../../features/today/today";
  import ShelfCard from "./ShelfCard.svelte";
  import TimelineBoard from "./TimelineBoard.svelte";
  import EventLine from "../calendar/EventLine.svelte";
  import { boardEvents } from "../calendar/events";

  // @tg: implements:: [[openspec:planning-boards#My week]] {reviewed: "fp:6a45d23279ea"}
  let { ctx }: { ctx: QxViewContext } = $props();

  const days = $derived.by(() => {
    void ctx.rev;
    const todayStr = today();
    const monday = shownMonday(ctx);
    const hideDone = ctx.hideDone();
    // @tg: implements:: [[openspec:calendar-events#Events in day cards]]
    const events = boardEvents(ctx, fmtDate(monday), fmtDate(addDays(monday, 6)));
    return Array.from({ length: 7 }, (_, i) => {
      const dateObj = addDays(monday, i);
      const d = fmtDate(dateObj);
      const isToday = d === todayStr;
      const rows = sortDayRows(
        ctx,
        rowsForDay(ctx, d, isToday, true).filter((r) => matchesQuery(ctx, r.task, r.list.name) && (!hideDone || r.task.status === " "))
      );
      return {
        d,
        isToday,
        title: `${weekdayShort(dateObj.getDay())} · ${fmtMonthDay(dateObj)}`,
        rows,
        open: dayOpenCount(rows, ctx.store.dayOffTag()),
        planned: plannedMinutes(rows),
        dayIds: dayOrderIds(ctx, d, isToday, true),
        resetOrder: dayResetOrder(ctx, d, isToday, true),
        events: events.get(d) ?? [],
      };
    });
  });

  // The board layout shows the same days as a timeline (see "Planning board layouts")
  // @tg: implements:: [[openspec:planning-boards#Planning board layouts]]
  const timeline = $derived.by(() => {
    void ctx.rev;
    return ctx.planBoard();
  });

  // @tg: implements:: [[openspec:planning-boards#Day cards]]
  function toggleCollapsed(d: string) {
    const key = `week:${d}`;
    if (ctx.collapsedGroups.has(key)) ctx.collapsedGroups.delete(key);
    else ctx.collapsedGroups.add(key);
  }

  reportBoardTasks(() => ctx, () => [...days.flatMap((d) => d.rows), ...visibleShelvedRows(ctx)]);
</script>

{#if timeline}
  <TimelineBoard {ctx} {days} />
{:else}
<div class="qx-stream-wrap" data-scroll-key="week:stream">
  {#each days as day (day.d)}
    {@const collapsed = ctx.collapsedGroups.has(`week:${day.d}`)}
    {@const onAdd = () => ctx.openContextAddModal({ dateStr: day.d })}
    {@const onMenu = (ev: MouseEvent) => openSectionMenu(ev, onAdd, day.resetOrder, () => void pasteFromClipboard(ctx, { card: { date: day.d } }))}
    <div class="qx-day-card" class:is-today={day.isToday} data-date={day.d} {@attach dateDropTarget(ctx, day.d, day.dayIds)}>
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
      <div class="qx-day-card-head is-clickable" onclick={() => toggleCollapsed(day.d)} oncontextmenu={onMenu}>
        <SelectAll {ctx} ids={day.rows.map((r) => r.task.id)} />
        <span class="qx-agenda-chev" {@attach icon(collapsed ? "chevron-right" : "chevron-down")}></span>
        <span class="qx-day-card-title">{day.title}{day.isToday ? tr("view.todaySuffix") : ""}</span>
        <ColCount n={day.open} />
        {#if day.planned}<span class="qx-day-planned">{tr("view.plannedTime", { time: formatDuration(day.planned) })}</span>{/if}
        <BatchChip {ctx} tasks={day.rows.map((r) => r.task)} />
        <SectionAdd title={tr("common.newTaskOn", { d: day.d })} {onAdd} resetOrder={day.resetOrder} onMore={onMenu} />
      </div>
      {#if !collapsed}
        <EventLine {ctx} date={day.d} events={day.events} />
        <div class="qx-day-card-body" {@attach orderedBody(ctx, dayBodyDrop(ctx, day.d, day.dayIds), { takesSubtasks: true })}>
          {#snippet addRow()}<AddRow {ctx} cardKey="day:{day.d}" date={day.d} />{/snippet}
          <DayRows {ctx} rows={day.rows} contextDate={day.d} dayIds={day.dayIds} emptyText={tr("common.noTasks")} addRow={ctx.batchMode ? undefined : addRow} />
        </div>
      {/if}
    </div>
  {/each}
  <ShelfCard {ctx} />
  <OtherMatches {ctx} />
</div>
{/if}
